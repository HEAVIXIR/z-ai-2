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
    const intent = await storeDb.$transaction(async (tx: any) => {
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
      if (pendingGateway) {
        if (pendingGateway.authority && pendingGateway.gatewayUrl) {
          return { kind: "existing" as const, payment: pendingGateway };
        }
        // A crashed/abandoned provider request must not block the order forever.
        // It is safe to expire only an intent that has neither authority nor URL.
        const createdAt = pendingGateway.createdAt ? new Date(pendingGateway.createdAt).getTime() : Date.now();
        const stale = Number.isFinite(createdAt) && Date.now() - createdAt > 5 * 60 * 1000;
        if (!stale || pendingGateway.authority || pendingGateway.gatewayUrl) {
          return { kind: "preparing" as const };
        }
        const expired = await tx.payment.updateMany({
          where: { id: pendingGateway.id, status: "PENDING", authority: null, gatewayUrl: null },
          data: { status: "REJECTED" },
        });
        if (expired.count !== 1) return { kind: "preparing" as const };
        await enqueueAuditOutbox(tx, {
          actorId: sessionUser.id,
          actorType: sessionUser.isAdmin ? "ADMIN" : "USER",
          action: "store.payment.gateway.intent_expire",
          entityType: "Payment",
          entityId: pendingGateway.id,
          before: { status: "PENDING" },
          after: { status: "REJECTED", orderId: order.id },
          reason: "Expired gateway intent without a provider authority",
        });
      }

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
          gateway: null,
          authority: null,
          gatewayUrl: null,
        },
      });
      await enqueueAuditOutbox(tx, {
        actorId: sessionUser.id,
        actorType: sessionUser.isAdmin ? "ADMIN" : "USER",
        action: "store.payment.gateway.intent",
        entityType: "Payment",
        entityId: payment.id,
        after: { orderId: order.id, amountIrr: String(amountIrr), method: "GATEWAY", status: "PENDING" },
        reason: "Gateway payment intent reserved before contacting the provider",
      });
      return {
        kind: "intent" as const,
        payment,
        amountIrr,
        phone,
        orderNumber: order.orderNumber,
        orderId: order.id,
        actorId: sessionUser.id,
        actorType: sessionUser.isAdmin ? ("ADMIN" as const) : ("USER" as const),
      };
    }, { isolationLevel: "Serializable" });

    if (intent.kind === "not-found") return NextResponse.json({ error: "سفارش یافت نشد" }, { status: 404 });
    if (intent.kind === "forbidden") return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
    if (intent.kind === "closed") return NextResponse.json({ error: "برای این سفارش نمی‌توان پرداخت ثبت کرد" }, { status: 409 });
    if (intent.kind === "pending-manual") {
      return NextResponse.json({ error: "یک فیش پرداخت در انتظار بررسی است؛ ابتدا نتیجه آن مشخص شود" }, { status: 409 });
    }
    if (intent.kind === "preparing") {
      return NextResponse.json(
        { error: "درخواست پرداخت در حال آماده‌سازی است؛ چند لحظه دیگر دوباره تلاش کنید" },
        { status: 409, headers: { "Retry-After": "3" } },
      );
    }
    if (intent.kind === "invalid-balance") return NextResponse.json({ error: "مبلغ باقیمانده سفارش نامعتبر است" }, { status: 409 });
    if (intent.kind === "existing") {
      return NextResponse.json({
        ok: true,
        authority: intent.payment.authority,
        gatewayUrl: intent.payment.gatewayUrl,
        method: intent.payment.gateway,
        paymentId: intent.payment.id,
        message: "درخواست پرداخت قبلی همچنان فعال است",
      });
    }

    const callbackUrl = origin + "/api/store/payments/gateway/callback?orderId=" +
      encodeURIComponent(intent.orderId) + "&phone=" + encodeURIComponent(intent.phone);
    let gateway;
    try {
      // Network I/O is deliberately outside the serializable DB transaction.
      gateway = await requestPayment({
        amount: intent.amountIrr,
        currency: "IRR",
        description: "سفارش " + intent.orderNumber + " — فروشگاه هویکس",
        callbackUrl,
        mobile: intent.phone,
        orderNumber: intent.orderNumber,
      });
    } catch {
      try {
        await storeDb.$transaction(async (tx: any) => {
          await lockStorePaymentLedger(tx, intent.orderId);
          const rejected = await tx.payment.updateMany({
            where: { id: intent.payment.id, status: "PENDING", authority: null, gatewayUrl: null },
            data: { status: "REJECTED" },
          });
          if (rejected.count === 1) {
            await enqueueAuditOutbox(tx, {
              actorId: intent.actorId,
              actorType: intent.actorType,
              action: "store.payment.gateway.request_failed",
              entityType: "Payment",
              entityId: intent.payment.id,
              before: { status: "PENDING" },
              after: { status: "REJECTED", orderId: intent.orderId, amountIrr: String(intent.amountIrr) },
              reason: "Gateway provider request failed before an authority was issued",
            });
          }
        }, { isolationLevel: "Serializable" });
      } catch {
        console.error("[api/store/payments/gateway/request POST] failed to close provider intent");
      }
      return NextResponse.json({ error: "اتصال به درگاه پرداخت ناموفق بود؛ دوباره تلاش کنید" }, { status: 502 });
    }

    const finalized = await storeDb.$transaction(async (tx: any) => {
      await lockStorePaymentLedger(tx, intent.orderId);
      const currentOrder = await tx.order.findUnique({
        where: { id: intent.orderId },
        select: { id: true, status: true, paymentStatus: true },
      });
      if (!currentOrder || ["CANCELLED", "REFUNDED"].includes(currentOrder.status) ||
          ["PAID", "REFUNDED"].includes(currentOrder.paymentStatus)) {
        await tx.payment.updateMany({
          where: { id: intent.payment.id, status: "PENDING", authority: null, gatewayUrl: null },
          data: { status: "REJECTED" },
        });
        await enqueueAuditOutbox(tx, {
          actorId: intent.actorId,
          actorType: intent.actorType,
          action: "store.payment.gateway.intent_cancel",
          entityType: "Payment",
          entityId: intent.payment.id,
          before: { status: "PENDING" },
          after: { status: "REJECTED", orderId: intent.orderId },
          reason: "Order closed while the provider request was in flight",
        });
        return { kind: "closed" as const };
      }

      const updated = await tx.payment.updateMany({
        where: { id: intent.payment.id, status: "PENDING", authority: null, gatewayUrl: null },
        data: { gateway: gateway.method, authority: gateway.authority, gatewayUrl: gateway.gatewayUrl },
      });
      if (updated.count !== 1) return { kind: "conflict" as const };
      const payment = await tx.payment.findUnique({ where: { id: intent.payment.id } });
      if (!payment) return { kind: "conflict" as const };
      await enqueueAuditOutbox(tx, {
        actorId: intent.actorId,
        actorType: intent.actorType,
        action: "store.payment.gateway.request",
        entityType: "Payment",
        entityId: payment.id,
        after: { orderId: intent.orderId, amountIrr: String(intent.amountIrr), method: payment.gateway, status: payment.status },
        reason: "Gateway authority issued for the reserved payment intent",
      });
      return { kind: "ready" as const, payment };
    }, { isolationLevel: "Serializable" });

    if (finalized.kind === "closed") {
      return NextResponse.json({ error: "سفارش هنگام آماده‌سازی پرداخت بسته شد" }, { status: 409 });
    }
    if (finalized.kind === "conflict") {
      return NextResponse.json({ error: "وضعیت درخواست پرداخت تغییر کرده است؛ وضعیت سفارش را تازه‌سازی کنید" }, { status: 409 });
    }
    return NextResponse.json({
      ok: true,
      authority: finalized.payment.authority,
      gatewayUrl: finalized.payment.gatewayUrl,
      method: finalized.payment.gateway,
      paymentId: finalized.payment.id,
    });
  } catch (error: any) {
    if (error?.code === "P2034") {
      return NextResponse.json({ error: "درخواست پرداخت هم‌زمان پردازش شد؛ وضعیت سفارش را تازه‌سازی کنید" }, { status: 409 });
    }
    console.error("[api/store/payments/gateway/request POST] failed");
    return NextResponse.json({ error: "درخواست پرداخت انجام نشد" }, { status: 500 });
  }
}
