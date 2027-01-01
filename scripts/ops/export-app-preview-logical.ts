import { open, rm, stat } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import {
  createAppPreviewExportStream,
  parseAppPreviewExportErrorRecord,
  type AppPreviewExportErrorDetails,
  type AppPreviewExportRun,
} from "../../src/lib/backup/app-preview-export-stream";
import {
  getAppPreviewExportPlan,
} from "../../src/lib/backup/app-preview-export-manifest";

type ManifestRecord = {
  type: "manifest";
  format: string;
  source_sha: string;
  workflow_run_id: string;
  workflow_run_attempt: string;
  migration_name: string;
  operation: string;
  export_plan_id: string;
  database: {
    role: string;
    provider_name: string;
    database_name: string;
    database_oid: string;
    system_identifier: string;
  };
  models: string[];
};

type CompleteRecord = {
  type: "complete";
  total_rows: number;
  model_counts: Record<string, number>;
  plaintext_bytes_before_footer: number;
};

type ExportRecord = ManifestRecord | CompleteRecord | {
  type: "row";
  model: string;
  data: Record<string, unknown>;
} | {
  type: "error";
  code: string;
  trace_id: string | null;
  failed_model: string | null;
  total_rows: number;
  total_bytes: number;
  completed_models: number;
};

class AppPreviewExportTerminalError extends Error {
  constructor(readonly details: AppPreviewExportErrorDetails) {
    super("App Preview export stream reported a sanitized terminal failure.");
    this.name = "AppPreviewExportTerminalError";
  }
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error("Missing required workflow input: " + name);
  return value;
}

async function main(): Promise<void> {
  const databaseUrl = required("HEAVIX_APP_PREVIEW_DATABASE_URL");
  const expectedDatabaseName = required("EXPECTED_DATABASE_NAME");
  const expectedDatabaseOid = required("EXPECTED_DATABASE_OID");
  const expectedSystemIdentifier = required("EXPECTED_SYSTEM_IDENTIFIER");
  const sourceSha = required("SOURCE_SHA");
  const repository = required("GITHUB_REPOSITORY");
  const workflowRunId = required("GITHUB_RUN_ID");
  const workflowRunAttempt = required("GITHUB_RUN_ATTEMPT");
  const migrationName = required("MIGRATION_NAME");
  const operation = required("OPERATION") as AppPreviewExportRun["operation"];
  const exportPlanId = required("EXPORT_PLAN_ID");
  const expectedPreHistory = required("PRE_HISTORY");
  const outputPath = path.resolve(required("EXPORT_OUTPUT_PATH"));

  if (!/^[a-f0-9]{40}$/.test(sourceSha)) throw new Error("Invalid source SHA.");
  if (!/^\d+$/.test(workflowRunId) || workflowRunAttempt !== "1") {
    throw new Error("Invalid or rerun GitHub workflow identity.");
  }
  if (!/^\d+$/.test(expectedDatabaseOid) || !/^\d+$/.test(expectedSystemIdentifier)) {
    throw new Error("Invalid protected App Preview database identity pins.");
  }
  if (expectedDatabaseName !== "postgres") throw new Error("Unexpected App Preview database name.");
  const plan = getAppPreviewExportPlan(migrationName, operation);
  if (plan.planId !== exportPlanId) throw new Error("Export plan does not match the selected migration stage.");

  const client = new PrismaClient({
    datasources: { db: { url: databaseUrl } },
  });
  let output: Awaited<ReturnType<typeof open>> | undefined;

  try {
    // The GitHub Environment supplies a direct PostgreSQL URL protected by
    // sslmode=verify-full. Never print it or include it in diagnostics.
    const identity = await client.$queryRaw<Array<{
      database_name: string;
      database_oid: string;
    }>>`
      SELECT current_database()::text AS database_name,
        (SELECT oid::text FROM pg_database WHERE datname = current_database()) AS database_oid
    `;
    const actual = identity[0];
    if (
      !actual ||
      actual.database_name !== expectedDatabaseName ||
      actual.database_oid !== expectedDatabaseOid
    ) {
      throw new Error("Connected PostgreSQL database name/OID did not match the protected App Preview pins.");
    }

    // Verify the exact pre-migration history before opening the export snapshot.
    // The system identifier is a protected out-of-band pin; this least-privilege
    // GitHub database role is not asked to read pg_control_system().
    const historyRows = await client.$queryRaw<Array<{ count: string; names: string }>>`
      SELECT count(*)::text AS count,
        COALESCE(string_agg(migration_name, ',' ORDER BY migration_name), '') AS names
      FROM public."_prisma_migrations"
      WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
    `;
    const expectedCount = expectedPreHistory.length === 0 ? 0 : expectedPreHistory.split(",").length;
    if (
      historyRows[0]?.count !== String(expectedCount) ||
      historyRows[0]?.names !== expectedPreHistory
    ) {
      throw new Error("App Preview migration history did not match the exact pre-migration inventory.");
    }

    const unfinishedRows = await client.$queryRaw<Array<{ unfinished: string; rolled_back: string }>>`
      SELECT
        (SELECT count(*)::text FROM public."_prisma_migrations"
          WHERE finished_at IS NULL AND rolled_back_at IS NULL) AS unfinished,
        (SELECT count(*)::text FROM public."_prisma_migrations"
          WHERE rolled_back_at IS NOT NULL) AS rolled_back
    `;
    if (unfinishedRows[0]?.unfinished !== "0" || unfinishedRows[0]?.rolled_back !== "0") {
      throw new Error("App Preview migration ledger contains unfinished or rolled-back records.");
    }

    await outputPathPreflight(outputPath);
    output = await open(outputPath, "wx", 0o600);

    const run: AppPreviewExportRun = {
      sourceSha,
      repository,
      workflowRunId,
      workflowRunAttempt,
      migrationName,
      operation,
      exportPlanId,
      identity: {
        databaseName: actual.database_name,
        databaseOid: actual.database_oid,
        systemIdentifier: expectedSystemIdentifier,
      },
    };

    const stream = createAppPreviewExportStream(
      client as unknown as Parameters<typeof createAppPreviewExportStream>[0],
      run,
      {
        maxRows: 50_000,
        maxBytes: 50 * 1024 * 1024,
        maxDurationMs: 60_000,
      },
    );

    const decoder = new TextDecoder();
    const seenCounts: Record<string, number> = Object.fromEntries(plan.importOrder.map((model) => [model, 0]));
    let pending = "";
    let manifest: ManifestRecord | null = null;
    let footer: CompleteRecord | null = null;
    let bytesBeforeFooter = 0;
    let recordCount = 0;

    const acceptLine = (line: string): void => {
      if (!line) throw new Error("Export stream contained an empty record.");
      const record = JSON.parse(line) as ExportRecord;
      recordCount += 1;

      if (!manifest) {
        if (record.type !== "manifest") throw new Error("Export stream did not begin with a manifest.");
        manifest = record;
        if (
          manifest.format !== "heavix-app-preview-logical/v1" ||
          manifest.source_sha !== sourceSha ||
          manifest.workflow_run_id !== workflowRunId ||
          manifest.workflow_run_attempt !== workflowRunAttempt ||
          manifest.migration_name !== migrationName ||
          manifest.operation !== operation ||
          manifest.export_plan_id !== exportPlanId ||
          manifest.database.role !== "app-preview" ||
          manifest.database.provider_name !== "heavix-app-preview" ||
          manifest.database.database_name !== expectedDatabaseName ||
          manifest.database.database_oid !== expectedDatabaseOid ||
          manifest.database.system_identifier !== expectedSystemIdentifier ||
          JSON.stringify(manifest.models) !== JSON.stringify(plan.importOrder)
        ) {
          throw new Error("Export manifest did not match the protected App Preview request.");
        }
        bytesBeforeFooter += Buffer.byteLength(line + "\n", "utf8");
        return;
      }

      if (footer) throw new Error("Export stream contained records after its completion footer.");

      if (record.type === "row") {
        if (!Object.prototype.hasOwnProperty.call(seenCounts, record.model)) {
          throw new Error("Export stream contained a model outside the approved manifest.");
        }
        if (!record.data || typeof record.data.id !== "string" || record.data.id.length === 0) {
          throw new Error("Export stream contained a row without a valid id.");
        }
        seenCounts[record.model] += 1;
        bytesBeforeFooter += Buffer.byteLength(line + "\n", "utf8");
        return;
      }

      if (record.type === "error") {
        throw new AppPreviewExportTerminalError(
          parseAppPreviewExportErrorRecord(record, plan.importOrder),
        );
      }
      if (record.type !== "complete") throw new Error("Export stream returned an unknown terminal record.");
      footer = record;
      if (
        !Number.isSafeInteger(footer.total_rows) ||
        footer.total_rows < 0 ||
        footer.plaintext_bytes_before_footer !== bytesBeforeFooter
      ) {
        throw new Error("Export completion footer failed byte/row integrity checks.");
      }
      const reportedModels = footer.model_counts ?? {};
      if (Object.keys(reportedModels).sort().join(",") !== [...plan.importOrder].sort().join(",")) {
        throw new Error("Export completion footer did not report every approved model.");
      }
      let observedRows = 0;
      for (const model of plan.importOrder) {
        if (reportedModels[model] !== seenCounts[model]) {
          throw new Error("Export model row count did not match the completion footer.");
        }
        observedRows += seenCounts[model];
      }
      if (observedRows !== footer.total_rows) {
        throw new Error("Export total row count did not match the streamed rows.");
      }
    };

    for await (const chunk of stream) {
      await output.writeFile(chunk);
      pending += decoder.decode(chunk, { stream: true });
      const lines = pending.split("\n");
      pending = lines.pop() ?? "";
      for (const line of lines) acceptLine(line);
    }
    pending += decoder.decode();
    if (pending.length > 0) throw new Error("Export stream ended without a newline-terminated record.");
    if (!manifest || !footer || recordCount < 2) {
      throw new Error("Export stream ended without both manifest and successful completion footer.");
    }
    await output.sync();
    await output.close();
    output = undefined;

    console.log(JSON.stringify({
      status: "PASS",
      source_sha: sourceSha,
      database_role: "app-preview",
      database_name: expectedDatabaseName,
      migration_name: migrationName,
      operation,
      export_plan_id: exportPlanId,
      total_rows: footer.total_rows,
      model_count: plan.importOrder.length,
      plaintext_bytes: bytesBeforeFooter,
      output_file: path.basename(outputPath),
    }));
  } catch (error) {
    if (output) {
      try { await output.close(); } catch { /* best-effort close before secure cleanup */ }
      output = undefined;
    }
    try { await rm(outputPath, { force: true }); } catch { /* runner temp is removed by the job cleanup step */ }
    if (error instanceof AppPreviewExportTerminalError) {
      // The parser whitelists bounded codes, approved model names and counters.
      // Never print the raw stream record, exception text, SQL, URLs or row data.
      console.error("App Preview logical export terminal failure: " + JSON.stringify(error.details));
    }
    const category = error instanceof Error ? error.name : "UnknownError";
    console.error("FAIL CLOSED: App Preview logical export failed (" + category + "); sensitive diagnostics withheld.");
    throw new Error("App Preview logical export failed; sensitive database diagnostics were withheld.");
  } finally {
    await client.$disconnect();
  }
}

async function outputPathPreflight(filePath: string): Promise<void> {
  const parent = path.dirname(filePath);
  const directoryStat = await stat(parent);
  if (!directoryStat.isDirectory()) throw new Error("Export output directory is unavailable.");
}

main().catch(() => {
  process.exitCode = 1;
});
