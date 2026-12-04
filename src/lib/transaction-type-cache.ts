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

// Keep this cache isolate-local and short-lived: it reduces repeated identical
// reads without introducing shared infrastructure or durable stale state.
const CACHE_TTL_MS = 8_000;
let generation = 0;
let cached: { generation: number; expiresAt: number; types: ActiveTransactionType[] } | null = null;
let inFlight: { generation: number; promise: Promise<ActiveTransactionType[]> } | null = null;

export function invalidateActiveTransactionTypesCache(): void {
  generation += 1;
  cached = null;
  inFlight = null;
}

export async function getActiveTransactionTypes(): Promise<ActiveTransactionType[]> {
  const currentGeneration = generation;
  if (cached?.generation === currentGeneration && cached.expiresAt > Date.now()) {
    return cached.types;
  }
  if (inFlight?.generation === currentGeneration) return inFlight.promise;

  const promise = db.transactionType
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
      // An older read must never repopulate the cache after an admin mutation.
      if (generation === currentGeneration) {
        cached = { generation: currentGeneration, types, expiresAt: Date.now() + CACHE_TTL_MS };
      }
      return types;
    })
    .finally(() => {
      if (inFlight?.promise === promise) inFlight = null;
    });

  inFlight = { generation: currentGeneration, promise };
  return promise;
}
