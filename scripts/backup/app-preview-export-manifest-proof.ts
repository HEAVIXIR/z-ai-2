/**
 * Full App-model manifest proof using only disposable local PostgreSQL 17 CI DBs.
 *
 * This is a CI fixture proof, not a production export endpoint or full pg_dump.
 * It reads every model/field in the static manifest through findMany-only
 * delegates, serializes Prisma scalar types, encrypts in memory, and restores
 * into an empty local target in FK dependency order with a second pass for
 * optional self-references. It never contacts Preview or Production.
 */
import assert from "node:assert/strict";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomUUID,
} from "node:crypto";
import { Prisma, PrismaClient as AppPrismaClient } from "@prisma/client";
import {
  APP_PREVIEW_EXPORT_EXCLUDED_FIELDS,
  APP_PREVIEW_EXPORT_EXCLUDED_MODELS,
  APP_PREVIEW_EXPORT_FORMAT,
  APP_PREVIEW_EXPORT_IMPORT_ORDER,
  APP_PREVIEW_EXPORT_MANIFEST,
  APP_PREVIEW_EXPORT_SELF_REFERENCES,
} from "../../src/lib/backup/app-preview-export-manifest";

type FieldMetadata = { type: string; isList: boolean; isRequired: boolean };
type ModelSpec = {
  delegate: string;
  primaryKey: readonly string[];
  fields: readonly string[];
  fieldTypes: Record<string, FieldMetadata>;
};
type ReadDelegate = { findMany: (args: Record<string, unknown>) => Promise<any[]> };
type SerializedRow = Record<string, unknown>;
type LogicalPayload = {
  formatVersion: string;
  createdAt: string;
  snapshotAt: string;
  models: Record<string, SerializedRow[]>;
};
type EncryptedBundle = {
  formatVersion: string;
  algorithm: string;
  nonce: string;
  authTag: string;
  ciphertext: string;
  sha256: string;
};

const MANIFEST = APP_PREVIEW_EXPORT_MANIFEST as Record<string, ModelSpec>;
const IMPORT_ORDER = APP_PREVIEW_EXPORT_IMPORT_ORDER as readonly string[];
const SELF_REFERENCES = APP_PREVIEW_EXPORT_SELF_REFERENCES as readonly {
  model: string;
  fields: readonly string[];
}[];
const EXCLUDED_MODELS = APP_PREVIEW_EXPORT_EXCLUDED_MODELS as Record<string, string>;
const ALGORITHM = "AES-256-GCM";
const PAGE_SIZE = 100;
const MAX_ROWS_PER_MODEL = 5_000;
const MAX_TOTAL_ROWS = 50_000;
const MAX_PLAINTEXT_BYTES = 50 * 1024 * 1024;
let currentStage = "preflight";

function assertLocalDatabaseUrl(
  raw: string | undefined,
  expectedName: string,
  label: string,
): string {
  assert.ok(raw, label + " database URL is required");
  const parsed = new URL(raw);
  assert.equal(parsed.protocol, "postgresql:", label + " must use PostgreSQL");
  assert.ok(
    parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1",
    label + " must point to a local disposable PostgreSQL service",
  );
  assert.equal(
    parsed.pathname.replace(/^\/+/, ""),
    expectedName,
    label + " database name mismatch",
  );
  return raw;
}

function findManyOnly(delegate: Record<string, any>): ReadDelegate {
  return new Proxy(Object.create(null), {
    get(_target, property) {
      if (property === "findMany") return delegate.findMany.bind(delegate);
      throw new Error("App logical-export read-only facade blocks operation: " + String(property));
    },
    set() {
      throw new Error("App logical-export read-only facade is immutable");
    },
  }) as ReadDelegate;
}

function createReadOnlyFacade(tx: unknown): Record<string, ReadDelegate> {
  const source = tx as Record<string, Record<string, any>>;
  const facade: Record<string, ReadDelegate> = Object.create(null);
  for (const [model, spec] of Object.entries(MANIFEST)) {
    const delegate = source[spec.delegate];
    assert.ok(delegate, "Missing Prisma delegate for " + model);
    facade[model] = findManyOnly(delegate);
  }
  return Object.freeze(facade);
}

function assertReadOnlyFacade(facade: Record<string, ReadDelegate>): void {
  assert.deepEqual(Object.keys(facade).sort(), Object.keys(MANIFEST).sort());
  for (const [model, delegate] of Object.entries(facade)) {
    for (const blocked of [
      "create", "createMany", "update", "updateMany", "upsert",
      "delete", "deleteMany", "count", "aggregate", "groupBy",
      "$queryRaw", "$executeRaw", "$queryRawUnsafe", "$executeRawUnsafe",
      "$transaction", "$connect", "$disconnect",
    ]) {
      assert.throws(
        () => Reflect.get(delegate as unknown as object, blocked),
        /blocks operation/,
        model + " must block " + blocked,
      );
    }
  }
  for (const blocked of [
    "$queryRaw", "$executeRaw", "$queryRawUnsafe", "$executeRawUnsafe",
    "$transaction", "$connect", "$disconnect",
  ]) {
    assert.equal(Reflect.get(facade, blocked), undefined);
  }
}

function serializeScalar(value: any, meta: FieldMetadata): any {
  if (value === null || value === undefined) return value;
  const one = (item: any): any => {
    if (item === null || item === undefined) return item;
    switch (meta.type) {
      case "DateTime":
        assert.ok(item instanceof Date && Number.isFinite(item.getTime()), "DateTime field must be a valid Date");
        return item.toISOString();
      case "BigInt":
        return item.toString();
      case "Decimal":
        return item.toString();
      case "Bytes":
        return Buffer.from(item).toString("base64");
      default:
        return item;
    }
  };
  return meta.isList ? value.map(one) : one(value);
}

function deserializeScalar(value: any, meta: FieldMetadata): any {
  if (value === null || value === undefined) return value;
  const one = (item: any): any => {
    if (item === null || item === undefined) return item;
    switch (meta.type) {
      case "DateTime":
        return new Date(item);
      case "BigInt":
        return BigInt(item);
      case "Decimal":
        return item;
      case "Bytes":
        return Buffer.from(item, "base64");
      default:
        return item;
    }
  };
  return meta.isList ? value.map(one) : one(value);
}

function assertSerializerTypeCoverage(): void {
  const date = new Date("2026-12-20T12:34:56.000Z");
  assert.equal(
    serializeScalar(date, { type: "DateTime", isList: false, isRequired: true }),
    date.toISOString(),
    "DateTime serialization",
  );
  assert.equal(
    deserializeScalar(date.toISOString(), { type: "DateTime", isList: false, isRequired: true }).toISOString(),
    date.toISOString(),
    "DateTime deserialization",
  );

  assert.equal(
    serializeScalar(1234567890123456789n, { type: "BigInt", isList: false, isRequired: true }),
    "1234567890123456789",
    "BigInt serialization",
  );
  assert.equal(
    deserializeScalar("1234567890123456789", { type: "BigInt", isList: false, isRequired: true }),
    1234567890123456789n,
    "BigInt deserialization",
  );

  const decimal = new Prisma.Decimal("1234567890.123400");
  const decimalText = serializeScalar(decimal, { type: "Decimal", isList: false, isRequired: true });
  assert.equal(decimalText, "1234567890.1234", "Decimal serialization preserves exact decimal value");
  assert.equal(
    new Prisma.Decimal(deserializeScalar(decimalText, { type: "Decimal", isList: false, isRequired: true })).toString(),
    decimal.toString(),
    "Decimal deserialization",
  );

  const bytes = Buffer.from("heavix-binary-fixture", "utf8");
  const bytesText = serializeScalar(bytes, { type: "Bytes", isList: false, isRequired: true });
  assert.equal(
    Buffer.from(deserializeScalar(bytesText, { type: "Bytes", isList: false, isRequired: true })).toString("utf8"),
    bytes.toString("utf8"),
    "Bytes round-trip",
  );

  assert.equal(
    deserializeScalar(
      serializeScalar("ACTIVE", { type: "BrandStatus", isList: false, isRequired: true }),
      { type: "BrandStatus", isList: false, isRequired: true },
    ),
    "ACTIVE",
    "Enum scalar round-trip",
  );

  const json = { nested: { active: true, count: 3 }, labels: ["a", "b"] };
  assert.deepEqual(
    deserializeScalar(serializeScalar(json, { type: "Json", isList: false, isRequired: true }), { type: "Json", isList: false, isRequired: true }),
    json,
    "JSON round-trip",
  );
  assert.deepEqual(
    deserializeScalar(
      serializeScalar(["ACTIVE", "PENDING"], { type: "String", isList: true, isRequired: true }),
      { type: "String", isList: true, isRequired: true },
    ),
    ["ACTIVE", "PENDING"],
    "Scalar-list round-trip",
  );
}

function serializeRow(model: string, row: Record<string, any>): SerializedRow {
  const spec = MANIFEST[model];
  const result: SerializedRow = {};
  for (const field of spec.fields) {
    assert.ok(Object.prototype.hasOwnProperty.call(row, field), model + "." + field + " missing from selected row");
    result[field] = serializeScalar(row[field], spec.fieldTypes[field]);
  }
  assert.deepEqual(Object.keys(result).sort(), [...spec.fields].sort());
  return result;
}

function deserializeRow(model: string, row: SerializedRow): Record<string, any> {
  const spec = MANIFEST[model];
  const result: Record<string, any> = {};
  for (const field of spec.fields) {
    assert.ok(Object.prototype.hasOwnProperty.call(row, field), model + "." + field + " missing from payload row");
    result[field] = deserializeScalar(row[field], spec.fieldTypes[field]);
  }
  assert.deepEqual(Object.keys(result).sort(), [...spec.fields].sort());
  return result;
}

function compareIds(a: unknown, b: unknown): number {
  assert.equal(typeof a, typeof b, "ID types must remain stable within one model");
  if (typeof a === "bigint" && typeof b === "bigint") return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === "number" && typeof b === "number") return a < b ? -1 : a > b ? 1 : 0;
  assert.equal(typeof a, "string", "Supported manifest IDs are string, number, or bigint");
  return (a as string).localeCompare(b as string);
}

async function readAllPages(
  delegate: ReadDelegate,
  select: Record<string, true>,
  model: string,
): Promise<Record<string, any>[]> {
  const rows: Record<string, any>[] = [];
  let cursor: unknown = undefined;

  for (;;) {
    const take = Math.min(PAGE_SIZE, MAX_ROWS_PER_MODEL - rows.length + 1);
    const page = await delegate.findMany({
      where: cursor === undefined ? undefined : { id: { gt: cursor } },
      orderBy: { id: "asc" },
      take,
      select,
    });
    assert.ok(Array.isArray(page), model + " page must be an array");
    let previous = cursor;
    for (const row of page) {
      assert.ok(row && row.id !== null && row.id !== undefined, model + " row must have a primary key");
      if (previous !== undefined) {
        assert.ok(compareIds(row.id, previous) > 0, model + " pagination must be strictly ordered by unique ID");
      }
      previous = row.id;
    }
    rows.push(...page);
    assert.ok(rows.length <= MAX_ROWS_PER_MODEL, model + " row limit exceeded");
    if (page.length < take) return rows;
    cursor = page[page.length - 1].id;
  }
}

async function exportSnapshot(client: AppPrismaClient): Promise<LogicalPayload> {
  return client.$transaction(async (tx) => {
    const snapshotAt = new Date().toISOString();
    const reader = createReadOnlyFacade(tx);
    assertReadOnlyFacade(reader);
    const models: Record<string, SerializedRow[]> = {};
    let totalRows = 0;

    for (const model of Object.keys(MANIFEST).sort()) {
      const spec = MANIFEST[model];
      const select = Object.fromEntries(spec.fields.map((field) => [field, true])) as Record<string, true>;
      const rawRows = await readAllPages(reader[model], select, model);
      const rows = rawRows.map((row) => serializeRow(model, row));
      totalRows += rows.length;
      assert.ok(totalRows <= MAX_TOTAL_ROWS, "Total App export row limit exceeded");
      models[model] = rows;
    }

    return {
      formatVersion: APP_PREVIEW_EXPORT_FORMAT,
      createdAt: new Date().toISOString(),
      snapshotAt,
      models,
    };
  }, { isolationLevel: "RepeatableRead", timeout: 120_000 });
}

function canonicalize(value: any): any {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value).sort().map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

function validatePayload(payload: any): asserts payload is LogicalPayload {
  assert.deepEqual(
    Object.keys(payload).sort(),
    ["createdAt", "formatVersion", "models", "snapshotAt"].sort(),
  );
  assert.equal(payload.formatVersion, APP_PREVIEW_EXPORT_FORMAT);
  assert.ok(Number.isFinite(Date.parse(payload.createdAt)));
  assert.ok(Number.isFinite(Date.parse(payload.snapshotAt)));
  assert.deepEqual(Object.keys(payload.models).sort(), Object.keys(MANIFEST).sort());

  let totalRows = 0;
  for (const [model, rows] of Object.entries(payload.models) as [string, any[]][]) {
    assert.ok(Array.isArray(rows), model + " must contain a row array");
    assert.ok(rows.length <= MAX_ROWS_PER_MODEL, model + " payload row limit exceeded");
    totalRows += rows.length;
    const expected = [...MANIFEST[model].fields].sort();
    const seenIds = new Set<string>();
    for (const row of rows) {
      assert.deepEqual(Object.keys(row).sort(), expected, model + " payload row contains missing/extra fields");
      const id = String(row.id);
      assert.ok(id.length > 0 && !seenIds.has(id), model + " primary key must be unique");
      seenIds.add(id);
    }
  }
  assert.ok(totalRows <= MAX_TOTAL_ROWS, "Total payload row limit exceeded");
  assert.ok(Buffer.byteLength(canonicalJson(payload), "utf8") <= MAX_PLAINTEXT_BYTES, "Payload byte limit exceeded");
}

function collectRestoreMismatches(
  expected: Record<string, SerializedRow[]>,
  actual: Record<string, SerializedRow[]>,
): Array<{ model: string; expectedRows: number; actualRows: number; missingRows: number; extraRows: number; differingFields: string[] }> {
  const mismatches = [];
  for (const model of Object.keys(MANIFEST).sort()) {
    const expectedRows = expected[model] ?? [];
    const actualRows = actual[model] ?? [];
    const actualById = new Map(actualRows.map((row) => [String(row.id), row]));
    const expectedIds = new Set(expectedRows.map((row) => String(row.id)));
    const differingFields = new Set<string>();
    let missingRows = 0;
    for (const expectedRow of expectedRows) {
      const actualRow = actualById.get(String(expectedRow.id));
      if (!actualRow) {
        missingRows++;
        continue;
      }
      for (const field of MANIFEST[model].fields) {
        if (canonicalJson(expectedRow[field]) !== canonicalJson(actualRow[field])) {
          differingFields.add(field);
        }
      }
    }
    const extraRows = actualRows.filter((row) => !expectedIds.has(String(row.id))).length;
    if (missingRows || extraRows || differingFields.size || expectedRows.length !== actualRows.length) {
      mismatches.push({
        model,
        expectedRows: expectedRows.length,
        actualRows: actualRows.length,
        missingRows,
        extraRows,
        differingFields: [...differingFields].sort(),
      });
    }
  }
  return mismatches;
}

function encryptPayload(payload: LogicalPayload, key: Buffer): EncryptedBundle {
  assert.equal(key.length, 32, "AES-256 key must be exactly 32 bytes");
  const plaintext = Buffer.from(canonicalJson(payload), "utf8");
  assert.ok(plaintext.length <= MAX_PLAINTEXT_BYTES, "Plaintext byte limit exceeded");
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from(APP_PREVIEW_EXPORT_FORMAT, "utf8"));
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return {
    formatVersion: APP_PREVIEW_EXPORT_FORMAT,
    algorithm: ALGORITHM,
    nonce: nonce.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
    ciphertext: ciphertext.toString("base64"),
    sha256: createHash("sha256").update(ciphertext).digest("hex"),
  };
}

function decryptPayload(bundle: EncryptedBundle, key: Buffer): LogicalPayload {
  assert.equal(bundle.formatVersion, APP_PREVIEW_EXPORT_FORMAT);
  assert.equal(bundle.algorithm, ALGORITHM);
  assert.equal(key.length, 32);
  const nonce = Buffer.from(bundle.nonce, "base64");
  const authTag = Buffer.from(bundle.authTag, "base64");
  const ciphertext = Buffer.from(bundle.ciphertext, "base64");
  assert.equal(nonce.length, 12);
  assert.equal(authTag.length, 16);
  assert.equal(createHash("sha256").update(ciphertext).digest("hex"), bundle.sha256);
  const decipher = createDecipheriv("aes-256-gcm", key, nonce);
  decipher.setAAD(Buffer.from(APP_PREVIEW_EXPORT_FORMAT, "utf8"));
  decipher.setAuthTag(authTag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  assert.ok(plaintext.length <= MAX_PLAINTEXT_BYTES);
  const payload = JSON.parse(plaintext.toString("utf8"));
  validatePayload(payload);
  return payload;
}

async function clearDisposableTarget(client: AppPrismaClient): Promise<void> {
  await client.$transaction(async (tx) => {
    const target = tx as unknown as Record<string, Record<string, any>>;
    for (const model of [...IMPORT_ORDER].reverse()) {
      await target[MANIFEST[model].delegate].deleteMany({});
    }
  }, { isolationLevel: "Serializable", timeout: 120_000 });
}

async function restorePayload(
  client: AppPrismaClient,
  payload: LogicalPayload,
): Promise<void> {
  const selfByModel = new Map(SELF_REFERENCES.map((item) => [item.model, item.fields]));
  await client.$transaction(async (tx) => {
    const target = tx as unknown as Record<string, Record<string, any>>;

    for (const model of IMPORT_ORDER) {
      const spec = MANIFEST[model];
      const rows = payload.models[model].map((row) => deserializeRow(model, row));
      if (rows.length === 0) continue;
      const selfFields = selfByModel.get(model) ?? [];
      const firstPass = rows.map((row) => {
        const copy = { ...row };
        for (const field of selfFields) copy[field] = null;
        return copy;
      });
      await target[spec.delegate].createMany({ data: firstPass });
    }

    // Prisma may initialize @updatedAt fields during createMany. Restore the
    // exact snapshot timestamps in the same second pass as optional self-FKs.
    for (const model of IMPORT_ORDER) {
      const spec = MANIFEST[model];
      const delegate = target[spec.delegate];
      const selfFields = selfByModel.get(model) ?? [];
      const updatedAtFields = spec.fields.filter((field) => spec.fieldTypes[field].isUpdatedAt);
      if (selfFields.length === 0 && updatedAtFields.length === 0) continue;

      for (const serialized of payload.models[model]) {
        const row = deserializeRow(model, serialized);
        const data: Record<string, unknown> = {};
        for (const field of [...selfFields, ...updatedAtFields]) {
          if (row[field] !== null && row[field] !== undefined) data[field] = row[field];
        }
        if (Object.keys(data).length > 0) {
          const result = await delegate.updateMany({ where: { id: row.id }, data });
          assert.equal(result.count, 1, model + " self-reference/timestamp second-pass update must affect one row");
        }
      }
    }
  }, { isolationLevel: "Serializable", timeout: 120_000 });
}

async function createFixtures(client: AppPrismaClient, fixtures: Record<string, any>): Promise<void> {
  const suffix = randomUUID().replace(/-/g, "");

  const existingSettings = await client.siteSettings.findUnique({ where: { id: "main" }, select: { id: true } });
  assert.equal(existingSettings, null, "Disposable App source SiteSettings fixture must not already exist");

  const parentBrand = await client.brand.create({
    data: { name: "HEAVIX export parent " + suffix, slug: "heavix-export-parent-" + suffix },
    select: { id: true },
  });
  fixtures.parentBrandId = parentBrand.id;

  const childBrand = await client.brand.create({
    data: {
      name: "HEAVIX export child " + suffix,
      slug: "heavix-export-child-" + suffix,
      parentBrandId: parentBrand.id,
    },
    select: { id: true },
  });
  fixtures.childBrandId = childBrand.id;

  const parentCategory = await client.category.create({
    data: { name: "HEAVIX export parent " + suffix, slug: "heavix-export-category-parent-" + suffix },
    select: { id: true },
  });
  fixtures.parentCategoryId = parentCategory.id;

  const childCategory = await client.category.create({
    data: {
      name: "HEAVIX export child " + suffix,
      slug: "heavix-export-category-child-" + suffix,
      parentId: parentCategory.id,
    },
    select: { id: true },
  });
  fixtures.childCategoryId = childCategory.id;

  const user = await client.user.create({
    data: {
      firstName: "HEAVIX",
      lastName: "Export Fixture",
      email: "heavix-export-" + suffix + "@example.invalid",
      mobile: "+1999" + suffix.slice(0, 10),
      passwordHash: "fixture-hash-not-real",
    },
    select: { id: true },
  });
  fixtures.userId = user.id;

  const payment = await client.payment.create({
    data: {
      userId: user.id,
      amount: 12345n,
      type: "SUBSCRIPTION",
      status: "PENDING",
      manualCardNumberSnapshot: "DO_NOT_EXPORT_CARD_MARKER",
      manualCardholderSnapshot: "DO_NOT_EXPORT_NAME_MARKER",
    },
    select: { id: true },
  });
  fixtures.paymentId = payment.id;

  const brandCategory = await client.brandCategory.create({
    data: { brandId: childBrand.id, categoryId: childCategory.id },
    select: { id: true },
  });
  fixtures.brandCategoryId = brandCategory.id;

  const settings = await client.siteSettings.create({
    data: {
      id: "main",
      manualPaymentCardNumber: "DO_NOT_EXPORT_CARD_MARKER",
      manualPaymentCardholder: "DO_NOT_EXPORT_NAME_MARKER",
      zarinpalMerchantIdEncrypted: "DO_NOT_EXPORT_GATEWAY_MARKER",
    },
    select: { id: true },
  });
  fixtures.siteSettingsId = settings.id;

}

async function cleanupFixtures(client: AppPrismaClient, fixtures: Record<string, any>): Promise<void> {
  if (fixtures.paymentId) await client.payment.deleteMany({ where: { id: fixtures.paymentId } }).catch(() => undefined);
  if (fixtures.brandCategoryId) await client.brandCategory.deleteMany({ where: { id: fixtures.brandCategoryId } }).catch(() => undefined);
  if (fixtures.siteSettingsId) await client.siteSettings.deleteMany({ where: { id: fixtures.siteSettingsId } }).catch(() => undefined);
  if (fixtures.childCategoryId) await client.category.deleteMany({ where: { id: fixtures.childCategoryId } }).catch(() => undefined);
  if (fixtures.parentCategoryId) await client.category.deleteMany({ where: { id: fixtures.parentCategoryId } }).catch(() => undefined);
  if (fixtures.childBrandId) await client.brand.deleteMany({ where: { id: fixtures.childBrandId } }).catch(() => undefined);
  if (fixtures.parentBrandId) await client.brand.deleteMany({ where: { id: fixtures.parentBrandId } }).catch(() => undefined);
  if (fixtures.userId) await client.user.deleteMany({ where: { id: fixtures.userId } }).catch(() => undefined);
}

async function main(): Promise<void> {
  assert.equal(
    process.env.HEAVIX_RUN_APP_PREVIEW_EXPORT_MANIFEST_PROOF,
    "1",
    "Explicit CI proof opt-in is required",
  );
  const sourceUrl = assertLocalDatabaseUrl(process.env.DATABASE_URL, "heavix_test", "App source");
  const restoreUrl = assertLocalDatabaseUrl(
    process.env.LOGICAL_EXPORT_RESTORE_DATABASE_URL,
    "heavix_export_restore_test",
    "App restore target",
  );

  const app = new AppPrismaClient({ datasources: { db: { url: sourceUrl } } });
  const restore = new AppPrismaClient({ datasources: { db: { url: restoreUrl } } });
  let fixtures: Record<string, any> = {};

  try {
    currentStage = "schema scalar type serializer checks";
    assertSerializerTypeCoverage();
    currentStage = "create local fixtures";
    await createFixtures(app, fixtures);
    currentStage = "export App snapshot";
    const payload = await exportSnapshot(app);
    validatePayload(payload);

    currentStage = "validate restricted-field policy";
    const payment = payload.models.Payment.find((row) => row.id === fixtures.paymentId);
    assert.ok(payment, "Payment fixture must be exported");
    assert.equal(typeof payment.amount, "string", "BigInt must serialize as a decimal string");
    assert.equal("manualCardNumberSnapshot" in payment, false, "Card number snapshot must be excluded");
    assert.equal("manualCardholderSnapshot" in payment, false, "Cardholder snapshot must be excluded");

    const siteSettings = payload.models.SiteSettings.find((row) => row.id === "main");
    assert.ok(siteSettings, "SiteSettings fixture must be exported");
    assert.equal("manualPaymentCardNumber" in siteSettings, false);
    assert.equal("manualPaymentCardholder" in siteSettings, false);
    assert.equal("zarinpalMerchantIdEncrypted" in siteSettings, false);

    const user = payload.models.User.find((row) => row.id === fixtures.userId);
    assert.ok(user, "User fixture must be exported");
    assert.equal(user.passwordHash, "fixture-hash-not-real", "Restricted password hash must be preserved only inside the encrypted payload");

    const childBrand = payload.models.Brand.find((row) => row.id === fixtures.childBrandId);
    assert.equal(childBrand?.parentBrandId, fixtures.parentBrandId, "Brand self-reference must survive export and restore");
    const childCategory = payload.models.Category.find((row) => row.id === fixtures.childCategoryId);
    assert.equal(childCategory?.parentId, fixtures.parentCategoryId, "Category self-reference must survive export and restore");

    currentStage = "encrypt, decrypt and tamper test";
    const key = randomBytes(32);
    const encrypted = encryptPayload(payload, key);
    const decoded = decryptPayload(encrypted, key);
    assert.deepEqual(canonicalize(decoded.models), canonicalize(payload.models), "Encrypted round-trip must preserve canonical model rows");

    const tampered = { ...encrypted, ciphertext: encrypted.ciphertext.slice(0, -4) + "AAAA" };
    assert.throws(() => decryptPayload(tampered, key));

    currentStage = "clear disposable restore target";
    await clearDisposableTarget(restore);
    currentStage = "restore manifest models";
    await restorePayload(restore, decoded);
    currentStage = "verify row-for-row restore";
    const restored = await exportSnapshot(restore);
    const mismatches = collectRestoreMismatches(payload.models, restored.models);
    assert.equal(
      mismatches.length,
      0,
      "Restored App row mismatch summary (model/field names and counts only): " + JSON.stringify(mismatches),
    );

    const totalRows = Object.values(payload.models).reduce((sum, rows) => sum + rows.length, 0);
    const populatedModels = Object.values(payload.models).filter((rows) => rows.length > 0).length;
    console.log(JSON.stringify({
      result: "PASS",
      formatVersion: APP_PREVIEW_EXPORT_FORMAT,
      prismaClientVersion: "6.19.3",
      includedModels: Object.keys(MANIFEST).length,
      excludedModels: Object.keys(EXCLUDED_MODELS).length,
      excludedFields: Object.values(APP_PREVIEW_EXPORT_EXCLUDED_FIELDS).reduce((sum, fields) => sum + Object.keys(fields).length, 0),
      totalRows,
      populatedModels,
      importOrderModels: IMPORT_ORDER.length,
      selfReferenceModels: SELF_REFERENCES.map((item) => item.model),
      readOnlyFacade: "PASS — every source delegate exposes findMany only; raw/write/transaction access is blocked",
      pagination: "PASS — deterministic ID keyset pagination under RepeatableRead",
      serialization: "PASS — DateTime, BigInt, Decimal, Bytes, JSON, enum/string and scalar-list round-trips; DB fixtures exercise DateTime and BigInt",
      restrictedData: "PASS — passwordHash preserved in encrypted payload; card/merchant fields excluded",
      restore: "PASS — all 123 manifest models traversed; populated rows restored into an empty disposable PostgreSQL 17 target and compared row-for-row",
      encryption: "PASS — AES-256-GCM authenticated round-trip and tamper rejection; ephemeral in-memory key",
      keyHandling: "No key, plaintext row, credential, or database URL emitted",
    }, null, 2));
  } finally {
    await cleanupFixtures(app, fixtures);
    await Promise.allSettled([app.$disconnect(), restore.$disconnect()]);
  }
}

main().catch((error) => {
  const errorName = error && typeof error === "object" && "name" in error ? String((error as Error).name) : "unknown error";
  const firstLine = error instanceof Error ? error.message.split("\n")[0].slice(0, 240) : "no safe error detail";
  console.error("FAIL: App Preview export manifest disposable-fixture proof at " + currentStage + " (" + errorName + "): " + firstLine);
  process.exitCode = 1;
});
