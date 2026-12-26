import { describe, expect, it, vi } from "vitest";
import {
  logSafeAdminError,
  safeAdminErrorMetadata,
} from "@/lib/safe-admin-error-diagnostics";

describe("safe admin error diagnostics", () => {
  it("keeps only error class and Prisma code", () => {
    const error = {
      name: "PrismaClientKnownRequestError",
      code: "P2002",
      message: "mobile=09121234567 token=private-secret",
      stack: "sensitive stack",
    };

    const metadata = safeAdminErrorMetadata(error);

    expect(metadata).toEqual({
      errorName: "PrismaClientKnownRequestError",
      prismaCode: "P2002",
    });
    expect(JSON.stringify(metadata)).not.toContain("09121234567");
    expect(JSON.stringify(metadata)).not.toContain("private-secret");
  });

  it("logs correlation, resource and stage without raw exception content", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      logSafeAdminError({
        event: "brand.patch.failed",
        requestId: "cf-ray-test",
        resourceId: "brand-test",
        stage: "brand.aliases",
        error: {
          name: "PrismaClientKnownRequestError",
          code: "P2002",
          message: "seller@example.com 09121234567",
        },
      });

      const line = spy.mock.calls[0].join(" ");
      expect(line).toContain("cf-ray-test");
      expect(line).toContain("brand-test");
      expect(line).toContain("brand.aliases");
      expect(line).toContain("P2002");
      expect(line).not.toContain("seller@example.com");
      expect(line).not.toContain("09121234567");
    } finally {
      spy.mockRestore();
    }
  });
});
