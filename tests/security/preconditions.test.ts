import { describe, it, expect, beforeEach, vi } from "vitest";

const spies = vi.hoisted(() => ({
  can: vi.fn<(userId: string | null, permission: string) => Promise<boolean>>(),
  getPrismaModel: vi.fn(),
  auditMutation: vi.fn(),
  auditMutationTransactional: vi.fn(),
  revalidateTag: vi.fn(),
  getHomepageCacheTags: vi.fn(),
}));

vi.mock("@/lib/authorization", () => ({
  get can() { return spies.can; },
}));
vi.mock("@/lib/admin/data-adapter", () => ({
  getPrismaModel: spies.getPrismaModel,
}));
vi.mock("@/lib/audit-foundation", () => ({
  auditMutation: spies.auditMutation,
  auditMutationTransactional: spies.auditMutationTransactional,
}));
vi.mock("next/cache", () => ({
  revalidateTag: spies.revalidateTag,
}));
vi.mock("@/lib/homepage-cache-tags", () => ({
  getHomepageCacheTags: spies.getHomepageCacheTags,
}));

// Register real resource definitions before loading the action engine.
await import("@/lib/admin/resource-index");
const { executeAction } = await import("@/lib/admin/action-engine");
const { paymentConfig } = await import("@/lib/admin/resources/store-resources");

beforeEach(() => {
  spies.can.mockReset();
  spies.getPrismaModel.mockReset();
  spies.auditMutation.mockReset();
  spies.auditMutationTransactional.mockReset();
  spies.revalidateTag.mockReset();
  spies.getHomepageCacheTags.mockReset();
  spies.can.mockResolvedValue(true);
  spies.getHomepageCacheTags.mockReturnValue([]);
  spies.getPrismaModel.mockReturnValue({
    findUnique: vi.fn(),
    update: vi.fn(),
  });
});

describe("Payment action safety boundaries", () => {
  it("does not expose generic status-only verify or refund actions", () => {
    expect(paymentConfig.actions?.some((action) => action.key === "verify")).toBe(false);
    expect(paymentConfig.actions?.some((action) => action.key === "refund")).toBe(false);
  });

  it("blocks generic payment verification before permission checks, database reads, or audit", async () => {
    const result = await executeAction("payments", "pay-1", "verify", {
      userId: "admin-1",
      reason: "Manual payment review",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("PAYMENT_REVIEW_REQUIRED");
    expect(spies.can).not.toHaveBeenCalled();
    expect(spies.getPrismaModel).not.toHaveBeenCalled();
    expect(spies.auditMutationTransactional).not.toHaveBeenCalled();
    expect(spies.auditMutation).not.toHaveBeenCalled();
  });

  it("rejects refund before permission checks, database reads, mutations, or audit", async () => {
    const result = await executeAction("payments", "pay-1", "refund", {
      userId: "admin-1",
      reason: "Customer dispute",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("ACTION_UNAVAILABLE");
    expect(result.message).toMatch(/evidence-backed refund workflow/);
    expect(spies.can).not.toHaveBeenCalled();
    expect(spies.getPrismaModel).not.toHaveBeenCalled();
    expect(spies.auditMutationTransactional).not.toHaveBeenCalled();
    expect(spies.auditMutation).not.toHaveBeenCalled();
  });
});
