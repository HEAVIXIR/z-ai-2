import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(
  resolve(process.cwd(), "prisma/seed-machine-taxonomy.ts"),
  "utf8",
);
const treeStart = source.indexOf("const TREE: L1[] = [");
const treeEnd = source.indexOf("\n];", treeStart);
if (treeStart < 0 || treeEnd < 0) {
  throw new Error("Could not locate the canonical machine taxonomy TREE.");
}
const tree = source.slice(treeStart, treeEnd);
const roadStart = tree.indexOf('"slug": "road-construction"');
const miningStart = tree.indexOf('"slug": "mining-machinery"');
const drillingStart = tree.indexOf('"slug": "drilling"');
if (roadStart < 0 || miningStart < 0 || drillingStart < 0) {
  throw new Error("Canonical road, mining, or drilling group is missing.");
}
const road = tree.slice(roadStart, miningStart);
const mining = tree.slice(miningStart, drillingStart);

describe("HEAVIX machine taxonomy boundaries", () => {
  it("keeps road construction and mining as separate first-level groups", () => {
    expect(tree).toContain('"slug": "road-construction"');
    expect(tree).toContain('"slug": "mining-machinery"');
    expect(road).not.toContain('"slug": "mining-loader"');
    expect(road).not.toContain('"slug": "mining-dozer"');
    expect(road).not.toContain('"slug": "mining-grader"');
    expect(road).not.toContain('"slug": "quarry-grader"');
  });

  it("keeps the dedicated mining machine families under mining-machinery", () => {
    for (const slug of [
      "excavator-mining",
      "dump-truck",
      "mining-loader",
      "mining-dozer",
      "mining-grader",
    ]) {
      expect(mining, `missing mining family: ${slug}`).toContain(`"slug": "${slug}"`);
    }
  });

  it("does not define duplicate category slugs in the canonical tree", () => {
    const slugs = [...tree.matchAll(/"slug": "([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
