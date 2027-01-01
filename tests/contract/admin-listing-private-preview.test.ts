import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const adminClient = read("src/app/admin/listings/AdminListingsClient.tsx");
const adminPreview = read("src/app/admin/listings/[id]/preview/page.tsx");
const editForm = read("src/app/admin/listings/[id]/edit/ListingEditForm.tsx");
const publicListing = read("src/app/listings/[slug]/page.tsx");

describe("admin preview for unpublished listings", () => {
  it("routes published listings to the public page and all other statuses to the admin preview", () => {
    expect(adminClient).toContain('l.status === "PUBLISHED" ? `/listings/${l.slug}` : `/admin/listings/${l.id}/preview`');
    expect(adminClient).toContain('title={l.status === "PUBLISHED" ? "مشاهده در سایت" : "پیش‌نمایش خصوصی آگهی (مدیر)"}');
    expect(editForm).toContain('href={status === "PUBLISHED" ? `/listings/${initial.slug}` : isAdmin ? `/admin/listings/${initial.id}/preview` : `/dashboard/listings/${initial.id}/preview`}');
    expect(editForm).toContain('{status === "PUBLISHED" ? "مشاهده در سایت" : "پیش‌نمایش آگهی"}');
  });

  it("requires an active admin with listing.read permission before loading a preview", () => {
    expect(adminPreview).toContain("getCurrentUserWithAdminAccess");
    expect(adminPreview).toContain('if (!access.isAdmin || !access.permissions.includes("listing.read")) notFound();');
    expect(adminPreview).toContain("where: { id }");
  });

  it("keeps unpublished listings unavailable from the public listing route", () => {
    expect(publicListing).toContain('listing.status !== "PUBLISHED"');
    expect(adminPreview).toContain("بازکردن آن وضعیت انتشار آگهی را تغییر نمی‌دهد");
  });
});
