import { NextResponse } from "next/server";
import { storeDb } from "@/lib/store-db";
import { requestPayment } from "@/lib/store-zarinpal";
import { getStoreUserWithRole } from "@/lib/store-auth";
import { checkCsrf } from "@/lib/csrf";
import { enqueueAuditOutbox } from "@/lib/store-audit-outbox";
import { readBoundedJsonObject } from "@/lib/http/bounded-json";
import { lockStorePaymentLedger } from "@/lib/store-payment-lock";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Initiate a gateway payment for the remaining approved balance only. */
export async function POST(req: Request) {
  try {
    const sessionUser = await getStoreUserWithRole();
    if (!sessionUser) return NextResponse.json({ error: "احراز هویت الزامی است" }, { status: 401 });
    if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });

    const parsed = await readBoundedJsonObject(req, 8 * 1024);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
    const body = parsed.value;
    if (Object.keys(body).some((key) => key !== "orderId")) {
      return NextResponse.json({ error: "Unknown payment request field" }, { status: 400 });
    }
    const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
    if (!orderId || orderId.length > 128) {
      return NextResponse.json({ error: "orderId الزامی است" }, { status: 400 });
    }

    const origin = new URL(req.url).origin;
    const outcome = await storeDb.$transaction(async (tx: any) => {
      await lockStorePaymentLedger(tx, orderId);
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { customer: true, payments: true },
      });
      if (!order) return { kind: "not-found" as const };

      if (!sessionUser.isAdmin) {
        const isOwner = order.userId === sessionUser.id ||
          (sessionUser.mobileVerified && sessionUser.mobile && order.customer?.phone === sessionUser.mobile);
        if (!isOwner) return { kind: "forbidden" as const };
      }
      if (order.status === "CANCELLED" || order.status === "REFUNDED" ||
          order.paymentStatus === "PAID" || order.paymentStatus === "REFUNDED") {
        return { kind: "closed" as const };
      }

      const pendingManual = order.payments.find(
        (payment: any) => payment.status === "PENDING" && payment.method !== "GATEWAY",
      );
      if (pendingManual) return { kind: "pending-manual" as const };

      const pendingGateway = order.payments.find(
        (payment: any) => payment.status === "PENDING" && payment.method === "GATEWAY",
      );
      if (pendingGateway) return { kind: "existing" as const, payment: pendingGateway };

      const approvedTotal = order.payments
        .filter((payment: any) => payment.status === "APPROVED")
        .reduce((sum: number, payment: any) => sum + Number(payment.amountIrr ?? 0), 0);
      const totalIrr = Number(order.totalIrr ?? 0);
      const amountIrr = Math.round(totalIrr - approvedTotal);
      if (!Number.isSafeInteger(totalIrr) || totalIrr <= 0 ||
          !Number.isSafeInteger(approvedTotal) || approvedTotal < 0 ||
          !Number.isSafeInteger(amountIrr) || amountIrr <= 0) {
        return { kind: "invalid-balance" as const };
      }

      const phone = sessionUser.mobile || order.customer?.phone || "";
      const callbackUrl = origin + "/api/store/payments/gateway/callback?orderId=" +
        encodeURIComponent(order.id) + "&phone=" + encodeURIComponent(phone);
      const gateway = await requestPayment({
        amount: amountIrr,
        currency: "IRR",
        description: "سفارش " + order.orderNumber + " — فروشگاه هویکس",
        callbackUrl,
        mobile: phone,
        orderNumber: order.orderNumber,
      });
      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          customerId: order.customerId,
          amountIrr,
          amountUsd: order.currencyRateAtOrder > 0
            ? amountIrr / (order.currencyRateAtOrder * (1 + (order.marginPercentAtOrder || 0) / 100))
            : 0,
          method: "GATEWAY",
          status: "PENDING",
          gateway: gateway.method,
          authority: gateway.authority,
          gatewayUrl: gateway.gatewayUrl,
        },
      });
      await enqueueAuditOutbox(tx, {
        actorId: sessionUser.id,
        actorType: sessionUser.isAdmin ? "ADMIN" : "USER",
        action: "store.payment.gateway.request",
        entityType: "Payment",
        entityId: payment.id,
        after: { orderId: order.id, amountIrr: String(amountIrr), method: payment.gateway, status: payment.status },
        reason: "Gateway payment initiated for the remaining approved balance",
      });
      return { kind: "created" as const, payment };
    }, { isolationLevel: "Serializable" });

    if (outcome.kind === "not-found") return NextResponse.json({ error: "سفارش یافت نشد" }, { status: 404 });
    if (outcome.kind === "forbidden") return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
    if (outcome.kind === "closed") return NextResponse.json({ error: "برای این سفارش نمی‌توان پرداخت ثبت کرد" }, { status: 409 });
    if (outcome.kind === "pending-manual") {
      return NextResponse.json({ error: "یک فیش پرداخت در انتظار بررسی است؛ ابتدا نتیجه آن مشخص شود" }, { status: 409 });
    }
    if (outcome.kind === "invalid-balance") return NextResponse.json({ error: "مبلغ باقیمانده سفارش نامعتبر است" }, { status: 409 });

    const payment = outcome.payment;
    return NextResponse.json({
      ok: true,
      authority: payment.authority,
      gatewayUrl: payment.gatewayUrl,
      method: payment.gateway,
      paymentId: payment.id,
      message: outcome.kind === "existing" ? "درخواست پرداخت قبلی همچنان فعال است" : undefined,
    });
  } catch (error: any) {
    if (error?.code === "P2034") {
      return NextResponse.json({ error: "درخواست پرداخت هم‌زمان پردازش شد؛ وضعیت سفارش را تازه‌سازی کنید" }, { status: 409 });
    }
    console.error("[api/store/payments/gateway/request POST] failed");
    return NextResponse.json({ error: "درخواست پرداخت انجام نشد" }, { status: 500 });
  }
}
