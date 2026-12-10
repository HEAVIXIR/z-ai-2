import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..", "..");
const source = fs.readFileSync(
  path.join(ROOT, "src/lib/admin/dashboard-snapshot.ts"),
  "utf8",
);
const page = fs.readFileSync(
  path.join(ROOT, "src/app/admin/dashboard/page.tsx"),
  "utf8",
);
const quickAccess = fs.readFileSync(
  path.join(ROOT, "src/components/admin/AdminQuickAccess.tsx"),
  "utf8",
);

describe("Admin dashboard Worker CPU contract", () => {
  it("wires the dashboard route to the bounded snapshot without direct Prisma access", () => {
    expect(page).toContain("getAdminDashboardSnapshot()");
    expect(page).toContain("@/lib/admin/dashboard-snapshot");
    expect(page).not.toMatch(/from ["']@\/lib\/db["']/);
  });

  it("uses one bounded PostgreSQL snapshot instead of Prisma query fan-out", () => {
    expect((source.match(/db\.\$queryRaw/g) ?? []).length).toBe(1);
    expect(source).not.toMatch(
      /db\.(?:listing|brand|category|buyRequest|rFQ|listingOffer|featureFlag|aIGatewayLog)\.(?:count|aggregate|findMany)\s*\(/,
    );
    for (const table of ['"Listing"', '"Brand"', '"Category"', '"BuyRequest"']) {
      expect(source).toContain(table);
    }
    for (const unusedTable of ['"RFQ"', '"ListingOffer"', '"FeatureFlag"', '"AIGatewayLog"', '"ListingImage"']) {
      expect(source).not.toContain(unusedTable);
    }
  });

  it("bounds every recent-activity collection at the SQL layer", () => {
    expect(source).toContain('LIMIT 6');
    expect(source.match(/LIMIT 5/g)?.length).toBe(1);
  });

  it("passes serializable icon keys across the Server-to-Client boundary", () => {
    expect(page).not.toMatch(/icon:\\s*[A-Z][A-Za-z0-9_]*/);
    expect(page).toContain('icon: "bookMarked"');
    expect(quickAccess).toContain("QUICK_LINK_ICONS");
    expect(quickAccess).toContain("QUICK_LINK_ICONS[item.icon]");
  });

  it("preserves the existing dashboard data contract", () => {
    for (const key of [
      "totalListings",
      "publishedListings",
      "featuredListings",
      "totalBrands",
      "totalCategories",
      "totalViews",
      "recentListings",
      "recentRequests",
    ]) {
      expect(source).toContain(key);
    }
  });
});
