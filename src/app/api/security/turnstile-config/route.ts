import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const siteKey = process.env.TURNSTILE_SITE_KEY?.trim() ?? "";
  if (!siteKey) {
    return NextResponse.json({ enabled: false }, { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({ enabled: true, siteKey }, { headers: { "Cache-Control": "public, max-age=300" } });
}
