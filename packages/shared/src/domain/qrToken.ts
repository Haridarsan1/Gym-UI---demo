/** Lowercase base32 (RFC 4648 letters and 2 to 7). 32 symbols, so one random byte masked to 5 bits is uniform. */
const ALPHABET = "abcdefghijklmnopqrstuvwxyz234567";
const LENGTH = 26;

/**
 * `length` random base32 characters (5 bits each) from `crypto.getRandomValues`. Throws when the platform has no secure random source:
 * a weaker token is never made, and there is no `Math.random` fallback.
 */
function randomBase32(length: number): string {
  const crypto = globalThis.crypto;
  if (!crypto || typeof crypto.getRandomValues !== "function") throw new Error("No secure random source is available, so a token cannot be made.");
  let out = "";
  for (const b of crypto.getRandomValues(new Uint8Array(length))) out += ALPHABET[b & 31];
  return out;
}

/**
 * The value encoded in a member’s QR pass (M05): `qr-` and 26 random base32 characters, 130 bits. It is not made from the member’s
 * id or any other known value, so knowing a member does not help guess their token. The desk’s pass code is the first 18 characters
 * after `qr-` (about 90 bits). Tokens made before this (and the sample members’ tokens) keep working; nothing is migrated.
 */
export const newQrToken = (): string => `qr-${randomBase32(LENGTH)}`;

/**
 * The secret in an app invitation link (S01): `inv_` and 26 random base32 characters, 130 bits. The join page has no session, so the link
 * is the only proof of who is asking. It is not made from the member’s id or the invitation’s key, so neither helps guess it.
 * Invitations sent before this keep working until they are used; nothing is migrated.
 */
export const newInviteToken = (): string => `inv_${randomBase32(LENGTH)}`;
