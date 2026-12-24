import { writeFile, rm } from "node:fs/promises";
import { db } from "../../src/lib/db";
import { createAppPreviewExportStream } from "../../src/lib/backup/app-preview-export-stream";
import { getAppPreviewExportPlan } from "../../src/lib/backup/app-preview-export-manifest";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error("Missing required backup environment: " + name);
  return value;
}

async function main() {
  const sourceSha = required("GITHUB_SHA");
  const runId = required("GITHUB_RUN_ID");
  const runAttempt = required("GITHUB_RUN_ATTEMPT");
  const migrationName = required("MIGRATION_NAME");
  const operation = required("OPERATION") as "RECONCILE_ALREADY_PRESENT" | "APPLY_ONE_PENDING";
  const expectedOid = required("EXPECTED_DATABASE_OID");
  const systemIdentifier = required("EXPECTED_SYSTEM_IDENTIFIER");
  const expectedPlanId = required("EXPORT_PLAN_ID");
  const outputPath = required("EXPORT_OUTPUT_PATH");

  if (!/^[a-f0-9]{40}$/.test(sourceSha) || !/^\d+$/.test(runId) || runAttempt !== "1") {
    throw new Error("Invalid immutable GitHub backup run identity.");
  }
  if (!/^\d+$/.test(expectedOid) || !/^\d+$/.test(systemIdentifier)) {
    throw new Error("Invalid protected App Preview database identity pins.");
  }

  const plan = getAppPreviewExportPlan(migrationName, operation);
  if (plan.planId !== expectedPlanId) throw new Error("Export plan does not match the validated migration stage.");

  const identityRows = await db.$queryRaw<Array<{ database_name: string; database_oid: string }>>`
    SELECT current_database()::text AS database_name,
      (SELECT oid::text FROM pg_database WHERE datname = current_database()) AS database_oid
  `;
  const identity = identityRows[0];
  if (!identity || identity.database_name !== "postgres" || identity.database_oid !== expectedOid) {
    throw new Error("Direct read-only connection did not match the protected App Preview database identity.");
  }
  const roleRows = await db.$queryRaw<Array<{
    rolsuper: boolean; rolcreatedb: boolean; rolcreaterole: boolean; rolreplication: boolean; rolbypassrls: boolean;
  }>>`
    SELECT rolsuper, rolcreatedb, rolcreaterole, rolreplication, rolbypassrls
    FROM pg_roles WHERE rolname = current_user
  `;
  const role = roleRows[0];
  if (!role || role.rolsuper || role.rolcreatedb || role.rolcreaterole || role.rolreplication || role.rolbypassrls) {
    throw new Error("Backup connection role is missing or has elevated PostgreSQL privileges.");
  }

  const stream = createAppPreviewExportStream(
    db as unknown as Parameters<typeof createAppPreviewExportStream>[0],
    {
      sourceSha,
      repository: "HEAVIXIR/z-ai-2",
      workflowRunId: runId,
      workflowRunAttempt: runAttempt,
      migrationName,
      operation,
      exportPlanId: plan.planId,
      identity: {
        databaseName: identity.database_name,
        databaseOid: identity.database_oid,
        systemIdentifier,
      },
    },
    { maxDurationMs: 45_000, maxRows: 50_000, maxBytes: 50 * 1024 * 1024 },
  );

  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  let manifest: Record<string, unknown> | null = null;
  let footer: Record<string, unknown> | null = null;
  try {
    while (true) {
      const result = await reader.read();
      if (result.done) break;
      const chunk = result.value;
      total += chunk.byteLength;
      if (total > 50 * 1024 * 1024) throw new Error("Export exceeded the runner-side byte ceiling.");
      chunks.push(chunk);
      const text = new TextDecoder().decode(chunk);
      for (const line of text.split("\\n")) {
        if (!line) continue;
        const record = JSON.parse(line) as Record<string, unknown>;
        if (!manifest) manifest = record;
        footer = record;
      }
    }
  } finally {
    reader.releaseLock();
  }

  if (!manifest || manifest.type !== "manifest" || !footer || footer.type !== "complete") {
    throw new Error("Export did not end with a verified complete footer; no backup file was created.");
  }
  const bytes = Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)));
  await writeFile(outputPath, bytes, { mode: 0o600, flag: "wx" });
  process.stdout.write("PASS: runner-side read-only RepeatableRead export completed; rows=" +
    String(footer.total_rows) + " bytes=" + String(bytes.byteLength) + "\\n");
}

main()
  .catch(async (error) => {
    await rm(process.env.EXPORT_OUTPUT_PATH ?? "", { force: true }).catch(() => undefined);
    const safe = error instanceof Error ? error.message : "unknown failure";
    process.stderr.write("FAIL CLOSED: " + safe.replace(/[\\r\\n]+/g, " ").slice(0, 240) + "\\n");
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect().catch(() => undefined);
  });
