import { createPublicKey, verify } from "node:crypto";

// An Ed25519 public key in SPKI DER form is this fixed header followed by the raw 32 key bytes.
const SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");
const MAX_AGE_SECONDS = 5 * 60;

/**
 * Check that an interaction really came from Discord: Ed25519 signature over timestamp + raw body,
 * made with the application's key. Also refuses old timestamps (replays).
 */
export function verifyDiscordRequest(publicKeyHex: string, signatureHex: string, timestamp: string, rawBody: string, now = Date.now()) {
  if (!/^[0-9a-f]{64}$/i.test(publicKeyHex) || !/^[0-9a-f]{128}$/i.test(signatureHex) || !/^\d{1,12}$/.test(timestamp)) return false;
  if (Math.abs(now / 1000 - Number(timestamp)) > MAX_AGE_SECONDS) return false;
  try {
    const key = createPublicKey({ key: Buffer.concat([SPKI_PREFIX, Buffer.from(publicKeyHex, "hex")]), format: "der", type: "spki" });
    return verify(null, Buffer.from(timestamp + rawBody), key, Buffer.from(signatureHex, "hex"));
  } catch {
    return false;
  }
}
