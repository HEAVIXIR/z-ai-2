export type Sell7IdempotentAsset = {
  status: string;
  visibility: string;
  uploadedBy: string | null;
  entityType: string | null;
  entityId: string | null;
  size: number;
  relativePath: string | null;
};

export type Sell7IdempotentCheck = "INVALID" | "MISSING_OBJECT" | "READY";

/**
 * Verify both the private grant sidecar and the real B2 object before an
 * idempotent upload retry is acknowledged. The injected HEAD function never
 * downloads object bytes.
 */
export async function checkSell7IdempotentAsset(
  asset: Sell7IdempotentAsset,
  grantId: string,
  headObject: (key: string) => Promise<boolean>,
): Promise<Sell7IdempotentCheck> {
  const relativePath = asset.relativePath;
  if (
    asset.status !== "STAGED" ||
    asset.visibility !== "PRIVATE" ||
    asset.uploadedBy !== grantId ||
    asset.entityType !== "SellIn7DaysUploadGrant" ||
    asset.entityId !== grantId ||
    asset.size <= 0 ||
    asset.size > 500_000 ||
    typeof relativePath !== "string" ||
    !relativePath.startsWith("heavix-media/") ||
    !relativePath.includes("/staging/")
  ) return "INVALID";
  return (await headObject(relativePath)) ? "READY" : "MISSING_OBJECT";
}
