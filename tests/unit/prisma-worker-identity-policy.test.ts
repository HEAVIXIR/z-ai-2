import { describe, expect, it } from "vitest";
import {
  getDatabaseIdentityErrorCode,
  isRetryableDatabaseIdentityError,
} from "@/lib/prisma-worker-identity-policy";

describe("Prisma Worker identity connection retry policy", () => {
  it("recognizes transient PostgreSQL protocol and connection failures", () => {
    for (const code of ["08P01", "08000", "08001", "08003", "08004", "08006", "08007", "57P01", "57P02", "57P03"]) {
      expect(isRetryableDatabaseIdentityError({ code })).toBe(true);
    }
  });

  it("does not retry authorization, schema, or ordinary query failures", () => {
    for (const code of ["P2025", "42501", "42P01", "23505", "40001"]) {
      expect(isRetryableDatabaseIdentityError({ code })).toBe(false);
    }
    expect(isRetryableDatabaseIdentityError(new Error("network unavailable"))).toBe(false);
  });

  it("reads a SQLSTATE from a bounded nested cause", () => {
    const error = { cause: { cause: { code: "08P01" } } };
    expect(getDatabaseIdentityErrorCode(error)).toBe("08P01");
    expect(isRetryableDatabaseIdentityError(error)).toBe(true);
  });

  it("rejects malformed codes and safely handles cyclic causes", () => {
    const cyclic: { code?: string; cause?: unknown } = { code: "not a SQLSTATE" };
    cyclic.cause = cyclic;
    expect(getDatabaseIdentityErrorCode(cyclic)).toBeUndefined();
    expect(isRetryableDatabaseIdentityError(cyclic)).toBe(false);
  });
});
