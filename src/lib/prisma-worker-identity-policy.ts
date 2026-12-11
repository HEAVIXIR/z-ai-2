const RETRYABLE_DATABASE_IDENTITY_CODES = new Set([
  "08P01", // protocol violation / server connection reset
  "08000", // connection exception
  "08001", // unable to establish connection
  "08003", // connection does not exist
  "08004", // server rejected connection
  "08006", // connection failure
  "08007", // transaction resolution unknown
  "57P01", // admin shutdown
  "57P02", // crash shutdown
  "57P03", // cannot connect now
]);

/** Read SQLSTATE from Prisma/adapter errors without inspecting or logging secrets. */
export function getDatabaseIdentityErrorCode(error: unknown): string | undefined {
  const seen = new Set<object>();
  let current: unknown = error;
  let firstCode: string | undefined;

  // Prisma can put a PostgreSQL driver code in meta.code while exposing a
  // P20xx wrapper at error.code. Also walk a bounded cause chain for adapter
  // versions that preserve the original error there.
  for (let depth = 0; depth < 4 && current && typeof current === "object" && !seen.has(current); depth += 1) {
    seen.add(current);
    const candidates: unknown[] = [];
    if ("code" in current) candidates.push((current as { code?: unknown }).code);
    if ("meta" in current) {
      const meta = (current as { meta?: unknown }).meta;
      if (meta && typeof meta === "object" && "code" in meta) {
        candidates.push((meta as { code?: unknown }).code);
      }
    }

    for (const candidate of candidates) {
      if (typeof candidate !== "string" || !/^[A-Z0-9_]{1,32}$/.test(candidate)) continue;
      firstCode ??= candidate;
      if (RETRYABLE_DATABASE_IDENTITY_CODES.has(candidate)) return candidate;
    }

    current = "cause" in current ? (current as { cause?: unknown }).cause : undefined;
  }
  return firstCode;
}

export function isRetryableDatabaseIdentityError(error: unknown): boolean {
  const code = getDatabaseIdentityErrorCode(error);
  return Boolean(code && RETRYABLE_DATABASE_IDENTITY_CODES.has(code));
}

/** Retry a failed identity probe once only for a known transient connection SQLSTATE. */
export async function withSingleDatabaseIdentityRetry<T>(
  operation: () => Promise<T>,
  onRetry?: (error: unknown) => void,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (!isRetryableDatabaseIdentityError(error)) throw error;
    onRetry?.(error);
    return operation();
  }
}
