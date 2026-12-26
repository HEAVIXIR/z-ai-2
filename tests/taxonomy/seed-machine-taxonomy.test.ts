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

  it("provides mining-specific third-level variants across operational equipment families", () => {
    const requiredMiningLeafSlugs = [
      "crawler-mining-excavator",
      "hydraulic-mining-excavator",
      "electric-mining-excavator",
      "ultra-class-mining-excavator",
      "wheel-mining-loader",
      "underground-mining-loader",
      "electric-mining-loader",
      "track-mining-dozer",
      "heavy-mining-dozer",
      "ripper-mining-dozer",
      "haul-road-grader",
      "heavy-duty-mining-grader",
      "underground-mining-grader",
      "articulated-mining-grader",
      "bucket-wheel-excavator",
      "dragline-excavator",
      "continuous-miner",
      "longwall-shearer",
      "mine-haul-truck",
      "underground-articulated-truck",
      "mine-water-truck",
      "roof-bolter",
      "mine-scaler",
      "underground-shotcrete-machine",
      "production-drill-rig",
      "long-hole-drill-rig",
      "underground-jumbo-drill",
      "explosive-charging-unit",
      "mine-tire-handler",
      "mine-lubrication-truck",
      "mobile-mining-crusher",
      "mobile-mining-screen",
      "mine-ventilation-fan",
      "mine-dewatering-pump",
    ];
    for (const slug of requiredMiningLeafSlugs) {
      expect(mining, `missing mining subtype: ${slug}`).toContain(`"slug": "${slug}"`);
    }
  });

  it("does not define duplicate category slugs in the canonical tree", () => {
    const slugs = [...tree.matchAll(/"slug": "([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
