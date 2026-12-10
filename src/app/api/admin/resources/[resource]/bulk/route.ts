/**
 * HEAVIX — STEP 09: Bulk Action API
 * POST /api/admin/resources/:resource/bulk
 *
 * Body: { action: "publish", ids: ["id1","id2",...], reason: "..." }
 *
 * Executes a bulk action with partial failure handling.
 * Returns: { succeeded, failed, results: [{id, success, error}] }
 *
 * STEP 11.10 (Authorization Closure):
 *   - Pass `actionDef.permission` to requireAdmin() so non-admin users
 *     with the specific action permission can perform bulk operations.
 *   - Pass `resourceKey` to canBulkAction() so the resource-aware lookup
 *     finds the declared `bulkActions[]` permission (was using the
 *     hardcoded 6-entry map which only knew about listing/user/company).
 */

import { NextResponse, type NextRequest } from 'next/server';
import '@/lib/admin/resource-index';
import { executeBulkAction } from '@/lib/admin/bulk-export-engine';
import { requireAdmin } from '@/lib/admin-guard';
import { hasInternalStaffRole } from '@/lib/company-admin-guard';
import { checkCsrf } from "@/lib/csrf";
import { can, canBulkAction, isAdmin } from '@/lib/authorization';
import { registry } from '@/lib/admin/resource-registry';
import type { TenantAccessContext } from '@/lib/admin/tenant-scope';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ resource: string }> };

// P0 audit: resources that mutate only through dedicated transactional
// APIs and MUST NOT be bulk-mutated via the Universal Resource bulk
// endpoint (which bypasses domain state machines, CAS, and audit trails).
// Mirrors the [id] route's DEDICATED_MUTATION_RESOURCES. buy-requests
// bulk transitions go through bulkTransitionWanted (canonical service).
const DEDICATED_MUTATION_RESOURCES = new Set(['procurement', 'suppliers', 'payments', 'buy-requests']);

// PR-SC-00: resolve server-side tenant access context.
async function resolveTenantCtx(
  userId: string | null,
  config: { ownership?: { moderatePermission?: string } },
): Promise<TenantAccessContext> {
  const admin = userId ? await isAdmin(userId) : false;
  let hasModeratePerm = false;
  if (userId && config.ownership?.moderatePermission) {
    hasModeratePerm = await can(userId, config.ownership.moderatePermission);
  }
  return { userId, isAdmin: admin, hasModeratePerm };
}

export async function POST(req: NextRequest, { params }: Params) {
  const { resource: resourceKey } = await params;
  // P0 audit: dedicated-mutation resources (incl. buy-requests) are
  // 409-blocked from the universal bulk endpoint — they must use their
  // canonical service APIs (bulkTransitionWanted for buy-requests, etc).
  if (DEDICATED_MUTATION_RESOURCES.has(resourceKey)) {
    const perm = resourceKey === 'procurement' ? 'procurement.manage'
      : resourceKey === 'payments' ? 'payment.manage'
      : resourceKey === 'buy-requests' ? 'request.manage'
      : 'store.manage';
    const [, authError] = await requireAdmin(perm);
    if (authError) return authError;
    if (!checkCsrf(req)) {
      return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
    }
    return NextResponse.json(
      { error: 'این منبع فقط از طریق API اختصاصی قابل تغییر است؛ عملیات گروهی Universal غیرفعال است.', code: 'DEDICATED_RESOURCE_BULK_DISABLED' },
      { status: 409 },
    );
  }
  const config = registry.get(resourceKey);
  if (!config) return NextResponse.json({ error: 'Unknown resource' }, { status: 404 });

  const body = await req.json().catch(() => null);
  if (!body?.action || !Array.isArray(body.ids)) {
    return NextResponse.json({ error: 'action and ids[] required' }, { status: 400 });
  }

  // Permission check — find the declared action.
  const actionDef = config.actions?.find(a => a.key === body.action)
    ?? config.bulkActions?.find(ba => ba.key === body.action);
  if (!actionDef) {
    return NextResponse.json({ error: 'Action not defined' }, { status: 400 });
  }

  const [user, authError] = await requireAdmin(actionDef.permission);
  if (authError) return authError;
  if (config.staffOnly && !(await hasInternalStaffRole(user?.id))) {
    return NextResponse.json({ error: 'Forbidden: internal staff access required' }, { status: 403 });
  }
  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }


  const hasPerm = await can(user?.id ?? null, actionDef.permission);
  const canBulk = await canBulkAction(user?.id ?? null, `bulk-${body.action}`, resourceKey);
  if (!hasPerm && !canBulk) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // PR-SC-00: resolve tenant context so executeAction (called per-id inside
  // executeBulkAction) enforces ownership on each item.
  const tenantCtx = await resolveTenantCtx(user?.id ?? null, config);

  // Execute bulk
  const result = await executeBulkAction({
    resourceKey,
    actionKey: body.action,
    ids: body.ids,
    ctx: { userId: user?.id ?? null, reason: body.reason, tenantCtx },
  });

  return NextResponse.json({
    ok: true,
    data: {
      action: result.action,
      total: result.total,
      succeeded: result.succeeded,
      failed: result.failed,
      results: result.results,
      durationMs: result.durationMs,
    },
  });
}
