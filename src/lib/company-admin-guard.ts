import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/authorization";

/**
 * These routes operate on the global company directory and must never be
 * authorized by a seller/buyer tenant permission alone. Sellers may have
 * company.update for future self-service flows, but that does not grant
 * access to /api/admin/companies/**.
 *
 * Staff identity is resolved only through canonical UserRole → Role rows;
 * User.role and display-role shims are never consulted.
 */
const COMPANY_STAFF_ROLE_KEYS = ["ADMIN", "SUPPORT", "MODERATOR"];

export async function hasInternalStaffRole(
  userId: string | null | undefined,
): Promise<boolean> {
  if (!userId) return false;
  const staffRole = await db.userRole.findFirst({
    where: {
      userId,
      user: { status: "ACTIVE" },
      role: { key: { in: COMPANY_STAFF_ROLE_KEYS } },
    },
    select: { id: true },
  });
  return Boolean(staffRole);
}

export async function requireCompanyStaffPermission(
  permission: string,
): Promise<[{ id: string } | null, NextResponse | null]> {
  const user = await getCurrentUser();
  if (!user) {
    return [
      null,
      NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    ];
  }

  if (!(await hasInternalStaffRole(user.id))) {
    return [
      null,
      NextResponse.json(
        { error: "Forbidden: internal staff access required" },
        { status: 403 },
      ),
    ];
  }

  if (!(await can(user.id, permission))) {
    return [
      null,
      NextResponse.json(
        { error: `Forbidden: requires ${permission}` },
        { status: 403 },
      ),
    ];
  }

  return [{ id: user.id }, null];
}
