/** Lowercase base32 (RFC 4648 letters and 2 to 7). 32 symbols, so one random byte masked to 5 bits is uniform. */
const ALPHABET = "abcdefghijklmnopqrstuvwxyz234567";
const LENGTH = 26;

/**
 * The value encoded in a member’s QR pass (M05): `qr-` and 26 random base32 characters, 130 bits. It is not made from the member’s
 * id or any other known value, so knowing a member does not help guess their token. The desk’s pass code is the first 18 characters
 * after `qr-` (about 90 bits). Throws when the platform has no secure random source: a weaker token is never made.
 * Tokens made before this (and the sample members’ tokens) keep working; nothing is migrated.
 */
export function newQrToken(): string {
  const crypto = globalThis.crypto;
  if (!crypto || typeof crypto.getRandomValues !== "function") throw new Error("No secure random source is available, so a pass cannot be made.");
  const bytes = crypto.getRandomValues(new Uint8Array(LENGTH));
  let out = "qr-";
  for (const b of bytes) out += ALPHABET[b & 31];
  return out;
}
