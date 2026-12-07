import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const source = readFileSync(
  path.join(process.cwd(), "src/app/api/admin/listings/[id]/route.ts"),
  "utf8",
);
const adminListingsSource = readFileSync(
  path.join(process.cwd(), "src/app/admin/listings/AdminListingsClient.tsx"),
  "utf8",
);

const getHandler = source.slice(
  source.indexOf("export async function GET"),
  source.indexOf("export async function PATCH"),
);
const patchHandler = source.slice(
  source.indexOf("export async function PATCH"),
  source.indexOf("export async function DELETE"),
);

describe("admin listing publication/cache invariants", () => {
  it("does not invalidate homepage caches during a read-only GET", () => {
    expect(getHandler).not.toContain("revalidateTag");
  });

  it("sets publishedAt when a listing becomes or remains PUBLISHED without a timestamp", () => {
    expect(patchHandler).toContain("const nextStatus = data.status ?? existing.status");
    expect(patchHandler).toContain('const nextPublishedAt = "publishedAt" in data ? data.publishedAt : existing.publishedAt');
    expect(patchHandler).toContain('if (nextStatus === "PUBLISHED" && !nextPublishedAt)');
    expect(patchHandler).toContain("data.publishedAt = new Date()");
  });

  it("requires confirmation before a one-click publish from the admin list", () => {
    expect(adminListingsSource).toContain('nextStatus === "PUBLISHED"');
    expect(adminListingsSource).toContain('!confirm("با انتشار این آگهی، برای کاربران قابل مشاهده می‌شود. ادامه می‌دهید؟")');
    expect(adminListingsSource).toContain('action(l.id, "", { status: nextStatus })');
  });

  it("records before/after moderation state without storing user-entered values", () => {
    expect(patchHandler).toContain("before: beforeModerationState");
    expect(patchHandler).toContain("after: {");
    expect(patchHandler).toContain("updatedFields: Object.keys(data || {})");
    expect(patchHandler).toContain('["status", "publishedAt", "verified", "featured", "showInLatest"]');
  });

  it("continues invalidating homepage listing caches after admin mutations", () => {
    expect(patchHandler).toContain("revalidateTag(HOMEPAGE_CACHE_TAGS.listings, 'default')");
    const deleteHandler = source.slice(source.indexOf("export async function DELETE"));
    expect(deleteHandler).toContain("revalidateTag(HOMEPAGE_CACHE_TAGS.listings, 'default')");
  });
});
