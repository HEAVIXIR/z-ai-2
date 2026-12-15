import { PERMISSIONS } from "@/lib/authorization/permissions";

export type AdminRolePermissionAssignment = {
  role: {
    key: string;
    permissions: Array<{ permission: { key: string } }>;
  };
};

export type AdminAccess = {
  isAdmin: boolean;
  permissions: string[];
};

/**
 * Derive admin-role membership and effective permission keys from one
 * already-loaded, active user's RBAC assignments.
 */
export function deriveAdminAccess(userRoles: AdminRolePermissionAssignment[]): AdminAccess {
  const permissions = new Set<string>();
  let isAdmin = false;

  for (const assignment of userRoles) {
    if (assignment.role.key === "ADMIN") {
      isAdmin = true;
      // ADMIN's canonical contract is all current permissions, not only the
      // subset present in a potentially stale RolePermission join table.
      for (const permission of PERMISSIONS) permissions.add(permission);
    }
    for (const grant of assignment.role.permissions) {
      permissions.add(grant.permission.key);
    }
  }

  return { isAdmin, permissions: [...permissions] };
}
