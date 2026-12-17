import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (file: string) => readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("BuyRequestAttributeValue migration/schema parity", () => {
  it("declares the same updatedAt database default in App and Preview schemas as the migration", () => {
    const schema = read("prisma/schema.prisma");
    const previewSchema = read("prisma/preview-schema.prisma");
    const migration = read("prisma/migrations/20261119160000_wanted_structural_storage/migration.sql");
    const start = schema.indexOf("model BuyRequestAttributeValue {");
    const end = schema.indexOf("\n}", start);
    const model = schema.slice(start, end);
    const previewStart = previewSchema.indexOf("model BuyRequestAttributeValue {");
    const previewEnd = previewSchema.indexOf("\n}", previewStart);
    const previewModel = previewSchema.slice(previewStart, previewEnd);
    expect(model).toContain("updatedAt     DateTime @default(now()) @updatedAt");
    expect(previewModel).toContain("updatedAt     DateTime @default(now()) @updatedAt");
    expect(migration).toContain('"updatedAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP');
  });
});
