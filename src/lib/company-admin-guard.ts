import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { can, canAny } from "@/lib/authorization";

/**
 * These routes operate on the global company directory and must never be
 * authorized by a seller/buyer tenant permission alone. Sellers may have
 * company.update for future self-service flows, but that does not grant
 * access to /api/admin/companies/**.
 *
 * SUPPORT/MODERATOR can access only the operations their explicit
 * company.* permission grants. ADMIN receives the full permission set.
 */
const COMPANY_STAFF_ACCESS = [
  "admin.access",
  "support.access",
  "moderator.access",
] as const;

export async function requireCompanyStaffPermission(
  permission: string,
): Promise<
  [
    { id: string } | null,
    NextResponse | null,
  ]
> {
  const user = await getCurrentUser();
  if (!user) {
    return [
      null,
      NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    ];
  }

  const isStaff = await canAny(user.id, [...COMPANY_STAFF_ACCESS]);
  if (!isStaff) {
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
