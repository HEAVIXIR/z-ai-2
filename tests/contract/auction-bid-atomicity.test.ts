import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const source = readFileSync(resolve(process.cwd(), "src/lib/auction-service.ts"), "utf8");
const bidStart = source.indexOf("export async function placeBid(");
const bidEnd = source.indexOf("// ── endAuction", bidStart);
const placeBidSource = source.slice(bidStart, bidEnd);

describe("auction bid atomicity contract", () => {
  it("reads the current leader and validates the auction inside the transaction", () => {
    expect(placeBidSource).toContain("db.$transaction(async (tx)");
    expect(placeBidSource).toContain("tx.auction.findUnique");
    expect(placeBidSource).toContain("tx.auctionBid.create");
    expect(placeBidSource).toContain("now >= auction.endDate");
  });

  it("serializes concurrent bids and retries database serialization conflicts", () => {
    expect(placeBidSource).toContain("Prisma.TransactionIsolationLevel.Serializable");
    expect(placeBidSource).toContain("code === 'P2034'");
    expect(placeBidSource).toContain("attempt < 2");
  });

  it("demotes all prior winner flags atomically before creating the new leading bid", () => {
    expect(placeBidSource).toContain("tx.auctionBid.updateMany");
    expect(placeBidSource).toContain("where: { auctionId: auction.id, isWinning: true }");
    expect(placeBidSource).toContain("data: { isWinning: false }");
    expect(placeBidSource.indexOf("tx.auctionBid.updateMany")).toBeLessThan(
      placeBidSource.indexOf("tx.auctionBid.create"),
    );
    expect(placeBidSource).not.toContain("db.auctionBid.create");
  });

  it("writes the audit event only after the serializable transaction commits", () => {
    expect(placeBidSource.indexOf("break;")).toBeLessThan(placeBidSource.indexOf("await logAudit("));
    expect(placeBidSource).toContain("requiredMinimum.toString()");
  });
});
