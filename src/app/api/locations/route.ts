import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminPermission } from "@/lib/auth-helpers/require-admin";
import { checkCsrf } from "@/lib/csrf";
import {
  getCachedCities,
  getCachedCountries,
  getCachedDefaultLocationBundle,
  getCachedProvinceByIdentifier,
  getCachedProvinces,
  invalidateLocationCache,
} from "@/lib/location-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ============================================================
   GET /api/locations — unified public location endpoint.

   Cascading usage:
   - GET /api/locations                       → list countries
   - GET /api/locations?country=<code|id>     → list provinces of that country
   - GET /api/locations?province=<id>         → list cities of that province
   - GET /api/locations?includeDefaultProvinces=1 → countries + default-country provinces

   Returns:
   - countries: [{ id, name, nameEn, code }]
   - provinces: [{ id, name, nameEn, code, countryId }]
   - cities:    [{ id, name, nameEn, provinceId, latitude, longitude }]
   ============================================================ */

const LOCATION_RESPONSE_HEADERS = {
  "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
};

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const country = (url.searchParams.get("country") ?? "").trim();
    const province = (url.searchParams.get("province") ?? "").trim();

    if (country) {
      const countries = await getCachedCountries();
      const code = country.toUpperCase();
      const matchedCountry = countries.find(
        (item) => item.id === country || item.code === code || item.name === country,
      );
      if (!matchedCountry) {
        return NextResponse.json(
          { provinces: [], country: null },
          { headers: LOCATION_RESPONSE_HEADERS },
        );
      }
      const provinces = await getCachedProvinces(matchedCountry.id);
      return NextResponse.json(
        { country: { id: matchedCountry.id }, provinces },
        { headers: LOCATION_RESPONSE_HEADERS },
      );
    }

    if (province) {
      const matchedProvince = await getCachedProvinceByIdentifier(province);
      if (!matchedProvince) {
        return NextResponse.json(
          { cities: [], province: null },
          { headers: LOCATION_RESPONSE_HEADERS },
        );
      }
      const cities = await getCachedCities(matchedProvince.id);
      return NextResponse.json(
        { province: matchedProvince, cities },
        { headers: LOCATION_RESPONSE_HEADERS },
      );
    }

    if (url.searchParams.get("includeDefaultProvinces") === "1") {
      const { countries, defaultCountry, provinces } =
        await getCachedDefaultLocationBundle();
      return NextResponse.json(
        {
          countries,
          country: defaultCountry ? { id: defaultCountry.id } : null,
          provinces,
        },
        { headers: LOCATION_RESPONSE_HEADERS },
      );
    }

    const countries = await getCachedCountries();
    return NextResponse.json({ countries }, { headers: LOCATION_RESPONSE_HEADERS });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

function safelyInvalidateLocationCache(): void {
  try {
    invalidateLocationCache();
  } catch (error) {
    console.error("[locations] cache invalidation failed:", error);
  }
}

/* POST /api/locations — admin create country/province/city.
   Body: { level: "country" | "province" | "city", ...fields }
*/
export async function POST(req: Request) {
  const __auth = await requireAdminPermission("taxonomy.write"); if (__auth.error) return __auth.error;
  if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Request body must be an object" }, { status: 400 });
    }
    const level = String(body.level ?? "country").toLowerCase();

    if (level === "country") {
      if (!body.name) {
        return NextResponse.json({ error: "name is required" }, { status: 400 });
      }
      const country = await db.country.create({
        data: {
          name: String(body.name),
          nameEn: body.nameEn ?? null,
          code: body.code ? String(body.code).toUpperCase() : null,
          phoneCode: body.phoneCode ?? null,
          sortOrder: Number(body.sortOrder) || 0,
        },
      });
      safelyInvalidateLocationCache();
      return NextResponse.json({ ok: true, country });
    }

    if (level === "province") {
      if (!body.name || !body.countryId) {
        return NextResponse.json(
          { error: "name and countryId are required" },
          { status: 400 },
        );
      }
      const province = await db.province.create({
        data: {
          name: String(body.name),
          nameEn: body.nameEn ?? null,
          code: body.code ?? null,
          countryId: String(body.countryId),
          sortOrder: Number(body.sortOrder) || 0,
        },
      });
      safelyInvalidateLocationCache();
      return NextResponse.json({ ok: true, province });
    }

    if (level === "city") {
      if (!body.name || !body.provinceId) {
        return NextResponse.json(
          { error: "name and provinceId are required" },
          { status: 400 },
        );
      }
      const hasLatitude = body.latitude !== undefined && body.latitude !== null && body.latitude !== "";
      const hasLongitude = body.longitude !== undefined && body.longitude !== null && body.longitude !== "";
      const latitude = hasLatitude ? Number(body.latitude) : null;
      const longitude = hasLongitude ? Number(body.longitude) : null;
      if (hasLatitude !== hasLongitude) {
        return NextResponse.json({ error: "latitude and longitude must be provided together" }, { status: 400 });
      }
      if (
        (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
        (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
      ) {
        return NextResponse.json({ error: "coordinates are outside valid WGS84 bounds" }, { status: 400 });
      }
      const city = await db.city.create({
        data: {
          name: String(body.name),
          nameEn: body.nameEn ?? null,
          provinceId: String(body.provinceId),
          latitude,
          longitude,
          sortOrder: Number(body.sortOrder) || 0,
        },
      });
      safelyInvalidateLocationCache();
      return NextResponse.json({ ok: true, city });
    }

    return NextResponse.json(
      { error: "level must be country | province | city" },
      { status: 400 },
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}
