import { NextResponse } from "next/server";
import { storeDb } from "@/lib/store-db";
import { verifyPayment } from "@/lib/store-zarinpal";
import { enqueueAuditOutbox } from "@/lib/store-audit-outbox";
import { lockStorePaymentLedger } from "@/lib/store-payment-lock";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function redirectPayment(req: Request, outcome: "success" | "failed", orderNumber?: string, review = false) {
  const url = new URL(req.url);
  const params = new URLSearchParams({ payment: outcome });
  if (orderNumber) params.set("order", orderNumber);
  if (review) params.set("review", "1");
  return NextResponse.redirect(new URL("/store?" + params.toString(), url.origin));
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const orderId = url.searchParams.get("orderId") || "";
    const authority = url.searchParams.get("Authority") || "";
    const status = url.searchParams.get("Status") || "";
    const isMock = url.searchParams.get("payment") === "mock";
    if (!orderId) return redirectPayment(req, "failed");

    const order = await storeDb.order.findUnique({ where: { id: orderId }, include: { payments: true } });
    if (!order) return redirectPayment(req, "failed");

    const payment = order.payments.find((candidate: any) =>
      candidate.authority === authority || (isMock && candidate.gateway === "MOCK" && candidate.status === "PENDING"),
    );
    if (!payment) return redirectPayment(req, "failed", order.orderNumber);
    if (payment.status !== "PENDING") {
      return redirectPayment(req, payment.status === "APPROVED" ? "success" : "failed", order.orderNumber);
    }

    // Verify the exact server-owned payment amount even if the order was closed
    // while the customer was on the provider page.
    const verify = await verifyPayment({
      authority: payment.authority || authority,
      status: status || (isMock ? "OK" : "NOK"),
      amount: Number(payment.amountIrr),
    });

    if (!verify.success) {
      await storeDb.$transaction(async (tx: any) => {
        await lockStorePaymentLedger(tx, order.id);
        const rejected = await tx.payment.updateMany({
          where: { id: payment.id, status: "PENDING" },
          data: { status: "REJECTED" },
        });
        if (rejected.count === 0) {
          const latest = await tx.payment.findUnique({ where: { id: payment.id }, select: { status: true } });
          return { changed: false as const, status: latest?.status ?? "UNKNOWN" };
        }

        const [approvedPayments, currentOrder] = await Promise.all([
          tx.payment.findMany({ where: { orderId: order.id, status: "APPROVED" }, select: { amountIrr: true } }),
          tx.order.findUnique({ where: { id: order.id }, select: { id: true, totalIrr: true, paymentStatus: true, status: true } }),
        ]);
        if (currentOrder) {
          const approvedTotal = approvedPayments.reduce((sum: number, item: any) => sum + Number(item.amountIrr ?? 0), 0);
          const totalIrr = Number(currentOrder.totalIrr ?? 0);
          const paymentStatus = approvedTotal >= totalIrr ? "PAID" : approvedTotal > 0 ? "PARTIAL" : "UNPAID";
          if (currentOrder.paymentStatus !== paymentStatus) {
            await tx.order.update({ where: { id: order.id }, data: { paymentStatus } });
            await enqueueAuditOutbox(tx, {
              actorId: null, actorType: "SYSTEM", action: "store.order.payment_status.sync",
              entityType: "Order", entityId: order.id,
              before: { paymentStatus: currentOrder.paymentStatus, status: currentOrder.status },
              after: { paymentStatus, status: currentOrder.status },
              reason: "Payment failure recalculated the order payment ledger",
            });
          }
        }
        await enqueueAuditOutbox(tx, {
          actorId: null, actorType: "SYSTEM", action: "store.payment.gateway.reject",
          entityType: "Payment", entityId: payment.id,
          before: { status: "PENDING" },
          after: { status: "REJECTED", orderId: order.id, amountIrr: String(payment.amountIrr) },
          reason: "Gateway verification failed",
        });
      }, { isolationLevel: "Serializable" });
      return redirectPayment(req, "failed", order.orderNumber);
    }

    // A verified capture after cancellation must be recorded, but never reopen
    // the order. The review flag routes the case to manual reconciliation.
    const transition = await storeDb.$transaction(async (tx: any) => {
      await lockStorePaymentLedger(tx, order.id);
      const approved = await tx.payment.updateMany({
        where: { id: payment.id, status: "PENDING" },
        data: { status: "APPROVED", refId: verify.refId, reviewedAt: new Date() },
      });
      if (approved.count === 0) {
        const latest = await tx.payment.findUnique({ where: { id: payment.id }, select: { status: true } });
        return { changed: false as const, status: latest?.status ?? "UNKNOWN", reviewRequired: false };
      }

      const [approvedPayments, currentOrder] = await Promise.all([
        tx.payment.findMany({ where: { orderId: order.id, status: "APPROVED" }, select: { amountIrr: true } }),
        tx.order.findUnique({ where: { id: order.id }, select: { id: true, totalIrr: true, paymentStatus: true, status: true } }),
      ]);
      if (!currentOrder) {
        await enqueueAuditOutbox(tx, {
          actorId: null, actorType: "SYSTEM", action: "store.payment.gateway.approve",
          entityType: "Payment", entityId: payment.id,
          before: { status: "PENDING" },
          after: { status: "APPROVED", orderId: order.id, amountIrr: String(payment.amountIrr), refId: verify.refId },
          reason: "Provider confirmed capture but parent order is missing; manual reconciliation required",
        });
        return { changed: true as const, reviewRequired: true };
      }

      const approvedTotal = approvedPayments.reduce((sum: number, item: any) => sum + Number(item.amountIrr ?? 0), 0);
      const totalIrr = Number(currentOrder.totalIrr ?? 0);
      const paymentStatus = approvedTotal >= totalIrr ? "PAID" : approvedTotal > 0 ? "PARTIAL" : "UNPAID";
      const wasClosed = currentOrder.status === "CANCELLED" || currentOrder.status === "REFUNDED";
      const nextOrderStatus = wasClosed ? currentOrder.status :
        currentOrder.status === "PENDING" ? "CONFIRMED" : currentOrder.status;

      await tx.order.update({ where: { id: order.id }, data: { paymentStatus, status: nextOrderStatus } });
      await enqueueAuditOutbox(tx, {
        actorId: null, actorType: "SYSTEM", action: "store.payment.gateway.approve",
        entityType: "Payment", entityId: payment.id,
        before: { status: "PENDING" },
        after: { status: "APPROVED", orderId: order.id, amountIrr: String(payment.amountIrr), refId: verify.refId },
        reason: "Gateway verification succeeded",
      });
      if (currentOrder.paymentStatus !== paymentStatus || currentOrder.status !== nextOrderStatus || wasClosed) {
        await enqueueAuditOutbox(tx, {
          actorId: null, actorType: "SYSTEM", action: "store.order.payment_status.sync",
          entityType: "Order", entityId: order.id,
          before: { paymentStatus: currentOrder.paymentStatus, status: currentOrder.status },
          after: { paymentStatus, status: nextOrderStatus },
          reason: wasClosed
            ? "Gateway capture arrived after order closure; manual reconciliation required"
            : "Order payment status recalculated from payment ledger",
        });
      }
      return { changed: true as const, reviewRequired: wasClosed };
    }, { isolationLevel: "Serializable" });

    if (!transition.changed) {
      return redirectPayment(req, transition.status === "APPROVED" ? "success" : "failed", order.orderNumber);
    }
    return redirectPayment(req, "success", order.orderNumber, transition.reviewRequired);
  } catch (error: any) {
    if (error?.code === "P2034") return redirectPayment(req, "failed", undefined, true);
    console.error("[api/store/payments/gateway/callback GET] failed");
    return redirectPayment(req, "failed");
  }
}
