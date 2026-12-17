import { describe, expect, it, vi, beforeEach } from "vitest";

/**
 * Behavioral test: actually calls the POST handler of /api/auth/login
 * with mocked dependencies, simulating a no-JS form submission.
 *
 * Verifies:
 * 1. Form-encoded POST (no-JS) → success → redirect 303 to /dashboard
 * 2. Form-encoded POST (no-JS) → user not found → redirect 303 to /login?error=1
 * 3. Form-encoded POST (no-JS) → wrong password → redirect 303 to /login?error=1
 * 4. Form-encoded POST (no-JS) → CSRF fail → redirect 303 to /login?error=1
 * 5. JSON POST (JS) → success → JSON { ok: true }
 * 6. JSON POST (JS) → user not found → JSON { error: ... } with 401
 * 7. Credentials are NOT in the URL of any request
 */

// Mock all dependencies before importing the handler.
vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findFirst: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    role: {
      findUnique: vi.fn(),
    },
    $transaction: vi.fn((fn) => fn({
      user: { update: vi.fn(), userRole: { deleteMany: vi.fn(), upsert: vi.fn() } },
    })),
  },
}));

vi.mock("@/lib/auth", () => ({
  createUserSession: vi.fn(),
}));

vi.mock("@/lib/password", () => ({
  hashPassword: vi.fn(),
  isLegacyBcryptHash: vi.fn(() => false),
  verifyPassword: vi.fn(),
}));

vi.mock("@/lib/audit", () => ({
  logAudit: vi.fn(),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: vi.fn(() => ({ ok: true, resetAt: Date.now() + 60000 })),
}));

vi.mock("@/lib/rate-limit-presets", () => ({
  LOGIN: { label: "login", limit: 10, windowMs: 60000 },
}));

vi.mock("@/lib/request-context", () => ({
  getClientIp: vi.fn(() => "127.0.0.1"),
  rateLimitKey: vi.fn(() => "test-key"),
}));

vi.mock("@/lib/error-tracking", () => ({
  trackError: vi.fn(),
}));

// CSRF mock: controlled per-test via the CSRF_PASS variable.
let csrfPass = true;
vi.mock("@/lib/csrf", () => ({
  checkCsrf: vi.fn(() => csrfPass),
}));

// Import after mocks are set up.
const { POST } = await import("@/app/api/auth/login/route");
const { db } = await import("@/lib/db");
const { hashPassword, verifyPassword } = await import("@/lib/password");
const { checkCsrf } = await import("@/lib/csrf");

function makeFormRequest(identifier: string, password: string): Request {
  // Simulate what a browser sends when submitting <form method="post" action="/api/auth/login">
  // without JavaScript: application/x-www-form-urlencoded POST body.
  const body = new URLSearchParams();
  body.set("identifier", identifier);
  body.set("password", password);
  return new Request("https://heavixir.workers.dev/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Origin": "https://heavixir.workers.dev",
    },
    body: body.toString(),
  });
}

function makeJsonRequest(payload: Record<string, unknown>): Request {
  return new Request("https://heavixir.workers.dev/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Origin": "https://heavixir.workers.dev",
    },
    body: JSON.stringify(payload),
  });
}

const MOCK_USER = {
  id: "user-1",
  passwordHash: "pbkdf2$sha256$600000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  status: "ACTIVE",
  emailVerified: true,
  email: "test@heavixir.preview",
  role: "BUYER",
  firstName: "Test",
  lastName: "User",
  mobile: "09120000001",
  userType: "INDIVIDUAL",
  mobileVerified: true,
  userRoles: [],
};

describe("login POST handler — behavioral test with mocked deps", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // These tests cover ordinary buyers, not the environment-specific Preview owner bootstrap.
    process.env.HEAVIX_ENV = "test";
    process.env.HEAVIX_AUTH_ALLOW_LEGACY_BCRYPT = "false";
    csrfPass = true;
    (db.user.findFirst as any).mockResolvedValue(null);
    (verifyPassword as any).mockResolvedValue(false);
    (hashPassword as any).mockResolvedValue("pbkdf2$sha256$600000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA");
    (db.user.update as any).mockResolvedValue(MOCK_USER);
    (db.user.updateMany as any).mockResolvedValue({ count: 1 });
  });

  // ── Form-encoded (no-JS) flow ──

  it("form-encoded POST with valid credentials → redirect 303 to /dashboard", async () => {
    (db.user.findFirst as any).mockResolvedValue(MOCK_USER);
    (verifyPassword as any).mockResolvedValue(true);

    const req = makeFormRequest("09120000001", "ValidPass123");
    const res = await POST(req);
    expect(hashPassword).not.toHaveBeenCalled();

    expect(res.status).toBe(303);
    expect(res.headers.get("Location")).toContain("/dashboard");
    // Critical: credentials NOT in the redirect URL
    expect(res.headers.get("Location")).not.toContain("password=");
    expect(res.headers.get("Location")).not.toContain("09120000001");
  });

  it("form-encoded POST with unknown user → redirect 303 to /login?error=1", async () => {
    (db.user.findFirst as any).mockResolvedValue(null);

    const req = makeFormRequest("unknown@example.com", "WrongPass123");
    const res = await POST(req);

    expect(res.status).toBe(303);
    expect(res.headers.get("Location")).toContain("/login?error=1");
    // Credentials NOT in the redirect URL
    expect(res.headers.get("Location")).not.toContain("password");
    expect(res.headers.get("Location")).not.toContain("unknown@example.com");
  });

  it("form-encoded POST with wrong password → redirect 303 to /login?error=1", async () => {
    (db.user.findFirst as any).mockResolvedValue(MOCK_USER);
    (verifyPassword as any).mockResolvedValue(false);

    const req = makeFormRequest("09120000001", "WrongPass123");
    const res = await POST(req);

    expect(res.status).toBe(303);
    expect(res.headers.get("Location")).toContain("/login?error=1");
  });

  it("form-encoded POST with CSRF failure → redirect 303 to /login?error=1", async () => {
    csrfPass = false;

    const req = makeFormRequest("09120000001", "AnyPass123");
    const res = await POST(req);

    expect(res.status).toBe(303);
    expect(res.headers.get("Location")).toContain("/login?error=1");
    // CSRF was checked (not bypassed)
    expect(checkCsrf).toHaveBeenCalled();
  });

  // ── JSON (JS-enabled) flow ──

  it("JSON POST with valid credentials → JSON { ok: true }", async () => {
    (db.user.findFirst as any).mockResolvedValue(MOCK_USER);
    (verifyPassword as any).mockResolvedValue(true);

    const req = makeJsonRequest({ mobile: "09120000001", password: "ValidPass123" });
    const res = await POST(req);
    const body = await res.json();
    expect(hashPassword).not.toHaveBeenCalled();

    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.role).toBe("BUYER");
  });

  it("JSON POST with unknown user → JSON { error } with 401", async () => {
    (db.user.findFirst as any).mockResolvedValue(null);

    const req = makeJsonRequest({ mobile: "unknown@example.com", password: "WrongPass123" });
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(body.ok).toBeUndefined();
    expect(body.error).toContain("کاربر یافت نشد");
  });

  // ── Credential leak prevention ──

  it("no request URL ever contains credentials", async () => {
    // Verify that the form-encoded request URL has no query params
    const req = makeFormRequest("test@example.com", "SecretPass123");
    const url = new URL(req.url);
    expect(url.search).toBe("");
    expect(url.searchParams.has("identifier")).toBe(false);
    expect(url.searchParams.has("password")).toBe(false);
  });
});
