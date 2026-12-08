import { revalidateTag, unstable_cache } from "next/cache";
import { db } from "@/lib/db";

export const SERVICE_TYPES_CACHE_TAG = "service-types";

const readActiveServiceTypes = unstable_cache(
  async () =>
    db.serviceType.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { nameFa: "asc" }],
      select: {
        id: true,
        key: true,
        nameFa: true,
        nameEn: true,
      },
    }),
  ["active-service-types-v1"],
  { revalidate: 300, tags: [SERVICE_TYPES_CACHE_TAG] },
);

export function getActiveServiceTypes() {
  return readActiveServiceTypes();
}

export function invalidateServiceTypesCache(): void {
  try {
    revalidateTag(SERVICE_TYPES_CACHE_TAG, "default");
  } catch (error) {
    console.error("[service-types] cache invalidation failed:", error);
  }
}
