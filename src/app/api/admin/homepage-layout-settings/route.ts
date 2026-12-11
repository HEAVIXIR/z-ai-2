import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { checkCsrf } from "@/lib/csrf";
import { readBoundedJson } from "@/lib/read-bounded-json";
import { logAudit } from "@/lib/audit";
import {
  HOMEPAGE_GLOBAL_SPACING_KEYS,
  isValidHomepageGlobalSpacingPayload,
} from "@/lib/homepage-spacing";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-cache-tags";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function authorize() {
  const user = await getCurrentUser();
  if (!user) return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  if (!(await hasPermission(user.id, "admin.homepage.manage"))) {
    return { response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { user };
}

export async function GET() {
  const auth = await authorize();
  if ("response" in auth) return auth.response;

  try {
    const settings = await db.homepageLayoutSettings.findUnique({ where: { id: "main" } });
    const data = Object.fromEntries(
      HOMEPAGE_GLOBAL_SPACING_KEYS.map((key) => [key, settings?.[key] ?? null]),
    );
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Homepage spacing settings unavailable" }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  const auth = await authorize();
  if ("response" in auth) return auth.response;
  if (!checkCsrf(request)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });

  const parsed = await readBoundedJson<Record<string, unknown>>(request, 8 * 1024);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  if (!isValidHomepageGlobalSpacingPayload(parsed.value)) {
    return NextResponse.json({
      error: "All six spacing fields are required; each must be null or a quarter-rem number between 0 and 16.",
    }, { status: 400 });
  }

  const before = await db.homepageLayoutSettings.findUnique({ where: { id: "main" } });
  const values = Object.fromEntries(
    HOMEPAGE_GLOBAL_SPACING_KEYS.map((key) => [key, parsed.value[key]]),
  );

  try {
    const saved = await db.homepageLayoutSettings.upsert({
      where: { id: "main" },
      create: { id: "main", ...values, updatedBy: auth.user.id },
      update: { ...values, updatedBy: auth.user.id },
    });

    await logAudit({
      actorId: auth.user.id,
      actorType: "ADMIN",
      action: "admin.homepageLayoutSettings.upsert",
      entityType: "HomepageLayoutSettings",
      entityId: "main",
      before: before ? valuesFrom(before) : null,
      after: valuesFrom(saved),
      reason: "Responsive homepage section spacing updated",
    });

    revalidateTag(HOMEPAGE_CACHE_TAGS.layoutSettings, "default");
    return NextResponse.json({ ok: true, data: valuesFrom(saved) }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Unable to save homepage spacing settings" }, { status: 503 });
  }
}

function valuesFrom(settings: {
  homepageSectionPaddingTopDesktop: number | null;
  homepageSectionPaddingBottomDesktop: number | null;
  homepageSectionPaddingTopTablet: number | null;
  homepageSectionPaddingBottomTablet: number | null;
  homepageSectionPaddingTopMobile: number | null;
  homepageSectionPaddingBottomMobile: number | null;
}) {
  return Object.fromEntries(
    HOMEPAGE_GLOBAL_SPACING_KEYS.map((key) => [key, settings[key]]),
  );
}
