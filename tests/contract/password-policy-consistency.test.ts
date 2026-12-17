import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), "utf8");

describe("password policy consistency with PBKDF2 storage", () => {
  it("keeps public registration at 8–128 characters and documents PBKDF2", () => {
    const source = read("src/app/api/auth/register/route.ts");
    expect(source).toContain("password.length < 8 || password.length > 128");
    expect(source).toContain("PBKDF2-SHA256");
    expect(source).not.toContain("bcrypt-hash the password");
  });

  it("keeps self-service password change and reset at 8–128 characters", () => {
    const change = read("src/app/api/account/password/route.ts");
    const reset = read("src/app/api/auth/reset-password/route.ts");
    expect(change).toContain("newPassword.length < 8 || newPassword.length > 128");
    expect(reset).toContain("password.length < 8 || password.length > 128");
  });

  it("enforces 8–128 characters for admin create/reset and preserves password whitespace", () => {
    const create = read("src/app/api/admin/users/route.ts");
    const update = read("src/app/api/admin/users/[id]/route.ts");
    expect(create).toContain("password.length < 8");
    expect(create).toContain("password.length > 128");
    expect(create).not.toContain('String(body.password ?? "").trim()');
    expect(update).toContain("body.password.length < 8 || body.password.length > 128");
    expect(update).toContain("hashPassword(body.password)");
  });
});
