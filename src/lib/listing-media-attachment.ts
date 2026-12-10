/**
 * Run independent staged-media attachments concurrently without changing
 * their failure semantics. A failed attachment is returned for retry; one
 * rejected task must not prevent the remaining assets from being attached.
 */
export async function attachAssetsConcurrently<T extends { id: string }>(
  assets: readonly T[],
  attach: (asset: T) => Promise<{ ok: boolean }>,
  onError?: (asset: T, error: unknown) => void,
): Promise<string[]> {
  const results = await Promise.all(
    assets.map(async (asset) => {
      try {
        const result = await attach(asset);
        return result.ok ? null : asset.id;
      } catch (error) {
        onError?.(asset, error);
        return asset.id;
      }
    }),
  );
  return results.filter((assetId): assetId is string => assetId !== null);
}
