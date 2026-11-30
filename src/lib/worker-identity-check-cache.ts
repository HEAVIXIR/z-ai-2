/**
 * Short-lived, isolate-local cache for successful database identity checks.
 *
 * Cloudflare Worker bindings and secrets are immutable for a deployed Worker
 * version. Rechecking the same expected cluster/database pair on every request
 * adds an avoidable Prisma Postgres round-trip. This cache stores only the
 * successful identity-verification promise, never a Prisma client or query
 * result. Failures are evicted immediately and remain fail-closed per client.
 */
type IdentityCheckEntry = {
  promise: Promise<void>;
  /** 0 means the check is still in flight. */
  expiresAt: number;
};

const identityChecks = new Map<string, IdentityCheckEntry>();

export const WORKER_IDENTITY_CHECK_TTL_MS = 30_000;

export function getCachedWorkerIdentityCheck(
  key: string,
  verify: () => Promise<void>,
  ttlMs = WORKER_IDENTITY_CHECK_TTL_MS,
): Promise<void> {
  const now = Date.now();
  const existing = identityChecks.get(key);
  if (existing && (existing.expiresAt === 0 || existing.expiresAt > now)) {
    return existing.promise;
  }

  const entry: IdentityCheckEntry = {
    promise: Promise.resolve().then(verify),
    expiresAt: 0,
  };
  identityChecks.set(key, entry);

  // Cache only success. A failed identity check is removed so the next
  // request retries verification; the current client's rejected promise
  // still blocks all subsequent operations on that client.
  void entry.promise.then(
    () => {
      if (identityChecks.get(key) === entry) {
        entry.expiresAt = Date.now() + Math.max(0, ttlMs);
      }
    },
    () => {
      if (identityChecks.get(key) === entry) identityChecks.delete(key);
    },
  );

  return entry.promise;
}
