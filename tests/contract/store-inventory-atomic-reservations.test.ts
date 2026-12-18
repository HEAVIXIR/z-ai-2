import { describe, expect, it } from "vitest";
import fs from "node:fs";
const service = fs.readFileSync("src/lib/store-inventory-service.ts", "utf8");
const inventoryRoute = fs.readFileSync("src/app/api/admin/store/inventory/route.ts", "utf8");
const reserveRoute = fs.readFileSync("src/app/api/admin/store/inventory/reserve/route.ts", "utf8");
const releaseRoute = fs.readFileSync("src/app/api/admin/store/inventory/release/route.ts", "utf8");
function section(start: string, end: string) { const from = service.indexOf(start); const to = service.indexOf(end, from); if (from < 0 || to < 0) throw new Error(`Unable to locate section: ${start}`); return service.slice(from, to); }
describe("Store inventory atomic mutation contract", () => {
  it("commits legacy movement, Part.stock CAS, and audit outbox events together", () => {
    const body = section("export async function createMovement(", "// ── listMovements");
    expect(body).toContain("storeDb.$transaction"); expect(body).toContain("tx.part.updateMany"); expect(body).toContain("where: { id: partId, stock: part.stock }"); expect(body).toContain("tx.stockMovement.create"); expect(body).toContain("await enqueueAuditOutbox(tx"); expect(body).not.toContain("storeDb.part.update("); expect(body).not.toContain("await logAudit(");
  });
  it("serializes reservations and prevents over-reservation", () => {
    const body = section("export async function reserveStock(", "export async function releaseStock(");
    expect(body).toContain("storeDb.$transaction"); expect(body).toContain('SELECT id FROM "Part" WHERE id = ${partId} FOR UPDATE'); expect(body).toContain("tx.inventoryBalance.updateMany"); expect(body).toContain("reserved: balance.reserved"); expect(body).toContain("balance.reserved + qty > balance.quantity"); expect(body).toContain("await enqueueAuditOutbox(tx"); expect(body).toMatch(/isolationLevel: [\'"]Serializable[\'"]/); expect(body).not.toContain("storeDb.inventoryBalance.update(");
  });
  it("prevents concurrent release underflow and preserves the audit outbox", () => {
    const body = section("export async function releaseStock(", "// ── getLowStockItems");
    expect(body).toContain("storeDb.$transaction"); expect(body).toContain("tx.inventoryBalance.updateMany"); expect(body).toContain("reserved: balance.reserved"); expect(body).toContain("reserved: { decrement: qty }"); expect(body).toContain("balance.reserved < qty"); expect(body).toContain("await enqueueAuditOutbox(tx"); expect(body).not.toContain("storeDb.inventoryBalance.update(");
  });
  it("does not reduce warehouse quantity below existing reservations", () => {
    const body = section("export async function adjustStock(", "// ── reserveStock");
    expect(body).toContain("const currentReserved = existingBalance?.reserved ?? 0"); expect(body).toContain("Number.isSafeInteger(qty)"); expect(body).toContain("const nextQty = currentQty + qty"); expect(body).toContain("if (nextQty < currentReserved)"); expect(body).toContain("reserved: currentReserved");
  });
  it("uses bounded JSON and strict field/quantity validation on reserve and release routes", () => {
    for (const source of [reserveRoute, releaseRoute]) { expect(source).toContain("readBoundedJsonObject(req, 8 * 1024)"); expect(source).toContain("allowed"); expect(source).toContain("Number.isSafeInteger(quantity)"); expect(source).toContain("Object.keys(input).some"); expect(source).toContain('error: "خطای داخلی سرور"'); }
  });
  it("bounds general inventory mutation payloads and rejects unknown fields", () => { expect(inventoryRoute).toContain("8 * 1024"); expect(inventoryRoute).toContain("allowedFields"); expect(inventoryRoute).toContain("Number.isSafeInteger"); expect(inventoryRoute).toContain("Object.keys(input).some"); });
});
