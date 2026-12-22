import { describe, expect, it } from "vitest";
import { classifyMediaReadError } from "@/lib/media-read-diagnostics";

describe("privacy-safe media read diagnostics", () => {
  it("classifies missing or out-of-scope B2 configuration without exposing values", () => {
    expect(classifyMediaReadError(new Error("B2 media storage is not configured."))).toBe("B2_CONFIG_MISSING");
    expect(classifyMediaReadError(new Error("B2 media storage configuration is outside the approved scope."))).toBe("B2_CONFIG_SCOPE_MISMATCH");
  });

  it("retains only the HTTP status and bounded provider error code", () => {
    expect(classifyMediaReadError(new Error("B2 object operation failed (HTTP 403; code AccessDenied)."))).toBe("B2_HTTP_403_AccessDenied");
    expect(classifyMediaReadError(new Error("B2 object operation failed (HTTP 403; code AccessDenied; key secret)."))).toBe("UNCLASSIFIED_ERROR");
  });

  it("classifies Prisma codes but never returns arbitrary raw error messages", () => {
    const databaseError = Object.assign(new Error("query failed for private asset"), { code: "P2025" });
    expect(classifyMediaReadError(databaseError)).toBe("DATABASE_P2025");
    expect(classifyMediaReadError(new Error("private B2 key: DO_NOT_LOG_THIS"))).toBe("UNCLASSIFIED_ERROR");
    expect(classifyMediaReadError("raw secret string")).toBe("UNKNOWN_ERROR");
  });
});
