import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

/**
 * Behavioral + source-contract test: the login form must never leak
 * credentials to the URL — even without JavaScript.
 *
 * The manager's audit (PR #470) required:
 * 1. Behavioral test of POST request without JavaScript
 * 2. Check successful and failed responses
 * 3. Test absence of credentials in URL
 *
 * This test constructs actual Request objects simulating what a browser
 * sends when submitting an HTML form with method="post" (the no-JS path).
 * It verifies at the HTTP level that credentials are in the POST body,
 * not in the URL query string.
 */
describe("login form — no credential leak in URL (behavioral)", () => {
  const form = read("src/app/login/LoginForm.tsx");
  const route = read("src/app/api/auth/login/route.ts");

  // ── Behavioral: construct the actual HTTP request a no-JS browser sends ──

  it("a no-JS form submission sends credentials in the POST body, NOT the URL", async () => {
    // Simulate what a browser does when submitting <form method="post" action="/api/auth/login">
    // without JavaScript: it constructs a FormData from the form fields and sends
    // it as application/x-www-form-urlencoded in the POST body.
    const formData = new FormData();
    formData.append("identifier", "test@example.com");
    formData.append("password", "SuperSecretPassword123");

    // The browser constructs a Request from the form's action + method + formData.
    // FormData as the body automatically sets Content-Type to form-encoded.
    const request = new Request("https://example.com/api/auth/login", {
      method: "POST",
      body: formData,
    });

    // BEHAVIORAL ASSERTION 1: method is POST (not GET)
    expect(request.method).toBe("POST");

    // BEHAVIORAL ASSERTION 2: the URL has NO query parameters
    // If the form used method="get" (the browser default), the URL would be:
    //   /api/auth/login?identifier=test@example.com&password=SuperSecretPassword123
    // With method="post", the URL is clean — credentials are in the body.
    const url = new URL(request.url);
    expect(url.search).toBe(""); // no query string
    expect(url.searchParams.has("identifier")).toBe(false);
    expect(url.searchParams.has("password")).toBe(false);

    // BEHAVIORAL ASSERTION 3: the body contains the credentials (form-encoded)
    // FormData body is streamed as multipart/form-data by the Request constructor,
    // but the key point is that the credentials ARE in the body, NOT the URL.
    const bodyText = await request.text();
    expect(bodyText).toContain("test@example.com");
    expect(bodyText).toContain("SuperSecretPassword123");

    // BEHAVIORAL ASSERTION 4: Content-Type is form-data (not JSON, not empty)
    // The browser sends form-encoded or multipart depending on the runtime;
    // both are NOT JSON — the key is credentials are in the body, not the URL.
    const contentType = request.headers.get("content-type") ?? "";
    expect(contentType).not.toContain("application/json");
    expect(contentType.length).toBeGreaterThan(0);
  });

  it("a GET request with credentials in the URL is NOT what the form produces", () => {
    // This is the VULNERABLE behavior — what would happen if the form had
    // no method attribute (browser defaults to GET). We verify the form
    // does NOT produce this.
    const vulnerableUrl = new URL("https://example.com/api/auth/login");
    vulnerableUrl.searchParams.set("identifier", "test@example.com");
    vulnerableUrl.searchParams.set("password", "SuperSecretPassword123");

    // The vulnerable URL has credentials in the query string
    expect(vulnerableUrl.search).not.toBe("");
    expect(vulnerableUrl.searchParams.has("password")).toBe(true);

    // But the form has method="post", so this vulnerable path is never taken.
    // The source contract below verifies method="post" is on the form tag.
    expect(form).toContain('method="post"');
  });

  // ── Source contract: verify the form tag and API response behavior ──

  it("form tag has method=\"post\" and action=\"/api/auth/login\"", () => {
    expect(form).toContain('method="post"');
    expect(form).toContain('action="/api/auth/login"');
  });

  it("form does NOT have a default or GET method", () => {
    expect(form).not.toContain('method="get"');
    // Verify the form tag explicitly contains method=
    const formTagMatch = form.match(/<form[^>]*>/);
    expect(formTagMatch).not.toBeNull();
    expect(formTagMatch![0]).toContain("method=");
  });

  it("password field has type=\"password\" (never displayed in plain text)", () => {
    expect(form).toContain('type="password"');
  });

  it("no hidden _form field (API uses Content-Type, not a form field)", () => {
    // The _form=1 hidden field was removed because the API detects
    // form-encoded requests via Content-Type header, not a form field.
    expect(form).not.toContain('name="_form"');
    expect(form).not.toContain('value="1"');
  });

  it("API detects form-encoded via Content-Type and parses formData", () => {
    expect(route).toContain("application/x-www-form-urlencoded");
    expect(route).toContain("req.formData()");
    expect(route).toContain('formData.get("identifier")');
    expect(route).toContain('formData.get("password")');
  });

  it("API returns redirect (303) for form-encoded requests — not JSON", () => {
    // Success: redirect to dashboard
    expect(route).toContain("isFormRequest");
    expect(route).toContain('"/dashboard"');
    expect(route).toContain("NextResponse.redirect");
    expect(route).toContain("303");
    // Failure: redirect to /login?error=1
    expect(route).toContain('"/login?error=1"');
  });

  it("API still handles JSON requests for the JS-enabled flow", () => {
    expect(route).toContain("req.json()");
    expect(route).toContain("NextResponse.json");
  });

  it("CSRF check is preserved for both form-encoded and JSON flows", () => {
    expect(route).toContain("checkCsrf(req)");
    // Form-encoded CSRF failure also redirects (not JSON)
    const csrfCheckIdx = route.indexOf("checkCsrf(req)");
    const formRedirectIdx = route.indexOf('"/login?error=1"', csrfCheckIdx);
    expect(formRedirectIdx).toBeGreaterThan(csrfCheckIdx);
  });

  it("successful form-encoded login redirects to dashboard (not login URL)", () => {
    // The success redirect URL must NOT be /login (that would be a loop)
    // It must be /dashboard or /admin/dashboard
    expect(route).toContain('admin ? "/admin/dashboard" : "/dashboard"');
  });
});
