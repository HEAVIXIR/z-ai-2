import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (relativePath: string) =>
  readFileSync(path.join(root, relativePath), "utf8");

type ModelFields = Map<string, string[]>;

function parseSchema(source: string): ModelFields {
  const models: ModelFields = new Map();
  const blocks = source.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm);

  for (const block of blocks) {
    const [, modelName, body] = block;
    const fields: string[] = [];
    for (const rawLine of body.split("\n")) {
      const line = rawLine.trim();
      if (!line || line.startsWith("//") || line.startsWith("@@")) continue;
      const match = line.match(/^(\w+)\s+[A-Za-z_][A-Za-z0-9_]*(?:\[\])?(?:\?)?\s*/);
      if (match) fields.push(match[1]);
    }
    expect(models.has(modelName), `Duplicate Prisma model: ${modelName}`).toBe(false);
    models.set(modelName, fields);
  }

  return models;
}

function parseInventorySection(
  document: string,
  sectionHeading: string,
  nextSectionHeading: string,
): ModelFields {
  const start = document.indexOf(sectionHeading);
  const end = document.indexOf(nextSectionHeading, start + sectionHeading.length);
  expect(start, `Missing inventory section: ${sectionHeading}`).toBeGreaterThanOrEqual(0);
  expect(end, `Missing next section after: ${sectionHeading}`).toBeGreaterThan(start);

  const section = document.slice(start, end);
  const models: ModelFields = new Map();
  let currentModel: string | null = null;
  let fields: string[] = [];
  let scalarSeen = false;
  let relationSeen = false;

  const save = () => {
    if (!currentModel) return;
    expect(scalarSeen, `${currentModel} has no scalar-field inventory line`).toBe(true);
    expect(relationSeen, `${currentModel} has no relation-field inventory line`).toBe(true);
    expect(models.has(currentModel), `Duplicate inventory model: ${currentModel}`).toBe(false);
    expect(new Set(fields).size, `${currentModel} has duplicate inventory fields`).toBe(fields.length);
    models.set(currentModel, fields);
  };

  for (const line of section.split("\n")) {
    const heading = line.match(/^### (\w+)$/);
    if (heading) {
      save();
      currentModel = heading[1];
      fields = [];
      scalarSeen = false;
      relationSeen = false;
      continue;
    }

    const fieldLine = line.match(/^- (?:Scalar|Relation) fields \(\d+\): (.*)$/);
    if (fieldLine && currentModel) {
      if (line.startsWith("- Scalar fields")) scalarSeen = true;
      else relationSeen = true;

      const value = fieldLine[1].trim();
      if (value !== "—") {
        for (const entry of value.split(", ")) {
          const field = entry.match(/^([A-Za-z_]\w*):/);
          expect(field, `Malformed inventory field for ${currentModel}: ${entry}`).not.toBeNull();
          fields.push(field![1]);
        }
      }
    }
  }

  save();
  return models;
}

function expectInventoryMatchesSchema(
  schemaPath: string,
  heading: string,
  nextHeading: string,
  expectedModelCount: number,
): void {
  const schema = parseSchema(read(schemaPath));
  const inventory = parseInventorySection(
    read("docs/ops/APP-STORE-LOGICAL-EXPORT-INVENTORY.md"),
    heading,
    nextHeading,
  );

  expect(schema.size).toBe(expectedModelCount);
  expect(inventory.size).toBe(expectedModelCount);
  expect([...inventory.keys()].sort()).toEqual([...schema.keys()].sort());

  for (const [model, schemaFields] of schema) {
    const inventoryFields = inventory.get(model);
    expect(inventoryFields, `Missing inventory model: ${model}`).toBeDefined();
    expect([...inventoryFields!].sort()).toEqual([...schemaFields].sort());
  }
}

describe("App + Store logical-export schema inventory", () => {
  it("lists every App Prisma model and every scalar/relation field exactly once", () => {
    expectInventoryMatchesSchema(
      "prisma/schema.prisma",
      "## App model and field inventory",
      "## Store model and field inventory",
      132,
    );
  });

  it("lists every Store Prisma model and every scalar/relation field exactly once", () => {
    expectInventoryMatchesSchema(
      "prisma/store/schema.prisma",
      "## Store model and field inventory",
      "## Next required review",
      34,
    );
  });
});
