/**
 * HEAVIX — Legacy RBAC helpers (kept for backward compatibility)
 *
 * getUserPermissions: resolves User → UserRole → Role → RolePermission → Permission
 * ForbiddenError: HTTP 403 error class
 *
 * The canonical authorization module is at src/lib/authorization/
 */

import { db } from '@/lib/db';
import { deriveAdminAccess } from '@/lib/admin-access';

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

    return deriveAdminAccess(userRoles).permissions;
  } catch (err) {
    console.error('[rbac] getUserPermissions failed:', err);
    return [];
  }
}
