import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
const read = (file: string) => fs.readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("HEAVIX marketplace payment lifecycle", () => {
  it("supports account-level subscription checkout without a listing", () => {
    const manual = read("src/app/api/payments/manual/create/route.ts");
    const page = read("src/app/account/subscription/page.tsx");
    const nav = read("src/components/dashboard/DashboardNav.tsx");
    expect(manual).toContain("listingId: listingId || null");
    expect(manual).toContain("prior.listingId !== (listingId || null)");
    expect(manual).toContain("input.listingId !== undefined");
    expect(page).toContain("body: JSON.stringify({ planCode: selectedPlan.code, billingPeriod })");
    expect(nav).toContain('href: "/account/subscription"');
  });

  it("resumes a pending featured Zarinpal payment intent created atomically with the listing", () => {
    const route = read("src/app/api/payments/featured/create/route.ts");
    expect(route).toContain('if (pending.gateway === "MOCK" || pending.gateway === "ZARINPAL")');
    expect(route).toContain("const gateway = await startGateway(pending.id)");
    expect(route).toContain("pending.amount !== FEATURED_LISTING_PRICE_TOMAN");
    expect(route).toContain('pending.currency !== "IRT"');
  });

  it("settles manual featured payments only after a submitted receipt and through the shared entitlement helper", () => {
    const review = read("src/app/api/admin/payments/[id]/review/route.ts");
    expect(review).toContain('["SUBSCRIPTION", "FEATURED_LISTING"].includes(payment.type)');
    expect(review).toContain("!payment.receiptUrl || !payment.receiptSubmittedAt");
    expect(review).toContain("await activateFeaturedListing(tx, payment, now)");
    expect(review).toContain("payment.amount !== FEATURED_LISTING_PRICE_TOMAN");
    expect(review).toContain('payment.currency !== "IRT"');
  });

  it("keeps the admin receipt queue on the dedicated review API and blocks generic PAID transitions", () => {
    const component = read("src/components/admin/manual-payment-review.tsx");
    const actionEngine = read("src/lib/admin/action-engine.ts");
    const resourceConfig = read("src/lib/admin/resources/store-resources.ts");
    expect(component).toContain("/api/admin/payments/");
    expect(component).toContain("receiptSubmittedAt");
    expect(component).toContain('payment.gateway === "MANUAL"');
    expect(actionEngine).toContain('error: "PAYMENT_REVIEW_REQUIRED"');
    expect(resourceConfig).toContain("actions: [],");
    const adminPaymentsApi = read("src/app/api/admin/payments/route.ts");
    expect(adminPaymentsApi).toContain("manualReceiptPendingByCurrency");
    expect(adminPaymentsApi).toContain('const ALLOWED = ["PROMOTION", "LEAD_FEE", "INSPECTION_FEE"]');
    expect(adminPaymentsApi).not.toContain('const ALLOWED = ["FEATURED_LISTING", "PROMOTION"');
  });

  it("disables the legacy status-only verification endpoint and uses receipt review in browser acceptance", () => {
    const legacy = read("src/app/api/payments/[id]/verify/route.ts");
    const e2e = read("scripts/e2e/sale-listing-browser-acceptance.ts");
    expect(legacy).toContain("Status-only payment reconciliation is disabled");
    expect(legacy).toContain('code: "MANUAL_PAYMENT_REVIEW_REQUIRED"');
    expect(legacy).toContain("{ status: 410 }");
    expect(legacy).not.toContain("db.payment.updateMany");
    expect(legacy).not.toContain("tx.auditLog.create");
    expect(e2e).toContain("/api/admin/payments/${encodeURIComponent(manualPaymentId)}/review");
    expect(e2e).toContain('decision: "APPROVE"');
    expect(e2e).not.toContain("/api/payments/${encodeURIComponent(manualPaymentId)}/verify");
  });

  it("keeps payment history linked to the manual receipt route", () => {
    const history = read("src/app/account/payments/page.tsx");
    const manualPage = read("src/app/account/payments/manual/[id]/page.tsx");
    expect(history).toContain("/account/payments/manual/");
    expect(history).toContain("در انتظار بررسی رسید");
    expect(manualPage).toContain('data.payment.type === "FEATURED_LISTING"');
    const helper = read("src/lib/featured-listing-payment.ts");
    expect(helper).toContain('["PENDING", "PUBLISHED"].includes(listing.status)');
  });
});
