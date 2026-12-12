import { createHash, randomBytes } from "node:crypto";

export const SELL7_UPLOAD_GRANT_TTL_MS = 30 * 60 * 1000;
export const SELL7_UPLOAD_MAX_IMAGES = 8;
export const SELL7_UPLOAD_MAX_IMAGE_BYTES = 500_000;

export function createSell7UploadCapability() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashSell7UploadCapabilityToken(token) };
}

export function isSell7UploadCapabilityToken(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}

export function hashSell7UploadCapabilityToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
