import { describe, expect, it, vi } from "vitest";
import {
  getDatabaseIdentityErrorCode,
  isRetryableDatabaseIdentityError,
  withSingleDatabaseIdentityRetry,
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

  it("prefers a retryable PostgreSQL cause over a Prisma wrapper code", () => {
    const error = { code: "P2010", cause: { code: "08P01" } };
    expect(getDatabaseIdentityErrorCode(error)).toBe("08P01");
    expect(isRetryableDatabaseIdentityError(error)).toBe(true);
  });

  it("reads PostgreSQL SQLSTATE from Prisma meta.code", () => {
    const error = { code: "P2010", meta: { code: "08P01", message: "server conn crashed?" } };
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

describe("single transient identity retry", () => {
  it("retries a protocol failure once and returns the verified query result", async () => {
    let calls = 0;
    const onRetry = vi.fn();
    const result = await withSingleDatabaseIdentityRetry(async () => {
      calls += 1;
      if (calls === 1) throw { code: "08P01" };
      return [{ system_identifier: "expected", database_oid: "123" }];
    }, onRetry);
    expect(result).toEqual([{ system_identifier: "expected", database_oid: "123" }]);
    expect(calls).toBe(2);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("does not retry a non-transient failure", async () => {
    let calls = 0;
    await expect(withSingleDatabaseIdentityRetry(async () => {
      calls += 1;
      throw { code: "42501" };
    })).rejects.toMatchObject({ code: "42501" });
    expect(calls).toBe(1);
  });

  it("fails closed after the one permitted retry also fails", async () => {
    let calls = 0;
    await expect(withSingleDatabaseIdentityRetry(async () => {
      calls += 1;
      throw { code: "08P01" };
    })).rejects.toMatchObject({ code: "08P01" });
    expect(calls).toBe(2);
  });
});
