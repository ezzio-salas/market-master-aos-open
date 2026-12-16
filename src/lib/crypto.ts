import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

/**
 * AES-256-GCM for secrets at rest (social access and refresh tokens).
 * Output format: base64(iv).base64(authTag).base64(ciphertext)
 *
 * Pass a `context` naming the row and column the secret belongs to. It is
 * authenticated but not stored, so a ciphertext copied onto another row or
 * column fails to decrypt instead of quietly yielding someone else's token.
 */

const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;

function parseKey(keyBase64: string): Buffer {
  const key = Buffer.from(keyBase64, "base64");
  if (key.length !== 32) {
    throw new Error("Encryption key must be 32 bytes, base64-encoded");
  }
  return key;
}

export function encryptSecret(
  plaintext: string,
  keyBase64: string,
  context?: string,
): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", parseKey(keyBase64), iv, {
    authTagLength: AUTH_TAG_BYTES,
  });
  if (context !== undefined) cipher.setAAD(Buffer.from(context, "utf8"));
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  return [iv, cipher.getAuthTag(), ciphertext]
    .map((part) => part.toString("base64"))
    .join(".");
}

export function decryptSecret(
  payload: string,
  keyBase64: string,
  context?: string,
): string {
  const parts = payload.split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed encrypted payload");
  }
  const [iv, authTag, ciphertext] = parts.map((part) =>
    Buffer.from(part, "base64"),
  );
  // A shortened tag is far easier to forge; never leave the length to the
  // runtime's defaults.
  if (iv.length !== IV_BYTES || authTag.length !== AUTH_TAG_BYTES) {
    throw new Error("Malformed encrypted payload");
  }
  const decipher = createDecipheriv("aes-256-gcm", parseKey(keyBase64), iv, {
    authTagLength: AUTH_TAG_BYTES,
  });
  if (context !== undefined) decipher.setAAD(Buffer.from(context, "utf8"));
  decipher.setAuthTag(authTag);
  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString("utf8");
}

/** Compares two strings without leaking, through timing, where they differ. */
export function safeEqual(a: string, b: string): boolean {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}
