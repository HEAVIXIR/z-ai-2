import { beforeEach, describe, expect, it, vi } from "vitest";

let currentUser: { id: string } | null = null;
let permissionDenied = false;
let csrfAllowed = true;

vi.mock("@/lib/auth", () => ({
  getCurrentUser: async () => currentUser,
}));
vi.mock("@/lib/authorization", () => ({
  requirePermission: async () => {
    if (permissionDenied) throw new Error("Forbidden");
  },
}));
vi.mock("@/lib/csrf", () => ({
  checkCsrf: () => csrfAllowed,
}));

const { POST } = await import("@/app/api/payments/[id]/verify/route");

function request(): Request {
  return new Request("https://heavix.test/api/payments/payment-1/verify", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://heavix.test",
    },
    body: JSON.stringify({ status: "PAID", reason: "receipt reviewed" }),
  });
}

describe("legacy status-only payment verification endpoint", () => {
  beforeEach(() => {
    currentUser = null;
    permissionDenied = false;
    csrfAllowed = true;
  });

  it("requires authentication", async () => {
    const response = await POST(request());
    expect(response.status).toBe(401);
  });

  it("requires payment.manage permission", async () => {
    currentUser = { id: "buyer-1" };
    permissionDenied = true;
    const response = await POST(request());
    expect(response.status).toBe(403);
  });

  it("checks CSRF before returning the retired endpoint response", async () => {
    currentUser = { id: "admin-1" };
    csrfAllowed = false;
    const response = await POST(request());
    expect(response.status).toBe(403);
  });

  it("fails closed with 410 and directs callers to the evidence-review workflow", async () => {
    currentUser = { id: "admin-1" };
    const response = await POST(request());
    const body = await response.json();
    expect(response.status).toBe(410);
    expect(body.code).toBe("MANUAL_PAYMENT_REVIEW_REQUIRED");
    expect(body.error).toContain("private receipt");
  });
});
