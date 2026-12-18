import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/authorization";
import { generateAISummary, getComparisonData } from "@/lib/compare-engine";
import { preflightAIRequest, recordAICost } from "@/lib/ai-policy";
import { trackError } from "@/lib/error-tracking";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { COMPARE_AI_SUMMARY } from "@/lib/rate-limit-presets";
import { rateLimitKey } from "@/lib/request-context";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ============================================================
   POST /api/compare/[id]/ai-summary — generate (and cache) a
   Persian AI summary of the comparison. No winner declaration.
   Returns: { summary: string }

   STEP 11.32 R-3 FIX: added getCurrentUser() auth check.
   STEP 11.34 P1-B FIX: added session-ownership check. Previously
   any authenticated user could trigger AI summary generation on
   ANY session ID (cost abuse + the summary is cached on the
   session via aiSummary/aiSummaryAt fields). Now only the session
   owner or an admin can trigger generation.
   ============================================================ */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // STEP 11.32 R-3 FIX: require authentication.
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const limited = rateLimit({
    key: rateLimitKey(user.id, COMPARE_AI_SUMMARY.label),
    limit: COMPARE_AI_SUMMARY.limit,
    windowMs: COMPARE_AI_SUMMARY.windowMs,
  });
  if (!limited.ok) {
    return NextResponse.json(
      { error: "تعداد درخواست‌های خلاصه هوش مصنوعی بیش از حد مجاز است." },
      { status: 429, headers: { "Retry-After": String(retryAfterSeconds(limited.resetAt)), "Cache-Control": "private, no-store" } },
    );
  }
  try {
    const { id } = await params;

    // STEP 11.34 P1-B FIX: session-ownership check. Load the session
    // and verify the authenticated user owns it (or is admin). This
    // prevents cost abuse (triggering LLM calls on other users'
    // sessions) and unauthorized cache mutation (aiSummary/aiSummaryAt
    // are written on the session row).
    const session = await db.comparisonSession.findUnique({
      where: { id },
      select: { id: true, userId: true, status: true, aiSummary: true, aiSummaryAt: true },
    });
    if (!session) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    if (session.status === "ARCHIVED") {
      return NextResponse.json({ error: "Session archived" }, { status: 410 });
    }
    const isOwner = session.userId === user.id;
    const is_admin = await isAdmin(user.id);
    if (!isOwner && !is_admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Reuse a fresh cached result before reserving any model budget.
    const cacheAgeMs = session.aiSummaryAt ? Date.now() - session.aiSummaryAt.getTime() : Number.POSITIVE_INFINITY;
    if (session.aiSummary && cacheAgeMs >= 0 && cacheAgeMs < 15 * 60 * 1000) {
      return NextResponse.json({ summary: session.aiSummary, cached: true }, { headers: { "Cache-Control": "private, no-store" } });
    }

    const comparisonData = await getComparisonData(id);
    if (comparisonData.items.length < 2) {
      return NextResponse.json({ error: "حداقل دو مورد برای خلاصه‌سازی لازم است." }, { status: 400 });
    }
    const inputLength = JSON.stringify(comparisonData).length;
    const preflight = await preflightAIRequest({ taskType: "COMPARE_SUMMARY", user: { id: user.id }, inputLength });
    if (!preflight.ok) {
      return NextResponse.json({ error: preflight.reason }, { status: preflight.statusCode });
    }

    const startedAt = Date.now();
    const summary = await generateAISummary(id, comparisonData);
    const latencyMs = Date.now() - startedAt;
    const estimatedCost = preflight.policy.costCeilingUsd;
    try { await recordAICost("COMPARE_SUMMARY", estimatedCost, user.id); } catch { /* monitored separately */ }
    try {
      await db.aIGatewayLog.create({ data: {
        taskType: "COMPARE_SUMMARY",
        model: preflight.policy.model === "default" ? "z-ai-default" : preflight.policy.model,
        input: JSON.stringify({ comparisonId: id, inputLength }).slice(0, 500),
        output: summary.slice(0, 500),
        latencyMs, cost: estimatedCost, success: true, userId: user.id,
      }});
    } catch { /* logging failure must not discard a completed summary */ }
    return NextResponse.json({ summary, cached: false }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err: unknown) {
    trackError(err, { endpoint: "POST /api/compare/[id]/ai-summary", userId: user.id });
    return NextResponse.json({ error: "خلاصه‌سازی در حال حاضر انجام نشد. لطفاً دوباره تلاش کنید." }, { status: 500 });
  }
}
