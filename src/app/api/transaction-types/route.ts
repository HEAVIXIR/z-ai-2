import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminPermission } from "@/lib/auth-helpers/require-admin";
import { checkCsrf } from "@/lib/csrf";
import {
  getActiveTransactionTypes,
  invalidateActiveTransactionTypesCache,
} from "@/lib/transaction-type-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* GET /api/transaction-types — public, ordered by sortOrder. */
export async function GET() {
  try {
    const types = await getActiveTransactionTypes();
    return NextResponse.json(
      { types },
      { headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300" } },
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}

/* POST /api/transaction-types — admin create. */
export async function POST(req: Request) {
  const __auth = await requireAdminPermission("taxonomy.write");
  if (__auth.error) return __auth.error;
  if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  try {
    const body = await req.json().catch(() => ({}));
    const key = String(body.key ?? "").trim().toUpperCase();
    const nameFa = String(body.nameFa ?? "").trim();
    if (!key || !nameFa) {
      return NextResponse.json(
        { error: "key and nameFa are required" },
        { status: 400 },
      );
    }
    const dup = await db.transactionType.findUnique({ where: { key } });
    if (dup) {
      return NextResponse.json(
        { error: "key already exists" },
        { status: 409 },
      );
    }
    const type = await db.transactionType.create({
      data: {
        key,
        nameFa,
        nameEn: body.nameEn ?? null,
        description: body.description ?? null,
        icon: body.icon ?? null,
        active: body.active !== false,
        sortOrder: Number(body.sortOrder) || 0,
      },
    });
    invalidateActiveTransactionTypesCache();
    return NextResponse.json({ ok: true, type });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}
