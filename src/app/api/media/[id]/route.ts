import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/authorization";
import { checkCsrf } from "@/lib/csrf";
import { getAsset, deleteAsset } from "@/lib/media-service";
import { createB2MediaReadUrl } from "@/lib/b2-media-storage";
import { storeDb } from "@/lib/store-db";
import { parseStoredPartImageUrls } from "@/lib/store-part-media";
import { trackError } from "@/lib/error-tracking";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Stable internal media URL. The bucket stays private; this route checks
 * visibility/ownership before issuing a short-lived signed B2 GET redirect.
 */
export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const asset = await getAsset(id);
    if (!asset) return new NextResponse(null, { status: 404 });

    // BuyRequest media must follow the request's full public-visibility
    // predicate; a sidecar visibility flag alone must never bypass moderation.
    const isBuyRequestAsset = asset.entityType === "BuyRequest";
    const isPartAsset = asset.entityType === "Part";
    let isPublic = !isBuyRequestAsset && !isPartAsset && asset.visibility === "PUBLIC";
    let listingOwnerId: string | null = null;
    let buyRequestOwnerId: string | null = null;
    let partExists = false;
    if (!isPublic && asset.entityType === "Listing") {
      const listingImage = await db.listingImage.findFirst({
        where: { url: asset.url },
        select: { listing: { select: { sellerId: true, status: true } } },
      });
      if (listingImage?.listing) {
        listingOwnerId = listingImage.listing.sellerId;
        isPublic = listingImage.listing.status === "PUBLISHED";
      }
    }
    // BuyRequest media remains private until its owning request is approved.
    // The sidecar's entity reference is authoritative only after attachAsset
    // has moved the asset to ATTACHED; an unassociated staged upload is never
    // made public by a guessed or client-supplied entityId.
    if (isPartAsset && asset.status === "ATTACHED" && asset.entityId) {
      const part = await storeDb.part.findUnique({
        where: { id: asset.entityId },
        select: { active: true, images: true },
      });
      if (part) {
        partExists = true;
        const referenced = parseStoredPartImageUrls(part.images).includes(asset.url);
        isPublic = part.active === true && referenced;
      }
    } else if (isPartAsset && asset.status === "ACTIVE" && asset.visibility === "PUBLIC") {
      // Backward compatibility for older Part images already stored as public assets.
      const part = await storeDb.part.findFirst({
        where: { images: { contains: asset.url } },
        select: { id: true, active: true },
      });
      partExists = !!part;
      isPublic = part?.active === true;
    }
    if (isBuyRequestAsset && asset.status === "ATTACHED" && asset.entityId) {
      const buyRequest = await db.buyRequest.findUnique({
        where: { id: asset.entityId },
        select: { userId: true, status: true, publishedAt: true, expiresAt: true },
      });
      if (buyRequest) {
        buyRequestOwnerId = buyRequest.userId;
        const now = Date.now();
        const isPublished =
          buyRequest.publishedAt instanceof Date &&
          Number.isFinite(buyRequest.publishedAt.getTime()) &&
          buyRequest.publishedAt.getTime() <= now;
        const isUnexpired =
          buyRequest.expiresAt === null ||
          (buyRequest.expiresAt instanceof Date &&
            Number.isFinite(buyRequest.expiresAt.getTime()) &&
            buyRequest.expiresAt.getTime() > now);
        isPublic = buyRequest.status === "ACTIVE" && isPublished && isUnexpired;
      }
    }

    if (!isPublic) {
      const user = await getCurrentUser();
      const isOwner = !!user && (
        asset.uploadedBy === user.id ||
        listingOwnerId === user.id ||
        buyRequestOwnerId === user.id
      );
      // Request reviewers need to inspect attached BuyRequest images
      // while a request is pending moderation. This is scoped to a real,
      // attached BuyRequest row; staged/unassociated uploads remain private.
      const isRequestReviewer = !!user && isBuyRequestAsset && !!buyRequestOwnerId
        ? await can(user.id, "request.read")
        : false;
      const isStoreReader = !!user && isPartAsset && partExists
        ? await can(user.id, "store.read")
        : false;
      const isMediaAdmin = !!user && !isOwner
        ? await can(user.id, "media.read")
        : false;
      if (!isOwner && !isMediaAdmin && !isRequestReviewer && !isStoreReader) {
        // Avoid leaking the existence of staged/private media.
        return new NextResponse(null, { status: 404 });
      }
    }

    // The asset sidecar is already loaded above; sign its key directly.
    // BuyRequest visibility is lifecycle-controlled (moderation/expiry).
    // Avoid caching redirects and keep signed URLs shorter so a close/reject
    // transition cannot leave a long-lived cached public media capability.
    const signedUrl = await createB2MediaReadUrl(asset.relativePath, isBuyRequestAsset ? 60 : 300);
    if (!signedUrl) return new NextResponse(null, { status: 404 });

    return NextResponse.redirect(signedUrl, {
      status: 302,
      headers: {
        "Cache-Control": isBuyRequestAsset ? "private, no-store" : isPublic ? "public, max-age=60, s-maxage=60" : "private, no-store",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "دریافت رسانه ناموفق بود." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

/**
 * DELETE /api/media/[id] — seller-facing deletion of STAGED media.
 *
 * A seller can delete their own staged (not-yet-attached) media uploads.
 * This closes the gap where a seller who uploads an image and changes their
 * mind has no authenticated way to remove it from B2.
 *
 * Security:
 * - Requires authentication (getCurrentUser).
 * - CSRF check enforced.
 * - Ownership verified: asset.uploadedBy must match the authenticated user.
 * - Only STAGED + PRIVATE assets can be deleted (attached assets must be
 *   removed through the listing/entity mutation flow).
 * - Calls deleteAsset which deletes the B2 binary object + sidecar + writes
 *   strict audit rows. The return value is checked — false success is
 *   never reported to the caller.
 *
 * Returns:
 * - 200 on success
 * - 401 if not authenticated
 * - 403 if CSRF fails or user does not own the asset
 * - 404 if asset not found (or not owned — no existence leak)
 * - 409 if asset is not STAGED (already attached or in another state)
 * - 503 if B2 deletion fails
 */
export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;

    // 1. Authenticate
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "برای حذف رسانه باید وارد شوید." },
        { status: 401 },
      );
    }

    // 2. CSRF check
    if (!checkCsrf(request)) {
      return NextResponse.json(
        { error: "CSRF check failed" },
        { status: 403 },
      );
    }

    // 3. Fetch the asset sidecar from B2
    // getAsset() returns a MediaAsset with status, visibility, uploadedBy,
    // relativePath (B2 object key), and all sidecar fields. The sidecar is
    // the source of truth — it is read from B2 metadata, not a local file.
    const asset = await getAsset(id);
    if (!asset) {
      // Don't leak existence — return 404 for both "not found" and "not authorized"
      return new NextResponse(null, { status: 404 });
    }

    // 4. Ownership check — only the uploader can delete their own staged media
    // Media admins can also delete via the admin route (/api/admin/media/[id]).
    // This seller route does NOT allow admin override — admins must use their
    // dedicated route to ensure proper RBAC audit separation.
    if (asset.uploadedBy !== user.id) {
      return new NextResponse(null, { status: 404 });
    }

    // 5. State check — only STAGED + PRIVATE assets can be deleted by sellers.
    // ATTACHED assets are bound to a listing/entity and must be removed through
    // the listing mutation flow (PATCH removeImages or DELETE listing).
    // ACTIVE assets are admin-managed public media and cannot be deleted here.
    if (asset.status !== "STAGED" || asset.visibility !== "PRIVATE") {
      return NextResponse.json(
        { error: "این رسانه قابل حذف نیست؛ تنها تصاویر تأییدنشده قابل حذف هستند.", code: "MEDIA_NOT_STAGED" },
        { status: 409 },
      );
    }

    // 6. Delete the asset from B2 (binary object + sidecar metadata).
    // deleteAsset() returns { ok: boolean, error?: string }:
    //   - Reads the sidecar (already fetched above, but deleteAsset reads it
    //     again for its own audit before-state).
    //   - Writes a strict "media.delete.requested" audit row.
    //   - Calls deleteB2MediaObject(asset.relativePath) — deletes the BINARY.
    //   - Calls deleteB2MediaObject(metadataKey(assetId)) — deletes the SIDECAR.
    //   - Writes "media.delete.completed" audit on success, or
    //     "media.delete.failed" audit on failure.
    // We MUST check the return value — a false ok means B2 deletion failed
    // and the object still exists. Never report success on a failed deletion.
    const result = await deleteAsset(id, user.id);
    if (!result.ok) {
      // deleteAsset already wrote a "media.delete.failed" audit row.
      // Return 503 so the client knows the deletion did not complete.
      return NextResponse.json(
        { error: result.error ?? "حذف رسانه از فضای پایدار ناموفق بود." },
        { status: 503 },
      );
    }

    // 7. Success — B2 object + sidecar deleted, audit completed by deleteAsset.
    // No additional audit needed here — deleteAsset already wrote:
    //   - media.delete.requested (before)
    //   - media.delete.completed (after)
    return NextResponse.json({ ok: true, id });
  } catch (err: any) {
    trackError(err, { endpoint: "DELETE /api/media/[id]" });
    return NextResponse.json(
      { error: "حذف رسانه ناموفق بود." },
      { status: 503 },
    );
  }
}
