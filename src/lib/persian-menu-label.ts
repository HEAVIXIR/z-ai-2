/**
 * Return the Persian portion of a navigation label.
 *
 * English aliases and acronyms may remain in catalog/admin metadata, but
 * navigation is Persian-first and must never render those aliases beside it.
 * Empty output means the source has no Persian label and should not be shown.
 */
export function persianMenuLabel(value: string | null | undefined): string {
  if (!value) return "";
  const label = value
    .replace(/[A-Za-z][A-Za-z0-9._/&-]*/g, " ")
    .replace(/[()[\]{}|·–—]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return /[\u0600-\u06FF]/.test(label) ? label : "";
}
