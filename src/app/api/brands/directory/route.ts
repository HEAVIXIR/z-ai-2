import { NextResponse } from "next/server";
import {
  BRANDS_DIRECTORY_PAGE_SIZE,
  getCachedBrandDirectoryFilters,
  getCachedBrandDirectoryRows,
} from "@/lib/brands-directory-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const safeFilter = (value: string | null) => {
    const trimmed = value?.trim() ?? "";
    return trimmed.length > 0 && trimmed.length <= 100 ? trimmed : null;
  };
  const industry = safeFilter(params.get("industry"));
  const country = safeFilter(params.get("country"));
  const type = safeFilter(params.get("type"));
  const requestedPage = Number.parseInt(params.get("page") ?? "1", 10);
  const page = Number.isSafeInteger(requestedPage)
    ? Math.min(100, Math.max(1, requestedPage))
    : 1;

  try {
    const [rows, filters] = await Promise.all([
      getCachedBrandDirectoryRows(industry, country, type, page),
      getCachedBrandDirectoryFilters(),
    ]);
    const hasNextPage = rows.length > BRANDS_DIRECTORY_PAGE_SIZE;
    const brands = rows.slice(0, BRANDS_DIRECTORY_PAGE_SIZE).map((brand) => ({
      id: brand.id,
      slug: brand.slug,
      name: brand.name,
      nameEn: brand.nameEn,
      country: brand.country,
      logoUrl: brand.logoUrl,
      type: brand.type,
      verification: brand.verification,
      featured: brand.featured,
      listingsCount: brand._count.listings,
    }));

    return NextResponse.json(
      { ok: true, brands, hasNextPage, filters },
      {
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=300",
        },
      },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Brand directory is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
