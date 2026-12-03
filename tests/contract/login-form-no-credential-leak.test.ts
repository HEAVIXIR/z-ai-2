import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

/**
 * Regression test: the login form must never leak credentials to the URL.
 *
 * Without `method="post"` on the <form> tag, a browser that fails to load
 * or execute JavaScript falls back to the default GET method, placing the
 * username and password in the URL query string. This is a security
 * vulnerability — credentials must always be sent via POST body.
 *
 * Additionally, the login API must handle form-encoded POST (the no-JS
 * fallback) by parsing formData and responding with a redirect, not
 * crashing on `req.json()`.
 */
describe("login form never leaks credentials to URL (no-JS safe)", () => {
  const form = read("src/app/login/LoginForm.tsx");
  const route = read("src/app/api/auth/login/route.ts");

  it("form tag has method=\"post\"", () => {
    // The form must declare method="post" so that even without JavaScript,
    // the browser sends the credentials in the POST body, not the URL.
    expect(form).toContain('method="post"');
  });

  it("form tag has action pointing to the login API", () => {
    // The form must have an action so that without JS, it posts to the
    // correct endpoint (not the current page URL).
    expect(form).toContain('action="/api/auth/login"');
  });

  it("password field has type=\"password\"", () => {
    // The password input must be type="password" so the browser never
    // displays it in plain text.
    expect(form).toContain('type="password"');
  });

  it("form does NOT use method=\"get\" or default method", () => {
    // The form must not use GET, and must not omit method entirely
    // (browser defaults to GET).
    expect(form).not.toContain('method="get"');
    // Verify method is explicitly set — the form tag must contain method=
    expect(form).toMatch(/<form[^>]*method=/);
  });

  it("login API handles form-encoded POST (no-JS fallback)", () => {
    // The API must detect form-encoded content type and parse formData
    // instead of calling req.json() which fails on form-encoded data.
    expect(route).toContain("application/x-www-form-urlencoded");
    expect(route).toContain("req.formData()");
    expect(route).toContain("formData.get(\"identifier\")");
    expect(route).toContain("formData.get(\"password\")");
  });

  it("login API redirects form-encoded requests (not JSON)", () => {
    // For form-encoded requests (no-JS), the API must respond with a
    // redirect (303), not JSON — the browser can't parse JSON without JS.
    expect(route).toContain("isFormRequest");
    expect(route).toContain("NextResponse.redirect");
    expect(route).toContain("303");
  });

  it("login API still handles JSON requests (JS flow)", () => {
    // The existing JSON flow must still work — JS-enabled browsers send
    // JSON and expect a JSON response.
    expect(route).toContain("req.json()");
    expect(route).toContain('NextResponse.json({\n      ok: true');
  });

  it("CSRF check is preserved for both flows", () => {
    // CSRF must not be weakened — both JSON and form-encoded requests
    // must pass through checkCsrf.
    expect(route).toContain("checkCsrf(req)");
    // Form-encoded CSRF failure redirects to login with error
    expect(route).toContain('"/login?error=1"');
  });
});
