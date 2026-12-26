import { describe, expect, it, vi } from "vitest";
import { checkSell7IdempotentAsset } from "@/lib/sell7-upload-idempotency";

const stagedAsset = {
  status: "STAGED",
  visibility: "PRIVATE",
  uploadedBy: "grant-1",
  entityType: "SellIn7DaysUploadGrant",
  entityId: "grant-1",
  size: 125_000,
  relativePath: "heavix-media/staging/sell7/grant-1/asset.jpg",
};

describe("Sell7 idempotent upload B2 object existence", () => {
  it("does not acknowledge a sidecar when the B2 media object is missing", async () => {
    const head = vi.fn().mockResolvedValue(false);
    await expect(checkSell7IdempotentAsset(stagedAsset, "grant-1", head)).resolves.toBe("MISSING_OBJECT");
    expect(head).toHaveBeenCalledWith(stagedAsset.relativePath);
  });

  it("acknowledges a retry only after B2 HEAD confirms the object exists", async () => {
    const head = vi.fn().mockResolvedValue(true);
    await expect(checkSell7IdempotentAsset(stagedAsset, "grant-1", head)).resolves.toBe("READY");
    expect(head).toHaveBeenCalledTimes(1);
  });

  it("rejects foreign, oversized, or non-staging sidecars without calling B2", async () => {
    const head = vi.fn();
    await expect(checkSell7IdempotentAsset({ ...stagedAsset, uploadedBy: "other" }, "grant-1", head)).resolves.toBe("INVALID");
    await expect(checkSell7IdempotentAsset({ ...stagedAsset, size: 500_001 }, "grant-1", head)).resolves.toBe("INVALID");
    await expect(checkSell7IdempotentAsset({ ...stagedAsset, relativePath: "heavix-media/final/asset.jpg" }, "grant-1", head)).resolves.toBe("INVALID");
    expect(head).not.toHaveBeenCalled();
  });
});
