type StorePaymentLockTransaction = {
  $executeRawUnsafe(query: string, ...values: unknown[]): Promise<unknown>;
};

/**
 * Serialize every mutation of one Store order's payment ledger.
 * The order ID is passed as a bound parameter, never interpolated into SQL.
 */
export async function lockStorePaymentLedger(tx: StorePaymentLockTransaction, orderId: string): Promise<void> {
  await tx.$executeRawUnsafe(
    "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
    orderId,
  );
}
