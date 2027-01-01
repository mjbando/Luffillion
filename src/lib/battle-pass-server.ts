import { TOURNAMENT_EXCLUSIVE_CHARACTER_IDS } from "@/data/chest-characters";
import { canEquipColosseumBoxing, COLOSSEUM_FINISHER, COLOSSEUM_WINNER_BADGE, CORRIDA_BADGE } from "./colosseum";
import { LAUGH_TALE_BADGE, LAUGH_TALE_LEVEL } from "./laugh-tale";
import { RAID_BOSS_BADGE } from "./raid-boss";
import { ARENA_CELESTIAL, RAID_CELESTIAL } from "@/data/season2-characters";
import { CREATOR_FRUITS, NIKA_TIER, type WonFruit } from "./celestial-fruits";
import { randomInt } from "node:crypto";
import { and, eq, gte, inArray, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  achievementUnlocks,
  accounts,
  adventureAttempts,
  adventureClears,
  adventureProgress,
  archiveRuns,
  battlePassClaims,
  battlePassPurchases,
  captainProgression,
  characterUnlocks,
  cosmeticUnlocks,
  hintUsages,
  rankedMatches,
  rankedProfiles,
  rewardChests,
  runs,
  xpLedger,
} from "@/db/schema";
import {
  ALL_COSMETICS,
  battlePassHeadStart,
  BATTLE_PASS_LEVELS,
  BATTLE_PASS_PRICE_CENTS,
  BATTLE_PASS_PRICE_USD,
  BATTLE_PASS_SEASON,
  BATTLE_PASS_TITLE,
  computeLevelProgress,
  cumulativeXpForLevel,
  DEATH_ANIMATIONS,
  DEFAULT_EQUIPPED_COSMETICS,
  DOUBLE_XP_DURATION_MS,
  DOUBLE_RP_DURATION_MS,
  SEASON2_COSMETICS,
  SEASON2_WEARER,
  VICTORY_ANIMATIONS,
  XP_ACHIEVEMENT_ELITE,
  XP_ACHIEVEMENT_MYTHIC,
  XP_ACHIEVEMENT_STANDARD,
  XP_ARCHIVE_VOYAGE,
  XP_DAILY_FLAWLESS_BONUS,
  XP_DAILY_VOYAGE,
  XP_DAILY_WIN_BONUS,
  XP_RANKED_PLAYED,
  XP_RANKED_WIN_BOT,
  XP_RANKED_WIN_PVP,
  adventureXpFactor,
  rankedXpFactor,
  type BattlePassStateResponse,
  type CosmeticKind,
  type EquippedCosmetics,
  type MysteryBoxRoll,
  type PassReward,
  type XpSource,
} from "@/data/battle-pass";
import { characterById } from "@/data/playable-characters";
import { earnedParts, questSkin } from "./creator-quest-server";
import { wornBadges, type BadgeId } from "./badges";
import { rollMysteryBoxReward } from "./mystery-box-server";
import { creditCoins } from "./currency-server";
import { RequestProblem } from "./account-server";
import { getDailyRun, normalize, parseEntries, todayKey } from "./daily";
import { TIER_LABELS } from "@/data/tiers";
import { adventureFact } from "@/data/adventure/questions";
import { bossQuestion } from "@/data/adventure/boss-questions";
import { ADVENTURE_SECONDS } from "@/data/adventure/levels";
import { isArchiveDay } from "./archive";
import { getRankedQuestion } from "./ranked-questions";
import { seasonRankFor } from "./ranked";
import { UPDATE_LIVE } from "./release";
import { achievementSeason } from "./achievement-season";
import { ensureSeasonReset, seasonOpenedAt, seasonResetApplied } from "./season-reset-server";
import { calculatePlacementXp } from "./level-placement";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = Tx | typeof db;

let tablesReady = false;
let tablesInFlight: Promise<void> | null = null;

async function runSchemaDdl(run: Executor): Promise<void> {
  const statements = [];
  statements.push(sql`
    CREATE TABLE IF NOT EXISTS captain_progression (
      account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
      xp integer NOT NULL DEFAULT 0,
      premium_s1 integer NOT NULL DEFAULT 0,
      premium_unlocked_at timestamptz,
      hint_tokens integer NOT NULL DEFAULT 0,
      double_xp_tokens integer NOT NULL DEFAULT 0,
      double_xp_until timestamptz,
      equipped_name_color varchar(32) NOT NULL DEFAULT 'default',
      equipped_frame varchar(32) NOT NULL DEFAULT 'default',
      equipped_banner varchar(32) NOT NULL DEFAULT 'default',
      equipped_victory varchar(32) NOT NULL DEFAULT 'default',
      backfilled_v1 integer NOT NULL DEFAULT 0,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  // A correct-answer streak survives ranked and bot matches, and resets on a wrong guess or timeout.
  statements.push(sql`
    CREATE TABLE IF NOT EXISTS ranked_answer_streaks (
      account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
      current_streak integer NOT NULL DEFAULT 0
    )
  `);
  // Future-season pass awards are durable and scoped to the season in which they can be used.
  statements.push(sql`
    CREATE TABLE IF NOT EXISTS battle_pass_entitlements (
      account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
      season integer NOT NULL,
      source varchar(32) NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      redeemed_at timestamptz,
      PRIMARY KEY (account_id, season, source)
    )
  `);
  statements.push(sql`ALTER TABLE captain_progression ADD COLUMN IF NOT EXISTS double_rp_tokens integer NOT NULL DEFAULT 0`);
  statements.push(sql`ALTER TABLE captain_progression ADD COLUMN IF NOT EXISTS double_rp_until timestamptz`);
  statements.push(sql`ALTER TABLE captain_progression ADD COLUMN IF NOT EXISTS streak_protectors integer NOT NULL DEFAULT 0`);
  statements.push(sql`ALTER TABLE captain_progression ADD COLUMN IF NOT EXISTS equipped_death varchar(32) NOT NULL DEFAULT 'default'`);
  statements.push(sql`ALTER TABLE captain_progression ADD COLUMN IF NOT EXISTS backfilled_v2 integer NOT NULL DEFAULT 0`);
  statements.push(sql`ALTER TABLE captain_progression ADD COLUMN IF NOT EXISTS placement_v3 integer NOT NULL DEFAULT 0`);
  statements.push(sql`
    CREATE TABLE IF NOT EXISTS xp_ledger (
      account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
      source varchar(24) NOT NULL,
      ref varchar(64) NOT NULL,
      amount integer NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (account_id, source, ref)
    )
  `);
  statements.push(sql`
    CREATE TABLE IF NOT EXISTS battle_pass_claims (
      account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
      season integer NOT NULL,
      level integer NOT NULL,
      track varchar(8) NOT NULL,
      claimed_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (account_id, season, level, track)
    )
  `);
  // Replacement rewards keep the original claim intact and get a separate one-time claim.
  statements.push(sql`
    CREATE TABLE IF NOT EXISTS battle_pass_reward_replacements (
      account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
      season integer NOT NULL,
      level integer NOT NULL,
      track varchar(8) NOT NULL,
      claimed_at timestamptz,
      PRIMARY KEY (account_id, season, level, track)
    )
  `);
  statements.push(sql`
    CREATE TABLE IF NOT EXISTS cosmetic_unlocks (
      account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
      kind varchar(16) NOT NULL,
      item_id varchar(32) NOT NULL,
      unlocked_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (account_id, kind, item_id)
    )
  `);
  statements.push(sql`
    CREATE TABLE IF NOT EXISTS battle_pass_purchases (
      order_id varchar(64) PRIMARY KEY,
      account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
      provider varchar(16) NOT NULL,
      amount_cents integer NOT NULL DEFAULT 299,
      status varchar(24) NOT NULL,
      raw_meta jsonb,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  statements.push(sql`
    CREATE INDEX IF NOT EXISTS battle_pass_purchases_account_idx
    ON battle_pass_purchases(account_id)
  `);
  statements.push(sql`
    CREATE TABLE IF NOT EXISTS hint_usages (
      account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
      mode varchar(16) NOT NULL,
      context_key varchar(80) NOT NULL,
      revealed_clue text NOT NULL,
      used_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (account_id, mode, context_key)
    )
  `);
  statements.push(sql`
    CREATE TABLE IF NOT EXISTS battle_pass_migrations (
      name varchar(64) PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  statements.push(sql`
    CREATE TABLE IF NOT EXISTS adventure_mystery_boxes (
      account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
      level integer NOT NULL CHECK (level BETWEEN 10 AND 100 AND level % 10 = 0),
      reward jsonb,
      revealed_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (account_id, level)
    )
  `);
  statements.push(sql`ALTER TABLE adventure_mystery_boxes ENABLE ROW LEVEL SECURITY`);
  // These statements contain no parameters. One simple-query round trip avoids dozens
  // of sequential network waits on every cold worker, while preserving their order.
  await run.execute(sql.join(statements, sql.raw(";\n")));
}

/**
 * One-time reconciliation after moving Season 1 chests, 2× RP boost, 500 Berries, and
 * Mythic Sovereign (`celestial-violet` 23 → 29) so captains who claimed earlier slots can
 * claim the newly placed rewards without duplicate payouts.
 */
async function reconcileSeason1RewardRemap(): Promise<void> {
  await db.transaction(async (tx) => {
    const marker = await tx.execute(sql`
      INSERT INTO battle_pass_migrations (name)
      VALUES ('s1_reward_remap_2026_12_v1')
      ON CONFLICT DO NOTHING
      RETURNING name
    `);
    if (!marker.rows.length) return;

    await tx.execute(sql`
      INSERT INTO battle_pass_reward_replacements (account_id, season, level, track)
      SELECT account_id, season, level, track FROM battle_pass_claims
      WHERE season = 1 AND (
        (track = 'free' AND level IN (27)) OR
        (track = 'paid' AND level IN (4, 7, 13, 18, 22, 23))
      ) ON CONFLICT DO NOTHING
    `);

    const reg = await tx.execute(sql`
      SELECT to_regclass('reward_chests') IS NOT NULL AS has_chests,
             to_regclass('coin_ledger') IS NOT NULL AS has_coins
    `);
    const flags = reg.rows[0] as { has_chests?: boolean; has_coins?: boolean } | undefined;

    if (flags?.has_chests) {
      await tx.execute(sql`
        INSERT INTO battle_pass_reward_replacements (account_id, season, level, track)
        SELECT c.account_id, c.season, c.level, c.track FROM battle_pass_claims c
        WHERE c.season = 1
          AND ((c.track = 'free' AND c.level IN (9, 15, 30)) OR (c.track = 'paid' AND c.level IN (5, 10, 15, 20, 25)))
          AND NOT EXISTS (
            SELECT 1 FROM reward_chests r
            WHERE r.account_id = c.account_id
              AND r.source = 'battle_pass'
              AND r.ref = ('s1:' || c.track || ':' || c.level)
          ) ON CONFLICT DO NOTHING
      `);
    }

    await tx.execute(sql`
      INSERT INTO battle_pass_reward_replacements (account_id, season, level, track)
      SELECT c.account_id, c.season, c.level, c.track
      FROM battle_pass_claims c JOIN captain_progression p ON c.account_id = p.account_id
      WHERE c.season = 1 AND c.track = 'paid' AND c.level = 28
        AND p.double_rp_tokens = 0 AND p.double_rp_until IS NULL
      ON CONFLICT DO NOTHING
    `);

    await tx.execute(sql`
      INSERT INTO cosmetic_unlocks (account_id, kind, item_id)
      SELECT account_id, 'name_color', 'celestial-violet'
      FROM battle_pass_claims
      WHERE season = 1 AND track = 'paid' AND level = 29
      ON CONFLICT DO NOTHING
    `);
    if (UPDATE_LIVE && flags?.has_coins) {
      await tx.execute(sql`
        WITH underpaid AS (
          INSERT INTO coin_ledger (account_id, source, ref, amount)
          SELECT l.account_id, 'pass', 's1:free:29:remap350', 350
          FROM coin_ledger l
          WHERE l.source = 'pass' AND l.ref = 's1:free:29' AND l.amount = 150
          ON CONFLICT DO NOTHING
          RETURNING account_id, amount
        )
        UPDATE captain_accounts a
        SET coins = a.coins + u.amount
        FROM underpaid u
        WHERE a.id = u.account_id
      `);
    }
  });
}

/** Creates Battle Pass & progression tables idempotently so deploys work with zero manual SQL. */
async function reconcileSeason1RewardFillV2(): Promise<void> {
  await db.transaction(async (tx) => {
    const marker = await tx.execute(sql`
      INSERT INTO battle_pass_migrations (name)
      VALUES ('s1_reward_fill_2026_12_v2')
      ON CONFLICT DO NOTHING
      RETURNING name
    `);
    if (!marker.rows.length) return;

    // Row 27's 3× Double XP moved from paid:27 to free:27 to make room for Summon the Kraken on paid:27.
    await tx.execute(sql`
      INSERT INTO battle_pass_claims (account_id, season, level, track)
      SELECT account_id, 1, 27, 'free'
      FROM battle_pass_claims
      WHERE season = 1 AND track = 'paid' AND level = 27
      ON CONFLICT DO NOTHING
    `);
    await tx.execute(sql`
      INSERT INTO battle_pass_reward_replacements (account_id, season, level, track)
      SELECT account_id, season, level, track FROM battle_pass_claims
      WHERE season = 1 AND track = 'paid' AND level IN (4, 7, 13, 18, 22, 23, 27)
      ON CONFLICT DO NOTHING
    `);
  });
}

/**
 * Season 1 placement & Level 24/27 update:
 * - Everyone starts at Level 1 (no +15 head start), and existing players are re-placed on Levels 1–13
 *   based on Season 1 play & wins across all 3 gamemodes.
 * - Free Lv. 27 (3× Double XP) removed; Free Lv. 24 -> 3× Hint Tokens; Paid Lv. 24 -> Cannon Shot death animation.
 */
async function reconcileSeason1PlacementAndCannonV3(): Promise<void> {
  await db.transaction(async (tx) => {
    const marker = await tx.execute(sql`
      INSERT INTO battle_pass_migrations (name)
      VALUES ('s1_placement_1_13_cannon_v3')
      ON CONFLICT DO NOTHING
      RETURNING name
    `);
    if (!marker.rows.length) return;

    await tx.execute(sql`
      INSERT INTO battle_pass_reward_replacements (account_id, season, level, track)
      SELECT account_id, season, level, track FROM battle_pass_claims
      WHERE season = 1 AND (
        (track = 'free' AND level IN (24, 27)) OR
        (track = 'paid' AND level IN (24))
      ) ON CONFLICT DO NOTHING
    `);
  });
}

async function reconcileSeason1Free30LegendaryV4(): Promise<void> {
  await db.transaction(async (tx) => {
    const marker = await tx.execute(sql`
      INSERT INTO battle_pass_migrations (name)
      VALUES ('s1_free_30_legendary_chest_v4')
      ON CONFLICT DO NOTHING
      RETURNING name
    `);
    if (!marker.rows.length) return;

    const reg = await tx.execute(sql`SELECT to_regclass('reward_chests') IS NOT NULL AS has_chests`);
    const flags = reg.rows[0] as { has_chests?: boolean } | undefined;
    if (flags?.has_chests) {
      await tx.execute(sql`
        UPDATE reward_chests
        SET chest_rarity = 'legendary'
        WHERE source = 'battle_pass' AND ref = 's1:free:30' AND chest_rarity = 'epic' AND opened_at IS NULL
      `);
    }
  });
}

/**
 * Paid Lv. 7 swapped from Crew Creator to a Mystery Box: preserve old claims and offer a replacement.
 */
async function reconcileSeason1Lv7MysteryV5(): Promise<void> {
  await db.transaction(async (tx) => {
    const marker = await tx.execute(sql`
      INSERT INTO battle_pass_migrations (name)
      VALUES ('s1_lv7_mystery_box_v5')
      ON CONFLICT DO NOTHING
      RETURNING name
    `);
    if (!marker.rows.length) return;
    await tx.execute(sql`
      INSERT INTO battle_pass_reward_replacements (account_id, season, level, track)
      SELECT account_id, season, level, track FROM battle_pass_claims
      WHERE season = 1 AND track = 'paid' AND level = 7 ON CONFLICT DO NOTHING
    `);
  });
}

/** Existing level 2 claimants keep their berries and can claim the replacement character. */
async function reconcileSeason1KolenikoV6(): Promise<void> {
  await db.transaction(async (tx) => {
    const marker = await tx.execute(sql`
      INSERT INTO battle_pass_migrations (name) VALUES ('s1_lv2_koleniko_v6')
      ON CONFLICT DO NOTHING RETURNING name
    `);
    if (marker.rows.length) await tx.execute(sql`
      INSERT INTO battle_pass_reward_replacements (account_id, season, level, track)
      SELECT account_id, season, level, track FROM battle_pass_claims
      WHERE season = 1 AND track = 'paid' AND level = 2 ON CONFLICT DO NOTHING
    `);
  });
}

/** Two Season II name colors left the pass. Captains who had claimed one lose the color and get what took its place. */
async function swapSeason2StormInks(): Promise<void> {
  await db.transaction(async (tx) => {
    const marker = await tx.execute(sql`INSERT INTO battle_pass_migrations (name) VALUES ('s2_storm_inks_out_v1') ON CONFLICT DO NOTHING RETURNING name`);
    if (!marker.rows.length) return;
    await tx.execute(sql`UPDATE captain_progression SET equipped_name_color = 'default' WHERE equipped_name_color IN ('s2-39p', 's2-40p')`);
    await tx.execute(sql`DELETE FROM cosmetic_unlocks WHERE kind = 'name_color' AND item_id IN ('s2-39p', 's2-40p')`);
    await tx.execute(sql`UPDATE captain_progression SET double_rp_tokens = double_rp_tokens + 1 WHERE account_id IN (SELECT account_id FROM battle_pass_claims WHERE season = 2 AND track = 'paid' AND level = 39)`);
    const { rows } = await tx.execute<{ account_id: string }>(sql`SELECT account_id FROM battle_pass_claims WHERE season = 2 AND track = 'paid' AND level = 40`);
    for (const r of rows) await creditCoins(tx, r.account_id, { source: "pass", ref: "s2:paid:40", amount: 900 });
  });
}

/** Preserve the season 2 entitlement for captains who had already reached Immortal. */
async function reconcileImmortalEntitlementsV1(): Promise<void> {
  await db.transaction(async (tx) => {
    const marker = await tx.execute(sql`
      INSERT INTO battle_pass_migrations (name) VALUES ('s1_immortal_entitlement_v1')
      ON CONFLICT DO NOTHING RETURNING name
    `);
    if (!marker.rows.length) return;
    const found = await tx.execute(sql`SELECT to_regclass('ranked_profiles') IS NOT NULL AS present`);
    if (!found.rows[0]?.present) return;
    await tx.execute(sql`
      INSERT INTO battle_pass_entitlements (account_id, season, source)
      SELECT account_id, 2, 'immortal_rank' FROM ranked_profiles WHERE points >= 10000
      ON CONFLICT DO NOTHING
    `);
  });
}

/** One-time requested adjustment setting captain "luffy" to exactly Level 30 (12,000 XP). */
async function reconcileLuffyLevel30V1(): Promise<void> {
  const targetXp = cumulativeXpForLevel(30);
  let updatedAccountId: string | null = null;
  await db.transaction(async (tx) => {
    const target = await tx.execute<{ id: string }>(sql`
      SELECT id FROM captain_accounts WHERE username_key = 'luffy' FOR UPDATE
    `);
    const luffyId = target.rows[0]?.id;
    if (!luffyId) return;

    const marker = await tx.execute(sql`
      INSERT INTO battle_pass_migrations (name)
      VALUES ('set_luffy_level_30_v1')
      ON CONFLICT DO NOTHING
      RETURNING name
    `);
    if (!marker.rows.length) return;

    await tx.execute(sql`
      INSERT INTO captain_progression (account_id, xp, backfilled_v1, backfilled_v2, placement_v3, updated_at)
      VALUES (${luffyId}, ${targetXp}, 1, 1, 1, now())
      ON CONFLICT (account_id) DO UPDATE SET
        xp = ${targetXp},
        backfilled_v1 = 1,
        backfilled_v2 = 1,
        placement_v3 = 1,
        updated_at = now()
    `);

    const sumRow = await tx.execute<{ total: number }>(sql`
      SELECT coalesce(sum(amount), 0)::int AS total
      FROM xp_ledger
      WHERE account_id = ${luffyId}
        AND NOT (source = 'season_placement' AND ref = 'set-luffy-level-30-v1')
    `);
    const delta = targetXp - (sumRow.rows[0]?.total ?? 0);
    if (delta !== 0) {
      await tx.execute(sql`
        INSERT INTO xp_ledger (account_id, source, ref, amount)
        VALUES (${luffyId}, 'season_placement', 'set-luffy-level-30-v1', ${delta})
        ON CONFLICT (account_id, source, ref) DO UPDATE SET amount = EXCLUDED.amount
      `);
    }
    updatedAccountId = luffyId;
  });
  if (updatedAccountId) invalidateCosmeticCache(updatedAccountId);
}

const gBp = globalThis as unknown as {
  __luffillionBpTables?: { ready: boolean; inFlight: Promise<void> | null };
};
const bpTablesState =
  gBp.__luffillionBpTables ?? (gBp.__luffillionBpTables = { ready: false, inFlight: null });

export async function ensureBattlePassTables(run: Executor = db): Promise<void> {
  if (bpTablesState.ready) return;
  if (run !== db) {
    // Fast read-only probe inside an open transaction so warm databases never acquire
    // ACCESS EXCLUSIVE locks from ALTER TABLE ... ADD COLUMN IF NOT EXISTS.
    const probe = await run.execute<{ ready: boolean }>(sql`
      SELECT
        to_regclass('public.battle_pass_migrations') IS NOT NULL
        AND to_regclass('public.adventure_mystery_boxes') IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'captain_progression'
            AND column_name = 'placement_v3'
        ) AS ready
    `);
    if (probe.rows[0]?.ready) {
      bpTablesState.ready = true;
      return;
    }
    await runSchemaDdl(run);
    return;
  }
  if (bpTablesState.inFlight) return bpTablesState.inFlight;
  bpTablesState.inFlight = (async () => {
    try {
      // Single read-only probe: if the schema and final migration marker already exist in
      // Postgres, skip ALL CREATE/ALTER DDL so cold workers never take ACCESS EXCLUSIVE locks!
      const fastCheck = await db.execute<{ ddl_ready: boolean; all_migrated: boolean }>(sql`
        SELECT
          (
            to_regclass('public.battle_pass_migrations') IS NOT NULL
            AND to_regclass('public.adventure_mystery_boxes') IS NOT NULL
            AND EXISTS (
              SELECT 1 FROM information_schema.columns
              WHERE table_schema = 'public'
                AND table_name = 'captain_progression'
                AND column_name = 'placement_v3'
            )
          ) AS ddl_ready,
          CASE
            WHEN to_regclass('public.battle_pass_migrations') IS NOT NULL THEN (
              SELECT count(*)::int >= 10 FROM battle_pass_migrations
              WHERE name IN (
                'captain_levels_introduced_v3',
                's1_reward_remap_2026_12_v1',
                's1_reward_fill_2026_12_v2',
                's1_placement_1_13_cannon_v3',
                's1_free_30_legendary_chest_v4',
                's1_lv7_mystery_box_v5',
                's1_lv2_koleniko_v6',
                's1_immortal_entitlement_v1',
                's2_storm_inks_out_v1',
                'set_luffy_level_30_v1'
              )
            )
            ELSE false
          END AS all_migrated
      `);
      const status = fastCheck.rows[0];
      if (status?.ddl_ready && status?.all_migrated) {
        bpTablesState.ready = true;
        return;
      }
      if (!status?.ddl_ready) {
        await runSchemaDdl(db);
      }
      const existing = await db.execute<{ name: string }>(sql`SELECT name FROM battle_pass_migrations`);
      const done = new Set(existing.rows.map(row => row.name));
      if (!done.has("captain_levels_introduced_v3")) await db.execute(sql`INSERT INTO battle_pass_migrations (name) VALUES ('captain_levels_introduced_v3') ON CONFLICT DO NOTHING`);
      if (!done.has("s1_reward_remap_2026_12_v1")) await reconcileSeason1RewardRemap();
      if (!done.has("s1_reward_fill_2026_12_v2")) await reconcileSeason1RewardFillV2();
      if (!done.has("s1_placement_1_13_cannon_v3")) await reconcileSeason1PlacementAndCannonV3();
      if (!done.has("s1_free_30_legendary_chest_v4")) await reconcileSeason1Free30LegendaryV4();
      if (!done.has("s1_lv7_mystery_box_v5")) await reconcileSeason1Lv7MysteryV5();
      if (!done.has("s1_lv2_koleniko_v6")) await reconcileSeason1KolenikoV6();
      if (!done.has("s1_immortal_entitlement_v1")) await reconcileImmortalEntitlementsV1();
      if (!done.has("s2_storm_inks_out_v1")) await swapSeason2StormInks();
      if (!done.has("set_luffy_level_30_v1")) await reconcileLuffyLevel30V1();
      bpTablesState.ready = true;
    } finally {
      bpTablesState.inFlight = null;
    }
  })();
  return bpTablesState.inFlight;
}

const COSMETIC_CACHE_TTL_MS = 15_000;
const cosmeticCache = new Map<string, { value: EquippedCosmetics; until: number }>();

export function invalidateCosmeticCache(accountId: string) {
  cosmeticCache.delete(accountId);
}

/** The devil fruits that are a captain's own: Nika from the pass, Imu's by beating him in the raid, Flame by a top 3 finish in the Grand Corrida, and a creator's one-of-one. */
export async function wonFruits(accountId: string): Promise<WonFruit[]> {
  if (accountId.startsWith("~")) return [];
  const { rows: [r] } = await db.execute<{ joy: boolean; akuma: boolean; flame: boolean; name: string | null }>(sql`
    SELECT EXISTS (SELECT 1 FROM battle_pass_claims WHERE account_id = ${accountId}::uuid AND season = 2 AND level = ${NIKA_TIER} AND track = 'paid') AS joy,
           EXISTS (SELECT 1 FROM character_unlocks WHERE account_id = ${accountId}::uuid AND character_id = ${RAID_CELESTIAL} AND source = 'raid') AS akuma,
           EXISTS (SELECT 1 FROM character_unlocks WHERE account_id = ${accountId}::uuid AND character_id = ${ARENA_CELESTIAL} AND source = 'colosseum') AS flame,
           (SELECT username_key FROM captain_accounts WHERE id = ${accountId}::uuid) AS name`);
  const skin = questSkin(r?.name), parts = skin ? await earnedParts(accountId, r?.name) : [];
  return [...(r?.joy ? ["joy" as const] : []), ...(r?.akuma ? ["akuma" as const] : []), ...(r?.flame ? ["flame" as const] : []), ...CREATOR_FRUITS.filter((f) => f.skin === skin && parts.includes("fruit")).map((f) => f.id)];
}

/** Whether a creator has earned the victory animation made for them. */
export async function hasCreatorFilm(accountId: string): Promise<boolean> {
  if (accountId.startsWith("~")) return false;
  const { rows: [r] } = await db.execute<{ name: string }>(sql`SELECT username_key AS name FROM captain_accounts WHERE id = ${accountId}::uuid`);
  return (await earnedParts(accountId, r?.name)).includes("film");
}

/** Call when a captain wins a Weekly Raid. Winning again changes nothing. */
export async function awardRaidBoss(tx: Pick<typeof db, "insert">, accountId: string) {
  await tx.insert(achievementUnlocks).values({ accountId, achievementId: RAID_BOSS_BADGE }).onConflictDoNothing();
  invalidateCosmeticCache(accountId);
}

/** Batch-loads equipped cosmetics & Captain Level for leaderboards, lobby, and battles. */
export async function cosmeticsForAccounts(accountIds: string[]): Promise<Map<string, EquippedCosmetics>> {
  const realIds = [...new Set(accountIds.filter((id) => id && !id.startsWith("~")))];
  const out = new Map<string, EquippedCosmetics>();
  if (!realIds.length) return out;
  await ensureBattlePassTables();
  const now = Date.now();
  const missing: string[] = [];
  for (const id of realIds) {
    const hit = cosmeticCache.get(id);
    if (hit && now < hit.until) out.set(id, hit.value);
    else missing.push(id);
  }
  if (missing.length) {
    const [rows, badgeRows, placementRows, laughTaleRows, seasonRows, wornRows] = await Promise.all([
      db
        .select({
          accountId: captainProgression.accountId,
          xp: captainProgression.xp,
          premiumS1: captainProgression.premiumS1,
          nameColor: captainProgression.equippedNameColor,
          frame: captainProgression.equippedFrame,
          banner: captainProgression.equippedBanner,
          victory: captainProgression.equippedVictory,
          death: captainProgression.equippedDeath,
        })
        .from(captainProgression)
        .where(inArray(captainProgression.accountId, missing)),
      db
        .select({ accountId: achievementUnlocks.accountId, badge: achievementUnlocks.achievementId })
        .from(achievementUnlocks)
        .where(and(
          inArray(achievementUnlocks.accountId, missing),
          inArray(achievementUnlocks.achievementId, [COLOSSEUM_WINNER_BADGE, CORRIDA_BADGE, LAUGH_TALE_BADGE, RAID_BOSS_BADGE]),
        )),
      db
        .execute<{ account_id: string; place: number }>(sql`
          SELECT account_id, place
          FROM colosseum_placements
          WHERE place BETWEEN 1 AND 3
            AND account_id IN (${sql.join(missing.map((id) => sql`${id}::uuid`), sql`, `)})
        `)
        .then((res) => res.rows)
        .catch(() => [] as Array<{ account_id: string; place: number }>),
      // Captains who got there before the badge existed.
      db
        .select({ accountId: adventureProgress.accountId })
        .from(adventureProgress)
        .where(and(inArray(adventureProgress.accountId, missing), gte(adventureProgress.completed, LAUGH_TALE_LEVEL))),
      db
        .execute<{ account_id: string; season: number; points: number; by_name: boolean }>(sql`
          SELECT DISTINCT ON (r.account_id) r.account_id, r.season, r.points, coalesce(b.by_name, false) AS by_name
          FROM ranked_season_records r LEFT JOIN captain_season_badges b ON b.account_id = r.account_id
          WHERE r.account_id IN (${sql.join(missing.map((id) => sql`${id}::uuid`), sql`, `)})
          ORDER BY r.account_id, (r.season = b.season) DESC NULLS LAST, r.season DESC
        `)
        .then((res) => res.rows)
        .catch(() => [] as Array<{ account_id: string; season: number; points: number; by_name: boolean }>),
      db
        .execute<{ account_id: string; worn: string }>(sql`SELECT account_id, worn FROM captain_badges WHERE account_id IN (${sql.join(missing.map((id) => sql`${id}::uuid`), sql`, `)})`)
        .then((res) => res.rows)
        .catch(() => [] as Array<{ account_id: string; worn: string }>),
    ]);
    const seasonById = new Map(seasonRows.map((r) => [r.account_id, { byName: r.by_name, badge: { season: r.season, tier: seasonRankFor(r.season, r.points).id as string } }]));
    const wornById = new Map(wornRows.map((r) => [r.account_id, r.worn]));
    const byId = new Map(rows.map((r) => [r.accountId, r]));
    const winnerIds = new Set(badgeRows.filter((r) => r.badge === COLOSSEUM_WINNER_BADGE).map((r) => r.accountId));
    const laughTaleIds = new Set([...badgeRows.filter((r) => r.badge === LAUGH_TALE_BADGE), ...laughTaleRows].map((r) => r.accountId));
    const raidBossIds = new Set(badgeRows.filter((r) => r.badge === RAID_BOSS_BADGE).map((r) => r.accountId));
    const corridaIds = new Set(badgeRows.filter((r) => r.badge === CORRIDA_BADGE).map((r) => r.accountId));
    const placeByAccount = new Map<string, 1 | 2 | 3>();
    for (const row of placementRows) {
      if (row.place === 1 || row.place === 2 || row.place === 3) {
        placeByAccount.set(row.account_id, row.place);
      }
    }
    const validVictory = new Set([...VICTORY_ANIMATIONS, ...SEASON2_COSMETICS.filter((c) => c.kind === "victory")].map((v) => v.id));
    const validDeath = new Set(DEATH_ANIMATIONS.map((d) => d.id));
    if (cosmeticCache.size > 4000) cosmeticCache.clear();
    for (const id of missing) {
      const r = byId.get(id);
      const premiumPass = Boolean(r && r.premiumS1 > 0);
      const captainLevel = r ? computeLevelProgress(r.xp, false).captainLevel : 1;
      const rawVictory = r?.victory && r.victory !== "default" ? r.victory : r?.death === COLOSSEUM_FINISHER ? COLOSSEUM_FINISHER : r?.victory;
      const victory = rawVictory && validVictory.has(rawVictory) ? rawVictory : "default";
      const death = r?.death && validDeath.has(r.death) ? r.death : "default";
      const place = placeByAccount.get(id);
      const season = seasonById.get(id), owned = new Set<BadgeId>();
      if (winnerIds.has(id) || place !== undefined) owned.add("colosseum");
      if (laughTaleIds.has(id)) owned.add("laugh-tale");
      if (raidBossIds.has(id)) owned.add("raid-boss");
      if (corridaIds.has(id)) owned.add("corrida");
      if (season) owned.add("season");
      // Only the badges this captain wears are shown anywhere, never more than three.
      const worn = new Set(wornBadges(owned, wornById.get(id))), isColosseumWinner = worn.has("colosseum");
      const value: EquippedCosmetics = {
        captainLevel,
        premiumPass,
        nameColor: r?.nameColor ?? "default",
        frame: "default",
        banner: "default",
        victory,
        death,
        colosseumWinner: isColosseumWinner,
        ...(isColosseumWinner ? { colosseumPlace: place ?? 1 } : {}),
        laughTale: worn.has("laugh-tale"),
        raidBoss: worn.has("raid-boss"),
        corrida: worn.has("corrida"),
        ...(season?.byName && worn.has("season") ? { seasonBadge: season.badge } : {}),
      };
      cosmeticCache.set(id, { value, until: now + COSMETIC_CACHE_TTL_MS });
      out.set(id, value);
    }
  }
  return out;
}

export async function cosmeticsForAccount(accountId: string): Promise<EquippedCosmetics> {
  if (!accountId || accountId.startsWith("~")) return DEFAULT_EQUIPPED_COSMETICS;
  const map = await cosmeticsForAccounts([accountId]);
  return map.get(accountId) ?? DEFAULT_EQUIPPED_COSMETICS;
}

/** Hint Token balances for a handful of captains (Ranked lobby / battle enrichment). */
export async function hintTokensForAccounts(accountIds: string[]): Promise<Map<string, number>> {
  const ids = [...new Set(accountIds.filter((id) => id && !id.startsWith("~")))];
  if (!ids.length) return new Map();
  await ensureBattlePassTables();
  const rows = await db
    .select({ accountId: captainProgression.accountId, hintTokens: captainProgression.hintTokens })
    .from(captainProgression)
    .where(inArray(captainProgression.accountId, ids));
  return new Map(rows.map((r) => [r.accountId, r.hintTokens]));
}

export interface XpAward {
  source: XpSource;
  ref: string;
  amount: number;
}

export function achievementXpAmount(achievementId: string): number {
  const key = achievementId.replace(/^(bounty|s2)-/, "");
  if (["pirate-king", "the-will-of-d", "unstoppable", "one-in-a-luffillion", "new-world-veteran"].includes(key)) {
    return XP_ACHIEVEMENT_MYTHIC;
  }
  if (["yonko-status", "laugh-tale", "deep-lore", "rising-supernova", "grand-line-explorer", "no-mistakes", "voice-of-all-things", "flawless-navigator", "living-poneglyph", "golden-hat"].includes(key)) {
    return XP_ACHIEVEMENT_ELITE;
  }
  return XP_ACHIEVEMENT_STANDARD;
}

/**
 * Credits XP idempotently via `xp_ledger`. When `applyDoubleXp` is true (live game completions),
 * an active 2x XP token doubles the newly inserted XP awards!
 */
export async function creditXp(
  tx: Executor,
  accountId: string,
  awards: XpAward | XpAward[],
  applyDoubleXp = true,
): Promise<number> {
  if (!accountId || accountId.startsWith("~")) return 0;
  if (tx === db) {
    await ensureBattlePassTables();
    return db.transaction(inner => creditXp(inner, accountId, awards, applyDoubleXp));
  }
  await ensureBattlePassTables(tx);
  const list = (Array.isArray(awards) ? awards : [awards]).filter(
    (a) => a.ref && Number.isSafeInteger(a.amount) && a.amount > 0,
  );
  if (!list.length) return 0;

  await tx
    .insert(captainProgression)
    .values({ accountId })
    .onConflictDoNothing();

  // Serialize placement and live XP awards before either changes the ledger.
  const [prog] = await tx
    .select({ doubleXpUntil: captainProgression.doubleXpUntil })
    .from(captainProgression)
    .where(eq(captainProgression.accountId, accountId))
    .for("update")
    .limit(1);
  const multiplier = applyDoubleXp && prog?.doubleXpUntil && prog.doubleXpUntil.getTime() > Date.now() ? 2 : 1;

  let battleFactor = 1;
  if (list.some(a => a.source === "ranked_play")) {
    // The progression row above serializes concurrent completions for this captain.
    // Ignore zero-value backfill guards; they were not battles played today.
    const [daily] = await tx.select({ count: sql<number>`count(*)::int` }).from(xpLedger)
      .where(and(eq(xpLedger.accountId, accountId), eq(xpLedger.source, "ranked_play"),
        sql`${xpLedger.amount} > 0`,
        sql`(${xpLedger.createdAt} AT TIME ZONE 'America/New_York')::date = (now() AT TIME ZONE 'America/New_York')::date`));
    battleFactor = rankedXpFactor(daily?.count ?? 0);
  }
  // Each finished level leaves one "adventure_play" row, so those count the levels played today.
  let levelFactor = 1;
  if (list.some((a) => a.source === "adventure" || a.source === "adventure_play")) {
    const [daily] = await tx.select({ count: sql<number>`count(*)::int` }).from(xpLedger)
      .where(and(eq(xpLedger.accountId, accountId), eq(xpLedger.source, "adventure_play"), sql`${xpLedger.amount} > 0`,
        sql`(${xpLedger.createdAt} AT TIME ZONE 'America/New_York')::date = (now() AT TIME ZONE 'America/New_York')::date`));
    levelFactor = adventureXpFactor(daily?.count ?? 0);
  }
  const rows = list.map((a) => ({
    accountId,
    source: a.source,
    ref: a.ref.slice(0, 64),
    amount: (a.source === "ranked_play" || a.source === "ranked_win"
      ? Math.max(1, Math.round(a.amount * battleFactor))
      : a.source === "adventure" || a.source === "adventure_play" ? Math.max(1, Math.round(a.amount * levelFactor)) : a.amount) * multiplier,
  }));

  const inserted = await tx
    .insert(xpLedger)
    .values(rows)
    .onConflictDoNothing()
    .returning({ amount: xpLedger.amount });

  const gained = inserted.reduce((sum, r) => sum + r.amount, 0);
  if (gained > 0) {
    await tx
      .update(captainProgression)
      .set({
        xp: sql`${captainProgression.xp} + ${gained}`,
        updatedAt: new Date(),
      })
      .where(eq(captainProgression.accountId, accountId));
    invalidateCosmeticCache(accountId);
  }
  return gained;
}

/**
 * Place each existing captain once, using activity recorded before the introduction.
 * Live XP earned after the introduction remains additive even if placement runs later.
 */
export async function ensureCaptainXpBackfilled(accountId: string): Promise<void> {
  if (!accountId || accountId.startsWith("~")) return;
  await ensureBattlePassTables();
  await ensureSeasonReset();
  // Placement never resets. Most returning captains have already been placed,
  // so avoid opening and locking a transaction on every locker or pass load.
  const [existingPlacement] = await db.select({ placed: captainProgression.placementV3 })
    .from(captainProgression).where(eq(captainProgression.accountId, accountId)).limit(1);
  if (existingPlacement?.placed) return;
  await db.transaction(async tx => {
    await tx.insert(captainProgression).values({ accountId }).onConflictDoNothing();
    const [progress] = await tx.select().from(captainProgression)
      .where(eq(captainProgression.accountId, accountId)).for("update").limit(1);
    if (!progress || progress.placementV3) return;
    const marker = await tx.execute(sql`SELECT applied_at FROM battle_pass_migrations WHERE name = 'captain_levels_introduced_v3'`);
    const cutoff = new Date(String(marker.rows[0]?.applied_at));
    if (!Number.isFinite(cutoff.getTime())) throw new Error("Captain Level introduction marker missing.");

    const dailyRows = await tx.select({ day: runs.dayKey, solved: runs.solved, createdAt: runs.createdAt })
      .from(runs).where(and(eq(runs.accountId, accountId), lt(runs.createdAt, cutoff)));
    const archiveRows = await tx.select({ day: archiveRuns.dayKey, solved: archiveRuns.solved, createdAt: archiveRuns.createdAt })
      .from(archiveRuns).where(and(eq(archiveRuns.accountId, accountId), lt(archiveRuns.createdAt, cutoff)));
    const clearRows = await tx.select({ level: adventureClears.level, at: adventureClears.clearedAt })
      .from(adventureClears).where(and(eq(adventureClears.accountId, accountId), lt(adventureClears.clearedAt, cutoff)));
    const [adventureProfile] = await tx.select({completed:adventureProgress.completed,updatedAt:adventureProgress.updatedAt})
      .from(adventureProgress).where(eq(adventureProgress.accountId,accountId)).limit(1);
    const oldCompleted = adventureProfile && adventureProfile.updatedAt < cutoff ? adventureProfile.completed : 0;
    const attemptRows = await tx.select({ id: adventureAttempts.id, level: adventureAttempts.level, status: adventureAttempts.status, state: adventureAttempts.state, at: adventureAttempts.updatedAt })
      .from(adventureAttempts).where(and(eq(adventureAttempts.accountId, accountId), lt(adventureAttempts.updatedAt, cutoff)));
    const matchRows = await tx.select({ id: rankedMatches.id, winnerId: rankedMatches.winnerId, player2Id: rankedMatches.player2Id, state: rankedMatches.state, at: rankedMatches.updatedAt })
      .from(rankedMatches).where(and(eq(rankedMatches.status, "finished"), lt(rankedMatches.updatedAt, cutoff),
        or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId))));
    const laterMatches = await tx.select({ winnerId: rankedMatches.winnerId, state: rankedMatches.state })
      .from(rankedMatches).where(and(eq(rankedMatches.status, "finished"), gte(rankedMatches.updatedAt, cutoff),
        or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId))));
    // Records are reset each season, so wins from finished seasons are added back.
    const [history] = await tx.select({ present: sql<boolean>`to_regclass('public.ranked_season_records') IS NOT NULL` }).from(sql`(SELECT 1) AS one`);
    const past = history?.present ? (await tx.execute<{ wins: number; losses: number; draws: number }>(sql`
      SELECT coalesce(sum(wins), 0)::int AS wins, coalesce(sum(losses), 0)::int AS losses, coalesce(sum(draws), 0)::int AS draws
      FROM ranked_season_records WHERE account_id = ${accountId}::uuid`)).rows[0] : undefined;
    const [current] = await tx.select({wins:rankedProfiles.wins,losses:rankedProfiles.losses,draws:rankedProfiles.draws})
      .from(rankedProfiles).where(eq(rankedProfiles.accountId, accountId)).limit(1);
    const profile = { wins: (current?.wins ?? 0) + (past?.wins ?? 0), losses: (current?.losses ?? 0) + (past?.losses ?? 0), draws: (current?.draws ?? 0) + (past?.draws ?? 0) };
    const achievements = await tx.select({ id: achievementUnlocks.achievementId }).from(achievementUnlocks)
      .where(and(eq(achievementUnlocks.accountId, accountId), lt(achievementUnlocks.unlockedAt, cutoff)));
    const rankChests = await tx.select({source:rewardChests.source,ref:rewardChests.ref}).from(rewardChests)
      .where(and(eq(rewardChests.accountId,accountId),lt(rewardChests.createdAt,cutoff),inArray(rewardChests.source,["ranked-rank","ranked-ach"])));
    const [recentXp] = await tx.select({ total: sql<number>`coalesce(sum(${xpLedger.amount}), 0)::int` })
      .from(xpLedger).where(and(eq(xpLedger.accountId, accountId), gte(xpLedger.createdAt, cutoff),
        sql`${xpLedger.source} <> 'season_placement'`));
    const guards: XpAward[] = [];
    const days = new Set<string>();
    const dayOf = (date: Date) => date.toISOString().slice(0, 10);
    // This places captains by what they did in Season 1, so it counts what a level paid back then.
    const SEASON_1_CLEAR_XP = 95, SEASON_1_PLAY_XP = 25;
    let voyageXp = 0, adventureXp = 0, rankedXp = 0, games = 0, wins = 0;
    const liveDays = new Set(dailyRows.map(r => r.day));
    for (const row of dailyRows) {
      const won = row.solved >= 5;
      voyageXp += XP_DAILY_VOYAGE + (won ? XP_DAILY_WIN_BONUS : 0) + (row.solved >= 7 ? XP_DAILY_FLAWLESS_BONUS : 0);
      games++; if (won) wins++; days.add(row.day);
      guards.push({source:"daily",ref:row.day,amount:0});
      if (won) guards.push({source:"daily_win",ref:row.day,amount:0});
      if (row.solved >= 7) guards.push({source:"daily_flawless",ref:row.day,amount:0});
    }
    for (const row of archiveRows) {
      if (liveDays.has(row.day)) continue;
      voyageXp += XP_ARCHIVE_VOYAGE; games++; if (row.solved >= 5) wins++;
      days.add(dayOf(row.createdAt)); guards.push({source:"archive",ref:row.day,amount:0});
    }
    const cleared = new Set(clearRows.map(row => row.level));
    for (let level=1; level<=oldCompleted; level++) cleared.add(level);
    for (const level of cleared) {
      adventureXp += SEASON_1_CLEAR_XP;
      guards.push({source:"adventure",ref:String(level),amount:0});
    }
    let passed = 0;
    for (const row of attemptRows) {
      if (row.status === "passed") { passed++; games++; wins++; days.add(dayOf(row.at)); }
      else if (row.status === "failed" && Object.values(row.state?.rounds ?? {}).some(rd => rd?.status === "solved")) {
        games++; days.add(dayOf(row.at)); adventureXp += SEASON_1_PLAY_XP;
        guards.push({source:"adventure_play",ref:row.id,amount:0});
      }
    }
    // Old clears may exist without a corresponding retained attempt.
    if (cleared.size > passed) { games += cleared.size - passed; wins += cleared.size - passed; }
    for (const row of clearRows) days.add(dayOf(row.at));
    let recordedRankedWins = 0, recordedRankedNonWins = 0;
    for (const row of matchRows) {
      if (row.state?.mode === "friendly") continue;
      const early = row.state?.result?.reason === "forfeit" && Object.keys(row.state?.rounds ?? {}).length <= 1;
      if (!early) { games++; rankedXp += XP_RANKED_PLAYED; days.add(dayOf(row.at)); guards.push({source:"ranked_play",ref:row.id,amount:0}); }
      if (row.winnerId === accountId) {
        wins++; recordedRankedWins++;
        const amount = row.state?.mode === "bot" || row.player2Id.startsWith("~") ? XP_RANKED_WIN_BOT : XP_RANKED_WIN_PVP;
        rankedXp += amount; guards.push({source:"ranked_win",ref:row.id,amount:0});
      } else recordedRankedNonWins++;
    }
    // Older profiles can outlive individual match records. Count those wins and games too,
    // subtracting post-introduction matches so newly earned XP is not included twice.
    const recentRanked = laterMatches.filter(m=>m.state?.mode!=="friendly");
    const recentWins = recentRanked.filter(m=>m.winnerId===accountId).length;
    const recentNonWins = recentRanked.length-recentWins;
    const extraWins = Math.max(0,profile.wins-recentWins-recordedRankedWins);
    const extraNonWins = Math.max(0,profile.losses+profile.draws-recentNonWins-recordedRankedNonWins);
    wins += extraWins; games += extraWins+extraNonWins;
    rankedXp += extraWins*(XP_RANKED_PLAYED+XP_RANKED_WIN_BOT)+extraNonWins*XP_RANKED_PLAYED;
    let achievementXp = 0;
    for (const row of achievements) {
      const goal = row.id.replace(/^bounty-/, "");
      const ranked = row.id.startsWith("ranked-");
      achievementXp += ranked ? XP_ACHIEVEMENT_STANDARD : achievementXpAmount(goal);
      guards.push(ranked ? {source:"ranked_badge",ref:`match:${row.id}`,amount:0} : {source:"achievement",ref:goal,amount:0});
    }
    const earnedIds = new Set(achievements.map(row=>row.id));
    for (const chest of rankChests) {
      const badgeId = chest.source === "ranked-rank" ? `rank-${chest.ref}` : chest.ref;
      if (earnedIds.has(badgeId)) continue;
      earnedIds.add(badgeId); achievementXp += XP_ACHIEVEMENT_STANDARD;
      guards.push({source:"ranked_badge",ref:`match:${badgeId}`,amount:0});
    }
    // Saga badges are derived from completed islands rather than stored in achievement_unlocks.
    const reached = Math.max(oldCompleted,...clearRows.map(row=>row.level),0);
    for (let saga=1; saga<=Math.floor(reached/10); saga++) {
      earnedIds.add(`adventure-saga-${saga}`); achievementXp += XP_ACHIEVEMENT_STANDARD;
    }
    if (reached>=100) { earnedIds.add("adventure-pirate-king"); achievementXp += XP_ACHIEVEMENT_MYTHIC; }
    const placement = calculatePlacementXp({voyageXp,adventureXp,rankedXp,achievementXp,games,wins,achievements:earnedIds.size,activeDays:days.size});
    for (let i=0; i<guards.length; i+=250) {
      const slice=guards.slice(i,i+250).map(a=>({accountId,source:a.source,ref:a.ref.slice(0,64),amount:0}));
      await tx.insert(xpLedger).values(slice).onConflictDoNothing();
    }
    // Keep every old ledger row for audit, recording the one-time placement adjustment instead
    // of deleting history. XP earned after introduction is retained in addition to placement.
    const liveXp = Math.max(0, recentXp?.total ?? 0);
    const target = placement + liveXp;
    const adjustment = target - progress.xp;
    if (adjustment !== 0) await tx.insert(xpLedger)
      .values({accountId,source:"season_placement",ref:"captain-introduction-v3",amount:adjustment})
      .onConflictDoNothing();
    // Coming back after the reset: the old level is only kept for the Season 1 rewards it still earns.
    if (seasonResetApplied()) {
      const [fresh] = await tx.select({ total: sql<number>`coalesce(sum(${xpLedger.amount}), 0)::int` }).from(xpLedger)
        .where(and(eq(xpLedger.accountId, accountId), gte(xpLedger.createdAt, new Date(seasonOpenedAt())), sql`${xpLedger.source} <> 'season_placement'`));
      const now = Math.max(0, fresh?.total ?? 0);
      await tx.update(captainProgression).set({xp:now,backfilledV1:1,backfilledV2:1,placementV3:1,updatedAt:new Date()}).where(eq(captainProgression.accountId,accountId));
      await tx.execute(sql`UPDATE captain_progression SET season1_xp = ${Math.max(0, target - now)} WHERE account_id = ${accountId}::uuid`);
      return;
    }
    await tx.update(captainProgression).set({xp:target,backfilledV1:1,backfilledV2:1,placementV3:1,updatedAt:new Date()})
      .where(eq(captainProgression.accountId,accountId));
  });
}

/**
 * Checkout only counts as configured with REST API keys. A plain hosted PayPal payment link
 * can't tell us who paid, so it would charge players without ever unlocking their pass.
 */
export function isPayPalConfigured(): boolean {
  return Boolean(process.env.PAYPAL_CLIENT_ID?.trim() && process.env.PAYPAL_CLIENT_SECRET?.trim());
}

const CHECKOUT_COMING_SOON = "Battle Pass checkout is coming soon — check back shortly!";

export async function loadBattlePassState(accountId: string | null): Promise<BattlePassStateResponse> {
  await ensureBattlePassTables();
  if (!accountId) {
    return {
      signedIn: false,
      season: BATTLE_PASS_SEASON,
      title: BATTLE_PASS_TITLE,
      priceUsd: BATTLE_PASS_PRICE_USD,
      headStartLevels: battlePassHeadStart(),
      premium: false,
      premiumUnlockedAt: null,
      progress: computeLevelProgress(0, false),
      hintTokens: 0,
      doubleXpTokens: 0,
      doubleXpUntil: null,
      doubleXpActive: false,
      doubleRpTokens: 0,
      doubleRpUntil: null,
      doubleRpActive: false,
      streakProtectors: 0,
      claimedFree: [],
      claimedPaid: [],
      claimableCount: 0,
      ownedCosmetics: { name_color: ["default"], frame: ["default"], banner: ["default"], victory: ["default"], death_anim: ["default"] },
      equipped: { nameColor: "default", frame: "default", banner: "default", victory: "default", death: "default", character: "luffy" },
      ownsDavyJones: false,
      ownsMaccus: false,
      xpBreakdown: {},
      paypalConfigured: isPayPalConfigured(),
      creator: false,
    };
  }

  await ensureCaptainXpBackfilled(accountId);

  const [[account], [prog], claims, pendingReplacements, unlockedCosmetics, passCharRows, breakdownRows] = await Promise.all([
    db
      .select({ usernameKey: accounts.usernameKey, equippedCharacter: accounts.equippedCharacter })
      .from(accounts)
      .where(eq(accounts.id, accountId))
      .limit(1),
    db.select().from(captainProgression).where(eq(captainProgression.accountId, accountId)).limit(1),
    db
      .select({ level: battlePassClaims.level, track: battlePassClaims.track })
      .from(battlePassClaims)
      .where(and(eq(battlePassClaims.accountId, accountId), eq(battlePassClaims.season, BATTLE_PASS_SEASON))),
    db.execute<{ level: number; track: string }>(sql`
      SELECT level, track FROM battle_pass_reward_replacements
      WHERE account_id = ${accountId} AND season = ${BATTLE_PASS_SEASON} AND claimed_at IS NULL
    `),
    db
      .select({ kind: cosmeticUnlocks.kind, itemId: cosmeticUnlocks.itemId })
      .from(cosmeticUnlocks)
      .where(eq(cosmeticUnlocks.accountId, accountId)),
    db
      .select({ id: characterUnlocks.characterId })
      .from(characterUnlocks)
      .where(and(eq(characterUnlocks.accountId, accountId), inArray(characterUnlocks.characterId, ["davy-jones", "maccus"]))),
    db
      .select({ source: xpLedger.source, total: sql<number>`coalesce(sum(${xpLedger.amount}), 0)::int` })
      .from(xpLedger)
      .where(eq(xpLedger.accountId, accountId))
      .groupBy(xpLedger.source),
  ]);
  const ownedPassChars = new Set(passCharRows.map((r) => r.id));

  const premium = Boolean(prog && prog.premiumS1 > 0);
  const progress = computeLevelProgress(prog?.xp ?? 0, false); // the pass adds tiers, never captain levels
  const pending = new Set(pendingReplacements.rows.map(row => `${row.track}:${row.level}`));
  const claimedFree = claims.filter((c) => c.track === "free" && !pending.has(`free:${c.level}`)).map((c) => c.level).sort((a, b) => a - b);
  const claimedPaid = claims.filter((c) => c.track === "paid" && !pending.has(`paid:${c.level}`)).map((c) => c.level).sort((a, b) => a - b);
  const freeSet = new Set(claimedFree);
  const paidSet = new Set(claimedPaid);

  let claimableCount = 0;
  for (const def of BATTLE_PASS_LEVELS) {
    if (def.level > progress.passLevel) break;
    if (def.free && def.free.type !== "placeholder" && !freeSet.has(def.level)) claimableCount++;
    if (premium && def.paid.type !== "placeholder" && !paidSet.has(def.level)) claimableCount++;
  }

  const ownedCosmetics: Record<CosmeticKind, string[]> = {
    name_color: ["default"],
    frame: ["default"],
    banner: ["default"],
    victory: ["default"],
    death_anim: ["default"],
  };
  const validVictory = new Set([...VICTORY_ANIMATIONS, ...SEASON2_COSMETICS.filter((c) => c.kind === "victory")].map((v) => v.id));
  const validDeath = new Set(DEATH_ANIMATIONS.map((d) => d.id));
  for (const row of unlockedCosmetics) {
    const k: CosmeticKind = row.itemId === COLOSSEUM_FINISHER ? "victory" : (row.kind as CosmeticKind);
    if (k === "victory" && !validVictory.has(row.itemId)) continue;
    if (k === "death_anim" && !validDeath.has(row.itemId)) continue;
    if (ownedCosmetics[k] && !ownedCosmetics[k].includes(row.itemId)) {
      ownedCosmetics[k].push(row.itemId);
    }
  }

  const xpBreakdown: Record<string, number> = {};
  for (const row of breakdownRows) xpBreakdown[row.source] = row.total;

  const doubleXpUntil = prog?.doubleXpUntil ? prog.doubleXpUntil.toISOString() : null;
  const doubleXpActive = Boolean(prog?.doubleXpUntil && prog.doubleXpUntil.getTime() > Date.now());
  const rawEqVictory = prog?.equippedVictory && prog.equippedVictory !== "default" ? prog.equippedVictory : prog?.equippedDeath === COLOSSEUM_FINISHER ? COLOSSEUM_FINISHER : prog?.equippedVictory;
  const equippedVictory = rawEqVictory && validVictory.has(rawEqVictory) ? rawEqVictory : "default";
  const equippedDeath = prog?.equippedDeath && validDeath.has(prog.equippedDeath) ? prog.equippedDeath : "default";

  return {
    signedIn: true,
    season: BATTLE_PASS_SEASON,
    title: BATTLE_PASS_TITLE,
    priceUsd: BATTLE_PASS_PRICE_USD,
    headStartLevels: battlePassHeadStart(),
    premium,
    premiumUnlockedAt: prog?.premiumUnlockedAt ? prog.premiumUnlockedAt.toISOString() : null,
    progress,
    hintTokens: prog?.hintTokens ?? 0,
    doubleXpTokens: prog?.doubleXpTokens ?? 0,
    doubleXpUntil,
    doubleXpActive,
    doubleRpTokens: prog?.doubleRpTokens ?? 0,
    doubleRpUntil: prog?.doubleRpUntil?.toISOString() ?? null,
    doubleRpActive: Boolean(prog?.doubleRpUntil && prog.doubleRpUntil.getTime() > Date.now()),
    streakProtectors: prog?.streakProtectors ?? 0,
    claimedFree,
    claimedPaid,
    claimableCount,
    ownedCosmetics,
    fruits: await wonFruits(accountId),
    creatorFilm: await hasCreatorFilm(accountId),
    equipped: {
      nameColor: prog?.equippedNameColor ?? "default",
      frame: "default",
      banner: "default",
      victory: equippedVictory,
      death: equippedDeath,
      character: account?.equippedCharacter ?? "luffy",
    },
    ownsDavyJones: ownedPassChars.has("davy-jones"),
    ownsMaccus: ownedPassChars.has("maccus"),
    xpBreakdown,
    paypalConfigured: isPayPalConfigured(),
    creator: account?.usernameKey === "luffy",
  };
}

export async function applySingleReward(
  tx: Tx,
  accountId: string,
  level: number,
  track: "free" | "paid",
  reward: PassReward,
  season: number = BATTLE_PASS_SEASON,
): Promise<MysteryBoxRoll | null> {
  switch (reward.type) {
    case "berries": {
      await creditCoins(tx, accountId, {
        source: "pass",
        ref: `s${season}:${track}:${level}`,
        amount: reward.amount ?? 0,
      });
      return null;
    }
    case "hint_token": {
      const n = reward.amount ?? 1;
      await tx
        .update(captainProgression)
        .set({ hintTokens: sql`${captainProgression.hintTokens} + ${n}`, updatedAt: new Date() })
        .where(eq(captainProgression.accountId, accountId));
      return null;
    }
    case "double_xp": {
      const n = reward.amount ?? 1;
      await tx
        .update(captainProgression)
        .set({ doubleXpTokens: sql`${captainProgression.doubleXpTokens} + ${n}`, updatedAt: new Date() })
        .where(eq(captainProgression.accountId, accountId));
      return null;
    }
    case "double_rp": {
      await tx.update(captainProgression)
        .set({ doubleRpTokens: sql`${captainProgression.doubleRpTokens} + ${reward.amount ?? 1}`, updatedAt: new Date() })
        .where(eq(captainProgression.accountId, accountId));
      return null;
    }
    case "streak_protector": {
      const n = reward.amount ?? 1;
      await tx
        .update(captainProgression)
        .set({ streakProtectors: sql`${captainProgression.streakProtectors} + ${n}`, updatedAt: new Date() })
        .where(eq(captainProgression.accountId, accountId));
      return null;
    }
    case "mystery_box": {
      return rollMysteryBoxReward(tx, accountId, `s${season}:${track}:${level}`);
    }
    case "chest": {
      if (!reward.itemId || !["uncommon", "rare", "epic", "legendary"].includes(reward.itemId)) throw new Error("Invalid pass chest rarity");
      await tx.insert(rewardChests).values({ accountId, chestRarity: reward.itemId, source: "battle_pass", ref: `s${season}:${track}:${level}` }).onConflictDoNothing();
      return null;
    }
    case "name_color":
    case "death_anim":
    case "frame":
    case "banner":
    case "victory": {
      if (reward.itemId === COLOSSEUM_FINISHER) throw new Error("Tournament-exclusive cosmetics cannot be pass rewards");
      if (reward.itemId) {
        await tx
          .insert(cosmeticUnlocks)
          .values({ accountId, kind: reward.type, itemId: reward.itemId })
          .onConflictDoNothing();
      }
      return null;
    }
    case "character": {
      if (reward.itemId && TOURNAMENT_EXCLUSIVE_CHARACTER_IDS.has(reward.itemId)) throw new Error("Tournament-exclusive characters cannot be pass rewards");
      if (reward.itemId) {
        await tx
          .insert(characterUnlocks)
          .values({ accountId, characterId: reward.itemId, source: "battle_pass" })
          .onConflictDoNothing();
      }
      return null;
    }
  }
  return null;
}

/** Preserve the original claim and atomically redeem any pending replacement. */
async function claimPassSlot(tx: Tx, accountId: string, level: number, track: "free" | "paid"): Promise<boolean> {
  const replacement = await tx.execute(sql`
    UPDATE battle_pass_reward_replacements SET claimed_at = now()
    WHERE account_id = ${accountId} AND season = ${BATTLE_PASS_SEASON}
      AND level = ${level} AND track = ${track} AND claimed_at IS NULL
    RETURNING level
  `);
  if (replacement.rows.length) return true;
  const inserted = await tx.insert(battlePassClaims)
    .values({ accountId, season: BATTLE_PASS_SEASON, level, track })
    .onConflictDoNothing().returning({ level: battlePassClaims.level });
  return inserted.length > 0;
}

export async function claimBattlePassReward(accountId: string, level: number, track: "free" | "paid") {
  await ensureCaptainXpBackfilled(accountId);
  const def = BATTLE_PASS_LEVELS.find((l) => l.level === level);
  if (!def) throw new RequestProblem(400, "Invalid Battle Pass level.");
  const reward = track === "free" ? def.free : def.paid;
  if (!reward) throw new RequestProblem(400, "There is no reward on that slot.");
  if (reward.type === "placeholder") throw new RequestProblem(400, "This reward is coming soon.");

  const outcome = await db.transaction(async (tx) => {
    // Match Adventure's lock order to prevent reward-claim deadlocks.
    await tx.select({id:accounts.id}).from(accounts).where(eq(accounts.id,accountId)).for("update");
    const [prog] = await tx
      .select()
      .from(captainProgression)
      .where(eq(captainProgression.accountId, accountId))
      .for("update");
    if (!prog) throw new RequestProblem(404, "Progression profile not found.");
    const premium = prog.premiumS1 > 0;
    if (track === "paid" && !premium) {
      throw new RequestProblem(403, "Unlock the $2.99 Season 1 Battle Pass to claim Paid Track rewards.");
    }
    const progress = computeLevelProgress(prog.xp, premium);
    if (level > progress.passLevel) {
      throw new RequestProblem(403, `Reach Battle Pass Level ${level} first.`);
    }
    if (!await claimPassSlot(tx, accountId, level, track)) return { claimed: null as string | null, mysteryReward: null as MysteryBoxRoll | null };
    const mysteryReward = await applySingleReward(tx, accountId, level, track, reward);
    return { claimed: mysteryReward ? mysteryReward.label : reward.label, mysteryReward };
  });

  invalidateCosmeticCache(accountId);
  return {
    claimed: outcome.claimed,
    mysteryReward: outcome.mysteryReward,
    state: await loadBattlePassState(accountId),
  };
}

/** `season1Xp`: the XP a captain finished Season 1 with, once levels have started again. */
export async function claimAllBattlePassRewards(accountId: string, season1Xp?: number) {
  await ensureCaptainXpBackfilled(accountId);
  const outcome = await db.transaction(async (tx) => {
    // Match Adventure's lock order to prevent reward-claim deadlocks.
    await tx.select({id:accounts.id}).from(accounts).where(eq(accounts.id,accountId)).for("update");
    const [prog] = await tx
      .select()
      .from(captainProgression)
      .where(eq(captainProgression.accountId, accountId))
      .for("update");
    if (!prog) throw new RequestProblem(404, "Progression profile not found.");
    const premium = prog.premiumS1 > 0;
    const progress = season1Xp === undefined ? computeLevelProgress(prog.xp, premium) : computeLevelProgress(season1Xp, false);
    const existing = await tx
      .select({ level: battlePassClaims.level, track: battlePassClaims.track })
      .from(battlePassClaims)
      .where(and(eq(battlePassClaims.accountId, accountId), eq(battlePassClaims.season, BATTLE_PASS_SEASON)));
    const pendingRows = await tx.execute<{ level: number; track: string }>(sql`
      SELECT level, track FROM battle_pass_reward_replacements
      WHERE account_id = ${accountId} AND season = ${BATTLE_PASS_SEASON} AND claimed_at IS NULL
    `);
    const pending = new Set(pendingRows.rows.map(r => `${r.track}:${r.level}`));
    const have = new Set(existing.filter(r=>!pending.has(`${r.track}:${r.level}`)).map((r) => `${r.track}:${r.level}`));
    const claimedNow: string[] = [];
    const mysteryRewards: MysteryBoxRoll[] = [];

    for (const def of BATTLE_PASS_LEVELS) {
      if (def.level > progress.passLevel) break;
      if (def.free && def.free.type !== "placeholder" && !have.has(`free:${def.level}`)) {
        if (await claimPassSlot(tx, accountId, def.level, "free")) {
          const rolled = await applySingleReward(tx, accountId, def.level, "free", def.free);
          if (rolled) mysteryRewards.push(rolled);
          claimedNow.push(rolled ? rolled.label : def.free.label);
        }
      }
      if (premium && def.paid.type !== "placeholder" && !have.has(`paid:${def.level}`)) {
        if (await claimPassSlot(tx, accountId, def.level, "paid")) {
          const rolled = await applySingleReward(tx, accountId, def.level, "paid", def.paid);
          if (rolled) mysteryRewards.push(rolled);
          claimedNow.push(rolled ? rolled.label : def.paid.label);
        }
      }
    }
    return { claimedNow, mysteryRewards };
  });

  invalidateCosmeticCache(accountId);
  return {
    claimedCount: outcome.claimedNow.length,
    claimedLabels: outcome.claimedNow,
    mysteryRewards: outcome.mysteryRewards,
    mysteryReward: outcome.mysteryRewards.at(-1) ?? null,
    state: await loadBattlePassState(accountId),
  };
}

export async function equipBattlePassCosmetic(accountId: string, kind: CosmeticKind, itemId: string) {
  await ensureBattlePassTables();
  if (kind !== "name_color" && kind !== "death_anim" && kind !== "victory") {
    throw new RequestProblem(400, "This cosmetic category is no longer available.");
  }
  const catalog = ALL_COSMETICS.find((c) => c.kind === kind && c.id === itemId);
  if (!catalog) throw new RequestProblem(400, "Unknown cosmetic item.");

  if (kind === "victory" && itemId === COLOSSEUM_FINISHER) {
    // Serialize with character equip so the skin cannot change between validation and equip.
    await db.transaction(async (tx) => {
      const [account] = await tx.select({ character: accounts.equippedCharacter }).from(accounts)
        .where(eq(accounts.id, accountId)).for("update");
      if (!account) throw new RequestProblem(401, "Sign in again to equip your finisher.");
      const [owned] = await tx.select({ itemId: cosmeticUnlocks.itemId }).from(cosmeticUnlocks)
        .where(and(eq(cosmeticUnlocks.accountId, accountId), inArray(cosmeticUnlocks.kind, ["victory", "death_anim"]), eq(cosmeticUnlocks.itemId, itemId))).limit(1);
      if (!owned) throw new RequestProblem(403, "K.O. is exclusive to the tournament top 3.");
      if (!canEquipColosseumBoxing(itemId, account.character)) throw new RequestProblem(400, "Equip Afro Luffy before equipping K.O.");
      await tx.insert(captainProgression).values({ accountId }).onConflictDoNothing();
      await tx.update(captainProgression).set({ equippedVictory: itemId, updatedAt: new Date() })
        .where(eq(captainProgression.accountId, accountId));
    });
    invalidateCosmeticCache(accountId);
    return loadBattlePassState(accountId);
  }

  const wearer = kind === "victory" ? SEASON2_WEARER[itemId] : undefined;
  if (itemId !== "default") {
    const [owned] = await db
      .select({ itemId: cosmeticUnlocks.itemId })
      .from(cosmeticUnlocks)
      .where(
        and(
          eq(cosmeticUnlocks.accountId, accountId),
          eq(cosmeticUnlocks.kind, kind),
          eq(cosmeticUnlocks.itemId, itemId),
        ),
      )
      .limit(1);
    if (!owned) throw new RequestProblem(403, `Unlock ${catalog.name} in the Battle Pass first.`);
    if (wearer) {
      const [account] = await db.select({ character: accounts.equippedCharacter }).from(accounts).where(eq(accounts.id, accountId)).limit(1);
      if (account?.character !== wearer) throw new RequestProblem(400, `Equip ${characterById(wearer).name} before equipping ${catalog.name}.`);
    }
  }

  await db.insert(captainProgression).values({ accountId }).onConflictDoNothing();
  const patch =
    kind === "name_color" ? { equippedNameColor: itemId }
      : kind === "death_anim" ? { equippedDeath: itemId }
        : kind === "victory" ? { equippedVictory: itemId }
          : kind === "frame" ? { equippedFrame: itemId }
            : { equippedBanner: itemId };

  await db
    .update(captainProgression)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(captainProgression.accountId, accountId));
  invalidateCosmeticCache(accountId);
  return loadBattlePassState(accountId);
}

export async function activateDoubleXpToken(accountId: string) {
  await ensureBattlePassTables();
  await db.transaction(async (tx) => {
    const [prog] = await tx
      .select()
      .from(captainProgression)
      .where(eq(captainProgression.accountId, accountId))
      .for("update");
    if (!prog || prog.doubleXpTokens < 1) {
      throw new RequestProblem(400, "You don't have any Double XP tokens right now.");
    }
    const baseMs = prog.doubleXpUntil && prog.doubleXpUntil.getTime() > Date.now()
      ? prog.doubleXpUntil.getTime()
      : Date.now();
    await tx
      .update(captainProgression)
      .set({
        doubleXpTokens: sql`${captainProgression.doubleXpTokens} - 1`,
        doubleXpUntil: new Date(baseMs + DOUBLE_XP_DURATION_MS),
        updatedAt: new Date(),
      })
      .where(eq(captainProgression.accountId, accountId));
  });
  return loadBattlePassState(accountId);
}

/** Activate a 30-minute RP boost; tokens extend an active boost, never overlap. */
export async function activateDoubleRpToken(accountId: string) {
  await ensureBattlePassTables();
  await db.transaction(async (tx) => {
    const [prog] = await tx.select().from(captainProgression)
      .where(eq(captainProgression.accountId, accountId)).for("update");
    if (!prog || prog.doubleRpTokens < 1) throw new RequestProblem(400, "You don't have any Double RP boosts.");
    const now = Date.now();
    const base = Math.max(now, prog.doubleRpUntil?.getTime() ?? 0);
    await tx.update(captainProgression).set({
      doubleRpTokens: sql`${captainProgression.doubleRpTokens} - 1`,
      doubleRpUntil: new Date(base + DOUBLE_RP_DURATION_MS), updatedAt: new Date(),
    }).where(eq(captainProgression.accountId, accountId));
  });
  return loadBattlePassState(accountId);
}

export interface UseHintPayload {
  mode: "daily" | "adventure" | "ranked";
  day?: string;
  /** Daily question index, Adventure cursor, or Ranked zero-based round index. */
  questionIndex?: number;
  attemptId?: string;
  matchId?: string;
  excludeAnswers?: string[];
}

/** Read-only check so an already-unlocked hint stays visible across remounts/reloads without spending. */
export async function peekHintUsage(accountId: string, payload: UseHintPayload) {
  await ensureBattlePassTables();
  let contextKey = "";
  const rankedRound = (payload.questionIndex ?? 0) + 1;
  if (payload.mode === "daily") {
    const day = typeof payload.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(payload.day) ? payload.day : todayKey();
    if (!Number.isInteger(payload.questionIndex) || payload.questionIndex! < 0 || payload.questionIndex! > 6) {
      return { clue: null, answer: null };
    }
    contextKey = `${day}:${payload.questionIndex}`;
  } else if (payload.mode === "adventure") {
    const attemptId = String(payload.attemptId ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(attemptId) || !Number.isInteger(payload.questionIndex)) {
      return { clue: null, answer: null };
    }
    contextKey = `${attemptId}:${payload.questionIndex}`;
  } else if (payload.mode === "ranked") {
    const matchId = String(payload.matchId ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(matchId)) return { clue: null, answer: null };
    contextKey = matchId;
  } else {
    return { clue: null, answer: null };
  }

  const [already] = await db
    .select({ revealedClue: hintUsages.revealedClue })
    .from(hintUsages)
    .where(and(eq(hintUsages.accountId, accountId), eq(hintUsages.mode, payload.mode), eq(hintUsages.contextKey, contextKey)))
    .limit(1);
  if (!already) return { clue: null, answer: null };

  try {
    const parsed: unknown = JSON.parse(already.revealedClue);
    if (parsed && typeof parsed === "object" && "clue" in parsed && typeof parsed.clue === "string" && "answer" in parsed && typeof parsed.answer === "string") {
      const round = "round" in parsed && typeof parsed.round === "number" ? parsed.round : undefined;
      if (payload.mode === "ranked" && round !== rankedRound) {
        return { clue: null, answer: null, matchExhausted: true };
      }
      return { clue: parsed.clue, answer: parsed.answer, alreadyUsed: true };
    }
  } catch { /* Legacy string clue handled below. */ }

  if (payload.mode === "ranked") {
    const legacyRound = /^R(\d+) · /.exec(already.revealedClue);
    if (Number(legacyRound?.[1]) !== rankedRound) {
      return { clue: null, answer: null, matchExhausted: true };
    }
  }
  if (already.revealedClue.includes("_")) {
    return { clue: null, answer: null };
  }
  const legacyAnswer = already.revealedClue
    .replace(/^R\d+ · /, "")
    .replace(/ · (?:Common|Uncommon|Rare|Epic)(?: \(\d+ pts\))?$/, "")
    .replace(/ · Adventure answer$/, "");
  if (!legacyAnswer) return { clue: null, answer: null };
  return { clue: already.revealedClue, answer: legacyAnswer, alreadyUsed: true };
}

/** One spend per Daily/Adventure question or one per entire Ranked match. */
export async function consumeHintToken(accountId: string, payload: UseHintPayload) {
  await ensureBattlePassTables();
  const excluded = new Set((payload.excludeAnswers ?? []).map((s) => normalize(String(s))));
  return db.transaction(async (tx) => {
    let contextKey: string;
    let suggested: string;
    let answer: string;
    let rankedRound = 0;
    if (payload.mode === "daily") {
      const day = typeof payload.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(payload.day) ? payload.day : todayKey();
      if (day !== todayKey() && !isArchiveDay(day)) throw new RequestProblem(400, "That voyage is not available.");
      const index = payload.questionIndex;
      if (!Number.isInteger(index) || index! < 0 || index! > 6) throw new RequestProblem(400, "Invalid question.");
      const q = getDailyRun(day)[index!];
      if (!q) throw new RequestProblem(400, "Question unavailable.");
      const entries = parseEntries(q).filter(e => e.tier !== "luffillion" && !e.keys.some(k => excluded.has(k)));
      if (!entries.length) throw new RequestProblem(400, "No common–epic answers are available to suggest.");
      const pick = entries[randomInt(entries.length)];
      contextKey = `${day}:${index}`;
      answer = pick.name;
      suggested = `${answer} · ${TIER_LABELS[pick.tier]} (${pick.points} pts)`;
    } else if (payload.mode === "adventure") {
      const attemptId = String(payload.attemptId ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(attemptId)) throw new RequestProblem(400, "Invalid adventure attempt.");
      // Adventure actions lock the captain first; use the same lock order.
      await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, accountId)).for("update");
      const [attempt] = await tx.select().from(adventureAttempts)
        .where(and(eq(adventureAttempts.id, attemptId), eq(adventureAttempts.accountId, accountId))).for("update").limit(1);
      const cursor = attempt?.state.cursor;
      const round = cursor === undefined ? undefined : attempt?.state.rounds[cursor];
      if (!attempt || attempt.status !== "active" || !round?.startedAt || round.status || Date.now() >= round.startedAt + ADVENTURE_SECONDS * 1000 - (round.penaltyMs ?? 0) || (payload.questionIndex !== undefined && payload.questionIndex !== cursor))
        throw new RequestProblem(400, "Hints can only be used on the current active Adventure question.");
      const boss = bossQuestion(attempt.state.questionIds[cursor!]);
      if (boss) {
        // A boss wants three different answers, so the hint is one that hasn't been found yet.
        const found = new Set(round.bossAnswers ?? []);
        const left = parseEntries({ id: boss.id, prompt: boss.prompt, hint: "", tiers: { common: boss.entries, uncommon: [], rare: [], epic: [], luffillion: [] } }).filter(e => !found.has(e.name));
        if (!left.length) throw new RequestProblem(400, "No answers are left to suggest.");
        answer = left[randomInt(left.length)].name;
      } else {
        // Adventure questions have one canonical answer and aliases, not rarity tiers.
        answer = adventureFact(attempt.state.questionIds[cursor!]).answers.split("|")[0].trim();
      }
      suggested = `${answer} · Adventure answer`;
      contextKey = `${attemptId}:${cursor}`;
    } else if (payload.mode === "ranked") {
      const matchId = String(payload.matchId ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(matchId)) throw new RequestProblem(400, "Invalid ranked match.");
      const [match] = await tx.select().from(rankedMatches)
        .where(and(eq(rankedMatches.id, matchId), or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId))))
        .for("update").limit(1);
      const isP1 = match?.player1Id === accountId;
      // Showdown, Davy Back and Roulette ask their own questions, so the battle picks the answer and this only takes the token.
      const arena = match?.status === "active" && match.state.arena && !match.state.arena[isP1 ? "p1" : "p2"];
      const round = match?.status === "active" && !arena ? match.state.rounds[match.state.roundIndex] : undefined;
      if (arena) {
        contextKey = matchId; answer = suggested = ""; rankedRound = -1;
      } else {
      const end = isP1 ? round?.p1EndsAt ?? round?.endsAt : round?.p2EndsAt ?? round?.endsAt;
      if (!match || !round || Date.now() < round.startedAt || Date.now() >= (end ?? 0) || (isP1 ? round.p1 : round.p2) || (payload.questionIndex !== undefined && payload.questionIndex !== match.state.roundIndex))
        throw new RequestProblem(400, "Hints can only be used during your current unanswered Ranked round.");
      if (round.p1?.answer) excluded.add(normalize(round.p1.answer));
      if (round.p2?.answer) excluded.add(normalize(round.p2.answer));
      const q = getRankedQuestion(round.questionId);
      if (!q) throw new RequestProblem(400, "Round question unavailable.");
      const entries = parseEntries(q).filter(e => e.tier !== "luffillion" && !e.keys.some(k => excluded.has(k)));
      if (!entries.length) throw new RequestProblem(400, "No common–epic answers are available to suggest.");
      const pick = entries[randomInt(entries.length)];
      rankedRound = match.state.roundIndex + 1;
      contextKey = matchId;
      answer = pick.name;
      suggested = `R${rankedRound} · ${answer} · ${TIER_LABELS[pick.tier]}`;
      }
    } else {
      throw new RequestProblem(400, "Invalid hint mode.");
    }

    // Lock the balance before checking usage: concurrent clicks cannot spend twice.
    let prog: { hintTokens: number } | undefined;
    let already: { revealedClue: string } | undefined;
    if (payload.mode === "ranked") {
      // The match lock serializes all Ranked hint uses for this match. Read its
      // usage and lock the balance together, without delaying the timer further.
      const rows = await tx.execute<{ hint_tokens: number | null; revealed_clue: string | null }>(sql`
        WITH balance AS (
          SELECT hint_tokens FROM captain_progression WHERE account_id = ${accountId} FOR UPDATE
        )
        SELECT (SELECT hint_tokens FROM balance) AS hint_tokens,
          (SELECT revealed_clue FROM hint_usages WHERE account_id = ${accountId}
           AND mode = 'ranked' AND context_key = ${contextKey}) AS revealed_clue
      `);
      const row = rows.rows[0];
      if (row?.hint_tokens != null) prog = { hintTokens: row.hint_tokens };
      if (row?.revealed_clue != null) already = { revealedClue: row.revealed_clue };
    } else {
      [prog] = await tx.select({ hintTokens: captainProgression.hintTokens }).from(captainProgression)
        .where(eq(captainProgression.accountId, accountId)).for("update").limit(1);
      [already] = await tx.select({ revealedClue: hintUsages.revealedClue }).from(hintUsages)
        .where(and(eq(hintUsages.accountId, accountId), eq(hintUsages.mode, payload.mode), eq(hintUsages.contextKey, contextKey))).limit(1);
    }
    if (already) {
      let stored: { clue: string; answer: string; round?: number } | null = null;
      try {
        const parsed: unknown = JSON.parse(already.revealedClue);
        if (parsed && typeof parsed === "object" && "clue" in parsed && typeof parsed.clue === "string" && "answer" in parsed && typeof parsed.answer === "string") {
          stored = { clue: parsed.clue, answer: parsed.answer,
            round: "round" in parsed && typeof parsed.round === "number" ? parsed.round : undefined };
        }
      } catch { /* Clues saved before structured hints use the legacy display format. */ }
      if (!stored) {
        const legacyRound = /^R(\d+) · /.exec(already.revealedClue);
        if (payload.mode === "ranked" && Number(legacyRound?.[1]) !== rankedRound)
          throw new RequestProblem(400, "You already used your one Hint Token for this match.");
        const legacyClue = already.revealedClue;
        const legacyAnswer = legacyClue.replace(/^R\d+ · /, "").replace(/ · (?:Common|Uncommon|Rare|Epic)(?: \(\d+ pts\))?$/, "").replace(/ · Adventure answer$/, "");
        // Old hangman hints are upgraded without a second charge.
        stored = legacyClue.includes("_") || legacyAnswer === legacyClue && payload.mode !== "adventure"
          ? { clue: suggested, answer, round: rankedRound || undefined }
          : { clue: legacyClue, answer: legacyAnswer, round: rankedRound || undefined };
        await tx.update(hintUsages).set({ revealedClue: JSON.stringify(stored) })
          .where(and(eq(hintUsages.accountId, accountId), eq(hintUsages.mode, payload.mode), eq(hintUsages.contextKey, contextKey)));
      }
      if (payload.mode === "ranked" && (rankedRound < 0 || stored.round !== rankedRound))
        throw new RequestProblem(400, "You already used your one Hint Token for this match.");
      return { clue: stored.clue, answer: stored.answer, alreadyUsed: true, hintTokens: prog?.hintTokens ?? 0 };
    }
    if (!prog || prog.hintTokens < 1) throw new RequestProblem(400, "You have no Hint Tokens. Claim more from the Season Pass.");
    const revealedClue = JSON.stringify({ clue: suggested, answer, ...(rankedRound ? { round: rankedRound } : {}) });
    if (payload.mode === "ranked") {
      await tx.execute(sql`
        WITH spent AS (
          UPDATE captain_progression SET hint_tokens = hint_tokens - 1, updated_at = now()
          WHERE account_id = ${accountId} RETURNING account_id
        )
        INSERT INTO hint_usages (account_id, mode, context_key, revealed_clue)
        SELECT account_id, 'ranked', ${contextKey}, ${revealedClue} FROM spent
      `);
    } else {
      await tx.update(captainProgression).set({ hintTokens: sql`${captainProgression.hintTokens} - 1`, updatedAt: new Date() })
        .where(eq(captainProgression.accountId, accountId));
      await tx.insert(hintUsages).values({ accountId, mode: payload.mode, contextKey, revealedClue });
    }
    return { clue: suggested, answer, alreadyUsed: false, hintTokens: prog.hintTokens - 1 };
  });
}

/**
 * Unlocks the Season 1 Premium Pass ($2.99) for `accountId` idempotently.
 */
export async function unlockPremiumBattlePassInTransaction(
  tx: Tx,
  accountId: string,
  orderId: string,
  provider: "paypal" | "code" | "creator",
  amountCents: number,
  rawMeta?: Record<string, unknown>,
) {
  await tx.insert(battlePassPurchases).values({
    orderId: orderId.slice(0, 64), accountId, provider, amountCents, status: "COMPLETED", rawMeta: rawMeta ?? null,
  }).onConflictDoUpdate({
    target: battlePassPurchases.orderId,
    set: { status: "COMPLETED", amountCents, rawMeta: rawMeta ?? null },
  });
  // Codes and gifts give the pass of the season on the clock. Only an old PayPal order still means Season 1.
  if (provider !== "paypal" && achievementSeason() === 2) {
    await tx.execute(sql`INSERT INTO battle_pass_entitlements (account_id, season, source) VALUES (${accountId}::uuid, 2, ${provider}) ON CONFLICT DO NOTHING`);
    return;
  }
  await tx.insert(captainProgression).values({ accountId, premiumS1: 1, premiumUnlockedAt: new Date() })
    .onConflictDoUpdate({ target: captainProgression.accountId, set: {
      premiumS1: 1, premiumUnlockedAt: sql`coalesce(${captainProgression.premiumUnlockedAt}, now())`, updatedAt: new Date(),
    } });
}

export async function unlockPremiumBattlePass(
  accountId: string,
  orderId: string,
  provider: "paypal" | "code" | "creator",
  amountCents = BATTLE_PASS_PRICE_CENTS,
  rawMeta?: Record<string, unknown>,
) {
  await ensureCaptainXpBackfilled(accountId);
  await db.transaction(tx => unlockPremiumBattlePassInTransaction(tx, accountId, orderId, provider, amountCents, rawMeta));
  invalidateCosmeticCache(accountId);
  return loadBattlePassState(accountId);
}

// ---------------- PayPal REST API v2 Orders ----------------

function paypalApiBase(): string {
  return process.env.PAYPAL_ENV?.trim().toLowerCase() === "sandbox"
    ? "https://api-m.sandbox.paypal.com"
    : "https://api-m.paypal.com";
}

async function getPayPalAccessToken(): Promise<string> {
  const clientId = process.env.PAYPAL_CLIENT_ID?.trim();
  const secret = process.env.PAYPAL_CLIENT_SECRET?.trim();
  if (!clientId || !secret) {
    throw new RequestProblem(503, CHECKOUT_COMING_SOON);
  }
  const basic = Buffer.from(`${clientId}:${secret}`).toString("base64");
  const res = await fetch(`${paypalApiBase()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new RequestProblem(502, "Couldn't connect to PayPal right now. Please try again.");
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) throw new RequestProblem(502, "Invalid PayPal authentication response.");
  return data.access_token;
}

export async function createPayPalBattlePassOrder(accountId: string, originUrl: string, returnPath = "/") {
  await ensureCaptainXpBackfilled(accountId);
  const [prog] = await db
    .select({ premiumS1: captainProgression.premiumS1 })
    .from(captainProgression)
    .where(eq(captainProgression.accountId, accountId))
    .limit(1);
  if (prog && prog.premiumS1 > 0) {
    throw new RequestProblem(400, "You already own the Season 1 Premium Battle Pass!");
  }

  if (!isPayPalConfigured()) {
    throw new RequestProblem(503, CHECKOUT_COMING_SOON);
  }

  const accessToken = await getPayPalAccessToken();
  const safeFrom = returnPath.startsWith("/ranked") ? "/ranked" : returnPath.startsWith("/adventure") ? "/adventure" : "/";
  const returnUrl = `${originUrl}/api/battle-pass/paypal/return?from=${encodeURIComponent(safeFrom)}`;
  const cancelUrl = `${originUrl}${safeFrom}?bp=cancelled`;

  const res = await fetch(`${paypalApiBase()}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: `s${BATTLE_PASS_SEASON}-pass`,
          custom_id: `bp:s${BATTLE_PASS_SEASON}:${accountId}`,
          description: `Luffillion Season ${BATTLE_PASS_SEASON} Battle Pass (30-Tier Mythic Davy Jones Track)`,
          amount: {
            currency_code: "USD",
            value: BATTLE_PASS_PRICE_USD,
          },
        },
      ],
      application_context: {
        brand_name: "Luffillion",
        shipping_preference: "NO_SHIPPING",
        user_action: "PAY_NOW",
        return_url: returnUrl,
        cancel_url: cancelUrl,
      },
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new RequestProblem(502, "PayPal couldn't start checkout right now. Please try again.");
  }

  const order = (await res.json()) as {
    id?: string;
    links?: { rel?: string; href?: string }[];
  };
  const approveUrl = order.links?.find((l) => l.rel === "approve" || l.rel === "payer-action")?.href;
  if (!order.id || !approveUrl) {
    throw new RequestProblem(502, "PayPal checkout link was missing in the response.");
  }

  await ensureBattlePassTables();
  await db
    .insert(battlePassPurchases)
    .values({
      orderId: order.id.slice(0, 64),
      accountId,
      provider: "paypal",
      amountCents: BATTLE_PASS_PRICE_CENTS,
      status: "PENDING",
      rawMeta: { createdReturnPath: safeFrom },
    })
    .onConflictDoNothing();

  return { orderId: order.id, approveUrl };
}

export async function capturePayPalBattlePassOrder(orderId: string, expectedAccountId?: string | null) {
  if (!orderId || !/^[A-Za-z0-9_-]{6,64}$/.test(orderId)) {
    throw new RequestProblem(400, "Invalid PayPal order token.");
  }
  await ensureBattlePassTables();
  const [existingPurchase] = await db
    .select({ accountId: battlePassPurchases.accountId, status: battlePassPurchases.status, provider: battlePassPurchases.provider })
    .from(battlePassPurchases)
    .where(eq(battlePassPurchases.orderId, orderId.slice(0, 64)))
    .limit(1);

  // Only capture orders we created and recorded before redirecting to PayPal.
  // This also lets a signed-out return complete the original captain's purchase.
  if (!existingPurchase || existingPurchase.provider !== "paypal") {
    throw new RequestProblem(404, "This PayPal order was not found. Please contact support.");
  }
  if (expectedAccountId && existingPurchase.accountId !== expectedAccountId) {
    throw new RequestProblem(403, "This PayPal order belongs to a different captain account.");
  }

  const accessToken = await getPayPalAccessToken();

  // First try capturing (PayPal REST v2 requires an explicit '{}' JSON body with Content-Type: application/json);
  // if already captured, read order details idempotently.
  let res = await fetch(`${paypalApiBase()}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: "{}",
    cache: "no-store",
  });

  if (!res.ok) {
    res = await fetch(`${paypalApiBase()}/v2/checkout/orders/${encodeURIComponent(orderId)}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
  }
  if (!res.ok) {
    throw new RequestProblem(502, "Couldn't verify PayPal payment status.");
  }

  const details = (await res.json()) as {
    id?: string;
    status?: string;
    purchase_units?: {
      custom_id?: string;
      amount?: { currency_code?: string; value?: string };
      payments?: {
        captures?: { id?: string; status?: string; custom_id?: string; amount?: { currency_code?: string; value?: string } }[];
      };
    }[];
  };

  const unit = details.purchase_units?.[0];
  const capture = unit?.payments?.captures?.[0];
  // Fail closed: the order itself being COMPLETED is not proof that the
  // capture is completed, and absent amount/currency must never imply $2.99.
  if (details.id !== orderId || details.purchase_units?.length !== 1 || !capture?.id || capture.status !== "COMPLETED") {
    throw new RequestProblem(400, "PayPal payment has not been completed yet.");
  }
  const amount = capture.amount?.value;
  if (capture.amount?.currency_code !== "USD" || typeof amount !== "string" || !/^\d+\.\d{2}$/.test(amount) || Number(amount) * 100 !== BATTLE_PASS_PRICE_CENTS) {
    throw new RequestProblem(400, "Payment amount did not match the $2.99 USD Battle Pass.");
  }

  // A custom ID may be returned at either level. If present, it must agree
  // with the account recorded at order creation, never with a caller-supplied ID.
  const expectedCustomId = `bp:s${BATTLE_PASS_SEASON}:${existingPurchase.accountId}`;
  if ((capture.custom_id && capture.custom_id !== expectedCustomId) || (unit?.custom_id && unit.custom_id !== expectedCustomId)) {
    throw new RequestProblem(403, "This PayPal order belongs to a different captain account.");
  }

  return unlockPremiumBattlePass(existingPurchase.accountId, orderId, "paypal", BATTLE_PASS_PRICE_CENTS, {
    paypalOrderId: orderId,
    captureId: capture.id,
  });
}

// ---------------- Pending order recovery ----------------

const PENDING_ORDER_WINDOW_MS = 72 * 60 * 60 * 1000; // PayPal approvals stay capturable for a limited window
const PENDING_RECHECK_COOLDOWN_MS = 60 * 1000;
const lastPendingCheck = new Map<string, number>();

/**
 * Recovers purchases where the player approved payment on PayPal but never made it back
 * to the return URL (closed the tab, lost connection, etc.). Any recent PENDING order for
 * this captain is captured / re-verified with PayPal and unlocks the pass if it completed.
 * Throttled per account and never throws, so it's safe to call on every Battle Pass load.
 */
export async function reconcilePendingPayPalOrders(accountId: string): Promise<boolean> {
  if (!isPayPalConfigured()) return false;
  const now = Date.now();
  const last = lastPendingCheck.get(accountId) ?? 0;
  if (now - last < PENDING_RECHECK_COOLDOWN_MS) return false;
  lastPendingCheck.set(accountId, now);
  if (lastPendingCheck.size > 5000) {
    for (const [id, at] of lastPendingCheck) if (now - at > PENDING_RECHECK_COOLDOWN_MS) lastPendingCheck.delete(id);
  }

  try {
    await ensureBattlePassTables();
    const [prog] = await db
      .select({ premiumS1: captainProgression.premiumS1 })
      .from(captainProgression)
      .where(eq(captainProgression.accountId, accountId))
      .limit(1);
    if (prog && prog.premiumS1 > 0) return false;

    const pending = await db
      .select({ orderId: battlePassPurchases.orderId })
      .from(battlePassPurchases)
      .where(
        and(
          eq(battlePassPurchases.accountId, accountId),
          eq(battlePassPurchases.provider, "paypal"),
          eq(battlePassPurchases.status, "PENDING"),
          gte(battlePassPurchases.createdAt, new Date(now - PENDING_ORDER_WINDOW_MS)),
        ),
      )
      .orderBy(sql`${battlePassPurchases.createdAt} desc`)
      .limit(3);

    for (const { orderId } of pending) {
      try {
        const state = await capturePayPalBattlePassOrder(orderId, accountId);
        if (state.premium) return true;
      } catch {
        // Not approved / not paid yet — leave it pending until it ages out of the window.
      }
    }
  } catch (err) {
    console.error("PayPal pending order recovery failed:", err);
  }
  return false;
}
