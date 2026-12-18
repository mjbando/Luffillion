// Disposable accounts in local PostgreSQL only. PayPal is completely mocked; never sends network requests.
// NEXT_PUBLIC_TREASURE_UPDATE=on NEXT_PUBLIC_SEASON_TWO=on DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db npx tsx scripts/test-season2-battle-pass.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { db, pool } from "../src/db";
import {
  accounts,
  battlePassClaims,
  battlePassPurchases,
  captainProgression,
  characterUnlocks,
  coinLedger,
  cosmeticUnlocks,
  rewardChests,
} from "../src/db/schema";
import {
  BATTLE_PASS_LEVELS,
  BATTLE_PASS_MAX_LEVEL,
  BATTLE_PASS_PRICE_CENTS,
  BATTLE_PASS_PRICE_USD,
  BATTLE_PASS_S1_LEVELS,
  BATTLE_PASS_S2_ENDS_AT,
  BATTLE_PASS_S2_LEVELS,
  BATTLE_PASS_SEASON,
  BATTLE_PASS_TITLE,
  cumulativeXpForLevel,
  type PassLevelDef,
  type PassRewardType,
} from "../src/data/battle-pass";
import {
  capturePayPalBattlePassOrder,
  claimAllBattlePassRewards,
  claimBattlePassReward,
  cosmeticsForAccount,
  createPayPalBattlePassOrder,
  ensureBattlePassTables,
  equipBattlePassCosmetic,
  loadBattlePassState,
} from "../src/lib/battle-pass-server";
import { equipCharacter } from "../src/lib/crew-server";

function sumTrack(levels: readonly PassLevelDef[], track: "free" | "paid", type: PassRewardType): number {
  return levels.reduce((acc, d) => {
    const r = track === "free" ? d.free : d.paid;
    if (!r || r.type !== type) return acc;
    return acc + (r.amount ?? 1);
  }, 0);
}

function countChests(levels: readonly PassLevelDef[], track: "free" | "paid", rarity: string): number {
  return levels.filter((d) => {
    const r = track === "free" ? d.free : d.paid;
    return r?.type === "chest" && r.itemId === rarity;
  }).length;
}

async function main() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  assert.ok(
    ["127.0.0.1", "localhost", "::1"].includes(url.hostname),
    "This test only runs against local PostgreSQL",
  );
  assert.equal(process.env.NEXT_PUBLIC_SEASON_TWO, "on", "Run with NEXT_PUBLIC_SEASON_TWO=on");

  // 1. Active Season 2 constants & 100% economy parity with Season 1
  assert.equal(BATTLE_PASS_SEASON, 2);
  assert.equal(BATTLE_PASS_TITLE, "The Void Century");
  assert.equal(BATTLE_PASS_PRICE_USD, "2.99");
  assert.equal(BATTLE_PASS_PRICE_CENTS, 299);
  assert.equal(BATTLE_PASS_MAX_LEVEL, 30);
  assert.equal(BATTLE_PASS_S2_ENDS_AT, "2027-01-20");
  assert.equal(cumulativeXpForLevel(30), 12_000);
  assert.equal(BATTLE_PASS_LEVELS, BATTLE_PASS_S2_LEVELS);
  assert.equal(BATTLE_PASS_S1_LEVELS.length, 30);
  assert.equal(BATTLE_PASS_S2_LEVELS.length, 30);

  for (const track of ["free", "paid"] as const) {
    for (const type of ["berries", "hint_token", "double_xp", "double_rp", "streak_protector", "mystery_box"] as const) {
      assert.equal(
        sumTrack(BATTLE_PASS_S2_LEVELS, track, type),
        sumTrack(BATTLE_PASS_S1_LEVELS, track, type),
        `${track} ${type} total must match Season 1`,
      );
    }
    for (const chestRarity of ["uncommon", "rare", "epic", "legendary"]) {
      assert.equal(
        countChests(BATTLE_PASS_S2_LEVELS, track, chestRarity),
        countChests(BATTLE_PASS_S1_LEVELS, track, chestRarity),
        `${track} ${chestRarity} chest count must match Season 1`,
      );
    }
  }

  // Exact Season 2 character & finisher placements
  const byLv = new Map(BATTLE_PASS_S2_LEVELS.map((d) => [d.level, d]));
  assert.equal(byLv.get(2)?.paid.type, "double_xp");
  assert.equal(byLv.get(2)?.paid.amount, 2);
  assert.equal(byLv.get(12)?.paid.itemId, "zunesha");
  assert.equal(byLv.get(18)?.paid.itemId, "emet-haki-knot");
  assert.equal(byLv.get(23)?.paid.itemId, "emet");
  assert.equal(byLv.get(24)?.paid.itemId, "nika-bonfire-dance");
  assert.equal(byLv.get(25)?.free?.itemId, "legendary");
  assert.equal(byLv.get(27)?.paid.itemId, "beast-storm-wrath");
  assert.equal(byLv.get(30)?.free?.itemId, "nika");
  assert.equal(byLv.get(30)?.paid.itemId, "beast-luffy");

  // 2. Database isolation, Season 2 PayPal checkout, claims, character-bound finishers & Immortal auto-redemption
  process.env.PAYPAL_CLIENT_ID = "local-mock-client";
  process.env.PAYPAL_CLIENT_SECRET = "local-mock-secret";
  process.env.PAYPAL_ENV = "sandbox";

  const originalFetch = globalThis.fetch;
  const s1VeteranId = randomUUID();
  const immortalId = randomUUID();
  const orderId = "LOCALORDERS2_12345";
  let createBody: Record<string, unknown> | null = null;

  globalThis.fetch = async (input, init) => {
    const endpoint = String(input);
    assert.ok(endpoint.startsWith("https://api-m.sandbox.paypal.com/"));
    if (endpoint.endsWith("/v1/oauth2/token")) return Response.json({ access_token: "local-s2-token" });
    if (endpoint.endsWith("/v2/checkout/orders")) {
      createBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return Response.json(
        { id: orderId, links: [{ rel: "approve", href: "https://www.sandbox.paypal.com/checkoutnow?token=S2" }] },
        { status: 201 },
      );
    }
    if (endpoint.endsWith("/capture")) {
      return Response.json({
        id: orderId,
        status: "COMPLETED",
        purchase_units: [
          {
            custom_id: `bp:s2:${s1VeteranId}`,
            payments: {
              captures: [
                {
                  id: "CAPTURES2_123",
                  status: "COMPLETED",
                  amount: { currency_code: "USD", value: "2.99" },
                },
              ],
            },
          },
        ],
      });
    }
    throw new Error(`Unexpected mock endpoint: ${endpoint}`);
  };

  try {
    await ensureBattlePassTables();

    for (const id of [s1VeteranId, immortalId]) {
      await db.insert(accounts).values({
        id,
        username: "S2 Test",
        usernameKey: `s2-${id.slice(0, 12)}`,
        passwordHash: "not-a-password",
      });
    }

    // Seed s1VeteranId with Season 1 Premium (`premiumS1 = 1`), Lv 30 XP, and Season 1 unlocks/claims
    await db.insert(captainProgression).values({
      accountId: s1VeteranId,
      xp: cumulativeXpForLevel(30),
      premiumS1: 1,
      premiumUnlockedAt: new Date("2026-12-01T00:00:00Z"),
      placementV3: 1,
      backfilledV2: 1,
    });
    await db.insert(characterUnlocks).values({
      accountId: s1VeteranId,
      characterId: "davy-jones",
      source: "battle_pass",
    });
    await db.insert(cosmeticUnlocks).values({
      accountId: s1VeteranId,
      kind: "victory",
      itemId: "summon-kraken",
    });
    await db.insert(battlePassClaims).values({
      accountId: s1VeteranId,
      season: 1,
      level: 30,
      track: "paid",
    });

    // Owning Season 1 (`premiumS1 = 1`) must NOT grant Season 2 (`premiumS2 = 0`)!
    let s2State = await loadBattlePassState(s1VeteranId);
    assert.equal(s2State.season, 2);
    assert.equal(s2State.premium, false, "Season 1 pass must not unlock Season 2 paid track");
    assert.deepEqual(s2State.claimedPaid, [], "Season 1 claims must not bleed into Season 2");
    assert.equal(s2State.ownsDavyJones, true, "Season 1 character unlock remains intact");
    await assert.rejects(claimBattlePassReward(s1VeteranId, 1, "paid"), /Unlock/);

    // Free Lv 30 (`nika`) IS claimable on the Free track without buying Season 2 Pass!
    const nikaClaim = await claimBattlePassReward(s1VeteranId, 30, "free");
    assert.equal(nikaClaim.claimed, "Sun God Nika");
    assert.equal(nikaClaim.state.ownsNika, true);

    // Purchase Season 2 Pass via mocked PayPal (`bp:s2:<accountId>`)
    await createPayPalBattlePassOrder(s1VeteranId, "https://example.test", "/ranked");
    const payload = createBody as unknown as {
      purchase_units: { reference_id: string; custom_id: string; description: string }[];
    };
    assert.equal(payload.purchase_units[0].reference_id, "s2-pass");
    assert.equal(payload.purchase_units[0].custom_id, `bp:s2:${s1VeteranId}`);
    assert.match(payload.purchase_units[0].description, /Season 2 Battle Pass/);

    s2State = await capturePayPalBattlePassOrder(orderId, s1VeteranId);
    assert.equal(s2State.premium, true);

    const [progAfterBuy] = await db
      .select()
      .from(captainProgression)
      .where(eq(captainProgression.accountId, s1VeteranId));
    assert.equal(progAfterBuy.premiumS1, 1, "Season 1 ownership preserved");
    assert.equal(progAfterBuy.premiumS2, 1, "Season 2 ownership recorded");

    // Claim all remaining Season 2 Free & Paid rewards
    const claimAll = await claimAllBattlePassRewards(s1VeteranId);
    assert.equal(claimAll.mysteryRewards.length, 2, "Both Season 2 Mystery Boxes roll");
    assert.equal(claimAll.state.ownsZunesha, true);
    assert.equal(claimAll.state.ownsEmet, true);
    assert.equal(claimAll.state.ownsBeastLuffy, true);
    assert.equal(claimAll.state.ownsNika, true);

    // Season 1 claim row is untouched while Season 2 claims are stored under season = 2
    const s1Claims = await db
      .select()
      .from(battlePassClaims)
      .where(and(eq(battlePassClaims.accountId, s1VeteranId), eq(battlePassClaims.season, 1)));
    assert.equal(s1Claims.length, 1);

    const s2Chests = await db
      .select()
      .from(rewardChests)
      .where(eq(rewardChests.accountId, s1VeteranId));
    assert.ok(s2Chests.some((c) => c.ref === "s2:free:25" && c.chestRarity === "legendary"));
    assert.ok(s2Chests.some((c) => c.ref === "s2:paid:25" && c.chestRarity === "legendary"));

    const s2Coins = await db
      .select()
      .from(coinLedger)
      .where(eq(coinLedger.accountId, s1VeteranId));
    assert.ok(s2Coins.some((c) => c.ref === "s2:paid:26" && c.amount === 1000));

    // Character-bound Season 2 finishers require their matching character equipped first
    for (const [finisherId, charId] of [
      ["emet-haki-knot", "emet"],
      ["nika-bonfire-dance", "nika"],
      ["beast-storm-wrath", "beast-luffy"],
    ] as const) {
      await equipCharacter(s1VeteranId, "luffy");
      await assert.rejects(equipBattlePassCosmetic(s1VeteranId, "victory", finisherId), /Equip /);
      await equipCharacter(s1VeteranId, charId);
      await equipBattlePassCosmetic(s1VeteranId, "victory", finisherId);
      assert.equal((await cosmeticsForAccount(s1VeteranId)).victory, finisherId);
    }

    // 3. Season 2 Immortal Entitlement Auto-Redemption
    await db.insert(captainProgression).values({
      accountId: immortalId,
      xp: cumulativeXpForLevel(15),
      premiumS1: 0,
      premiumS2: 0,
      placementV3: 1,
      backfilledV2: 1,
    });
    await db.execute(sql`
      INSERT INTO battle_pass_entitlements (account_id, season, source)
      VALUES (${immortalId}::uuid, 2, 'immortal_rank')
    `);

    const immState = await loadBattlePassState(immortalId);
    assert.equal(immState.premium, true, "Season 1 Immortal entitlement auto-redeems Season 2 Pass");

    const entRows = await db.execute<{ redeemed_at: string | null }>(sql`
      SELECT redeemed_at FROM battle_pass_entitlements
      WHERE account_id = ${immortalId}::uuid AND season = 2
    `);
    assert.ok(entRows.rows[0]?.redeemed_at, "Entitlement row marked redeemed_at");

    const [entPurchase] = await db
      .select()
      .from(battlePassPurchases)
      .where(eq(battlePassPurchases.accountId, immortalId));
    assert.equal(entPurchase.provider, "entitlement");
    assert.equal(entPurchase.amountCents, 0);
    assert.equal(entPurchase.status, "COMPLETED");

    await assert.rejects(
      createPayPalBattlePassOrder(immortalId, "https://example.test"),
      /already own/,
    );

    console.log(
      "Season 2 Battle Pass: S1/S2 economy parity, S1->S2 isolation, PayPal s2 checkout, 30-tier claims, character-bound finishers, and Immortal auto-redemption verified.",
    );
  } finally {
    globalThis.fetch = originalFetch;
    await db.delete(accounts).where(eq(accounts.id, s1VeteranId));
    await db.delete(accounts).where(eq(accounts.id, immortalId));
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
