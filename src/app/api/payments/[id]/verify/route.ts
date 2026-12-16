import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/authorization";
import { checkCsrf } from "@/lib/csrf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Legacy status-only reconciliation is deliberately disabled.
 * MANUAL payments must be reviewed through
 * /api/admin/payments/[id]/review after a private receipt is submitted.
 * Provider callbacks must use their own verified provider callback routes.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await requirePermission(user.id, "payment.manage");
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }

  return NextResponse.json(
    {
      error: "Status-only payment reconciliation is disabled. Submit a private receipt and use the dedicated admin review workflow.",
      code: "MANUAL_PAYMENT_REVIEW_REQUIRED",
    },
    { status: 410 },
  );
}
