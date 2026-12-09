import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * 32-character unambiguous Crockford/base32-style alphabet (excludes 0, O, 1, I).
 * Length 32 = 2^5, so `byte & 31` has zero modulo bias.
 */
export const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const RECOVERY_ALPHABET_SET = new Set(RECOVERY_ALPHABET.split(""));

export const PERSONAL_KEY_BODY_LENGTH = 16; // 80 bits of CSPRNG entropy
export const ADMIN_CODE_BODY_LENGTH = 12; // 60 bits of CSPRNG entropy
export const ADMIN_CODE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export type RecoveryCredentialKind = "personal" | "admin";

export interface GeneratedRecoverySecret {
  formatted: string;
  body: string;
  hint: string;
}

export interface ParsedRecoveryCredential {
  kind: RecoveryCredentialKind;
  body: string;
}

function randomAlphabetChars(length: number): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += RECOVERY_ALPHABET[bytes[i] & 31];
  }
  return out;
}

function groupByFour(body: string): string {
  const groups: string[] = [];
  for (let i = 0; i < body.length; i += 4) {
    groups.push(body.slice(i, i + 4));
  }
  return groups.join("-");
}

export function createRecoverySaltHex(): string {
  return randomBytes(16).toString("hex");
}

/**
 * Generates an 80-bit personal Captain's Recovery Key (`LUFFY-XXXX-XXXX-XXXX-XXXX`).
 */
export function generatePersonalRecoveryKey(): GeneratedRecoverySecret {
  const body = randomAlphabetChars(PERSONAL_KEY_BODY_LENGTH);
  const formatted = `LUFFY-${groupByFour(body)}`;
  const hint = `LUFFY-••••-••••-••••-${body.slice(-4)}`;
  return { formatted, body, hint };
}

/**
 * Generates a 60-bit 24-hour single-use Creator Reset Code (`RESET-XXXX-XXXX-XXXX`).
 */
export function generateAdminRecoveryCode(): GeneratedRecoverySecret {
  const body = randomAlphabetChars(ADMIN_CODE_BODY_LENGTH);
  const formatted = `RESET-${groupByFour(body)}`;
  const hint = `RESET-••••-••••-${body.slice(-4)}`;
  return { formatted, body, hint };
}

/**
 * Normalizes user-entered recovery credentials.
 * Accepts with or without `LUFFY-` / `RESET-` prefixes, spaces, underscores, or dashes,
 * and is case-insensitive.
 */
export function parseRecoveryCredential(raw: string): ParsedRecoveryCredential | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toUpperCase().replace(/[\s\-_–—]/g, "");
  if (!cleaned) return null;

  let kind: RecoveryCredentialKind | null = null;
  let body = "";

  if (cleaned.length === 5 + PERSONAL_KEY_BODY_LENGTH && cleaned.startsWith("LUFFY")) {
    kind = "personal";
    body = cleaned.slice(5);
  } else if (cleaned.length === PERSONAL_KEY_BODY_LENGTH) {
    kind = "personal";
    body = cleaned;
  } else if (cleaned.length === 5 + ADMIN_CODE_BODY_LENGTH && cleaned.startsWith("RESET")) {
    kind = "admin";
    body = cleaned.slice(5);
  } else if (cleaned.length === ADMIN_CODE_BODY_LENGTH) {
    kind = "admin";
    body = cleaned;
  } else {
    return null;
  }

  for (let i = 0; i < body.length; i++) {
    if (!RECOVERY_ALPHABET_SET.has(body[i])) return null;
  }

  return { kind, body };
}

export function hashRecoverySecret(
  kind: RecoveryCredentialKind,
  accountId: string,
  saltHex: string,
  body: string,
): string {
  return createHash("sha256")
    .update(`luffillion-recovery-v1:${kind}:${accountId.toLowerCase()}:${saltHex.toLowerCase()}:${body}`)
    .digest("hex");
}

export function verifyRecoverySecret(
  kind: RecoveryCredentialKind,
  accountId: string,
  saltHex: string,
  body: string,
  expectedHashHex: string,
): boolean {
  if (!saltHex || !expectedHashHex || expectedHashHex.length !== 64) return false;
  const actual = Buffer.from(hashRecoverySecret(kind, accountId, saltHex, body), "hex");
  const expected = Buffer.from(expectedHashHex, "hex");
  return actual.length === 32 && expected.length === 32 && timingSafeEqual(actual, expected);
}
