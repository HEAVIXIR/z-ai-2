import { getCloudflareContext } from "@opennextjs/cloudflare";
import { db } from "@/lib/db";
import { createAppPreviewExportStream } from "@/lib/backup/app-preview-export-stream";
import { verifyGitHubActionsOidcToken, type GitHubOidcPolicy } from "@/lib/backup/github-oidc";
import { claimGitHubOidcTokenOnce } from "@/lib/backup/app-preview-backup-replay-guard";
import { getAppPreviewExportPlan } from "@/lib/backup/app-preview-export-manifest";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type ExportEnvironment = {
  HEAVIX_BACKUP_EXECUTION_ENABLED?: string;
  HEAVIX_APP_PREVIEW_EXPORT_ENABLED?: string;
  HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE?: string;
  HEAVIX_APP_PREVIEW_DATABASE_OID?: string;
  HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER?: string;
};

const POLICY_BASE = {
  repository: "HEAVIXIR/z-ai-2",
  repositoryId: "1384356443",
  ownerId: "327597280",
  ref: "refs/heads/integration/preview-readiness-workerd-2026-11-15",
  workflowRef: "HEAVIXIR/z-ai-2/.github/workflows/app-preview-backup.yml@refs/heads/integration/preview-readiness-workerd-2026-11-15",
  workflowName: "HEAVIX App Preview encrypted backup",
  environment: "app-preview-backup",
  subject: [
    "repo:HEAVIXIR/z-ai-2:environment:app-preview-backup",
    "repo:HEAVIXIR@327597280/z-ai-2@1384356443:environment:app-preview-backup",
  ],
} satisfies Omit<GitHubOidcPolicy, "audience">;

function jsonError(status: number, message: string): Response {
  return Response.json({ error: message }, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}

export async function POST(request: Request): Promise<Response> {
  const { env } = getCloudflareContext();
  const environment = env as unknown as ExportEnvironment;

  // Fail closed until the dedicated App-only workflow and protected Worker
  // bindings are independently reviewed and explicitly enabled.
  if (
    environment.HEAVIX_BACKUP_EXECUTION_ENABLED !== "true" ||
    environment.HEAVIX_APP_PREVIEW_EXPORT_ENABLED !== "true"
  ) {
    return jsonError(404, "Not found");
  }

  let requestPayload: { migration_name?: unknown; operation?: unknown; source_sha?: unknown };
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > 1024) return jsonError(413, "Request body is too large.");
    requestPayload = JSON.parse(body);
    if (
      !requestPayload ||
      typeof requestPayload !== "object" ||
      Array.isArray(requestPayload) ||
      Object.keys(requestPayload).sort().join(",") !== "migration_name,operation,source_sha" ||
      typeof requestPayload.migration_name !== "string" ||
      typeof requestPayload.operation !== "string" ||
      typeof requestPayload.source_sha !== "string"
    ) return jsonError(400, "A migration-bound export request is required.");
  } catch {
    return jsonError(400, "Invalid migration-bound export request.");
  }

  const databaseOid = environment.HEAVIX_APP_PREVIEW_DATABASE_OID ?? "";
  const systemIdentifier = environment.HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER ?? "";
  if (!/^\d+$/.test(databaseOid) || !/^\d+$/.test(systemIdentifier)) {
    return jsonError(503, "App Preview database identity pins are not configured.");
  }

  const authorization = request.headers.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+([A-Za-z0-9._-]+)$/);
  if (!match) return jsonError(401, "A GitHub Actions OIDC token is required.");

  const policy: GitHubOidcPolicy = {
    ...POLICY_BASE,
    audience: environment.HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE || "heavix-app-preview-export",
  };

  let claims;
  try {
    claims = await verifyGitHubActionsOidcToken(match[1], policy);
  } catch (error) {
    // Emit only a fixed, non-secret reason category. Never log the JWT, claims,
    // authorization header, request body, or provider response.
    const safeReasons = new Set([
      "GitHub OIDC rejected: malformed JWT",
      "GitHub OIDC rejected: unsupported JWT signature",
      "GitHub OIDC rejected: issuer mismatch",
      "GitHub OIDC rejected: audience mismatch",
      "GitHub OIDC rejected: subject mismatch",
      "GitHub OIDC rejected: token expired",
      "GitHub OIDC rejected: token issued outside allowed window",
      "GitHub OIDC rejected: token not yet valid",
      "GitHub OIDC rejected: token lifetime too long",
      "GitHub OIDC rejected: repository mismatch",
      "GitHub OIDC rejected: repository ID mismatch",
      "GitHub OIDC rejected: repository owner mismatch",
      "GitHub OIDC rejected: ref mismatch",
      "GitHub OIDC rejected: workflow ref mismatch",
      "GitHub OIDC rejected: workflow name mismatch",
      "GitHub OIDC rejected: environment mismatch",
      "GitHub OIDC rejected: event is not workflow_dispatch",
      "GitHub OIDC rejected: invalid source SHA",
      "GitHub OIDC rejected: invalid workflow run identity",
      "GitHub OIDC rejected: workflow reruns are not allowed",
      "GitHub OIDC rejected: invalid token ID",
      "GitHub OIDC rejected: GitHub signing keys unavailable",
      "GitHub OIDC rejected: unknown signing key",
      "GitHub OIDC rejected: invalid JWT signature",
    ]);
    const reason = error instanceof Error && safeReasons.has(error.message)
      ? error.message
      : "OIDC verifier runtime failure";
    console.error("[app-preview-export] OIDC verification rejected:", reason);
    return Response.json({ error: "GitHub Actions identity verification failed." }, {
      status: 401,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "X-HEAVIX-OIDC-Rejection": reason,
      },
    });
  }

  let actualIdentity: { database_name: string; database_oid: string; system_identifier: string };
  try {
    // Cluster identity is a protected out-of-band Worker pin. The runtime role
    // needs only ordinary database/catalog access, never elevated monitoring rights.
    // The backup workflow independently compares this pin with its protected GitHub variable.
    const rows = await db.$queryRaw<Array<{ database_name: string; database_oid: string }>>`
      SELECT current_database()::text AS database_name,
        (SELECT oid::text FROM pg_database WHERE datname = current_database()) AS database_oid
    `;
    actualIdentity = { ...rows[0], system_identifier: systemIdentifier };
    if (
      !actualIdentity ||
      actualIdentity.database_name !== "postgres" ||
      actualIdentity.database_oid !== databaseOid ||
      actualIdentity.system_identifier !== systemIdentifier
    ) {
      return jsonError(503, "App Preview database identity did not match the protected pins.");
    }
  } catch {
    return jsonError(503, "App Preview database identity could not be verified.");
  }

  if (requestPayload.source_sha !== claims.sha) {
    return jsonError(403, "Requested source SHA does not match the signed GitHub Actions identity.");
  }
  const migrationName = requestPayload.migration_name as string;
  const operation = requestPayload.operation as "RECONCILE_ALREADY_PRESENT" | "APPLY_ONE_PENDING";
  let exportPlan: ReturnType<typeof getAppPreviewExportPlan>;
  try {
    exportPlan = getAppPreviewExportPlan(migrationName, operation);
  } catch {
    return jsonError(400, "Migration and operation are not an approved App Preview backup stage.");
  }

  let replayAccepted = false;
  try {
    replayAccepted = await claimGitHubOidcTokenOnce(db, claims);
  } catch {
    return jsonError(503, "Backup replay protection is unavailable.");
  }
  if (!replayAccepted) return jsonError(409, "This backup authorization token has already been used.");

  const exportTraceId = crypto.randomUUID();
  try {
    const stream = createAppPreviewExportStream(
      db as unknown as Parameters<typeof createAppPreviewExportStream>[0],
      {
        sourceSha: claims.sha,
        repository: claims.repository,
        workflowRunId: claims.run_id,
        workflowRunAttempt: claims.run_attempt,
        migrationName,
        operation,
        exportPlanId: exportPlan.planId,
        identity: {
          databaseName: actualIdentity.database_name,
          databaseOid: actualIdentity.database_oid,
          systemIdentifier: actualIdentity.system_identifier,
        },
      },
      {
        signal: request.signal,
        traceId: exportTraceId,
        maxDurationMs: 45_000,
        onError: (details) => {
          // Only fixed categories and aggregate counters are logged; never log
          // exception text, row contents, SQL, credentials, or identity pins.
          console.error("[app-preview-export] stream failed", JSON.stringify({
            traceId: exportTraceId,
            ...details,
          }));
        },
      },
    );

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Content-Disposition": 'attachment; filename="heavix-app-preview-export.ndjson"',
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        "Pragma": "no-cache",
        "X-Content-Type-Options": "nosniff",
        "X-Accel-Buffering": "no",
        "X-HEAVIX-Export-Trace-Id": exportTraceId,
        "X-HEAVIX-Export-Format": "heavix-app-preview-logical/v1",
        "X-HEAVIX-Export-Plan": exportPlan.planId,
        "X-HEAVIX-Migration-Name": migrationName,
        "X-HEAVIX-Operation": operation,
        "X-HEAVIX-Source-SHA": claims.sha,
        "X-HEAVIX-Backup-Run-Id": claims.run_id,
        "X-HEAVIX-Database-OID": databaseOid,
        "X-HEAVIX-System-Identifier": systemIdentifier,
      },
    });
  } catch {
    return jsonError(500, "App Preview export could not be started.");
  }
}

export function GET(): Response {
  return jsonError(405, "Method not allowed");
}
