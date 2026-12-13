import type { TransactionTypeOption } from "@/components/listings/TransactionTypePicker";

/**
 * The parsed response from /api/transaction-types. `data` is the raw JSON
 * body (may be malformed or null); `ok` reflects the HTTP status.
 */
export type TransactionTypeApiResponse = {
  ok: boolean;
  data: unknown;
};

/**
 * Result of reconciling the wizard's transaction-type list against the API.
 *
 * - `authoritative === true`: the response is a valid HTTP 200 with an array
 *   payload. The caller MUST replace its current list with `types` — even
 *   if `types` is an empty array (admins may deactivate every type).
 * - `authoritative === false`: the response was a transport error, HTTP
 *   error, or malformed payload. The caller MUST preserve its SSR/seed data
 *   and let the server validate at submit time.
 */
export type TransactionTypeReconciliationResult = {
  types: TransactionTypeOption[] | null;
  authoritative: boolean;
};

/**
 * Decide how to reconcile the wizard's transaction-type list against the
 * /api/transaction-types response.
 *
 * A successful response with an array payload (including an EMPTY array) is
 * authoritative: admins may deactivate every transaction type, and an empty
 * array must clear the SSR seed. HTTP errors, transport failures, and
 * malformed payloads are NOT authoritative: the caller preserves SSR/seed
 * data.
 *
 * This function is extracted from NewListingWizard's background
 * reconciliation useEffect so the decision logic is unit-testable without
 * a DOM environment (vitest runs with `environment: "node"`). The wizard's
 * source-contract tests verify it mirrors this logic; wiring the wizard to
 * call this function directly is a follow-up refactor.
 */
export function reconcileTransactionTypesFromResponse(
  response: TransactionTypeApiResponse | null,
): TransactionTypeReconciliationResult {
  if (!response || !response.ok) {
    return { types: null, authoritative: false };
  }
  const data = response.data as { types?: unknown };
  if (!Array.isArray(data?.types)) {
    return { types: null, authoritative: false };
  }
  return {
    types: data.types as TransactionTypeOption[],
    authoritative: true,
  };
}
