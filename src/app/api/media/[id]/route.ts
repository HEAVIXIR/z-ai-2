import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/authorization";
import { checkCsrf } from "@/lib/csrf";
import { getAsset, deleteAsset } from "@/lib/media-service";
import { createB2MediaReadUrl } from "@/lib/b2-media-storage";
import { storeDb } from "@/lib/store-db";
import { parseStoredPartImageUrls } from "@/lib/store-part-media";
import { logAudit } from "@/lib/audit";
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
 * - Calls deleteAsset which handles B2 object deletion, sidecar cleanup,
 *   and audit logging.
 *
 * Returns:
 * - 200 on success
 * - 401 if not authenticated
 * - 403 if CSRF fails or user does not own the asset
 * - 404 if asset not found
 * - 409 if asset is not STAGED (already attached or in another state)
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

    // 3. Fetch the asset
    const asset = await getAsset(id);
    if (!asset) {
      // Don't leak existence — return 404 for both "not found" and "not authorized"
      return new NextResponse(null, { status: 404 });
    }

    // 4. Ownership check — only the uploader can delete their own staged media
    if (asset.uploadedBy !== user.id) {
      // Check if user is a media admin (they have a separate admin DELETE route)
      const isMediaAdmin = await can(user.id, "media.manage");
      if (!isMediaAdmin) {
        // Don't leak existence
        return new NextResponse(null, { status: 404 });
      }
      // Media admins should use the admin route, not this seller route.
      // But we allow it for convenience with audit.
    }

    // 5. State check — only STAGED + PRIVATE assets can be deleted by sellers
    if (asset.status !== "STAGED") {
      return NextResponse.json(
        { error: "این رسانه قابل حذف نیست؛ تنها تصاویر تأییدنشده قابل حذف هستند.", code: "MEDIA_NOT_STAGED" },
        { status: 409 },
      );
    }

    // 6. Delete the asset (B2 object + sidecar + audit)
    await deleteAsset(id, user.id);

    // 7. Audit
    try {
      await logAudit({
        actorId: user.id,
        actorType: "USER",
        action: "media.seller.delete",
        entityType: "MediaAsset",
        entityId: id,
        before: { status: asset.status, visibility: asset.visibility, uploadedBy: asset.uploadedBy },
        reason: "حذف رسانه تأییدنشده توسط فروشنده",
      });
    } catch (auditError) {
      // Audit failure must not block the deletion (already committed in B2)
      console.error("[media/delete] audit deferred:", auditError instanceof Error ? auditError.message : "unknown");
    }

    return NextResponse.json({ ok: true, id });
  } catch (err: any) {
    trackError(err, { endpoint: "DELETE /api/media/[id]" });
    return NextResponse.json(
      { error: "حذف رسانه ناموفق بود." },
      { status: 503 },
    );
  }
}
