export function normalizeListingSlug(rawSlug: string): string {
  let decoded = rawSlug;
  try {
    decoded = decodeURIComponent(rawSlug);
  } catch {
    // Next normally supplies a decoded route segment; retain it if malformed.
  }
  return decoded.normalize("NFC").trim();
}
