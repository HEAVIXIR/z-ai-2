import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { checkCsrf } from "@/lib/csrf";
import { requirePermission } from "@/lib/authorization";
import { readBoundedJsonObject } from "@/lib/http/bounded-json";
import {
  listMovements,
  adjustStock,
  InventoryServiceError,
} from "@/lib/store-inventory-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ============================================================
   /api/admin/store/inventory — HEAVIX stock movement ledger
   T2-W2-A — Inventory domain (balance + movement ledger).
   T-A-DEEP-STORE — Business logic extracted to
   src/lib/store-inventory-service.ts; route handler stays thin.
   POST requires an explicit warehouseId and uses adjustStock().
   Legacy Part-only movements are no longer exposed through this route.
   GET  : list recent movements with filters (partId, type, limit)
   POST : record a movement and adjust stock atomically.
   ============================================================ */

function toErrorResponse(e: unknown) {
  if (e instanceof InventoryServiceError) {
    return NextResponse.json(
      { success: false, error: e.message },
      { status: e.status },
    );
  }
  console.error("[store/inventory] operation failed");
  return NextResponse.json(
    { success: false, error: "خطای داخلی سرور" },
    { status: 500 },
  );
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await requirePermission(user.id, 'inventory.read');
  } catch {
    return NextResponse.json({ error: "Forbidden: requires inventory.read" }, { status: 403 });
  }
  try {
    const url = new URL(req.url);
    const partId = url.searchParams.get("partId") || undefined;
    const type = url.searchParams.get("type") || undefined;
    const reference = url.searchParams.get("reference") || undefined;
    const limit = Number(url.searchParams.get("limit")) || 100;

    const result = await listMovements({ partId, type, reference, limit });
    return NextResponse.json({
      success: true,
      data: result.items,
      total: result.total,
    });
  } catch (e: any) {
    return toErrorResponse(e);
  }
}

export async function POST(req: Request) {
  if (!checkCsrf(req)) {
    return NextResponse.json({ success: false, error: "CSRF check failed" }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await requirePermission(user.id, 'inventory.manage');
  } catch {
    return NextResponse.json({ error: "Forbidden: requires inventory.manage" }, { status: 403 });
  }
  try {
    const parsed = await readBoundedJsonObject(req, 8 * 1024);
    if (!parsed.ok) {
      return NextResponse.json({ success: false, error: parsed.error }, { status: parsed.status });
    }
    const input = parsed.value;
    const allowedFields = new Set(["partId", "type", "quantity", "reason", "reference", "warehouseId"]);
    const { partId, type, quantity, reason, reference, warehouseId } = input;
    const qty = typeof quantity === "number" ? quantity : Number.NaN;
    if (
      Object.keys(input).some((key) => !allowedFields.has(key)) ||
      typeof partId !== "string" || !partId.trim() || partId.length > 128 ||
      typeof type !== "string" || !type.trim() ||
      typeof warehouseId !== "string" || !warehouseId.trim() || warehouseId.length > 128 ||
      !Number.isSafeInteger(qty) || qty === 0 ||
      (reason !== undefined && reason !== null && (typeof reason !== "string" || reason.length > 500)) ||
      (reference !== undefined && reference !== null && (typeof reference !== "string" || reference.length > 120))
    ) {
      return NextResponse.json({ success: false, error: "اطلاعات حرکت موجودی نامعتبر است" }, { status: 400 });
    }
    const result = await adjustStock(
      partId.trim(),
      warehouseId.trim(),
      qty,
      type.trim(),
      typeof reason === "string" ? reason.trim() : reason as null | undefined,
      typeof reference === "string" ? reference.trim() : reference as null | undefined,
      user.id,
    );
    return NextResponse.json({ success: true, data: result });
  } catch (e: unknown) {
    return toErrorResponse(e);
  }
}
