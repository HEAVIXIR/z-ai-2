import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkCsrf } from "@/lib/csrf";
import { FEATURED_LISTING_PRICE_TOMAN } from "@/lib/featured-listing-payment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Create a fixed-price card-transfer payment for one seller-owned listing. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ error: "Content-Type must be application/json" }, { status: 415 });
  }

  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > 8 * 1024) {
      return NextResponse.json({ error: "Request body too large" }, { status: 413 });
    }
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const input = body as Record<string, unknown>;
    if (Object.keys(input).some((key) => key !== "listingId")) {
      return NextResponse.json({ error: "Unknown payment field" }, { status: 400 });
    }
    const listingId = typeof input.listingId === "string" ? input.listingId.trim() : "";
    const idempotencyKey = req.headers.get("Idempotency-Key")?.trim() ?? "";
    if (!listingId || listingId.length > 128 || idempotencyKey.length < 16 || idempotencyKey.length > 128) {
      return NextResponse.json({ error: "اطلاعات پرداخت معتبر نیست." }, { status: 400 });
    }

    const [listing, settings, prior, pending] = await Promise.all([
      db.listing.findFirst({
        where: { id: listingId, sellerId: user.id },
        select: { id: true, status: true, featured: true, featuredUntil: true },
      }),
      db.siteSettings.findUnique({
        where: { id: "main" },
        select: { manualPaymentEnabled: true, manualPaymentCardNumber: true, manualPaymentCardholder: true },
      }),
      db.payment.findUnique({ where: { idempotencyKey } }),
      db.payment.findFirst({
        where: { userId: user.id, listingId, type: "FEATURED_LISTING", status: "PENDING" },
        select: { id: true, gateway: true, amount: true, currency: true, status: true, manualCardNumberSnapshot: true, manualCardholderSnapshot: true },
      }),
    ]);
    if (!listing) return NextResponse.json({ error: "آگهی متعلق به حساب شما نیست یا یافت نشد." }, { status: 404 });
    if (!["PENDING", "PUBLISHED"].includes(listing.status)) {
      return NextResponse.json({ error: "برای ویژه‌سازی، آگهی باید ثبت و در انتظار بررسی یا منتشر شده باشد." }, { status: 409 });
    }
    if (listing.featured && !listing.featuredUntil) {
      return NextResponse.json({ error: "این آگهی قبلاً ویژه شده و در انتظار انتشار یا بررسی است." }, { status: 409 });
    }


    if (prior) {
      if (prior.type !== "FEATURED_LISTING" || prior.gateway !== "MANUAL" ||
        prior.userId !== user.id || prior.listingId !== listing.id ||
        prior.amount !== FEATURED_LISTING_PRICE_TOMAN || prior.currency !== "IRT") {
        return NextResponse.json({ error: "Idempotency key is already bound to another payment" }, { status: 409 });
      }
      return NextResponse.json({
        ok: true, paymentId: prior.id, amount: prior.amount.toString(), currency: "IRT",
        cardNumber: prior.manualCardNumberSnapshot, cardholder: prior.manualCardholderSnapshot, status: prior.status,
      });
    }

    if (pending) {
      if (pending.gateway !== "MANUAL") {
        return NextResponse.json({ error: "برای این آگهی یک پرداخت ویژه در انتظار تکمیل است؛ ابتدا همان پرداخت را تعیین تکلیف کنید." }, { status: 409 });
      }
      return NextResponse.json({
        ok: true, paymentId: pending.id, amount: pending.amount.toString(), currency: "IRT",
        cardNumber: pending.manualCardNumberSnapshot, cardholder: pending.manualCardholderSnapshot, status: pending.status,
      });
    }

    if (!settings?.manualPaymentEnabled || !settings.manualPaymentCardNumber || !settings.manualPaymentCardholder) {
      return NextResponse.json({ error: "پرداخت کارت‌به‌کارت هنوز توسط مدیر پیکربندی نشده است." }, { status: 503 });
    }

    const payment = await db.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: {
          userId: user.id,
          listingId: listing.id,
          amount: FEATURED_LISTING_PRICE_TOMAN,
          currency: "IRT",
          type: "FEATURED_LISTING",
          status: "PENDING",
          gateway: "MANUAL",
          idempotencyKey,
          manualCardNumberSnapshot: settings.manualPaymentCardNumber,
          manualCardholderSnapshot: settings.manualPaymentCardholder,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          actorType: "USER",
          action: "payment.manual.featured-listing.created",
          entityType: "Payment",
          entityId: created.id,
          afterJson: JSON.stringify({ listingId, amount: FEATURED_LISTING_PRICE_TOMAN.toString(), currency: "IRT", gateway: "MANUAL" }),
          reason: "Seller initiated one-time featured listing payment",
          ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
          userAgent: req.headers.get("user-agent"),
        },
      });
      return created;
    });

    return NextResponse.json({
      ok: true,
      paymentId: payment.id,
      amount: payment.amount.toString(),
      currency: "IRT",
      cardNumber: settings.manualPaymentCardNumber,
      cardholder: settings.manualPaymentCardholder,
      status: payment.status,
    });
  } catch (error) {
    console.error("[manual-featured-payment] create failed", {
      message: error instanceof Error ? error.message : "unknown",
    });
    return NextResponse.json({ error: "ایجاد درخواست ویژه‌سازی با کارت‌به‌کارت ناموفق بود." }, { status: 500 });
  }
}
