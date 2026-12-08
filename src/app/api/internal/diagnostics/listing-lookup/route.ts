import { getCloudflareContext } from "@opennextjs/cloudflare";
import { db } from "@/lib/db";
import { SUPPLY_LISTING_TYPES } from "@/lib/transaction-type-routing";
import { normalizeListingSlug } from "@/lib/listing-slug";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function readWorkerBinding(name: string): string {
  let value = process.env[name] ?? "";
  try {
    const env = getCloudflareContext().env as unknown as Record<string, unknown>;
    if (typeof env[name] === "string") value = env[name] as string;
  } catch {
    // Node/Vercel test contexts use process.env.
  }
  return value;
}

function constantTimeEqual(left: string, right: string): boolean {
  if (!left || left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * One-run, token-protected Preview diagnostic.
 * Compares the Worker DATABASE_URL to the canonical App Preview URL without
 * returning either URL or hash, then verifies the known published listing
 * exists in the same database used by the Worker.
 */
export async function GET(request: Request) {
  const tokenName = ["HEAVIX", "B2", "DIAGNOSTIC", "TOKEN"].join("_");
  const expectedToken = readWorkerBinding(tokenName);
  const suppliedToken = request.headers.get("x-heavix-b2-token") ?? "";
  if (!expectedToken || !constantTimeEqual(suppliedToken, expectedToken)) {
    return Response.json(
      { ok: false, code: "NOT_FOUND" },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const databaseUrl = readWorkerBinding("DATABASE_URL");
  const expectedHash = request.headers.get("x-heavix-expected-db-url-sha256") ?? "";
  if (!databaseUrl || !/^[a-f0-9]{64}$/i.test(expectedHash)) {
    return Response.json(
      { ok: false, code: "DIAGNOSTIC_INPUT_MISSING" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const actualHash = await sha256Hex(databaseUrl);
    const databaseUrlMatchesExpected = constantTimeEqual(
      actualHash.toLowerCase(),
      expectedHash.toLowerCase(),
    );
    const slug = normalizeListingSlug("فروش-ویژه-کامیون-و-کشنده");
    const listing = await db.listing.findFirst({
      where: {
        slug,
        status: "PUBLISHED",
        listingType: { in: [...SUPPLY_LISTING_TYPES] },
      },
      select: { status: true, listingType: true },
    });

    return Response.json(
      {
        ok: true,
        databaseUrlMatchesExpected,
        listingFound: Boolean(listing),
        status: listing?.status ?? null,
        listingType: listing?.listingType ?? null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { ok: false, code: "DATABASE_DIAGNOSTIC_FAILED" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
