import { afterEach, describe, expect, it, vi } from "vitest";
import { getCachedWorkerIdentityCheck } from "@/lib/worker-identity-check-cache";

afterEach(() => {
  vi.useRealTimers();
});

describe("Worker database identity verification cache", () => {
  it("deduplicates in-flight checks and reuses success only for the short TTL", async () => {
    vi.useFakeTimers();
    const verify = vi.fn(async () => undefined);

    const first = getCachedWorkerIdentityCheck("app:cluster-a:db-101", verify, 30_000);
    const concurrent = getCachedWorkerIdentityCheck("app:cluster-a:db-101", verify, 30_000);
    await Promise.all([first, concurrent]);

    expect(verify).toHaveBeenCalledTimes(1);

    await getCachedWorkerIdentityCheck("app:cluster-a:db-101", verify, 30_000);
    expect(verify).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(30_001);
    await getCachedWorkerIdentityCheck("app:cluster-a:db-101", verify, 30_000);
    expect(verify).toHaveBeenCalledTimes(2);
  });

  it("does not retain failed identity checks", async () => {
    const verify = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("identity mismatch"))
      .mockResolvedValueOnce(undefined);

    await expect(getCachedWorkerIdentityCheck("app:cluster-b:db-202", verify)).rejects.toThrow(
      "identity mismatch",
    );
    await expect(getCachedWorkerIdentityCheck("app:cluster-b:db-202", verify)).resolves.toBeUndefined();

    expect(verify).toHaveBeenCalledTimes(2);
  });

  it("keeps app and store identity checks isolated", async () => {
    const verify = vi.fn(async () => undefined);

    await getCachedWorkerIdentityCheck("app:cluster-c:db-303", verify);
    await getCachedWorkerIdentityCheck("store:cluster-c:db-404", verify);

    expect(verify).toHaveBeenCalledTimes(2);
  });
});
