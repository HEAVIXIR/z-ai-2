import {
  APP_PREVIEW_EXPORT_FORMAT,
  APP_PREVIEW_EXPORT_IMPORT_ORDER,
  APP_PREVIEW_EXPORT_MANIFEST,
} from "./app-preview-export-manifest";

const PAGE_SIZE = 100;
const DEFAULT_MAX_ROWS = 50_000;
const DEFAULT_MAX_BYTES = 50 * 1024 * 1024;

type SerializedRow = Record<string, unknown>;
type ExportDelegate = {
  findMany(args: {
    select: Record<string, true>;
    orderBy: { id: "asc" };
    take: number;
    where?: { id: { gt: string } };
  }): Promise<Array<Record<string, unknown>>>;
};
type ExportTransaction = Record<string, unknown> & {
  $executeRaw(query: TemplateStringsArray, ...values: unknown[]): Promise<number>;
};
type ExportDatabase = {
  $transaction<T>(
    callback: (transaction: ExportTransaction) => Promise<T>,
    options: { isolationLevel: "RepeatableRead"; timeout: number; maxWait: number },
  ): Promise<T>;
};

export interface AppPreviewExportIdentity {
  databaseName: string;
  databaseOid: string;
  systemIdentifier: string;
}

export interface AppPreviewExportRun {
  sourceSha: string;
  repository: string;
  workflowRunId: string;
  workflowRunAttempt: string;
  identity: AppPreviewExportIdentity;
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === "object" && !(value instanceof Date) && !(value instanceof Uint8Array)) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, child]) => [key, canonicalize(child)]),
    );
  }
  return value;
}

function bytesToBase64(value: Uint8Array): string {
  let binary = "";
  for (let offset = 0; offset < value.length; offset += 0x8000) {
    binary += String.fromCharCode(...value.subarray(offset, Math.min(offset + 0x8000, value.length)));
  }
  return btoa(binary);
}

function serializeScalar(value: unknown, type: string): unknown {
  if (value === null || value === undefined) return null;
  switch (type) {
    case "BigInt":
      return String(value);
    case "DateTime":
      if (!(value instanceof Date) || Number.isNaN(value.getTime())) throw new Error("Invalid DateTime in App export.");
      return value.toISOString();
    case "Decimal":
      if (typeof value !== "object" || value === null || typeof (value as { toString?: unknown }).toString !== "function") {
        throw new Error("Invalid Decimal in App export.");
      }
      return String(value);
    case "Bytes":
      if (!(value instanceof Uint8Array)) throw new Error("Invalid Bytes value in App export.");
      return bytesToBase64(value);
    case "Json":
      return canonicalize(value);
    default:
      return value;
  }
}

function serializeRow(model: string, row: Record<string, unknown>): SerializedRow {
  const spec = APP_PREVIEW_EXPORT_MANIFEST[model as keyof typeof APP_PREVIEW_EXPORT_MANIFEST];
  const output: SerializedRow = {};
  for (const field of spec.fields) {
    const metadata = spec.fieldTypes[field];
    const value = row[field];
    if (metadata.isList) {
      if (value === null || value === undefined) {
        output[field] = null;
      } else {
        if (!Array.isArray(value)) throw new Error(model + "." + field + " must be a scalar list.");
        output[field] = value.map((item) => serializeScalar(item, metadata.type));
      }
    } else {
      output[field] = serializeScalar(value, metadata.type);
    }
  }
  return output;
}

function createFindManyOnlyFacade(transaction: ExportTransaction): Record<string, ExportDelegate> {
  const facade: Record<string, ExportDelegate> = Object.create(null) as Record<string, ExportDelegate>;
  for (const model of APP_PREVIEW_EXPORT_IMPORT_ORDER) {
    const spec = APP_PREVIEW_EXPORT_MANIFEST[model];
    if (spec.primaryKey.length !== 1 || spec.primaryKey[0] !== "id") {
      throw new Error("App export manifest contains a non-id primary key: " + model);
    }
    const rawDelegate = Reflect.get(transaction, spec.delegate) as object | undefined;
    if (!rawDelegate || typeof rawDelegate !== "object") throw new Error("Missing Prisma delegate: " + model);
    const readOnlyDelegate = new Proxy(Object.create(null) as object, {
      get(_target, property) {
        if (property === "findMany") {
          const method = Reflect.get(rawDelegate, "findMany", rawDelegate);
          if (typeof method !== "function") throw new Error("findMany unavailable for " + model);
          return (...args: unknown[]) => Reflect.apply(method, rawDelegate, args);
        }
        throw new Error("Blocked Prisma method on App export facade: " + model + "." + String(property));
      },
    });
    facade[model] = readOnlyDelegate as ExportDelegate;
  }
  return facade;
}

export function createAppPreviewExportStream(
  database: ExportDatabase,
  run: AppPreviewExportRun,
  limits: { maxRows?: number; maxBytes?: number } = {},
): ReadableStream<Uint8Array> {
  const maxRows = limits.maxRows ?? DEFAULT_MAX_ROWS;
  const maxBytes = limits.maxBytes ?? DEFAULT_MAX_BYTES;
  if (!Number.isSafeInteger(maxRows) || maxRows < 1 || maxRows > DEFAULT_MAX_ROWS) {
    throw new Error("Invalid App export row ceiling.");
  }
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1024 || maxBytes > DEFAULT_MAX_BYTES) {
    throw new Error("Invalid App export byte ceiling.");
  }

  const encoder = new TextEncoder();
  let cancelled = false;
  return new ReadableStream<Uint8Array>({
    start(controller) {
      void (async () => {
        let totalRows = 0;
        let totalBytes = 0;
        const modelCounts: Record<string, number> = {};
        const enqueueRecord = (record: unknown) => {
          if (cancelled) throw new Error("App export stream cancelled.");
          const bytes = encoder.encode(JSON.stringify(record) + "\n");
          totalBytes += bytes.byteLength;
          if (totalBytes > maxBytes) throw new Error("App export exceeded the configured plaintext byte ceiling.");
          controller.enqueue(bytes);
        };

        try {
          enqueueRecord({
            type: "manifest",
            format: APP_PREVIEW_EXPORT_FORMAT,
            schema_version: 1,
            source_sha: run.sourceSha,
            repository: run.repository,
            workflow_run_id: run.workflowRunId,
            workflow_run_attempt: run.workflowRunAttempt,
            created_at: new Date().toISOString(),
            database: {
              role: "app-preview",
              provider_name: "heavix-app-preview",
              database_name: run.identity.databaseName,
              database_oid: run.identity.databaseOid,
              system_identifier: run.identity.systemIdentifier,
            },
            models: APP_PREVIEW_EXPORT_IMPORT_ORDER,
          });

          await database.$transaction(async (transaction) => {
            // Enforce PostgreSQL read-only mode at the transaction level in
            // addition to the findMany-only Prisma facade.
            await transaction.$executeRaw`SET TRANSACTION READ ONLY`;
            const readOnly = createFindManyOnlyFacade(transaction);
            for (const model of APP_PREVIEW_EXPORT_IMPORT_ORDER) {
              const spec = APP_PREVIEW_EXPORT_MANIFEST[model];
              const delegate = readOnly[model];
              const select = Object.fromEntries(spec.fields.map((field) => [field, true])) as Record<string, true>;
              let cursor: string | undefined;
              let modelCount = 0;

              while (true) {
                const rows = await delegate.findMany({
                  select,
                  orderBy: { id: "asc" },
                  take: PAGE_SIZE,
                  ...(cursor ? { where: { id: { gt: cursor } } } : {}),
                });
                if (rows.length === 0) break;

                for (const row of rows) {
                  const id = row.id;
                  if (typeof id !== "string" || id.length === 0) {
                    throw new Error("App export encountered a missing/non-string id in " + model);
                  }
                  enqueueRecord({ type: "row", model, data: serializeRow(model, row) });
                  totalRows += 1;
                  modelCount += 1;
                  if (totalRows > maxRows) throw new Error("App export exceeded the configured total row ceiling.");
                }
                cursor = String(rows[rows.length - 1].id);
                if (rows.length < PAGE_SIZE) break;
              }
              modelCounts[model] = modelCount;
            }
          }, {
            isolationLevel: "RepeatableRead",
            timeout: 120_000,
            maxWait: 10_000,
          });

          enqueueRecord({
            type: "complete",
            total_rows: totalRows,
            model_counts: modelCounts,
            plaintext_bytes_before_footer: totalBytes,
          });
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      })();
    },
    cancel() {
      cancelled = true;
    },
  });
}
