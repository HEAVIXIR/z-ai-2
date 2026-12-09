import { describe, expect, it } from "vitest";
import { isListingQuotaSchemaUnavailable } from "@/lib/listing-quota-schema";

describe("listing quota schema readiness", () => {
  it("recognizes the missing quota ledger table", () => {
    expect(isListingQuotaSchemaUnavailable({
      code: "P2021",
      message: "The table `public.ListingQuotaUsage` does not exist",
    })).toBe(true);
  });

  it("recognizes missing monthly quota and featured expiry columns", () => {
    expect(isListingQuotaSchemaUnavailable({
      code: "P2022",
      message: "The column `SubscriptionPlan.monthlyOrdinaryListings` does not exist",
    })).toBe(true);
    expect(isListingQuotaSchemaUnavailable({
      code: "42703",
      message: "column Listing.featuredUntil does not exist",
    })).toBe(true);
  });

  it("does not misclassify unrelated database failures", () => {
    expect(isListingQuotaSchemaUnavailable({ code: "P2021", message: "The table User does not exist" })).toBe(false);
    expect(isListingQuotaSchemaUnavailable({ code: "P2025", message: "Record not found" })).toBe(false);
    expect(isListingQuotaSchemaUnavailable(new Error("network timeout"))).toBe(false);
  });
});
