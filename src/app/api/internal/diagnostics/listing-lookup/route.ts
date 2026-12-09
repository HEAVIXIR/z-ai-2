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

/**
 * One-run, token-protected Preview diagnostic.
 * Reads the Worker Postgres cluster identity and verifies the known
 * published listing exists in the same database used by the Worker.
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

  try {
    const identityRows = await db.$queryRaw<Array<{ systemIdentifier: string }>>`
      SELECT system_identifier::text AS "systemIdentifier"
      FROM pg_control_system()
    `;
    const systemIdentifier = identityRows[0]?.systemIdentifier ?? null;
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
        systemIdentifier,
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
