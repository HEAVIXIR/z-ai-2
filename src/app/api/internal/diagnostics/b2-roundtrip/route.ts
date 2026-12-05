import { getCloudflareContext } from "@opennextjs/cloudflare";
import { B2_MEDIA_SCOPE, deleteB2MediaObject, getB2MediaObject, putB2MediaObject } from "@/lib/b2-media-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function constantTimeEqual(left: string, right: string): boolean {
  if (!left || left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

/**
 * Temporary Integration-only B2 adapter round-trip probe.
 * Its bearer token is injected as a short-lived Worker secret by the deploy
 * workflow and deleted immediately after the probe. No database is accessed.
 */
export async function POST(request: Request) {
  const tokenBinding = ["HEAVIX", "B2", "DIAGNOSTIC", "TOKEN"].join("_");
  let expected = process.env[tokenBinding] ?? "";
  try {
    const env = getCloudflareContext().env as unknown as Record<string, unknown>;
    const binding = env[tokenBinding];
    if (typeof binding === "string") expected = binding;
  } catch {
    // Vercel/Node previews do not provide a Cloudflare context; retain process.env fallback.
  }
  const supplied = request.headers.get("x-heavix-b2-token") ?? "";
  if (!expected) {
    return Response.json({ ok: false, code: "DIAGNOSTIC_SECRET_NOT_BOUND" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  if (!constantTimeEqual(supplied, expected)) {
    return Response.json({ ok: false, code: "INVALID_DIAGNOSTIC_TOKEN" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const bytes = new TextEncoder().encode("HEAVIX Integration B2 round-trip probe v1");
  const objectKey = B2_MEDIA_SCOPE.prefix + "diagnostics/integration/" + crypto.randomUUID() + ".txt";
  let uploaded = false;
  let bytesVerified = false;
  let deleted = false;
  let stage = "put";

  try {
    // The UUID makes this a fresh key. Do not DELETE it before PUT: providers
    // may legitimately return NoSuchKey for a missing object, which is not a
    // meaningful test of delete permission and prevents the upload entirely.
    await putB2MediaObject(objectKey, bytes, "text/plain");
    uploaded = true;

    stage = "get";
    const stored = await getB2MediaObject(objectKey);
    bytesVerified = stored.byteLength === bytes.byteLength &&
      stored.every((value, index) => value === bytes[index]);
    if (!bytesVerified) throw new Error("B2 round-trip byte verification failed.");

    stage = "delete";
    await deleteB2MediaObject(objectKey);
    uploaded = false;

    stage = "verify-absence";
    try {
      await getB2MediaObject(objectKey);
    } catch (error) {
      if (error instanceof Error && /HTTP 404/.test(error.message)) deleted = true;
      else throw error;
    }
    if (!deleted) throw new Error("B2 object remained readable after delete.");

    return Response.json({
      ok: true,
      bucket: B2_MEDIA_SCOPE.bucket,
      prefix: B2_MEDIA_SCOPE.prefix + "diagnostics/integration/",
      put: "success",
      get: "success",
      bytesVerified,
      delete: "success",
      absenceVerified: deleted,
      bytes: bytes.byteLength,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (uploaded) {
      try {
        await deleteB2MediaObject(objectKey);
        uploaded = false;
      } catch {
        // Keep the response generic; the object key is not returned.
      }
    }
    return Response.json({
      ok: false,
      put: bytesVerified ? "success" : "attempted",
      bytesVerified,
      cleanupAttempted: !uploaded,
      delete: deleted ? "success" : "not-confirmed",
      failedAt: stage,
      // The storage adapter exposes only an HTTP status and provider error code;
      // never include request URLs, headers, keys, or credentials in this response.
      reason: error instanceof Error && /^B2 object operation failed \\(HTTP \\d{3}; code [A-Za-z0-9._-]{1,64}\\)\\.$/.test(error.message)
        ? error.message
        : "B2 operation failed.",
    }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
