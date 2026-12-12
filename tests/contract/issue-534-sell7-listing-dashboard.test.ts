import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("Issue #534 campaign and admin dashboard contract", () => {
  it("places Deals first and keeps Sell in 7 Days in permission-filtered transaction navigation", () => {
    const quickAccess = read("src/components/admin/AdminQuickAccess.tsx");
    const navigation = read("src/lib/admin/navigation-defaults.ts");
    expect(quickAccess).toContain('const dealItem = transactionItems.find((item) => item.href === "/admin/resources/deals")');
    expect(quickAccess).toContain("href={dealItem.href}");
    expect(quickAccess).toContain(">معاملات</span>");
    expect(quickAccess.indexOf("{dealItem &&")).toBeLessThan(
      quickAccess.indexOf("{sell7Item &&"),
    );
    expect(navigation).toContain("href: '/admin/resources/deals', permissionKey: 'deal.read'");
    expect(quickAccess).toContain('aria-label="دسترسی سریع"');
    expect(quickAccess).toContain('"/admin/sell-in-7-days": Activity');
    expect(quickAccess).toContain('const sell7Item = transactionItems.find((item) => item.href === "/admin/sell-in-7-days")');
    expect(quickAccess).toContain("href={sell7Item.href}");
    expect(quickAccess).toContain("{otherTransactionItems.map");
    expect(quickAccess.indexOf('href="/admin/resources/deals"')).toBeLessThan(
      quickAccess.indexOf("{sell7Item &&"),
    );
    expect(navigation).toContain("key: 'transactions'");
    expect(navigation).toContain("{ titleFa: 'فروش در ۷ روز', href: '/admin/sell-in-7-days', permissionKey: 'listing.read' }");
  });

  it("requires three private B2 images and links the campaign to one canonical Listing", () => {
    const conversion = read("src/lib/sell7-listing-conversion.ts");
    const adminRoute = read("src/app/api/admin/sell-in-7-days/route.ts");
    expect(conversion).toContain("assetIds.length < 3");
    expect(conversion).toContain('asset.entityType === "SellIn7DaysUploadGrant"');
    expect(conversion).toContain("asset.uploadedBy === grant.id");
    expect(conversion).toContain('attachAsset(assetIds[index], "Listing", listing.id');
    expect(conversion).toContain('status: "PENDING_REVIEW"');
    expect(conversion).toContain("listingAttributeValue.createMany");
    expect(adminRoute).toContain("createOrResumeSell7Listing");
    expect(adminRoute).toContain("data.listingId = conversion.listingId");
  });

  it("keeps the canonical campaign/listing link retryable after partial B2 attachment", () => {
    const conversion = read("src/lib/sell7-listing-conversion.ts");
    expect(conversion).toContain("alreadyAttachedToListing");
    expect(conversion).toContain("skipDuplicates: true");
  });
});
