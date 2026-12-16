import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, safeEqual } from "./crypto";

const key = randomBytes(32).toString("base64");

describe("secret encryption", () => {
  it("round-trips a secret", () => {
    const encrypted = encryptSecret("access-token-123", key);
    expect(encrypted).not.toContain("access-token-123");
    expect(decryptSecret(encrypted, key)).toBe("access-token-123");
  });

  it("produces a different ciphertext each time", () => {
    expect(encryptSecret("same", key)).not.toBe(encryptSecret("same", key));
  });

  it("rejects a tampered payload", () => {
    const [iv, tag, data] = encryptSecret("access-token-123", key).split(".");
    const tampered = Buffer.from(data, "base64");
    tampered[0] ^= 1;
    expect(() =>
      decryptSecret([iv, tag, tampered.toString("base64")].join("."), key),
    ).toThrow();
  });

  it("rejects the wrong key", () => {
    const other = randomBytes(32).toString("base64");
    expect(() => decryptSecret(encryptSecret("x", key), other)).toThrow();
  });

  it("rejects a key that is not 32 bytes", () => {
    expect(() => encryptSecret("x", "c2hvcnQ=")).toThrow(/32 bytes/);
  });

  it("rejects a shortened authentication tag", () => {
    const [iv, tag, data] = encryptSecret("access-token-123", key).split(".");
    const shortTag = Buffer.from(tag, "base64").subarray(0, 4);
    expect(() =>
      decryptSecret([iv, shortTag.toString("base64"), data].join("."), key),
    ).toThrow(/Malformed/);
  });

  it("round-trips with a context", () => {
    const encrypted = encryptSecret("token", key, "account-1:access");
    expect(decryptSecret(encrypted, key, "account-1:access")).toBe("token");
  });

  it("rejects a secret moved to a different context", () => {
    const encrypted = encryptSecret("token", key, "account-1:access");
    expect(() => decryptSecret(encrypted, key, "account-2:access")).toThrow();
    expect(() => decryptSecret(encrypted, key)).toThrow();
  });
});

describe("safeEqual", () => {
  it("matches equal strings only", () => {
    expect(safeEqual("Bearer abc", "Bearer abc")).toBe(true);
    expect(safeEqual("Bearer abc", "Bearer abd")).toBe(false);
    expect(safeEqual("", "Bearer abc")).toBe(false);
    expect(safeEqual("Bearer abc", "Bearer abcd")).toBe(false);
  });
});
