import { unstable_cache, revalidateTag } from "next/cache";
import { db } from "@/lib/db";

export const ACTIVE_TRANSACTION_TYPES_CACHE_TAG = "active-transaction-types";

// Transaction types are read by the server-rendered listing wizard and the
// public fallback API. Use the shared Next data cache instead of an 8-second
// isolate-local cache so separate Worker isolates do not all hit PostgreSQL.
const readActiveTransactionTypes = unstable_cache(
  async () =>
    db.transactionType.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { nameFa: "asc" }],
      select: {
        id: true,
        key: true,
        nameFa: true,
        nameEn: true,
        description: true,
        icon: true,
        active: true,
        sortOrder: true,
      },
    }),
  ["active-transaction-types-v1"],
  { revalidate: 300, tags: [ACTIVE_TRANSACTION_TYPES_CACHE_TAG] },
);

export async function getActiveTransactionTypes() {
  return readActiveTransactionTypes();
}

// Called only after successful admin create/update/delete mutations. This
// invalidates the shared cache for all isolates as well as future requests.
export function invalidateActiveTransactionTypesCache(): void {
  revalidateTag(ACTIVE_TRANSACTION_TYPES_CACHE_TAG, "default");
}
