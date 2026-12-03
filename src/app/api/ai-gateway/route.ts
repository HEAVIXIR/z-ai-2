import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { AI } from "@/lib/rate-limit-presets";
import { getClientIp, rateLimitKey } from "@/lib/request-context";
import {
  preflightAIRequest,
  recordAICost,
  getAIBudget,
} from "@/lib/ai-policy";
import { logAudit } from "@/lib/audit";
import { trackError } from "@/lib/error-tracking";
import { getAIProvider } from "@/lib/ai-provider-router";
import { readBoundedJson } from "@/lib/read-bounded-json";
import { resolveSubscriptionEntitlements } from "@/lib/subscriptions/entitlements";
import { isAdmin } from "@/lib/authorization";

import {
  validateLLMJson,
  listingBuilderSchema,
  moderationSchema,
  MAX_LISTING_BUILDER_OUTPUT_CHARS,
  MAX_MODERATION_OUTPUT_CHARS,
} from "@/lib/ai-gateway-validation";

/* ============================================================
   POST /api/ai-gateway
   Central AI task router — all AI requests go through here.

   Priority #54, #56: unified gateway with logging + cost tracking.
   P0-7 (HEAVIX-SECURITY-BASELINE-V1.md §8): POLICY-CONTROLLED
   gateway. Every request must pass five gates BEFORE the LLM is
   invoked:

       1. Rate limit   (existing, AI preset)
       2. Task policy  (active row in AITaskPolicy)
       3. Auth         (role ∈ allowedRoles, ADMIN always)
       4. Quota        (per-user hourly + daily call count)
       5. Budget       (global daily/monthly USD spend cap)
   ─ plus input-size cap + per-call timeout enforced here.

   Body: { task: "SEARCH"|"LISTING_BUILDER"|"PRICE_ANALYSIS"|
              "MARKET_ANALYST"|"SELLER_ASSISTANT"|"SCRAPER"|
              "MODERATION"|"SEMANTIC_SEARCH",
           input: any }
   ============================================================ */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const startTime = Date.now();

  // ── Rate limit (P0-6) — applied before any LLM call ──
  // Authenticated users are throttled by userId; anonymous by IP.
  const user = await getCurrentUser();
  // STEP 11.33 R-3-A1 FIX: the AI Gateway is now fail-closed for
  // anonymous. Previously, `adminOk` was computed but never passed to
  // preflight — so anonymous callers bypassed checkAIAuth via the
  // `roles.includes("ADMIN")` branch. Now checkAIAuth denies null
  // users unconditionally, and we 401 here before any policy lookup.
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const actorId = user.id;
  const ip = getClientIp(req);
  const rlKey = rateLimitKey(actorId, AI.label);
  const rl = rateLimit({
    key: rlKey,
    limit: AI.limit,
    windowMs: AI.windowMs,
  });
  if (!rl.ok) {
    return NextResponse.json(
      {
        error: "درخواست بیش از حد. بعداً تلاش کنید.",
        retryAfter: retryAfterSeconds(rl.resetAt),
      },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfterSeconds(rl.resetAt)) },
      },
    );
  }

  // ── Bounded body read (before JSON parsing / policy / provider) ──
  // The stream reader enforces a hard 64 KiB byte ceiling even when
  // Content-Length is absent or inaccurate. Oversized bodies are cancelled
  // and rejected before parsing, budget reservation, DB logging, or LLM calls.
  const parsedBody = await readBoundedJson<unknown>(req);
  if (!parsedBody.ok) {
    return NextResponse.json(
      { error: parsedBody.error },
      { status: parsedBody.status },
    );
  }
  const body = parsedBody.value;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  const { task, input } = body as {
    task?: unknown;
    input?: { query?: unknown; description?: unknown; text?: unknown } | null;
  };

  if (!task || typeof task !== "string") {
    return NextResponse.json({ error: "task required" }, { status: 400 });
  }

  // Subscription entitlement gate: SELLER_ASSISTANT is a Premium-only
  // product capability. Keep the independent AITaskPolicy/RBAC/quota/
  // budget preflight below intact; subscription access never bypasses it.
  if (task === "SELLER_ASSISTANT" && !(await isAdmin(user.id))) {
    const entitlements = await resolveSubscriptionEntitlements(user.id);
    if (!entitlements.active || !entitlements.aiAssistantAccess) {
      await logAudit({
        actorId: user.id,
        actorType: "USER",
        action: "subscription.feature.denied",
        entityType: "SubscriptionFeature",
        entityId: "aiAssistantAccess",
        before: { task },
        after: { denied: true, required: "PREMIUM", planCode: entitlements.planCode },
        ip,
        reason: "AI assistant requires an active plan with AI assistant entitlement",
      });
      return NextResponse.json(
        { error: "این قابلیت فقط برای اشتراک دارای دسترسی دستیار هوشمند فعال است." },
        { status: 403 },
      );
    }
  }

  // ── P0-7 Policy pre-flight (auth + quota + budget + size) ───
  // The raw request body has already been byte-bounded before JSON.parse.
  // This character count is a secondary task-policy check, not a memory limit.
  let inputLen = 0;
  try {
    inputLen = Math.min(
      1_000_000,
      JSON.stringify(input ?? "").length,
    );
  } catch {
    inputLen = 0;
  }

  const preflight = await preflightAIRequest({
    taskType: task,
    user: user ? { id: user.id } : null,
    inputLength: inputLen,
  });
  if (!preflight.ok) {
    // Audit the denial — every AI policy rejection is a security event
    // per HEAVIX-SECURITY-BASELINE-V1 §10 ("AI tool call").
    await logAudit({
      actorId: actorId ?? null,
      // STEP 14.19-C D7: Unauthenticated requests (no session) were
      // previously logged as actorType 'ADMIN', which polluted the
      // audit log — searches for "which admin did X" became
      // meaningless. The POST handler already returns 401 for
      // unauthenticated callers before reaching this audit call,
      // so this branch is dead in practice; but fail-safe to 'SYSTEM'
      // (the canonical AuditActorType union in src/lib/admin/audit.ts
      // is 'USER' | 'ADMIN' | 'SYSTEM' | 'AI') so that if the early
      // 401 ever regresses we still do not mislabel anonymous calls
      // as ADMIN.
      actorType: user ? "USER" : "SYSTEM",
      action: "ai.execute",
      entityType: "AIGateway",
      entityId: null,
      before: { task, inputLen },
      after: { denied: true, reason: preflight.reason, statusCode: preflight.statusCode },
      ip,
      reason: `AI gateway denied: ${preflight.reason}`,
    });
    return NextResponse.json(
      { error: preflight.reason },
      { status: preflight.statusCode },
    );
  }

  const { policy } = preflight;
  const effectiveUserId = user?.id ?? null;

  // ── Route to the appropriate AI handler ─────────────────────
  let result: any = null;
  let model = policy.model === "default" ? "default" : policy.model;
  let requestModel = policy.model;
  let tokensUsed: number | null = null;
  let success = true;
  let errorMsg: string | null = null;

  // Abort the LLM call if it exceeds the policy timeout. This guards
  // against runaway requests burning budget.
  const controller = new AbortController();
  const timeoutTimer = setTimeout(() => controller.abort(), policy.timeoutMs);

  try {
    let providerResult: ReturnType<typeof getAIProvider> | null = null;
    const getProviderClient = () => {
      if (!providerResult) providerResult = getAIProvider();
      if (!providerResult.ok) throw new Error(providerResult.reason);
      requestModel = policy.model === "default" ? providerResult.model : policy.model;
      model = `${providerResult.provider}:${requestModel}`;
      const client = providerResult.client;
      return {
        chat: {
          completions: {
            create: async (request: Parameters<typeof client.chat.completions.create>[0]) => {
              const response = await client.chat.completions.create(request);
              tokensUsed = Number.isFinite(response.usage?.total_tokens)
                ? response.usage!.total_tokens!
                : null;
              if (response.model) model = `${providerResult!.provider}:${response.model}`;
              return response;
            },
          },
        },
      };
    };

    switch (task) {
      case "SEARCH":
      case "SEMANTIC_SEARCH": {
        const zai = getProviderClient();
        const query = String(input?.query || "");
        const llmRes = await zai.chat.completions.create({
          model: requestModel,
          max_tokens: policy.maxOutputTokens,
          messages: [
            {
              role: "system",
              content:
                "تو دستیار جستجوی هویکس هستی. عبارت فارسی را به کلمات کلیدی.expand کن. فقط کلمات کلیدی با کامما برگردان.",
            },
            { role: "user", content: query },
          ],
          thinking: { type: "disabled" },
          signal: controller.signal,
        });
        const expanded = llmRes.choices?.[0]?.message?.content ?? query;
        result = { expandedQuery: expanded, originalQuery: query };
        break;
      }

      case "LISTING_BUILDER": {
        const zai = getProviderClient();
        const desc = String(input?.description || "");
        const llmRes = await zai.chat.completions.create({
          model: requestModel,
          max_tokens: policy.maxOutputTokens,
          messages: [
            {
              role: "system",
              content:
                "از توضیحات فارسی فروشنده، اطلاعات ساختاریافته آگهی استخراج کن. فقط JSON برگردان: {title,brand,model,year,hours,condition,price,description}",
            },
            { role: "user", content: desc },
          ],
          thinking: { type: "disabled" },
          signal: controller.signal,
        });
        const content = llmRes.choices?.[0]?.message?.content ?? "";
        // Issue #179: Fail-closed validation — if JSON is missing or
        // doesn't match schema, the call fails with a validation error.
        // Previously fell back to { title: desc.substring(0, 80) },
        // silently accepting unvalidated LLM output.
        const validated = validateLLMJson(content, listingBuilderSchema, MAX_LISTING_BUILDER_OUTPUT_CHARS);
        if (!validated.success) {
          throw new Error(`LISTING_BUILDER output validation failed: ${validated.error}`);
        }
        result = validated.data;
        break;
      }

      case "PRICE_ANALYSIS": {
        result = {
          message: "Use /api/ai-price-intelligence for detailed analysis",
        };
        break;
      }

      case "MARKET_ANALYST": {
        result = {
          message: "Use /api/ai-market-analyst for market analysis",
        };
        break;
      }

      case "SELLER_ASSISTANT": {
        result = {
          message: "Use /api/ai-seller-assistant for seller analysis",
        };
        break;
      }

      case "MODERATION": {
        const zai = getProviderClient();
        const text = String(input?.text || "");
        const llmRes = await zai.chat.completions.create({
          model: requestModel,
          max_tokens: policy.maxOutputTokens,
          messages: [
            {
              role: "system",
              content:
                "بررسی کن آیا متن فارسی نامناسب، توهین‌آمیز یا هرزنامه است. فقط JSON: {appropriate:true/false,reason:\"\"}",
            },
            { role: "user", content: text },
          ],
          thinking: { type: "disabled" },
          signal: controller.signal,
        });
        const content = llmRes.choices?.[0]?.message?.content ?? "";
        // Issue #179: Fail-closed validation — if JSON is missing or
        // doesn't match schema, the call FAILS. Previously fell back to
        // { appropriate: true }, which silently approved content when
        // the LLM returned malformed output — a P1 security gap.
        const validated = validateLLMJson(content, moderationSchema, MAX_MODERATION_OUTPUT_CHARS);
        if (!validated.success) {
          throw new Error(`MODERATION output validation failed: ${validated.error}`);
        }
        result = validated.data;
        break;
      }

      case "SCRAPER": {
        // STEP 11.43 SCRAPER MIGRATION: scraper is handled by dedicated
        // admin routes that now internalize Gateway controls (preflight +
        // recordAICost + AIGatewayLog + AbortController timeout). This
        // case exists so preflightAIRequest succeeds for the SCRAPER task
        // type. The actual scraping logic lives in:
        //   - /api/admin/ai-scraper       (HEAVIX marketplace listings)
        //   - /api/admin/store/ai-scraper (HEAVIX store parts)
        result = { message: "Use /api/admin/ai-scraper for scraping" };
        break;
      }

      // ── STEP 11.44 PHASE 3: 6 admin AI routes ──
      // Each task type below is handled by a dedicated admin route that
      // internalizes Gateway controls (preflight + recordAICost +
      // AIGatewayLog + AbortController timeout). These stub cases exist
      // so preflightAIRequest succeeds for these task types — the actual
      // logic lives in the dedicated routes (defense-in-depth pattern
      // established in Phase 2 for SCRAPER).
      case "CONTENT_FACTORY": {
        result = { message: `Use the dedicated admin route for ${task}` };
        break;
      }
      case "LOGO_SEARCH": {
        result = { message: `Use the dedicated admin route for ${task}` };
        break;
      }
      case "IMAGE_GENERATION": {
        result = { message: `Use the dedicated admin route for ${task}` };
        break;
      }
      case "ARTICLE_GENERATION": {
        result = { message: `Use the dedicated admin route for ${task}` };
        break;
      }
      case "KNOWLEDGE_IMAGE": {
        result = { message: `Use the dedicated admin route for ${task}` };
        break;
      }
      case "REEL_GENERATION": {
        result = { message: `Use the dedicated admin route for ${task}` };
        break;
      }

      default:
        clearTimeout(timeoutTimer);
        return NextResponse.json(
          { error: "Unknown task type" },
          { status: 400 },
        );
    }
  } catch (e: any) {
    success = false;
    if (e?.name === "AbortError" || controller.signal.aborted) {
      errorMsg = `timeout after ${policy.timeoutMs}ms`;
    } else {
      errorMsg = e?.message ?? String(e);
    }
    // Observability — track LLM failures via trackError so they show up
    // in the AuditLog next to other backend errors. We pass `task`,
    // `model` and `effectiveUserId` so the dashboard can triage.
    trackError(e, {
      endpoint: "POST /api/ai-gateway",
      task,
      model,
      userId: effectiveUserId ?? null,
    });
    result = { error: errorMsg };
  } finally {
    clearTimeout(timeoutTimer);
  }

  const latencyMs = Date.now() - startTime;

  // ── Record cost against the global budget (only on success) ─
  // We use the policy's per-call cost ceiling as the recorded cost
  // estimate — actual token-based cost accounting would require the
  // provider to return token usage, which we surface as `tokensUsed`
  // in the log but conservatively bill the ceiling.
  const recordedCost = success ? policy.costCeilingUsd : 0;
  if (success && recordedCost > 0) {
    await recordAICost(task, recordedCost, effectiveUserId);
  }

  // ── Audit + AIGatewayLog ────────────────────────────────────
  try {
    await db.aIGatewayLog.create({
      data: {
        taskType: task,
        model,
        input: JSON.stringify(input).substring(0, 500),
        output: JSON.stringify(result).substring(0, 500),
        latencyMs,
        tokensUsed,
        cost: recordedCost || null,
        success,
        error: errorMsg,
        userId: effectiveUserId,
      },
    });
  } catch {
    /* logging is best-effort */
  }

  // Security audit entry — every AI tool call gets logged per
  // HEAVIX-SECURITY-BASELINE-V1 §10.
  await logAudit({
    actorId: actorId ?? null,
    // STEP 14.19-C D7: Same rationale as the preflight denial branch
    // above — never mislabel an unauthenticated caller as ADMIN.
    // The POST handler 401s on null user before this audit call, so
    // this is defense-in-depth against future refactors.
    actorType: user ? "USER" : "SYSTEM",
    action: "ai.execute",
    entityType: "AIGateway",
    entityId: null,
    before: { task, model, inputLen },
    after: { success, latencyMs, cost: recordedCost, error: errorMsg },
    ip,
    reason: success
      ? `AI task ${task} executed`
      : `AI task ${task} failed: ${errorMsg ?? "unknown"}`,
  });

  return NextResponse.json({ success, result, latencyMs, cost: recordedCost });
}

/* ============================================================
   GET /api/ai-gateway — admin view of AI gateway logs + budget

   STEP 11.34 P1-A FIX: previously had NO auth check. Anonymous
   callers could read the last 50 AIGatewayLog entries (which include
   userId, taskType, model, cost, input/output snippets) + the AI
   budget singleton (daily/monthly spend). Now admin-only.
   ============================================================ */

export async function GET(req: NextRequest) {
  // STEP 11.34 P1-A FIX: require ADMIN role. This endpoint exposes
  // AI gateway logs (including userId + input/output snippets) and
  // the global AI budget — admin-only, like other /api/admin/* routes.
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { isAdmin } = await import("@/lib/authorization");
  const admin = await isAdmin(user.id);
  if (!admin) {
    return NextResponse.json(
      { error: "Forbidden: admin access required" },
      { status: 403 },
    );
  }

  const url = new URL(req.url);
  const taskType = url.searchParams.get("task");

  const where: Record<string, unknown> = {};
  if (taskType) where.taskType = taskType;

  const [logs, budget] = await Promise.all([
    db.aIGatewayLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    getAIBudget(),
  ]);

  const stats = {
    total: logs.length,
    successful: logs.filter((l) => l.success).length,
    failed: logs.filter((l) => !l.success).length,
    avgLatency:
      logs.length > 0
        ? Math.round(
            logs.reduce((s, l) => s + (l.latencyMs || 0), 0) / logs.length,
          )
        : 0,
    totalCostUsd: logs.reduce((s, l) => s + (l.cost ?? 0), 0),
  };

  return NextResponse.json({
    success: true,
    stats,
    budget: {
      ...budget,
      createdAt: budget.createdAt.toISOString(),
      updatedAt: budget.updatedAt.toISOString(),
      dailyResetAt: budget.dailyResetAt?.toISOString() ?? null,
      monthlyResetAt: budget.monthlyResetAt?.toISOString() ?? null,
    },
    data: logs.map((l) => ({
      ...l,
      createdAt: l.createdAt.toISOString(),
    })),
  });
}
