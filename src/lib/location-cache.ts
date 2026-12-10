import { revalidateTag, unstable_cache } from "next/cache";
import { db } from "@/lib/db";

export const LOCATION_CACHE_TAG = "locations";

const readCountries = unstable_cache(
  async () =>
    db.country.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        nameEn: true,
        code: true,
        phoneCode: true,
        sortOrder: true,
      },
    }),
  ["locations-countries-v1"],
  { revalidate: 3600, tags: [LOCATION_CACHE_TAG] },
);

const readProvinces = unstable_cache(
  async (countryId: string) =>
    db.province.findMany({
      where: { countryId },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        nameEn: true,
        code: true,
        countryId: true,
        sortOrder: true,
      },
    }),
  ["locations-provinces-v1"],
  { revalidate: 3600, tags: [LOCATION_CACHE_TAG] },
);

const readProvinceByIdentifier = unstable_cache(
  async (identifier: string) =>
    db.province.findFirst({
      where: { OR: [{ id: identifier }, { name: identifier }] },
      select: { id: true },
    }),
  ["locations-province-lookup-v1"],
  { revalidate: 3600, tags: [LOCATION_CACHE_TAG] },
);

const readCities = unstable_cache(
  async (provinceId: string) =>
    db.city.findMany({
      where: { provinceId },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        nameEn: true,
        provinceId: true,
        latitude: true,
        longitude: true,
      },
    }),
  ["locations-cities-v1"],
  { revalidate: 3600, tags: [LOCATION_CACHE_TAG] },
);

const readDefaultLocationBundle = unstable_cache(
  async () => {
    const countries = await readCountries();
    const defaultCountry =
      countries.find((item) => item.code === "IR" || item.name === "ایران") ??
      countries[0] ??
      null;
    const provinces = defaultCountry
      ? await readProvinces(defaultCountry.id)
      : [];
    return { countries, defaultCountry, provinces };
  },
  ["locations-default-bundle-v1"],
  { revalidate: 3600, tags: [LOCATION_CACHE_TAG] },
);

export const getCachedCountries = () => readCountries();
export const getCachedProvinces = (countryId: string) => readProvinces(countryId);
export const getCachedProvinceByIdentifier = (identifier: string) =>
  readProvinceByIdentifier(identifier);
export const getCachedCities = (provinceId: string) => readCities(provinceId);
export const getCachedDefaultLocationBundle = () => readDefaultLocationBundle();

export function invalidateLocationCache(): void {
  revalidateTag(LOCATION_CACHE_TAG, "default");
}
