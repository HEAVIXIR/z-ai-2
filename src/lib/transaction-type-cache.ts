import { db } from "@/lib/db";

type ActiveTransactionType = {
  id: string;
  key: string;
  nameFa: string;
  nameEn: string | null;
  description: string | null;
  icon: string | null;
  active: boolean;
  sortOrder: number;
};

// A short isolate-local cache prevents duplicate concurrent reads from making
// the database gateway handle the same small, stable lookup repeatedly.
// The short TTL bounds staleness when another Worker isolate handles an admin
// mutation; mutations in this isolate invalidate immediately.
const CACHE_TTL_MS = 8_000;
let cached: { expiresAt: number; types: ActiveTransactionType[] } | null = null;
let inFlight: Promise<ActiveTransactionType[]> | null = null;

export function invalidateActiveTransactionTypesCache(): void {
  cached = null;
}

export async function getActiveTransactionTypes(): Promise<ActiveTransactionType[]> {
  if (cached && cached.expiresAt > Date.now()) return cached.types;
  if (inFlight) return inFlight;

  inFlight = db.transactionType
    .findMany({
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
    })
    .then((types) => {
      cached = { types, expiresAt: Date.now() + CACHE_TTL_MS };
      return types;
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}
