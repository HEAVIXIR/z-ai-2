import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("HEAVIX monthly listing quota proposal", () => {
  const pricing = readFileSync("docs/business/HEAVIX-MARKETPLACE-PRICING-AND-RETENTION.md", "utf8");

  it("records the approved ordinary and featured quotas separately", () => {
    expect(pricing).toContain("| BASIC | 2 | 0 |");
    expect(pricing).toContain("| PRO | 2 | 4 |");
    expect(pricing).toContain("| PREMIUM | 4 | 8 |");
  });

  it("defines calendar-month reset, no restoration after deletion, and server-side enforcement", () => {
    expect(pricing).toContain("Counters reset at the start of each calendar month");
    expect(pricing).toContain("Deleting, unpublishing, rejecting, or archiving a listing does not restore quota.");
    expect(pricing).toContain("Never trust a client-supplied plan, quota, or listing class.");
  });

  it("does not claim quotas are live before schema and transactional enforcement exist", () => {
    expect(pricing).toContain("Implementation status: specified, not yet enforced.");
    expect(pricing).toContain("A schema migration");
  });
});
