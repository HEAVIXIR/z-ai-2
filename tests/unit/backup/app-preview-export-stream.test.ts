import { describe, expect, it } from "vitest";
import { getAppPreviewExportPlan } from "@/lib/backup/app-preview-export-manifest";
import {
  createAppPreviewExportStream,
  parseAppPreviewExportErrorRecord,
} from "@/lib/backup/app-preview-export-stream";

const migrationName = "20261207130000_sell7_dynamic_attributes_listing_link";
const operation = "RECONCILE_ALREADY_PRESENT" as const;
const plan = getAppPreviewExportPlan(migrationName, operation);

describe("App Preview export error record validation", () => {
  it("returns only bounded safe diagnostics for an approved model", () => {
    const details = parseAppPreviewExportErrorRecord({
      type: "error",
      code: "prisma-p2022",
      trace_id: "trace-not-forwarded",
      failed_model: plan.importOrder[0],
      total_rows: 17,
      total_bytes: 4096,
      completed_models: 3,
      sensitive_sql: "must never be surfaced",
    }, plan.importOrder);

    expect(details).toEqual({
      code: "prisma-p2022",
      failedModel: plan.importOrder[0],
      totalRows: 17,
      totalBytes: 4096,
      completedModels: 3,
    });
    expect(JSON.stringify(details)).not.toContain("sensitive_sql");
    expect(JSON.stringify(details)).not.toContain("trace-not-forwarded");
  });

  it("rejects unapproved model names and unbounded diagnostic values", () => {
    expect(() => parseAppPreviewExportErrorRecord({
      type: "error", code: "prisma-p2022", failed_model: "UnapprovedModel",
      total_rows: 1, total_bytes: 10, completed_models: 1,
    }, plan.importOrder)).toThrow("Invalid App Preview export error record.");

    expect(() => parseAppPreviewExportErrorRecord({
      type: "error", code: "prisma-p2022", failed_model: null,
      total_rows: Number.MAX_SAFE_INTEGER + 1, total_bytes: 10, completed_models: 1,
    }, plan.importOrder)).toThrow("Invalid App Preview export error record.");
  });
});

describe("App Preview export stream", () => {
  it("uses a RepeatableRead transaction and exposes only manifest-backed findMany pages", async () => {
    let isolationLevel = "";
    const calls: string[] = [];
    const transaction: Record<string, unknown> = {
      $executeRaw: async (query: TemplateStringsArray) => {
        expect([
          "SET TRANSACTION READ ONLY",
          "SET LOCAL statement_timeout = '10000ms'",
          "SET LOCAL idle_in_transaction_session_timeout = '10000ms'",
        ]).toContain(query.join(""));
        return 0;
      },
    };

    for (const model of plan.importOrder) {
      const delegateName = plan.manifest[model].delegate;
      let page = 0;
      transaction[delegateName] = {
        findMany: async () => {
          calls.push(model);
          if (model === "Brand" && page++ === 0) return [{ id: "brand-1" }];
          return [];
        },
        deleteMany: async () => {
          throw new Error("write method must never be exposed");
        },
      };
    }

    const database = {
      $transaction: async (callback: (tx: Record<string, unknown>) => Promise<unknown>, options: { isolationLevel: string }) => {
        isolationLevel = options.isolationLevel;
        return callback(transaction);
      },
    };

    const stream = createAppPreviewExportStream(
      database as never,
      {
        sourceSha: "a".repeat(40),
        repository: "HEAVIXIR/z-ai-2",
        workflowRunId: "50640000000",
        workflowRunAttempt: "1",
        identity: { databaseName: "postgres", databaseOid: "12345", systemIdentifier: "67890" },
        migrationName,
        operation,
        exportPlanId: plan.planId,
      },
    );
    const body = await new Response(stream).text();
    const records = body.trim().split("\n").map((line) => JSON.parse(line) as Record<string, unknown>);

    expect(isolationLevel).toBe("RepeatableRead");
    expect(records[0].type).toBe("manifest");
    expect(records[0].export_plan_id).toBe(plan.planId);
    expect(records[0].migration_name).toBe(migrationName);
    expect(records[0].operation).toBe(operation);
    expect(records[0].models).toEqual(plan.importOrder);
    expect(records.some((record) => record.type === "row" && record.model === "Brand")).toBe(true);
    expect(records.at(-1)?.type).toBe("complete");
    expect((records.at(-1)?.total_rows)).toBe(1);
    expect(calls).toContain("Brand");
    expect(calls.length).toBeGreaterThanOrEqual(plan.importOrder.length);
  });
});


describe("App Preview export cancellation and deadline", () => {
  function pendingDatabase() {
    const transaction: Record<string, unknown> = {
      $executeRaw: async () => 0,
    };
    for (const model of plan.importOrder) {
      const delegateName = plan.manifest[model].delegate;
      transaction[delegateName] = { findMany: () => new Promise<never>(() => {}) };
    }
    return {
      $transaction: async (callback: (tx: Record<string, unknown>) => Promise<unknown>) => callback(transaction),
    };
  }

  const run = {
    sourceSha: "a".repeat(40),
    repository: "HEAVIXIR/z-ai-2",
    workflowRunId: "50640000000",
    workflowRunAttempt: "1",
    identity: { databaseName: "postgres", databaseOid: "12345", systemIdentifier: "67890" },
        migrationName,
        operation,
        exportPlanId: plan.planId,
  };

  it("aborts an in-flight page query when the client disconnects", async () => {
    const abort = new AbortController();
    const reader = new Response(createAppPreviewExportStream(pendingDatabase() as never, run, {
      signal: abort.signal,
      maxDurationMs: 30_000,
    })).body!.getReader();
    await reader.read();
    const pending = reader.read();
    abort.abort();
    const terminal = await pending;
    expect(JSON.parse(new TextDecoder().decode(terminal.value)).code).toBe("cancelled");
  });

  it("enforces the export deadline while a page query is pending", async () => {
    const reader = new Response(createAppPreviewExportStream(pendingDatabase() as never, run, {
      maxDurationMs: 5,
    })).body!.getReader();
    await reader.read();
    const terminal = await reader.read();
    expect(JSON.parse(new TextDecoder().decode(terminal.value)).code).toBe("deadline-exceeded");
  });
  it("reports a sanitized Prisma error code and failing model without exception text", async () => {
    const transaction: Record<string, unknown> = {
      $executeRaw: async () => 0,
    };
    for (const model of plan.importOrder) {
      const delegateName = plan.manifest[model].delegate;
      transaction[delegateName] = {
        findMany: async () => {
          if (model === plan.importOrder[0]) {
            const error = new Error("sensitive SQL and row details must not escape") as Error & { code: string };
            error.name = "PrismaClientKnownRequestError";
            error.code = "P2022";
            throw error;
          }
          return [];
        },
      };
    }
    const database = {
      $transaction: async (callback: (tx: Record<string, unknown>) => Promise<unknown>) => callback(transaction),
    };
    const body = await new Response(createAppPreviewExportStream(database as never, {
      sourceSha: "a".repeat(40),
      repository: "HEAVIXIR/z-ai-2",
      workflowRunId: "50640000000",
      workflowRunAttempt: "1",
      identity: { databaseName: "postgres", databaseOid: "12345", systemIdentifier: "67890" },
      migrationName,
      operation,
      exportPlanId: plan.planId,
    }, { traceId: "trace-test" })).text();
    const records = body.trim().split("\n").map((line) => JSON.parse(line) as Record<string, unknown>);
    const terminal = records.at(-1)!;
    expect(terminal.type).toBe("error");
    expect(terminal.code).toBe("prisma-p2022");
    expect(terminal.failed_model).toBe(plan.importOrder[0]);
    expect(terminal.trace_id).toBe("trace-test");
    expect(body).not.toContain("sensitive SQL");
  });

});
