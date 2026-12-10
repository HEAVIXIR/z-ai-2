import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/authorization";
import { getAsset } from "@/lib/media-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

/** Private campaign photos are visible only to staff with media.read. */
export async function GET(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "احراز هویت لازم است." }, { status: 401 });
  }
  if (!(await can(user.id, "media.read"))) {
    return NextResponse.json({ error: "دسترسی مشاهده رسانه ندارید." }, { status: 403 });
  }

  const { id } = await params;
  if (!id || id.length > 100) {
    return NextResponse.json({ error: "شناسه درخواست معتبر نیست." }, { status: 400 });
  }

  try {
    const application = await db.sellIn7DaysApplication.findUnique({
      where: { id },
      select: {
        id: true,
        mediaAssetIds: true,
        uploadGrant: { select: { id: true } },
      },
    });
    if (!application) {
      return NextResponse.json({ error: "درخواست یافت نشد." }, { status: 404 });
    }

    const grantId = application.uploadGrant?.id;
    const assetIds = Array.isArray(application.mediaAssetIds)
      ? application.mediaAssetIds.filter((value): value is string =>
          typeof value === "string" && /^[a-f0-9]{24}$/.test(value),
        ).slice(0, 8)
      : [];
    if (!grantId || assetIds.length === 0) {
      return NextResponse.json(
        { ok: true, assets: [] },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const loaded = await Promise.all(assetIds.map((assetId) => getAsset(assetId)));
    const assets = loaded.flatMap((asset, index) => {
      if (
        !asset ||
        asset.status !== "STAGED" ||
        asset.visibility !== "PRIVATE" ||
        asset.uploadedBy !== grantId ||
        asset.entityType !== "SellIn7DaysUploadGrant" ||
        asset.entityId !== grantId
      ) return [];
      return [{
        assetId: asset.id,
        url: asset.url,
        size: asset.size,
        uploadedAt: asset.uploadedAt,
        altText: asset.altText,
        primary: index === 0,
      }];
    });

    return NextResponse.json(
      { ok: true, assets },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[admin-sell7-media] private media lookup failed", {
      applicationId: id,
      errorName: error instanceof Error ? error.name.slice(0, 80) : "UnknownError",
    });
    return NextResponse.json(
      { error: "دریافت تصاویر خصوصی درخواست ناموفق بود." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
