import { describe, expect, it } from "vitest";
import { getAppPreviewExportPlan } from "@/lib/backup/app-preview-export-manifest";

describe("App Preview migration-stage export plans", () => {
  it("uses the pre-B2-grants schema for reconciliation and migration 4", () => {
    const reconcile = getAppPreviewExportPlan(
      "20261207130000_sell7_dynamic_attributes_listing_link",
      "RECONCILE_ALREADY_PRESENT",
    );
    const applyFour = getAppPreviewExportPlan(
      "20261210193000_sell7_b2_upload_grants",
      "APPLY_ONE_PENDING",
    );
    for (const plan of [reconcile, applyFour]) {
      expect(plan.planId).toBe("pre-sell7-b2-grants-v1");
      expect(plan.manifest.SellIn7DaysApplication.fields).not.toContain("mediaAssetIds");
      expect(plan.manifest).not.toHaveProperty("HomepageLayoutSettings");
      expect(plan.manifest).not.toHaveProperty("AuctionInvite");
      expect(plan.manifest.Auction.fields).not.toContain("visibility");
    }
  });

  it("includes only migrations already structurally present before migrations 5 and 6", () => {
    const applyFive = getAppPreviewExportPlan(
      "20261212120000_add_homepage_layout_settings",
      "APPLY_ONE_PENDING",
    );
    expect(applyFive.planId).toBe("post-sell7-b2-grants-v1");
    expect(applyFive.manifest.SellIn7DaysApplication.fields).toContain("mediaAssetIds");
    expect(applyFive.manifest).not.toHaveProperty("HomepageLayoutSettings");
    expect(applyFive.manifest).not.toHaveProperty("AuctionInvite");

    const applySix = getAppPreviewExportPlan(
      "20261212130000_add_private_auction_invitations",
      "APPLY_ONE_PENDING",
    );
    expect(applySix.planId).toBe("post-homepage-layout-v1");
    expect(applySix.manifest).toHaveProperty("HomepageLayoutSettings");
    expect(applySix.manifest).not.toHaveProperty("AuctionInvite");
    expect(applySix.manifest.Auction.fields).not.toContain("visibility");

    const applySms = getAppPreviewExportPlan(
      "20270101190000_sms_abuse_controls",
      "APPLY_ONE_PENDING",
    );
    expect(applySms.planId).toBe("pre-sms-abuse-controls-v1");
    expect(applySms.manifest).toHaveProperty("AuctionInvite");
    expect(applySms.manifest).toHaveProperty("HomepageLayoutSettings");
    expect(applySms.manifest).not.toHaveProperty("SmsAbuseCounter");
  });

  it("rejects operation/migration mismatches", () => {
    expect(() => getAppPreviewExportPlan(
      "20261210193000_sell7_b2_upload_grants",
      "RECONCILE_ALREADY_PRESENT",
    )).toThrow();
  });
});
