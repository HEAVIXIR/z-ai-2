import { describe, expect, it } from "vitest";
import {
  APP_PREVIEW_EXPORT_IMPORT_ORDER,
  APP_PREVIEW_EXPORT_MANIFEST,
} from "@/lib/backup/app-preview-export-manifest";
import { createAppPreviewExportStream } from "@/lib/backup/app-preview-export-stream";

describe("App Preview export stream", () => {
  it("uses a RepeatableRead transaction and exposes only manifest-backed findMany pages", async () => {
    let isolationLevel = "";
    const calls: string[] = [];
    const transaction: Record<string, unknown> = {
      $executeRaw: async (query: TemplateStringsArray) => {
        expect(query.join("")).toBe("SET TRANSACTION READ ONLY");
        return 0;
      },
    };

    for (const model of APP_PREVIEW_EXPORT_IMPORT_ORDER) {
      const delegateName = APP_PREVIEW_EXPORT_MANIFEST[model].delegate;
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
      },
    );
    const body = await new Response(stream).text();
    const records = body.trim().split("\n").map((line) => JSON.parse(line) as Record<string, unknown>);

    expect(isolationLevel).toBe("RepeatableRead");
    expect(records[0].type).toBe("manifest");
    expect(records.some((record) => record.type === "row" && record.model === "Brand")).toBe(true);
    expect(records.at(-1)?.type).toBe("complete");
    expect((records.at(-1)?.total_rows)).toBe(1);
    expect(calls).toContain("Brand");
    expect(calls.length).toBeGreaterThanOrEqual(APP_PREVIEW_EXPORT_IMPORT_ORDER.length);
  });
});
