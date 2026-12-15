import "server-only";

const VERSION = "v1";
const SALT = "heavix-payment-gateway-config-v1";
const encoder = new TextEncoder();

async function encryptionKey(): Promise<CryptoKey> {
  const secret = process.env.PAYMENT_CONFIG_ENCRYPTION_KEY;
  if (!secret || secret.length < 32) {
    throw new Error("PAYMENT_CONFIG_ENCRYPTION_KEY must be configured with at least 32 characters");
  }
  const material = await crypto.subtle.importKey("raw", encoder.encode(secret), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: encoder.encode(SALT), iterations: 150_000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

function toBase64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

/** AES-256-GCM authenticated encryption, using WebCrypto for Node/Workerd portability. */
export async function encryptPaymentSecret(plainText: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await encryptionKey(), encoder.encode(plainText));
  return [VERSION, toBase64Url(iv), toBase64Url(new Uint8Array(encrypted))].join(".");
}

export async function decryptPaymentSecret(payload: string): Promise<string> {
  const [version, ivText, encryptedText] = payload.split(".");
  if (version !== VERSION || !ivText || !encryptedText) {
    throw new Error("Unsupported encrypted payment credential format");
  }
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: new Uint8Array(Buffer.from(ivText, "base64url")) },
    await encryptionKey(),
    new Uint8Array(Buffer.from(encryptedText, "base64url")),
  );
  return new TextDecoder().decode(decrypted);
}

export function isValidZarinpalMerchantId(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
