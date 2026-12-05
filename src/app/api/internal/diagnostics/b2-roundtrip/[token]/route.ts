import { B2_MEDIA_SCOPE, deleteB2MediaObject, getB2MediaObject, putB2MediaObject } from "@/lib/b2-media-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ token: string }>;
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
 * Temporary Integration-only B2 adapter round-trip probe.
 * Remove this route and its Worker secret immediately after the approved test.
 * It writes one unique text object under the fixed diagnostics prefix, verifies
 * its bytes, deletes it, and confirms the object is absent. It never accesses DB.
 */
export async function GET(_request: Request, { params }: RouteContext) {
  const { token } = await params;
  const expected = "560f6e2d6ead307c4bffcd9eca66176f214f86a9e352d457c750fa5d9b0b5a29";
  if (!constantTimeEqual(token, expected)) {
    return Response.json({ ok: false }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const bytes = new TextEncoder().encode("HEAVIX Integration B2 round-trip probe v1");
  const objectKey = B2_MEDIA_SCOPE.prefix + "diagnostics/integration/" + crypto.randomUUID() + ".txt";
  let uploaded = false;
  let bytesVerified = false;
  let deleted = false;

  try {
    await putB2MediaObject(objectKey, bytes, "text/plain");
    uploaded = true;

    const stored = await getB2MediaObject(objectKey);
    bytesVerified = stored.byteLength === bytes.byteLength &&
      stored.every((value, index) => value === bytes[index]);
    if (!bytesVerified) throw new Error("B2 round-trip byte verification failed.");

    await deleteB2MediaObject(objectKey);
    uploaded = false;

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
  } catch {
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
      put: uploaded || bytesVerified ? "attempted" : "failed",
      bytesVerified,
      cleanupAttempted: !uploaded,
      delete: deleted ? "success" : "not-confirmed",
    }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
