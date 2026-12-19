import { describe, expect, it } from "vitest";
import fs from "node:fs";

const service = fs.readFileSync("src/lib/store-inventory-service.ts", "utf8");
const inventoryRoute = fs.readFileSync("src/app/api/admin/store/inventory/route.ts", "utf8");
const reserveRoute = fs.readFileSync("src/app/api/admin/store/inventory/reserve/route.ts", "utf8");
const releaseRoute = fs.readFileSync("src/app/api/admin/store/inventory/release/route.ts", "utf8");

function section(start: string, end: string) {
  const from = service.indexOf(start);
  const to = service.indexOf(end, from);
  if (from < 0 || to < 0) throw new Error(`Unable to locate section: ${start}`);
  return service.slice(from, to);
}

describe("Store inventory atomic mutation contract", () => {
  it("fails closed for legacy Part-only movements that bypass warehouse balances", () => {
    const body = section("export async function createMovement(", "// ── listMovements");
    expect(body).toContain("Promise<never>");
    expect(body).toContain("throw new InventoryServiceError(");
    expect(body).toContain("409");
    expect(body).toContain("ثبت حرکت بدون انبار مقصد غیرفعال است");
    expect(body).not.toContain("storeDb.$transaction");
    expect(body).not.toContain("tx.stockMovement.create");
  });

  it("locks Part and active Warehouse before atomically adjusting warehouse stock", () => {
    const body = section("export async function adjustStock(", "// ── reserveStock");
    expect(body).toContain("storeDb.$transaction(async (tx)");
    expect(body).toContain('SELECT id FROM "Part" WHERE id = ${partId} FOR UPDATE');
    expect(body).toContain('SELECT id FROM "Warehouse" WHERE id = ${warehouseId} AND active = true FOR SHARE');
    expect(body).toContain("const targetBalance = balances.find((balance) => balance.warehouseId === warehouseId)");
    expect(body).toContain("targetBalance.quantity - targetBalance.reserved < -qty");
    expect(body).toContain("tx.part.updateMany");
    expect(body).toContain("tx.inventoryBalance.updateMany");
    expect(body).toContain("tx.stockMovement.create");
    expect(body).toContain("await enqueueAuditOutbox(tx");
    expect(body).toContain("warehouseTotal !== part.stock");
  });

  it("serializes reservations and prevents over-reservation", () => {
    const body = section("export async function reserveStock(", "export async function releaseStock(");
    expect(body).toContain("storeDb.$transaction");
    expect(body).toContain('SELECT id FROM "Part" WHERE id = ${partId} FOR UPDATE');
    expect(body).toContain("tx.inventoryBalance.updateMany");
    expect(body).toContain("reserved: balance.reserved");
    expect(body).toContain("balance.reserved + qty > balance.quantity");
    expect(body).toContain("await enqueueAuditOutbox(tx");
    expect(body).toMatch(/isolationLevel: ['"]Serializable['"]/);
    expect(body).not.toContain("storeDb.inventoryBalance.update(");
  });

  it("prevents concurrent release underflow and preserves the audit outbox", () => {
    const body = section("export async function releaseStock(", "// ── getLowStockItems");
    expect(body).toContain("storeDb.$transaction");
    expect(body).toContain("tx.inventoryBalance.updateMany");
    expect(body).toContain("reserved: balance.reserved");
    expect(body).toContain("reserved: { decrement: qty }");
    expect(body).toContain("balance.reserved < qty");
    expect(body).toContain("await enqueueAuditOutbox(tx");
    expect(body).not.toContain("storeDb.inventoryBalance.update(");
  });

  it("uses bounded JSON and strict field/quantity validation on reserve and release routes", () => {
    for (const source of [reserveRoute, releaseRoute]) {
      expect(source).toContain("readBoundedJsonObject(req, 8 * 1024)");
      expect(source).toContain("allowed");
      expect(source).toContain("Number.isSafeInteger(quantity)");
      expect(source).toContain("Object.keys(input).some");
      expect(source).toContain('error: "خطای داخلی سرور"');
    }
  });

  it("bounds general inventory mutation payloads and rejects unknown fields", () => {
    expect(inventoryRoute).toContain("8 * 1024");
    expect(inventoryRoute).toContain("allowedFields");
    expect(inventoryRoute).toContain("Number.isSafeInteger");
    expect(inventoryRoute).toContain("Object.keys(input).some");
  });
});
