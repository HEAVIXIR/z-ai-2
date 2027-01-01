import {
  APP_PREVIEW_EXPORT_FORMAT,
  getAppPreviewExportPlan,
  type AppPreviewBackupOperation,
  type AppPreviewExportPlan,
} from "./app-preview-export-manifest";

const PAGE_SIZE = 100;
const DEFAULT_MAX_ROWS = 50_000;
const DEFAULT_MAX_BYTES = 50 * 1024 * 1024;
const DEFAULT_MAX_DURATION_MS = 45_000;
const MAX_TRANSACTION_DURATION_MS = 60_000;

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
  migrationName: string;
  operation: AppPreviewBackupOperation;
  exportPlanId: string;
}

export interface AppPreviewExportErrorDetails {
  code: string;
  failedModel: string | null;
  totalRows: number;
  totalBytes: number;
  completedModels: number;
}

/**
 * Validate the deliberately bounded terminal error record emitted by the
 * export stream. Only approved model identifiers and numeric counters escape.
 */
export function parseAppPreviewExportErrorRecord(
  record: unknown,
  approvedModels: readonly string[],
): AppPreviewExportErrorDetails {
  if (typeof record !== "object" || record === null) {
    throw new Error("Invalid App Preview export error record.");
  }
  const value = record as Record<string, unknown>;
  if (
    value.type !== "error" ||
    typeof value.code !== "string" ||
    !/^[a-z0-9-]{1,64}$/.test(value.code) ||
    !Number.isSafeInteger(value.total_rows) ||
    (value.total_rows as number) < 0 ||
    !Number.isSafeInteger(value.total_bytes) ||
    (value.total_bytes as number) < 0 ||
    !Number.isSafeInteger(value.completed_models) ||
    (value.completed_models as number) < 0 ||
    (value.completed_models as number) > approvedModels.length ||
    !(
      value.failed_model === null ||
      (typeof value.failed_model === "string" && approvedModels.includes(value.failed_model))
    )
  ) {
    throw new Error("Invalid App Preview export error record.");
  }
  return {
    code: value.code,
    failedModel: value.failed_model as string | null,
    totalRows: value.total_rows as number,
    totalBytes: value.total_bytes as number,
    completedModels: value.completed_models as number,
  };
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

function serializeRow(model: string, row: Record<string, unknown>, plan: AppPreviewExportPlan): SerializedRow {
  const spec = plan.manifest[model];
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

function createFindManyOnlyFacade(transaction: ExportTransaction, plan: AppPreviewExportPlan): Record<string, ExportDelegate> {
  const facade: Record<string, ExportDelegate> = Object.create(null) as Record<string, ExportDelegate>;
  for (const model of plan.importOrder) {
    const spec = plan.manifest[model];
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

function waitForAbort<T>(operation: Promise<T>, signal: AbortSignal, deadlineAt: number): Promise<T> {
  if (signal.aborted) return Promise.reject(new Error("App export was cancelled."));
  const remaining = deadlineAt - Date.now();
  if (remaining <= 0) return Promise.reject(new Error("App export deadline exceeded."));
  return new Promise<T>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("App export deadline exceeded."));
    }, remaining);
    const onAbort = () => {
      cleanup();
      reject(new Error("App export was cancelled."));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    operation.then(
      (value) => { cleanup(); resolve(value); },
      (error) => { cleanup(); reject(error); },
    );
  });
}

function classifyAppPreviewExportError(error: unknown): string {
  if (!(error instanceof Error)) return "unknown-error";
  const message = error.message;
  if (message === "App export was cancelled." || message === "App export stream cancelled.") return "cancelled";
  if (message === "App export deadline exceeded.") return "deadline-exceeded";
  if (message === "App export exceeded the configured plaintext byte ceiling.") return "plaintext-byte-ceiling";
  if (message === "App export exceeded the configured total row ceiling.") return "row-ceiling";
  if (message === "Invalid DateTime in App export.") return "invalid-datetime";
  if (message === "Invalid Decimal in App export.") return "invalid-decimal";
  if (message === "Invalid Bytes value in App export.") return "invalid-bytes";
  if (message.startsWith("App export encountered a missing/non-string id in ")) return "invalid-row-id";
  if (message.startsWith("Missing Prisma delegate: ")) return "missing-prisma-delegate";
  if (message.startsWith("Blocked Prisma method on App export facade: ")) return "blocked-prisma-method";
  const prismaCode = (error as Error & { code?: unknown }).code;
  if (typeof prismaCode === "string" && /^P[0-9]{4}$/.test(prismaCode)) return "prisma-" + prismaCode.toLowerCase();
  if (error.name === "PrismaClientInitializationError") return "prisma-initialization";
  if (error.name === "PrismaClientValidationError") return "prisma-validation";
  if (error instanceof TypeError) return "runtime-type-error";
  if (error instanceof RangeError) return "runtime-range-error";
  return "database-or-serialization-failure";
}

export function createAppPreviewExportStream(
  database: ExportDatabase,
  run: AppPreviewExportRun,
  limits: { maxRows?: number; maxBytes?: number; signal?: AbortSignal; maxDurationMs?: number; traceId?: string; onError?: (details: { category: string; totalRows: number; totalBytes: number; completedModels: number; failedModel: string | null }) => void } = {},
): ReadableStream<Uint8Array> {
  const plan = getAppPreviewExportPlan(run.migrationName, run.operation);
  if (run.exportPlanId !== plan.planId) throw new Error("App export plan does not match the selected migration stage.");
  const maxRows = limits.maxRows ?? DEFAULT_MAX_ROWS;
  const maxBytes = limits.maxBytes ?? DEFAULT_MAX_BYTES;
  if (!Number.isSafeInteger(maxRows) || maxRows < 1 || maxRows > DEFAULT_MAX_ROWS) {
    throw new Error("Invalid App export row ceiling.");
  }
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1024 || maxBytes > DEFAULT_MAX_BYTES) {
    throw new Error("Invalid App export byte ceiling.");
  }

  const maxDurationMs = limits.maxDurationMs ?? DEFAULT_MAX_DURATION_MS;
  if (!Number.isSafeInteger(maxDurationMs) || maxDurationMs < 1 || maxDurationMs > MAX_TRANSACTION_DURATION_MS) {
    throw new Error("Invalid App export duration ceiling.");
  }
  const deadlineAt = Date.now() + maxDurationMs;
  const abortController = new AbortController();
  const onExternalAbort = () => abortController.abort(limits.signal?.reason);
  if (limits.signal?.aborted) abortController.abort(limits.signal.reason);
  else limits.signal?.addEventListener("abort", onExternalAbort, { once: true });
  const signal = abortController.signal;
  const encoder = new TextEncoder();
  let cancelled = false;
  const assertActive = () => {
    if (cancelled || signal.aborted) throw new Error("App export stream cancelled.");
    if (Date.now() >= deadlineAt) throw new Error("App export deadline exceeded.");
  };
  return new ReadableStream<Uint8Array>({
    start(controller) {
      void (async () => {
        let totalRows = 0;
        let totalBytes = 0;
        const modelCounts: Record<string, number> = {};
        let activeModel: string | null = null;
        const enqueueRecord = (record: unknown) => {
          assertActive();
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
            migration_name: run.migrationName,
            operation: run.operation,
            export_plan_id: plan.planId,
            created_at: new Date().toISOString(),
            database: {
              role: "app-preview",
              provider_name: "heavix-app-preview",
              database_name: run.identity.databaseName,
              database_oid: run.identity.databaseOid,
              system_identifier: run.identity.systemIdentifier,
            },
            models: plan.importOrder,
          });

          const transaction = database.$transaction(async (transaction) => {
            // PostgreSQL bounds in-flight queries even if a client disconnects.
            await waitForAbort(transaction.$executeRaw`SET TRANSACTION READ ONLY`, signal, deadlineAt);
            await waitForAbort(transaction.$executeRaw`SET LOCAL statement_timeout = '10000ms'`, signal, deadlineAt);
            await waitForAbort(transaction.$executeRaw`SET LOCAL idle_in_transaction_session_timeout = '10000ms'`, signal, deadlineAt);
            const readOnly = createFindManyOnlyFacade(transaction, plan);
            for (const model of plan.importOrder) {
              activeModel = model;
              const spec = plan.manifest[model];
              const delegate = readOnly[model];
              const select = Object.fromEntries(spec.fields.map((field) => [field, true])) as Record<string, true>;
              let cursor: string | undefined;
              let modelCount = 0;

              while (true) {
                assertActive();
                const rows = await waitForAbort(delegate.findMany({
                  select,
                  orderBy: { id: "asc" },
                  take: PAGE_SIZE,
                  ...(cursor ? { where: { id: { gt: cursor } } } : {}),
                }), signal, deadlineAt);
                assertActive();
                if (rows.length === 0) break;

                for (const row of rows) {
                  const id = row.id;
                  if (typeof id !== "string" || id.length === 0) {
                    throw new Error("App export encountered a missing/non-string id in " + model);
                  }
                  enqueueRecord({ type: "row", model, data: serializeRow(model, row, plan) });
                  totalRows += 1;
                  modelCount += 1;
                  if (totalRows > maxRows) throw new Error("App export exceeded the configured total row ceiling.");
                }
                cursor = String(rows[rows.length - 1].id);
                if (rows.length < PAGE_SIZE) break;
              }
              modelCounts[model] = modelCount;
              activeModel = null;
            }
          }, {
            isolationLevel: "RepeatableRead",
            timeout: Math.min(MAX_TRANSACTION_DURATION_MS, maxDurationMs),
            maxWait: 5_000,
          });
          await waitForAbort(transaction, signal, deadlineAt);

          enqueueRecord({
            type: "complete",
            total_rows: totalRows,
            model_counts: modelCounts,
            plaintext_bytes_before_footer: totalBytes,
          });
          assertActive();
          controller.close();
        } catch (error) {
          if (!cancelled) {
            const category = classifyAppPreviewExportError(error);
            const details = {
              category,
              totalRows,
              totalBytes,
              completedModels: Object.keys(modelCounts).length,
              failedModel: activeModel,
            };
            limits.onError?.(details);
            // Emit a bounded, non-sensitive terminal record so callers can
            // distinguish a failed export from a successful stream whose
            // complete footer is missing. Never include exception text or row data.
            try {
              controller.enqueue(encoder.encode(JSON.stringify({
                type: "error",
                code: category,
                trace_id: limits.traceId ?? null,
                failed_model: activeModel,
                total_rows: totalRows,
                total_bytes: totalBytes,
                completed_models: details.completedModels,
              }) + "\n"));
              controller.close();
            } catch {
              controller.error(error);
            }
          }
        } finally {
          limits.signal?.removeEventListener("abort", onExternalAbort);
        }
      })();
    },
    cancel() {
      cancelled = true;
      abortController.abort("client disconnected");
      limits.signal?.removeEventListener("abort", onExternalAbort);
    },
  });
}
