import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  ADMIN_CODE_BODY_LENGTH,
  createRecoverySaltHex,
  generateAdminRecoveryCode,
  generatePersonalRecoveryKey,
  hashRecoverySecret,
  parseRecoveryCredential,
  PERSONAL_KEY_BODY_LENGTH,
  RECOVERY_ALPHABET,
  verifyRecoverySecret,
} from "../src/lib/account-recovery-crypto";

async function main() {
  // 1. Alphabet & zero-modulo-bias invariants
  assert.equal(RECOVERY_ALPHABET.length, 32, "Alphabet must be exact power of 2 (32) for zero modulo bias");
  for (const ambiguous of ["0", "O", "1", "I"]) {
    assert.ok(!RECOVERY_ALPHABET.includes(ambiguous), `Alphabet must exclude ambiguous char ${ambiguous}`);
  }

  // 2. Personal Recovery Key & Admin Reset Code generation
  const seenKeys = new Set<string>();
  const seenCodes = new Set<string>();
  for (let i = 0; i < 200; i++) {
    const pk = generatePersonalRecoveryKey();
    assert.equal(pk.body.length, PERSONAL_KEY_BODY_LENGTH);
    assert.match(pk.formatted, /^LUFFY-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
    assert.equal(pk.hint, `LUFFY-••••-••••-••••-${pk.body.slice(-4)}`);
    assert.ok(!seenKeys.has(pk.body), "Generated personal keys must be unique");
    seenKeys.add(pk.body);

    const ac = generateAdminRecoveryCode();
    assert.equal(ac.body.length, ADMIN_CODE_BODY_LENGTH);
    assert.match(ac.formatted, /^RESET-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
    assert.equal(ac.hint, `RESET-••••-••••-${ac.body.slice(-4)}`);
    assert.ok(!seenCodes.has(ac.body), "Generated admin codes must be unique");
    seenCodes.add(ac.body);
  }

  // 3. Flexible normalization & prefix edge cases
  const samplePersonal = generatePersonalRecoveryKey();
  assert.deepEqual(parseRecoveryCredential(samplePersonal.formatted), {
    kind: "personal",
    body: samplePersonal.body,
  });
  assert.deepEqual(
    parseRecoveryCredential(`  ${samplePersonal.formatted.toLowerCase().replace(/-/g, " ")}  `),
    { kind: "personal", body: samplePersonal.body },
  );
  // Bare 16-char body (if user omitted LUFFY- prefix)
  assert.deepEqual(parseRecoveryCredential(samplePersonal.formatted.slice(6)), {
    kind: "personal",
    body: samplePersonal.body,
  });

  // Edge case: 16-char body that itself starts with "LUFFY" must NOT lose its first 5 chars when pasted bare
  const luffyPrefixedBody = "LUFFYABCDEFGHJKL";
  assert.equal(luffyPrefixedBody.length, 16);
  assert.deepEqual(parseRecoveryCredential(luffyPrefixedBody), {
    kind: "personal",
    body: luffyPrefixedBody,
  });
  assert.deepEqual(parseRecoveryCredential(`LUFFY-${luffyPrefixedBody}`), {
    kind: "personal",
    body: luffyPrefixedBody,
  });

  const sampleAdmin = generateAdminRecoveryCode();
  assert.deepEqual(parseRecoveryCredential(sampleAdmin.formatted), {
    kind: "admin",
    body: sampleAdmin.body,
  });
  assert.deepEqual(
    parseRecoveryCredential(sampleAdmin.formatted.toLowerCase().replace(/-/g, "—")),
    { kind: "admin", body: sampleAdmin.body },
  );
  // Bare 12-char body (if user omitted RESET- prefix)
  assert.deepEqual(parseRecoveryCredential(sampleAdmin.formatted.slice(6)), {
    kind: "admin",
    body: sampleAdmin.body,
  });

  // Edge case: 12-char body that itself starts with "RESET"
  const resetPrefixedBody = "RESETABCDEFG";
  assert.equal(resetPrefixedBody.length, 12);
  assert.deepEqual(parseRecoveryCredential(resetPrefixedBody), {
    kind: "admin",
    body: resetPrefixedBody,
  });
  assert.deepEqual(parseRecoveryCredential(`RESET-${resetPrefixedBody}`), {
    kind: "admin",
    body: resetPrefixedBody,
  });

  // Invalid inputs rejected
  for (const invalid of ["", "   ", "LUFFY-1234-5678-9012-3456", "SHORT", "A".repeat(15), "A".repeat(25)]) {
    assert.equal(parseRecoveryCredential(invalid), null, `Expected null for invalid credential: ${invalid}`);
  }

  // 4. Cryptographic hashing & domain separation
  const accountA = randomUUID();
  const accountB = randomUUID();
  const saltA = createRecoverySaltHex();
  const saltB = createRecoverySaltHex();
  const hashA = hashRecoverySecret("personal", accountA, saltA, samplePersonal.body);

  assert.equal(verifyRecoverySecret("personal", accountA, saltA, samplePersonal.body, hashA), true);
  assert.equal(verifyRecoverySecret("admin", accountA, saltA, samplePersonal.body, hashA), false, "Cross-domain verification must fail");
  assert.equal(verifyRecoverySecret("personal", accountB, saltA, samplePersonal.body, hashA), false, "Cross-account verification must fail");
  assert.equal(verifyRecoverySecret("personal", accountA, saltB, samplePersonal.body, hashA), false, "Wrong salt verification must fail");
  assert.equal(verifyRecoverySecret("personal", accountA, saltA, samplePersonal.body, "deadbeef"), false, "Truncated hash must fail safely");
  assert.equal(verifyRecoverySecret("personal", accountA, "", samplePersonal.body, hashA), false, "Empty salt must fail safely");

  // 5. Session cache eviction for recovered/password-changed accounts
  process.env.DATABASE_URL = process.env.DATABASE_URL || "postgresql://postgres:postgres@127.0.0.1:5432/app_db";
  const { clearCachedSessionsForAccount } = await import("../src/lib/account-server");
  const { pool } = await import("../src/db");
  try {
    const gSession = globalThis as unknown as {
      __luffillionSessionCache?: Map<string, { captain: { id: string; username: string }; until: number }>;
    };
    const cache = gSession.__luffillionSessionCache!;
    cache.set("tok-a-1", { captain: { id: accountA, username: "Zoro" }, until: Date.now() + 60_000 });
    cache.set("tok-a-2", { captain: { id: accountA, username: "Zoro" }, until: Date.now() + 60_000 });
    cache.set("tok-b-1", { captain: { id: accountB, username: "Nami" }, until: Date.now() + 60_000 });

    clearCachedSessionsForAccount(accountA);
    assert.equal(cache.has("tok-a-1"), false);
    assert.equal(cache.has("tok-a-2"), false);
    assert.equal(cache.has("tok-b-1"), true);
    cache.delete("tok-b-1");
  } finally {
    await pool.end();
  }

  console.log("PASS: Account recovery crypto, parsing, domain separation, and session cache eviction verified.");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
