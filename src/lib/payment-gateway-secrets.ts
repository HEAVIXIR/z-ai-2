import "server-only";
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";

const VERSION = "v1";
const SALT = "heavix-payment-gateway-config-v1";

function encryptionKey(): Buffer {
  const secret = process.env.PAYMENT_CONFIG_ENCRYPTION_KEY;
  if (!secret || secret.length < 32) {
    throw new Error("PAYMENT_CONFIG_ENCRYPTION_KEY must be configured with at least 32 characters");
  }
  return scryptSync(secret, SALT, 32);
}

/** AES-256-GCM authenticated encryption for owner-entered provider credentials. */
export function encryptPaymentSecret(plainText: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString("base64url"), tag.toString("base64url"), encrypted.toString("base64url")].join(".");
}

export function decryptPaymentSecret(payload: string): string {
  const [version, ivText, tagText, encryptedText] = payload.split(".");
  if (version !== VERSION || !ivText || !tagText || !encryptedText) {
    throw new Error("Unsupported encrypted payment credential format");
  }
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivText, "base64url"));
  decipher.setAuthTag(Buffer.from(tagText, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedText, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

export function isValidZarinpalMerchantId(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
