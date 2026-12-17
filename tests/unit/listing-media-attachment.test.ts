import { describe, expect, it } from "vitest";
import { attachAssetsConcurrently } from "@/lib/listing-media-attachment";

describe("listing media attachment concurrency", () => {
  it("starts all independent attachments before waiting for any one to finish", async () => {
    const started: string[] = [];
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const result = attachAssetsConcurrently(
      [{ id: "asset-a" }, { id: "asset-b" }],
      async (asset) => {
        started.push(asset.id);
        await gate;
        return { ok: true };
      },
    );

    expect(started).toEqual(["asset-a", "asset-b"]);
    release();
    await expect(result).resolves.toEqual([]);
  });

  it("keeps failed or rejected assets pending while allowing other attachments to finish", async () => {
    const errors: string[] = [];
    const pending = await attachAssetsConcurrently(
      [{ id: "asset-failed" }, { id: "asset-thrown" }, { id: "asset-ok" }],
      async (asset) => {
        if (asset.id === "asset-failed") return { ok: false };
        if (asset.id === "asset-thrown") throw new Error("B2 temporarily unavailable");
        return { ok: true };
      },
      (asset) => errors.push(asset.id),
    );

    expect(pending).toEqual(["asset-failed", "asset-thrown"]);
    expect(errors).toEqual(["asset-thrown"]);
  });
});
