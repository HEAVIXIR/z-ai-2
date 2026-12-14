/**
 * HEAVIX — Legacy RBAC helpers (kept for backward compatibility)
 *
 * getUserPermissions: resolves User → UserRole → Role → RolePermission → Permission
 * ForbiddenError: HTTP 403 error class
 *
 * The canonical authorization module is at src/lib/authorization/
 */

import { db } from '@/lib/db';
import { PERMISSIONS } from '@/lib/authorization/permissions';

export class ForbiddenError extends Error {
  readonly statusCode = 403;
  constructor(message = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export async function getUserPermissions(userId: string): Promise<string[]> {
  try {
    const userRoles = await db.userRole.findMany({
      // RBAC grants are effective only for active accounts. Pending and blocked users
      // may still authenticate for limited flows, but cannot exercise permissions.
      where: { userId, user: { status: 'ACTIVE' } },
      select: {
        role: {
          select: {
            key: true,
            permissions: {
              select: { permission: { select: { key: true } } },
            },
          },
        },
      },
    });

    const set = new Set<string>();
    for (const ur of userRoles) {
      // ADMIN is defined by the canonical application matrix as full access.
      // Materialize that contract at runtime so stale RolePermission rows do
      // not silently remove newly-added admin capabilities. The UserRole
      // assignment and ACTIVE-account filter above remain mandatory.
      if (ur.role.key === 'ADMIN') {
        for (const permission of PERMISSIONS) set.add(permission);
      }
      for (const rp of ur.role.permissions) {
        set.add(rp.permission.key);
      }
    }
    return Array.from(set);
  } catch (err) {
    console.error('[rbac] getUserPermissions failed:', err);
    return [];
  }
}
