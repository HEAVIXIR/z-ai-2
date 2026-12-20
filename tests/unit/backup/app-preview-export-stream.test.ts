import { describe, expect, it } from "vitest";
import { getAppPreviewExportPlan } from "@/lib/backup/app-preview-export-manifest";
import { createAppPreviewExportStream } from "@/lib/backup/app-preview-export-stream";

const migrationName = "20261207130000_sell7_dynamic_attributes_listing_link";
const operation = "RECONCILE_ALREADY_PRESENT" as const;
const plan = getAppPreviewExportPlan(migrationName, operation);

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
    await expect(pending).rejects.toThrow(/cancelled/i);
  });

  it("enforces the export deadline while a page query is pending", async () => {
    const reader = new Response(createAppPreviewExportStream(pendingDatabase() as never, run, {
      maxDurationMs: 5,
    })).body!.getReader();
    await reader.read();
    await expect(reader.read()).rejects.toThrow(/deadline/i);
  });
});
