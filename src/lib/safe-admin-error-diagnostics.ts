export type SafeAdminErrorInput = {
  event: string;
  requestId: string;
  resourceId: string;
  stage: string;
  error: unknown;
};

/**
 * Emit only low-risk diagnostic metadata for admin route failures.
 * Never log error.message, stack, request bodies, cookies, tokens or PII.
 */
export function safeAdminErrorMetadata(error: unknown): {
  errorName: string;
  prismaCode?: string;
} {
  const candidate =
    error && typeof error === "object"
      ? (error as { name?: unknown; code?: unknown })
      : {};

  const errorName =
    typeof candidate.name === "string" ? candidate.name.slice(0, 80) : "Error";
  const prismaCode =
    typeof candidate.code === "string" ? candidate.code.slice(0, 32) : undefined;

  return { errorName, ...(prismaCode ? { prismaCode } : {}) };
}

export function logSafeAdminError(input: SafeAdminErrorInput): void {
  console.error(
    "[HEAVIX_ADMIN_ERROR]",
    JSON.stringify({
      event: input.event,
      requestId: input.requestId,
      resourceId: input.resourceId,
      stage: input.stage,
      ...safeAdminErrorMetadata(input.error),
    }),
  );
}
