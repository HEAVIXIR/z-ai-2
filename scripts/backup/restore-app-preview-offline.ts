/**
 * Offline App Preview logical restore. Loopback PostgreSQL 17 only.
 * Age and minisign private keys remain outside GitHub Actions and this repo.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";
import { APP_PREVIEW_EXPORT_FORMAT, getAppPreviewExportPlan, type AppPreviewExportPlan } from "../../src/lib/backup/app-preview-export-manifest";

type ModelSpec = { delegate: string; fields: readonly string[]; fieldTypes: Record<string, { type: string; isList: boolean; isUpdatedAt?: boolean }> };
type Row = Record<string, any>;
const MAX_BYTES = 50 * 1024 * 1024, PAGE_SIZE = 100;
const MIGRATIONS = new Set([
  "20261207130000_sell7_dynamic_attributes_listing_link",
  "20261208190000_monthly_listing_quotas_and_featured_expiry",
  "20261210120000_add_listing_quota_runtime_schema",
  "20261210193000_sell7_b2_upload_grants",
  "20261212120000_add_homepage_layout_settings",
  "20261212130000_add_private_auction_invitations",
]);
const digest = (data: Buffer | string) => createHash("sha256").update(data).digest("hex");
function canonical(value: any): any {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object" && !(value instanceof Date) && !Buffer.isBuffer(value))
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])]));
  return value;
}
function serialize(value: any, meta: { type: string; isList: boolean }): any {
  if (value == null) return null;
  const one = (item: any) => {
    if (item == null) return null;
    switch (meta.type) {
      case "DateTime": return item.toISOString();
      case "BigInt": return item.toString();
      case "Decimal": return item.toString();
      case "Bytes": return Buffer.from(item).toString("base64");
      case "Json": return canonical(item);
      default: return item;
    }
  };
  return meta.isList ? value.map(one) : one(value);
}
function deserialize(value: any, meta: { type: string; isList: boolean }): any {
  if (value == null) return null;
  const one = (item: any) => {
    if (item == null) return null;
    switch (meta.type) {
      case "DateTime": return new Date(item);
      case "BigInt": return BigInt(item);
      case "Decimal": return new Prisma.Decimal(String(item));
      case "Bytes": return Buffer.from(String(item), "base64");
      default: return item;
    }
  };
  return meta.isList ? value.map(one) : one(value);
}
function serializeRow(model: string, row: Row, plan: AppPreviewExportPlan): Row {
  const result: Row = {};
  for (const field of plan.manifest[model].fields) result[field] = serialize(row[field], plan.manifest[model].fieldTypes[field]);
  return result;
}
function deserializeRow(model: string, row: Row, plan: AppPreviewExportPlan): Row {
  assert.deepEqual(Object.keys(row).sort(), [...plan.manifest[model].fields].sort(), model + " field allowlist mismatch");
  const result: Row = {};
  for (const field of plan.manifest[model].fields) result[field] = deserialize(row[field], plan.manifest[model].fieldTypes[field]);
  return result;
}
function localDatabaseUrl(raw: string | undefined): string {
  assert.ok(raw, "DATABASE_URL is required.");
  const url = new URL(raw);
  assert.equal(url.protocol, "postgresql:");
  assert.ok(["localhost", "127.0.0.1", "::1"].includes(url.hostname), "Restore target must be loopback-only.");
  assert.match(decodeURIComponent(url.pathname.replace(/^\/+/, "")), /^heavix_restore_[a-z0-9_]+$/, "Restore DB name must begin with heavix_restore_.");
  return raw;
}
function parseExport(manifestPath: string, plaintextPath: string, ciphertextPath: string) {
  const manifestBytes = readFileSync(manifestPath), manifest = JSON.parse(manifestBytes.toString("utf8"));
  const migrationName = String(manifest.migration_name ?? "");
  const operation = String(manifest.operation ?? "");
  const plan = getAppPreviewExportPlan(migrationName, operation as "RECONCILE_ALREADY_PRESENT" | "APPLY_ONE_PENDING");
  const sourcePreHistory = String(process.env.HEAVIX_SOURCE_PRE_HISTORY_CSV ?? "").split(",");
  const restoreHistory = String(process.env.HEAVIX_RESTORE_HISTORY_CSV ?? "").split(",");
  assert.ok(sourcePreHistory.length > 0 && sourcePreHistory[0].length > 0);
  assert.ok(restoreHistory.length > 0 && restoreHistory[0].length > 0);
  assert.equal(manifest.schema_version, 1);
  assert.equal(manifest.export.plan_id, plan.planId);
  assert.deepEqual(manifest.export.models, plan.importOrder);
  assert.deepEqual(manifest.restore.source_pre_migration_history, sourcePreHistory);
  assert.deepEqual(manifest.restore.schema_migration_history, restoreHistory);
  assert.equal(manifest.source_sha, execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim());
  assert.equal(manifest.workflow_run_attempt, "1");
  assert.equal(manifest.database.role, "app-preview");
  assert.equal(manifest.database.provider_name, "heavix-app-preview");
  assert.equal(manifest.database.database_id, "db_ew8d6duermpt125paxaqorr9");
  assert.equal(manifest.database.name, "postgres");
  assert.match(String(manifest.database.database_oid), /^\d+$/);
  assert.match(String(manifest.database.system_identifier), /^\d+$/);
  assert.equal(manifest.database.system_identifier_source, "protected-out-of-band-pin");
  assert.equal(manifest.backup.provider, "backblaze-b2");
  assert.equal(manifest.backup.encrypted, true);
  assert.equal(manifest.backup.encryption, "age");
  assert.equal(manifest.backup.age_version, "v1.4.0");
  assert.equal(manifest.backup.post_quantum, true);
  assert.equal(manifest.export.format, APP_PREVIEW_EXPORT_FORMAT);
  const ciphertext = readFileSync(ciphertextPath);
  assert.equal(manifest.backup.bytes, ciphertext.length);
  assert.equal(manifest.backup.sha256, digest(ciphertext));
  assert.equal(manifest.backup.object_key, "heavix-migration-backups/app-preview/runs/" + manifest.backup_run_id + "/app-preview.ndjson.age");
  const plaintext = readFileSync(plaintextPath);
  assert.ok(plaintext.length > 0 && plaintext.length <= MAX_BYTES);
  const lines = plaintext.toString("utf8").trimEnd().split("\n"), records = lines.map((line) => JSON.parse(line) as Row);
  assert.ok(records.length >= 2);
  const header = records[0], footer = records[records.length - 1];
  assert.equal(header.type, "manifest");
  assert.equal(header.format, APP_PREVIEW_EXPORT_FORMAT);
  assert.equal(header.source_sha, manifest.source_sha);
  assert.equal(header.repository, "HEAVIXIR/z-ai-2");
  assert.equal(header.workflow_run_id, manifest.backup_run_id);
  assert.equal(header.workflow_run_attempt, manifest.workflow_run_attempt);
  assert.equal(header.migration_name, migrationName);
  assert.equal(header.operation, operation);
  assert.equal(header.export_plan_id, plan.planId);
  assert.deepEqual(header.models, plan.importOrder);
  assert.equal(header.created_at, manifest.export.created_at);
  assert.equal(header.database.database_name, manifest.database.name);
  assert.equal(header.database.database_oid, String(manifest.database.database_oid));
  assert.equal(header.database.system_identifier, String(manifest.database.system_identifier));
  assert.equal(footer.type, "complete");
  const rows: Record<string, Row[]> = Object.fromEntries(plan.importOrder.map((model) => [model, []]));
  const counts: Record<string, number> = Object.fromEntries(plan.importOrder.map((model) => [model, 0]));
  const hashers = Object.fromEntries(plan.importOrder.map((model) => [model, createHash("sha256")]));
  let total = 0, lastModelIndex = -1;
  for (const record of records.slice(1, -1)) {
    assert.equal(record.type, "row");
    assert.ok(Object.prototype.hasOwnProperty.call(plan.manifest, record.model));
    const model = String(record.model), index = plan.importOrder.indexOf(model), data = record.data as Row;
    assert.ok(index >= lastModelIndex, "Rows must follow deterministic import order.");
    lastModelIndex = index;
    assert.ok(typeof data.id === "string" && data.id.length > 0);
    deserializeRow(model, data, plan);
    rows[model].push(data);
    hashers[model].update(JSON.stringify(canonical(data)) + "\n");
    counts[model] += 1;
    total += 1;
  }
  const hashes: Record<string, string> = {};
  for (const model of plan.importOrder) hashes[model] = hashers[model].digest("hex");
  assert.equal(total, footer.total_rows);
  assert.deepEqual(counts, footer.model_counts);
  assert.equal(total, manifest.export.total_rows);
  assert.deepEqual(counts, manifest.export.model_counts);
  assert.equal(footer.plaintext_bytes_before_footer, Buffer.byteLength(lines.slice(0, -1).join("\n") + "\n"));
  return { manifest, manifestSha256: digest(manifestBytes), rows, counts, hashes, total, plan, sourcePreHistory, restoreHistory };
}
async function resetSequences(client: PrismaClient): Promise<number> {
  const rows = await client.$queryRawUnsafe<Array<{ count: number }>>("SELECT COUNT(*)::int AS count FROM pg_class s JOIN pg_depend d ON d.objid=s.oid AND d.classid='pg_class'::regclass AND d.refclassid='pg_class'::regclass AND d.deptype IN ('a','i') JOIN pg_class t ON t.oid=d.refobjid JOIN pg_namespace n ON n.oid=t.relnamespace WHERE s.relkind='S' AND n.nspname=current_schema()");
  await client.$executeRawUnsafe("DO $$ DECLARE r RECORD; max_value BIGINT; BEGIN FOR r IN SELECT s.oid::regclass AS sequence_oid, tn.nspname AS table_schema, t.relname AS table_name, a.attname AS column_name FROM pg_class s JOIN pg_depend d ON d.objid=s.oid AND d.classid='pg_class'::regclass AND d.refclassid='pg_class'::regclass AND d.deptype IN ('a','i') JOIN pg_class t ON t.oid=d.refobjid JOIN pg_namespace tn ON tn.oid=t.relnamespace JOIN pg_attribute a ON a.attrelid=t.oid AND a.attnum=d.refobjsubid WHERE s.relkind='S' AND tn.nspname=current_schema() LOOP EXECUTE format('SELECT MAX(%I)::bigint FROM %I.%I',r.column_name,r.table_schema,r.table_name) INTO max_value; IF max_value IS NULL THEN PERFORM setval(r.sequence_oid,1,false); ELSE PERFORM setval(r.sequence_oid,max_value,true); END IF; END LOOP; END $$");
  return rows[0]?.count ?? 0;
}
async function importRows(client: PrismaClient, rows: Record<string, Row[]>, plan: AppPreviewExportPlan): Promise<void> {
  const self = new Map(plan.selfReferences.map((entry) => [entry.model, entry.fields]));
  await client.$transaction(async (tx) => {
    const delegates = tx as unknown as Record<string, Record<string, any>>;
    for (const model of plan.importOrder) {
      const spec = plan.manifest[model], selfFields = self.get(model) ?? [];
      const data = rows[model].map((row) => {
        const value = deserializeRow(model, row, plan);
        for (const field of selfFields) value[field] = null;
        return value;
      });
      for (let offset = 0; offset < data.length; offset += 500) {
        const batch = data.slice(offset, offset + 500);
        if (batch.length) await delegates[spec.delegate].createMany({ data: batch });
      }
    }
    for (const model of plan.importOrder) {
      const spec = plan.manifest[model], delegate = delegates[spec.delegate];
      const fields = [...(self.get(model) ?? []), ...spec.fields.filter((field) => spec.fieldTypes[field].isUpdatedAt)];
      if (!fields.length) continue;
      for (const encoded of rows[model]) {
        const row = deserializeRow(model, encoded, plan), data: Row = {};
        for (const field of fields) if (row[field] !== null && row[field] !== undefined) data[field] = row[field];
        if (Object.keys(data).length) {
          const result = await delegate.updateMany({ where: { id: row.id }, data });
          assert.equal(result.count, 1, model + " second-pass update count mismatch.");
        }
      }
    }
  }, { isolationLevel: "Serializable", timeout: 240_000, maxWait: 10_000 });
}
async function verify(client: PrismaClient, parsed: ReturnType<typeof parseExport>) {
  const counts: Record<string, number> = {}, hashes: Record<string, string> = {};
  for (const model of parsed.plan.importOrder) {
    const spec = parsed.plan.manifest[model], delegate = (client as any)[spec.delegate];
    counts[model] = await delegate.count();
    const hasher = createHash("sha256"), select = Object.fromEntries(spec.fields.map((field) => [field, true]));
    let cursor: string | undefined;
    while (true) {
      const page = await delegate.findMany({ select, orderBy: { id: "asc" }, take: PAGE_SIZE, ...(cursor ? { where: { id: { gt: cursor } } } : {}) });
      if (!page.length) break;
      for (const row of page) hasher.update(JSON.stringify(canonical(serializeRow(model, row, parsed.plan))) + "\n");
      cursor = String(page[page.length - 1].id);
      if (page.length < PAGE_SIZE) break;
    }
    hashes[model] = hasher.digest("hex");
    assert.equal(counts[model], parsed.counts[model], model + " row count mismatch.");
    assert.equal(hashes[model], parsed.hashes[model], model + " content digest mismatch.");
  }
  const fk = await client.$queryRawUnsafe<Array<{ total: number; unvalidated: number }>>("SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE NOT convalidated)::int AS unvalidated FROM pg_constraint WHERE contype='f' AND connamespace=current_schema()::regnamespace");
  assert.ok(fk[0]?.total > 0);
  assert.equal(fk[0]?.unvalidated, 0);
  const indexes = await client.$queryRawUnsafe<Array<{ invalid: number }>>("SELECT COUNT(*)::int AS invalid FROM pg_index i JOIN pg_class t ON t.oid=i.indrelid JOIN pg_namespace n ON n.oid=t.relnamespace WHERE n.nspname=current_schema() AND (NOT i.indisvalid OR NOT i.indisready)");
  assert.equal(indexes[0]?.invalid, 0);
  const migration = await client.$queryRawUnsafe<Array<{ applied: number; pending: number; rolledBack: number }>>('SELECT COUNT(*) FILTER (WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL)::int AS applied, COUNT(*) FILTER (WHERE finished_at IS NULL AND rolled_back_at IS NULL)::int AS pending, COUNT(*) FILTER (WHERE rolled_back_at IS NOT NULL)::int AS "rolledBack" FROM "_prisma_migrations"');
  const migrationNames = await client.$queryRawUnsafe<Array<{ migration_name: string }>>('SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name');
  assert.deepEqual(migrationNames.map((row) => row.migration_name), parsed.restoreHistory);
  assert.equal(migration[0]?.applied, parsed.restoreHistory.length);
  assert.equal(migration[0]?.pending, 0);
  assert.equal(migration[0]?.rolledBack, 0);
  return { counts, hashes, total: Object.values(counts).reduce((sum, n) => sum + n, 0), fkCount: fk[0].total, invalidIndexes: indexes[0].invalid, migrations: migration[0].applied };
}
async function main(): Promise<void> {
  assert.equal(process.env.HEAVIX_RESTORE_TARGET, "disposable-postgresql-17");
  assert.equal(process.env.HEAVIX_ALLOW_DISPOSABLE_RESTORE, "1");
  const targetUrl = localDatabaseUrl(process.env.DATABASE_URL);
  const manifestPath = process.argv[2], ciphertextPath = process.argv[3], plaintextPath = process.argv[4], attestationPath = process.argv[5];
  assert.ok(manifestPath && ciphertextPath && plaintextPath && attestationPath);
  const migrationName = process.env.MIGRATION_NAME ?? "", operation = process.env.OPERATION ?? "";
  const parsed = parseExport(manifestPath, plaintextPath, ciphertextPath);
  assert.equal(parsed.manifest.migration_name, migrationName);
  assert.equal(parsed.manifest.operation, operation);
  assert.equal(process.env.HEAVIX_EXPORT_PLAN_ID, parsed.plan.planId);
  const client = new PrismaClient({ datasources: { db: { url: targetUrl } } });
  try {
    const version = await client.$queryRawUnsafe<Array<{ version: string }>>("SHOW server_version");
    assert.match(version[0]?.version ?? "", /^17\./, "Restore target must be PostgreSQL 17.");
    for (const model of parsed.plan.importOrder) assert.equal(await (client as any)[parsed.plan.manifest[model].delegate].count(), 0, model + " target table must be empty.");
    const ledger = await client.$queryRawUnsafe<Array<{ count: number }>>('SELECT COUNT(*)::int AS count FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL');
    assert.ok(ledger[0]?.count > 0, "Pinned migration history must be applied.");
    await importRows(client, parsed.rows, parsed.plan);
    const sequenceCount = await resetSequences(client);
    const result = await verify(client, parsed);
    assert.equal(result.total, parsed.total);
    const attestation = {
      schema_version: 1, status: "PASS", source_sha: parsed.manifest.source_sha,
      backup_run_id: parsed.manifest.backup_run_id, database: parsed.manifest.database,
      backup: { object_key: parsed.manifest.backup.object_key, sha256: parsed.manifest.backup.sha256, bytes: parsed.manifest.backup.bytes },
      manifest_sha256: parsed.manifestSha256, migration_name: migrationName, operation,
      source_pre_migration_history: parsed.sourcePreHistory,
      restore: {
        target: "disposable-postgresql-17", target_is_disposable: true,
        database_name: new URL(targetUrl).pathname.replace(/^\/+/, ""), server_version: version[0].version,
        total_rows: result.total, model_counts: result.counts, model_sha256: result.hashes,
        foreign_key_constraints: result.fkCount, invalid_indexes: result.invalidIndexes,
        sequence_count: sequenceCount, applied_migrations: result.migrations,
        applied_migration_names: parsed.restoreHistory,
      },
      created_at: new Date().toISOString(),
    };
    writeFileSync(attestationPath, JSON.stringify(attestation, null, 2) + "\n", { mode: 0o600 });
    process.stdout.write("PASS: independent offline restore verified; signed attestation written locally.\n");
  } finally { await client.$disconnect(); }
}
main().catch((error) => {
  process.stderr.write("FAIL: offline App Preview restore: " + (error instanceof Error ? error.message : "unknown error") + "\n");
  process.exitCode = 1;
});
