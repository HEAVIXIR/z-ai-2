import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (file: string) => fs.readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("Marketplace manual subscription payment contract", () => {
  it("uses the same server-owned checkout gate and derives amount from the active plan", () => {
    const source = read("src/app/api/payments/manual/create/route.ts");
    expect(source).toContain("SUBSCRIPTION_CHECKOUT_ENABLED");
    expect(source).toContain("SUBSCRIPTION_CHECKOUT_DISABLED");
    expect(source).toContain("db.subscriptionPlan.findFirst");
    expect(source).toContain("plan.priceYearly");
    expect(source).toContain("plan.priceMonthly");
    expect(source).toContain('where: { id: listingId, sellerId: user.id }');
    expect(source).toContain("Idempotency-Key");
    expect(source).toContain("tx.payment.create");
    expect(source).toContain("tx.auditLog.create");
    expect(source).toContain('listing.status !== "PENDING_PAYMENT"');
    expect(source).not.toContain("input.amount");
  });

  it("prevents an idempotency key from being reused across payment methods", () => {
    const online = read("src/app/api/payments/create/route.ts");
    const manual = read("src/app/api/payments/manual/create/route.ts");
    expect(online).toContain('existing.gateway === "MANUAL"');
    expect(manual).toContain('prior.gateway !== "MANUAL"');
    expect(manual).toContain('input.purpose === "FEATURED_LISTING"');
    expect(manual).toContain('type: "FEATURED_LISTING"');
    expect(manual).toContain("FEATURED_LISTING_PRICE_TOMAN");
  });

  it("keeps receipts private, bounded, and owner-scoped", () => {
    const source = read("src/app/api/payments/manual/[id]/receipt/route.ts");
    expect(source).toContain("MAX_RECEIPT_BYTES = 5 * 1024 * 1024");
    expect(source).toContain('type: { in: ["SUBSCRIPTION", "FEATURED_LISTING"] }');
    expect(source).toContain('visibility: "PRIVATE"');
    expect(source).toContain("readRequestBodyWithinLimit");
    expect(source).toContain("updateMany");
  });

  it("keeps the manual receipt upload page reachable from payment history", () => {
    const source = read("src/app/account/payments/page.tsx");
    expect(source).toContain("/account/payments/manual/");
    expect(source).toContain('payment.gateway === "MANUAL" && ["SUBSCRIPTION", "FEATURED_LISTING"].includes(payment.type)');
    expect(source).toContain("در انتظار بررسی رسید");
  });

  it("requires a submitted receipt and payment.manage before manual settlement", () => {
    const source = read("src/app/api/admin/payments/[id]/review/route.ts");
    expect(source).toContain('hasPermission(admin.id, "payment.manage")');
    expect(source).toContain("SUBSCRIPTION_CHECKOUT_ENABLED");
    expect(source).toContain("!payment.receiptUrl");
    expect(source).toContain('status: "PENDING"');
    expect(source).toContain('status: decision === "APPROVE" ? "PAID" : "FAILED"');
    expect(source).toContain("tx.premiumSubscription.upsert");
    expect(source).toContain('status: "PENDING_PAYMENT"');
    expect(source).toContain('featuredSource: "PAID"');
    expect(source).toContain('quotaType: "FEATURED"');
    expect(source).toContain('data: { status: "PENDING" }');
    expect(source).toContain("tx.auditLog.create");
    const moderation = read("src/app/api/admin/listings/[id]/route.ts");
    expect(moderation).toContain('["SUBSCRIPTION", "PAID"].includes(existing.featuredSource ?? "")');
    expect(moderation).toContain("!existing.featuredUntil");
  });

  it("does not expose encrypted merchant credentials in admin settings responses", () => {
    const source = read("src/app/api/admin/site-settings/route.ts");
    expect(source).toContain("zarinpalMerchantIdEncrypted: undefined");
    expect(source).toContain("zarinpalMerchantIdEncrypted: null");
    expect(source).toContain("encryptPaymentSecret");
  });
});
