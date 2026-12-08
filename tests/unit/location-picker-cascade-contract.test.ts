import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("first-party country → province → city picker", () => {
  const picker = read("src/components/listings/LocationPicker.tsx");
  const api = read("src/app/api/locations/route.ts");
  const cache = read("src/lib/location-cache.ts");
  const cache = read("src/lib/location-cache.ts");

  it("loads each hierarchy level only from the HEAVIX locations endpoint", () => {
    // Initial load uses the combined endpoint to get countries + default-country
    // provinces in one round-trip (eliminates the serial province fetch).
    expect(picker).toContain('fetch("/api/locations?includeDefaultProvinces=1", { cache: "no-store" })');
    expect(picker).toContain("`/api/locations?country=${encodeURIComponent(code)}`");
    expect(picker).toContain("`/api/locations?province=${encodeURIComponent(value.provinceId)}`");
    // The API must serve the combined initial response.
    expect(api).toContain('includeDefaultProvinces');
    // Location data remains first-party; map tiles are images, not API fetches.
    expect(picker).not.toMatch(/fetch\(\s*["']https?:\/\//);
    expect(picker).toContain("InteractiveLocationMap");
    const map = read("src/components/listings/InteractiveLocationMap.tsx");
    expect(map).toContain("https://tile.openstreetmap.org/");
    expect(map).toContain("onPointerDown={handlePointerDown}");
    expect(map).toContain("onPointerMove={handlePointerMove}");
    expect(map).toContain("onPointerUp={handlePointerUp}");
    expect(map).toContain('data-map-marker="true"');
    expect(map).toContain("© OpenStreetMap");
    expect(api).toContain("getCachedCountries()");
    expect(api).toContain("getCachedProvinces(matchedCountry.id)");
    expect(api).toContain("getCachedCities(matchedProvince.id)");
    expect(cache).toContain("db.country.findMany");
    expect(cache).toContain("db.province.findMany");
    expect(cache).toContain("db.city.findMany");
    expect(cache).toContain('LOCATION_CACHE_TAG = "locations"');
  });

  it("clears dependent selections and labels when a parent selection changes", () => {
    expect(picker).toContain('onChange({ ...value, countryId: e.target.value, provinceId: "", cityId: "", countryLabel: selected?.name, provinceLabel: undefined, cityLabel: undefined, latitude: "", longitude: "" });');
    expect(picker).toContain('provinceId: e.target.value,');
    expect(picker).toContain('cityId: "",');
    expect(picker).toContain('cityLabel: undefined,');
    expect(picker).toContain('cityId: e.target.value,');
    expect(picker).toContain('cityLabel: selected?.name,');
  });

  it("does not let stale parent requests overwrite newer selections", () => {
    expect(picker).toContain("let alive = true;");
    expect(picker).toContain("if (!alive) return;");
    expect(picker).toContain("alive = false;");
    expect(picker).toContain("setLoadingProvinces(false);");
    expect(picker).toContain("setLoadingCities(false);");
  });

  it("surfaces empty catalogs and makes country retry visibly enter loading state", () => {
    expect(picker).toContain("setLoadingCountries(true);");
    expect(picker).toContain("if (countryList.length === 0)");
    expect(picker).toContain("if ((data.provinces ?? []).length === 0) setProvinceError(true)");
    // City catalog is bound to a local used by recenter and selectedCity.
    expect(picker).toContain("const cityRows = data.cities ?? [];");
    expect(picker).toContain("if (cityRows.length === 0) setCityError(true);");
    expect(picker).toContain("فهرست کشورها دریافت نشد یا هنوز داده‌ای در آن ثبت نشده است.");
    expect(picker).toContain("فهرست استان‌های این کشور دریافت نشد یا خالی است.");
    expect(picker).toContain("فهرست شهرهای این استان دریافت نشد یا خالی است.");
  });

  it("keeps administrative writes behind the taxonomy permission boundary", () => {
    expect(api).toContain('requireAdminPermission("taxonomy.write")');
    expect(api).toContain('level must be country | province | city');
  });
});
