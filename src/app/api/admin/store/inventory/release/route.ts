import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/authorization";
import { checkCsrf } from "@/lib/csrf";
import { readBoundedJsonObject } from "@/lib/http/bounded-json";
import { releaseStock, InventoryServiceError } from "@/lib/store-inventory-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await requirePermission(user.id, "inventory.manage");
  } catch {
    return NextResponse.json({ error: "Forbidden: requires inventory.manage" }, { status: 403 });
  }
  if (!checkCsrf(req)) {
    return NextResponse.json({ success: false, error: "CSRF check failed" }, { status: 403 });
  }

  try {
    const parsed = await readBoundedJsonObject(req, 8 * 1024);
    if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: parsed.status });
    const input = parsed.value;
    const allowed = new Set(["partId", "warehouseId", "quantity", "reason"]);
    const partId = typeof input.partId === "string" ? input.partId.trim() : "";
    const warehouseId = typeof input.warehouseId === "string" ? input.warehouseId.trim() : "";
    const quantity = input.quantity;
    const reason = input.reason;
    if (
      Object.keys(input).some((key) => !allowed.has(key)) ||
      !partId || partId.length > 128 ||
      !warehouseId || warehouseId.length > 128 ||
      typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity <= 0 ||
      (reason !== undefined && reason !== null && (typeof reason !== "string" || reason.length > 500))
    ) {
      return NextResponse.json({ success: false, error: "اطلاعات درخواست آزادسازی موجودی نامعتبر است" }, { status: 400 });
    }

    const balance = await releaseStock(
      partId,
      warehouseId,
      quantity,
      user.id,
      typeof reason === "string" ? reason.trim() : reason as null | undefined,
    );
    return NextResponse.json({ success: true, data: balance });
  } catch (error) {
    if (error instanceof InventoryServiceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error("[store/inventory/release] operation failed");
    return NextResponse.json({ success: false, error: "خطای داخلی سرور" }, { status: 500 });
  }
}
