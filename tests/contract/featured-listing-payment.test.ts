import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  activateFeaturedListing,
  FEATURED_LISTING_DURATION_MONTHS,
  FEATURED_LISTING_PRICE_TOMAN,
} from "@/lib/featured-listing-payment";
import { addOneCalendarMonth } from "@/lib/listing-featured-expiry";

const read = (file: string) => readFileSync(file, "utf8");

const payment = {
  type: "FEATURED_LISTING",
  userId: "seller-1",
  listingId: "listing-1",
  amount: FEATURED_LISTING_PRICE_TOMAN,
  currency: "IRT",
};

function transactionFor(listing: Record<string, unknown> | null) {
  return {
    listing: {
      findFirst: vi.fn().mockResolvedValue(listing),
      update: vi.fn().mockImplementation(async (args) => ({ id: "listing-1", ...args.data })),
    },
    listingQuotaUsage: {
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      createMany: vi.fn().mockResolvedValue({ count: 2 }),
    },
  };
}

describe("one-time featured listing payment", () => {
  it("uses the fixed 100,000 Toman price and a one-month entitlement", () => {
    expect(FEATURED_LISTING_PRICE_TOMAN).toBe(100_000n);
    expect(FEATURED_LISTING_DURATION_MONTHS).toBe(1);
  });

  it("records the paid promotion on a pending listing without starting the clock before publication", async () => {
    const now = new Date("2026-12-15T12:00:00.000Z");
    const tx = transactionFor({
      id: "listing-1",
      status: "PENDING",
      featured: false,
      featuredUntil: null,
      featuredSource: "NONE",
    });

    await activateFeaturedListing(tx, payment, now);

    expect(tx.listing.findFirst).toHaveBeenCalledWith({
      where: { id: "listing-1", sellerId: "seller-1" },
      select: { id: true, status: true, featured: true, featuredUntil: true, featuredSource: true },
    });
    expect(tx.listingQuotaUsage.deleteMany).toHaveBeenCalledWith({
      where: { sellerId: "seller-1", listingId: "listing-1", quotaType: "ORDINARY" },
    });
    expect(tx.listingQuotaUsage.createMany).toHaveBeenCalledWith({
      data: [
        { sellerId: "seller-1", listingId: "listing-1", quotaType: "FEATURED_PURCHASE", periodStart: new Date("2026-12-01T00:00:00.000Z") },
        { sellerId: "seller-1", listingId: "listing-1", quotaType: "FEATURED", periodStart: new Date("2026-12-01T00:00:00.000Z") },
      ],
    });
    expect(tx.listing.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "listing-1" },
      data: { featured: true, featuredUntil: null, featuredSource: "PURCHASE" },
    }));
  });

  it("starts one calendar month immediately for an already published listing", async () => {
    const now = new Date("2026-01-31T12:00:00.000Z");
    const tx = transactionFor({
      id: "listing-1",
      status: "PUBLISHED",
      featured: false,
      featuredUntil: null,
      featuredSource: "NONE",
    });

    await activateFeaturedListing(tx, payment, now);

    expect(tx.listing.update).toHaveBeenCalledWith(expect.objectContaining({
      data: {
        featured: true,
        featuredUntil: addOneCalendarMonth(now),
        featuredSource: "PURCHASE",
      },
    }));
  });

  it("extends an active promotion from its current expiry rather than shortening it", async () => {
    const now = new Date("2026-12-15T12:00:00.000Z");
    const currentExpiry = new Date("2027-01-31T12:00:00.000Z");
    const tx = transactionFor({
      id: "listing-1",
      status: "PUBLISHED",
      featured: true,
      featuredUntil: currentExpiry,
      featuredSource: "PURCHASE",
    });

    await activateFeaturedListing(tx, payment, now);

    expect(tx.listing.update).toHaveBeenCalledWith(expect.objectContaining({
      data: {
        featured: true,
        featuredUntil: addOneCalendarMonth(currentExpiry),
        featuredSource: "PURCHASE",
      },
    }));
  });

  it("rejects a second charge while a paid promotion is waiting for publication", async () => {
    const tx = transactionFor({
      id: "listing-1",
      status: "PENDING",
      featured: true,
      featuredUntil: null,
      featuredSource: "PURCHASE",
    });

    await expect(activateFeaturedListing(tx, payment)).rejects.toThrow("already has a paid");
    expect(tx.listing.update).not.toHaveBeenCalled();
  });

  it("rejects invalid payment snapshots and listings not owned by the payer", async () => {
    const tx = transactionFor(null);
    await expect(activateFeaturedListing(tx, { ...payment, amount: 99_999n })).rejects.toThrow("snapshot is invalid");
    await expect(activateFeaturedListing(tx, { ...payment, currency: "IRR" })).rejects.toThrow("snapshot is invalid");
    await expect(activateFeaturedListing(tx, { ...payment, type: "SUBSCRIPTION" })).rejects.toThrow("snapshot is invalid");
    await expect(activateFeaturedListing(tx, payment)).rejects.toThrow("does not belong");
  });
});

describe("featured listing payment routes", () => {
  const manualCreate = read("src/app/api/payments/manual/featured/create/route.ts");
  const gatewayCreate = read("src/app/api/payments/featured/create/route.ts");
  const manualRead = read("src/app/api/payments/manual/[id]/route.ts");
  const receipt = read("src/app/api/payments/manual/[id]/receipt/route.ts");
  const manualPage = read("src/app/account/payments/manual/[id]/page.tsx");
  const verify = read("src/app/api/payments/[id]/verify/route.ts");
  const review = read("src/app/api/admin/payments/[id]/review/route.ts");
  const callback = read("src/app/api/payments/gateway/callback/route.ts");
  const moderation = read("src/app/api/admin/listings/[id]/route.ts");
  const listingCreate = read("src/app/api/listings/route.ts");

  it("reserves the one-off over-quota payment in the listing transaction and replays its pending state", () => {
    const listingRoute = read("src/app/api/listings/route.ts");
    expect(listingRoute).toContain('req.headers.get("X-Payment-Idempotency-Key")');
    expect(listingRoute).toContain('body.featuredPaymentMethod');
    expect(listingRoute).toContain("needsFeaturedPayment");
    expect(listingRoute).toContain("currentFeaturedOverage");
    expect(listingRoute).toContain("FEATURED_LISTING_PRICE_TOMAN");
    expect(listingRoute).toContain('type: "FEATURED_LISTING"');
    expect(listingRoute).toContain("featuredPaymentPending");
    expect(listingRoute).toContain('quotaType: wantsFeatured ? "FEATURED" : "ORDINARY"');
    expect(listingRoute).toContain('status: "PENDING"');
  });

  it("keeps failed featured-payment intents discoverable on idempotent listing replay", () => {
    expect(listingCreate).toContain('type: "FEATURED_LISTING", status: { in: ["PENDING", "FAILED"] }');
    expect(listingCreate.match(/status: \{ in: \["PENDING", "FAILED"\] \}/g)?.length).toBe(2);
  });

  it("creates card-transfer payments with server-owned amount, seller ownership, and CSRF checks", () => {
    expect(manualCreate).toContain("getCurrentUser()");
    expect(manualCreate).toContain("checkCsrf(req)");
    expect(manualCreate).toContain("manualPaymentEnabled");
    expect(manualCreate).toContain('type: "FEATURED_LISTING"');
    expect(manualCreate).toContain("FEATURED_LISTING_PRICE_TOMAN");
    expect(manualCreate).toContain('currency: "IRT"');
    expect(manualCreate).toContain("manualCardNumberSnapshot");
  });

  it("creates Zarinpal payments with the same fixed amount and isolated E2E mock mode", () => {
    expect(gatewayCreate).toContain("requestPayment");
    expect(gatewayCreate).toContain("FEATURED_LISTING_PRICE_TOMAN");
    expect(gatewayCreate).toContain('type: "FEATURED_LISTING"');
    expect(gatewayCreate).toContain('sandboxCallback: process.env.HEAVIX_E2E === "1"');
    expect(gatewayCreate).toContain('process.env.HEAVIX_E2E === "1" && process.env.NODE_ENV !== "production"');
    expect(gatewayCreate).toContain("zarinpalSandboxAllowed");
    const zarinpalAdapter = read("src/lib/store-zarinpal.ts");
    expect(zarinpalAdapter).toContain('process.env.NODE_ENV !== "production" || process.env.HEAVIX_ENV !== "production"');
    expect(zarinpalAdapter).toContain("Preview, CI, local development, staging");
    expect(zarinpalAdapter).toContain('return { merchantId: "", enabled: false }');
    expect(gatewayCreate).toContain("providerReference: gateway.authority");
  });

  it("allows card-transfer receipt upload and shows a listing-specific payment page", () => {
    expect(manualRead).toContain('type: { in: ["SUBSCRIPTION", "FEATURED_LISTING"] }');
    expect(receipt).toContain('type: { in: ["SUBSCRIPTION", "FEATURED_LISTING"] }');
    expect(manualPage).toContain('data.payment.type === "FEATURED_LISTING"');
    expect(manualPage).toContain("ویژه‌سازی آگهی با کارت‌به‌کارت");
  });

  it("activates the promotion only after payment settlement and starts its clock on publication", () => {
    expect(verify).toContain("Featured listing payments must be approved through the dedicated receipt review endpoint.");
    expect(verify).not.toContain("activateFeaturedListing");
    expect(review).toContain("await activateFeaturedListing(tx, payment, now)");
    expect(callback).toContain("activateFeaturedListing(tx, payment");
    expect(moderation).toContain('["SUBSCRIPTION", "PURCHASE"].includes(existing.featuredSource)');
  });
});
