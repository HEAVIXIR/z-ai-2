/**
 * Privacy-safe classification for public media read failures.
 *
 * Never return or log raw B2 errors, object keys, asset IDs, URLs,
 * credentials, SQL, or stack traces. Only bounded error classes/codes
 * are safe for Worker observability.
 */
export function classifyMediaReadError(error: unknown): string {
  if (!(error instanceof Error)) return "UNKNOWN_ERROR";

  const message = error.message;
  if (message === "B2 media storage is not configured.") return "B2_CONFIG_MISSING";
  if (message === "B2 media storage configuration is outside the approved scope.") {
    return "B2_CONFIG_SCOPE_MISMATCH";
  }

  const b2 = message.match(/B2 object operation failed \(HTTP (\d{3}); code ([A-Za-z0-9._-]{1,48})\)\./);
  if (b2) return `B2_HTTP_${b2[1]}_${b2[2]}`;
  if (message === "B2 object body is empty.") return "B2_EMPTY_OBJECT";
  if (message === "B2 object content type is invalid.") return "B2_INVALID_CONTENT_TYPE";
  if (/timed?\s*out|timeout/i.test(message)) return "UPSTREAM_TIMEOUT";
  if (/fetch failed|network error|connection reset/i.test(message)) return "UPSTREAM_NETWORK_ERROR";

  const code = (error as Error & { code?: unknown }).code;
  if (typeof code === "string" && /^P\d{4}$/.test(code)) return `DATABASE_${code}`;
  return "UNCLASSIFIED_ERROR";
}
