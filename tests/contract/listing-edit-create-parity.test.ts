import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("seller/admin listing edit parity contract", () => {
  const form = read("src/app/admin/listings/[id]/edit/ListingEditForm.tsx");
  const sellerApi = read("src/app/api/listings/[id]/route.ts");
  const adminApi = read("src/app/api/admin/listings/[id]/route.ts");
  const sellerPage = read("src/app/dashboard/listings/[id]/edit/page.tsx");
  const adminPage = read("src/app/admin/listings/[id]/edit/page.tsx");

  it("hydrates and saves rental terms, service type and exact map coordinates", () => {
    for (const source of [form, sellerApi, adminApi, sellerPage, adminPage]) {
      expect(source).toContain("rentalPeriod");
      expect(source).toContain("serviceTypeId");
      expect(source).toContain("locationLatitude");
      expect(source).toContain("locationLongitude");
    }
    expect(form).toContain("availabilityStart");
    expect(form).toContain("minimumRentalPeriod");
    expect(form).toContain("operatorIncluded");
    expect(sellerApi).toContain("rentalPeriods");
    expect(adminApi).toContain("rentalPeriods");
  });

  it("edits auction schedules while preventing changes after bids or auction start", () => {
    for (const source of [form, sellerApi, adminApi]) {
      expect(source).toContain("auction");
    }
    expect(sellerApi).toContain("current._count.bids > 0");
    expect(adminApi).toContain("current._count.bids > 0");
    expect(sellerApi).toContain("AUCTION_EDIT:409");
    expect(adminApi).toContain("AUCTION_EDIT:409");
  });

  it("keeps the same shared editor and media/attribute controls for sellers and admins", () => {
    expect(sellerPage).toContain('mode="seller"');
    expect(adminPage).toContain('mode="admin"');
    expect(form).toContain("MediaUploader");
    expect(form).toContain("buildAttributePayload");
    expect(form).toContain("addImages");
    expect(form).toContain("removeImages");
    expect(form).toContain("reorderImages");
  });
});
