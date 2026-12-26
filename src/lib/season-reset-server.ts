import { sql } from "drizzle-orm";
import { db } from "@/db";
import { RequestProblem } from "./account-server";
import { ACHIEVEMENT_SEASON_2, SEASON_1 } from "./achievement-season";
import { BOUNTY_MILESTONES, RANKED_ACHIEVEMENTS, RANKED_BERRY_ACHIEVEMENTS, RANK_CHEST_SOURCE } from "./ranked-achievements";
import { ensureRankedModerationTables } from "./ranked-moderation-server";
import { RANK_TIERS, seasonRankFor } from "./ranked";
import { LAUGH_TALE_BADGE, LAUGH_TALE_LEVEL } from "./laugh-tale";
import { UPDATE_LIVE } from "./release";
import { ensurePrizeTable, saveSeason1Champion } from "./season-prize-server";

const MARKER = "s2_ranked_reset_v1";
const RETRY_MS = 15_000;
let applied = false, openedAt = 0, inFlight: Promise<void> | null = null, retryAt = 0;
let tableReady: Promise<void> | null = null;

/** Creates the season history table on first use, like the other progression tables. */
export function ensureSeasonRecordsTable(): Promise<void> {
  return (tableReady ??= db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS ranked_season_records (
      season integer NOT NULL,
      account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
      points integer NOT NULL,
      position integer,
      wins integer NOT NULL,
      losses integer NOT NULL,
      draws integer NOT NULL,
      best_streak integer NOT NULL,
      bounty integer NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (season, account_id)
    );
    ALTER TABLE IF EXISTS captain_progression ADD COLUMN IF NOT EXISTS season1_xp integer;
    CREATE INDEX IF NOT EXISTS ranked_season_records_account_idx ON ranked_season_records(account_id);
    ALTER TABLE ranked_season_records ENABLE ROW LEVEL SECURITY;
    CREATE TABLE IF NOT EXISTS captain_season_badges (
      account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
      season integer NOT NULL,
      by_name boolean NOT NULL DEFAULT false,
      on_profile boolean NOT NULL DEFAULT true,
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    ALTER TABLE captain_season_badges ENABLE ROW LEVEL SECURITY;
    CREATE TABLE IF NOT EXISTS captain_badges (
      account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
      worn text NOT NULL DEFAULT '',
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    ALTER TABLE captain_badges ENABLE ROW LEVEL SECURITY
  `)).then(() => undefined).catch((err) => { tableReady = null; throw err; }));
}

/** True once this worker knows the Season 2 reset is saved. Until then everything keeps its Season 1 keys. */
export const seasonResetApplied = () => applied;
/**
 * When this season really began: the moment everyone was reset. Nothing done before it, even after the
 * advertised opening time, counts toward the new season's rank, achievements, level or pass.
 */
export const seasonOpenedAt = (): number => (applied && openedAt ? Math.max(openedAt, ACHIEVEMENT_SEASON_2.startsAt) : ACHIEVEMENT_SEASON_2.startsAt);
/** Ledger and chest keys start with the season from Season 2 on, so each reward can be earned again. */
export const seasonRef = (ref: string | number) => applied ? `s2:${ref}` : String(ref);

/**
 * Starts Season 2 for everyone, exactly once, in a single transaction: either all of it is saved or
 * none of it is. In order: the Season 1 champion and every captain's final rank are saved, rewards
 * they earned but never collected are handed over, and only then are RP, records, streaks and bounty
 * set to zero, along with captain levels. Characters, cosmetics, passes, berries, chests, boosts, badges and Adventure progress
 * are not touched.
 *
 * It runs with the first visit after the season opens. If it fails, nothing has changed, the game
 * keeps working and the next visit tries again.
 */
export async function ensureSeasonReset(): Promise<void> {
  if (applied || !UPDATE_LIVE) return;
  const now = Date.now();
  if (now < ACHIEVEMENT_SEASON_2.startsAt || now < retryAt) return;
  inFlight ??= reset().then(async () => {
    const { rows: [m] } = await db.execute<{ at: number }>(sql`SELECT (extract(epoch FROM applied_at) * 1000)::float8 AS at FROM battle_pass_migrations WHERE name = ${MARKER}`);
    openedAt = Number(m?.at) || 0; applied = true;
  })
    .catch((err) => { retryAt = Date.now() + RETRY_MS; console.error("Season 2 reset failed; nothing was changed, trying again soon:", err); })
    .finally(() => { inFlight = null; });
  return inFlight;
}

async function reset(): Promise<void> {
  await Promise.all([ensureSeasonRecordsTable(), ensurePrizeTable(), ensureRankedModerationTables(db)]);
  await db.transaction(async (tx) => {
    // Other workers wait on this row, then find it taken.
    const marker = await tx.execute(sql`INSERT INTO battle_pass_migrations (name) VALUES (${MARKER}) ON CONFLICT DO NOTHING RETURNING name`);
    if (!marker.rows.length) return;
    await tx.execute(sql`LOCK TABLE ranked_profiles IN SHARE ROW EXCLUSIVE MODE`);

    // 1. Save how Season 1 ended.
    await saveSeason1Champion(tx);
    await tx.execute(sql`
      INSERT INTO ranked_season_records (season, account_id, points, position, wins, losses, draws, best_streak, bounty)
      SELECT ${SEASON_1.number}, p.account_id, greatest(p.points, 0),
             CASE WHEN b.account_id IS NULL THEN rank() OVER (PARTITION BY (b.account_id IS NULL) ORDER BY p.points DESC, p.wins DESC, a.username) END,
             p.wins, p.losses, p.draws, p.best_streak, p.bounty
      FROM ranked_profiles p JOIN captain_accounts a ON a.id = p.account_id LEFT JOIN ranked_bans b ON b.account_id = p.account_id
      WHERE (p.wins + p.losses + p.draws) > 0 AND a.username_key NOT LIKE '~%'
      ON CONFLICT DO NOTHING`);

    // 2. Hand over what was earned and never collected.
    const milestones = sql.join(BOUNTY_MILESTONES.map((m) => sql`(${m.bounty}::integer, ${m.berries}::integer)`), sql`, `);
    await tx.execute(sql`
      WITH owed AS (
        INSERT INTO coin_ledger (account_id, source, ref, amount)
        SELECT p.account_id, 'milestone', m.bounty::text, m.berries
        FROM ranked_profiles p JOIN (VALUES ${milestones}) AS m(bounty, berries) ON p.bounty >= m.bounty
        ON CONFLICT DO NOTHING RETURNING account_id, amount
      ), total AS (SELECT account_id, sum(amount)::integer AS amount FROM owed GROUP BY account_id)
      UPDATE captain_accounts a SET coins = a.coins + total.amount FROM total WHERE a.id = total.account_id`);
    const goals = sql.join(RANKED_BERRY_ACHIEVEMENTS.filter((a) => a.goal === "wins" || a.goal === "streak")
      .map((a) => sql`(${a.id}::text, ${a.goal}::text, ${a.target}::integer)`), sql`, `);
    await tx.execute(sql`
      INSERT INTO achievement_unlocks (account_id, achievement_id)
      SELECT p.account_id, g.id FROM ranked_profiles p JOIN (VALUES ${goals}) AS g(id, goal, target)
        ON (CASE g.goal WHEN 'wins' THEN p.wins ELSE greatest(p.best_streak, p.win_streak) END) >= g.target
      ON CONFLICT DO NOTHING`);
    const chests = sql.join(RANKED_ACHIEVEMENTS.map((a) => sql`(${a.tier}::text, ${a.chest}::text, ${RANK_TIERS.find((t) => t.id === a.tier)?.min ?? 2_000_000_000}::integer)`), sql`, `);
    await tx.execute(sql`
      INSERT INTO reward_chests (id, account_id, chest_rarity, source, ref)
      SELECT gen_random_uuid(), p.account_id, c.chest, ${RANK_CHEST_SOURCE}, c.tier
      FROM ranked_profiles p JOIN captain_accounts a ON a.id = p.account_id JOIN (VALUES ${chests}) AS c(tier, chest, min) ON greatest(p.points, 0) >= c.min
      WHERE a.username_key NOT LIKE '~%'
      ON CONFLICT DO NOTHING`);

    // Captains already at Laugh Tale keep its badge from here on, dated to the day they got there.
    await tx.execute(sql`
      INSERT INTO achievement_unlocks (account_id, achievement_id, unlocked_at)
      SELECT p.account_id, ${LAUGH_TALE_BADGE}, coalesce(c.cleared_at, p.updated_at)
      FROM adventure_progress p LEFT JOIN adventure_clears c ON c.account_id = p.account_id AND c.level = ${LAUGH_TALE_LEVEL}
      WHERE p.completed >= ${LAUGH_TALE_LEVEL}
      ON CONFLICT DO NOTHING`);

    // 3. Everyone starts again.
    await tx.execute(sql`
      UPDATE ranked_profiles SET points = 0, wins = 0, losses = 0, draws = 0, win_streak = 0, best_streak = 0,
             showdown_streak = 0, bounty = 0, queued_at = NULL, updated_at = now()`);
    await tx.execute(sql`UPDATE ranked_answer_streaks SET current_streak = 0 WHERE current_streak <> 0`);
    // Captain levels too. What they had is kept aside, because it says which Season 1 pass rewards are still owed.
    await tx.execute(sql`UPDATE captain_progression SET season1_xp = CASE WHEN placement_v3 = 1 THEN xp END, xp = 0, updated_at = now()`);
    // One-time Season 1 adjustments must never run after this and put a captain ahead again.
    await tx.execute(sql`INSERT INTO battle_pass_migrations (name) VALUES ('set_luffy_level_30_v1') ON CONFLICT DO NOTHING`);
    await tx.execute(sql`INSERT INTO coin_backfill_migrations (migration_key) SELECT unnest(ARRAY['set_luffy_rp_1116_v2','set_luffy_rp_1113_streak_2_v1','set_luffy_rp_1110_streak_3_plus5wins_v1','set_luffy_rp_1110_streak_4_v1','set_luffy_rp_1165_streak_2_v1','set_luffy_rp_1239_streak_2_v1','luffy_crocodile_rp_1362_streak_7_plus7wins_v1','luffy_rp_1886_streak_11_plus11wins_v1','luffy_rp_2388_streak_5_plus5wins_v1','luffy_rp_2950_streak_11_plus11wins_v1']) ON CONFLICT DO NOTHING`);
  });
}

export interface SeasonFinish { season: number; tier: string; rankName: string; points: number; position: number | null; wins: number; losses: number; draws: number }
/** The seasons a captain has finished, newest first. */
export async function seasonHistoryFor(accountId: string): Promise<SeasonFinish[]> {
  await ensureSeasonRecordsTable();
  const result = await db.execute<{ season: number; points: number; position: number | null; wins: number; losses: number; draws: number }>(sql`
    SELECT season, points, position, wins, losses, draws FROM ranked_season_records WHERE account_id = ${accountId}::uuid ORDER BY season DESC`);
  return result.rows.map((row) => { const tier = seasonRankFor(row.season, row.points); return { ...row, tier: tier.id, rankName: tier.name }; });
}

export interface SeasonBadgeState { finishes: SeasonFinish[]; season: number | null; byName: boolean; onProfile: boolean }
/** The season badges a captain has earned, and where they want theirs to show. On the profile unless they say otherwise. */
export async function seasonBadgeState(accountId: string): Promise<SeasonBadgeState> {
  const finishes = await seasonHistoryFor(accountId);
  const [row] = (await db.execute<{ season: number; by_name: boolean; on_profile: boolean }>(sql`SELECT season, by_name, on_profile FROM captain_season_badges WHERE account_id = ${accountId}::uuid`)).rows;
  const season = row && finishes.some((f) => f.season === row.season) ? row.season : finishes[0]?.season ?? null;
  return { finishes, season, byName: Boolean(row?.by_name && season), onProfile: Boolean((row?.on_profile ?? true) && season) };
}
export async function saveSeasonBadge(accountId: string, want: { season?: unknown; byName?: unknown; onProfile?: unknown }): Promise<SeasonBadgeState> {
  const now = await seasonBadgeState(accountId), season = Number(want.season ?? now.season);
  if (!now.finishes.some((f) => f.season === season)) throw new RequestProblem(403, "You haven't earned a badge from that season.");
  await db.execute(sql`INSERT INTO captain_season_badges (account_id, season, by_name, on_profile) VALUES (${accountId}::uuid, ${season}, ${want.byName === undefined ? now.byName : want.byName === true}, ${want.onProfile === undefined ? now.onProfile : want.onProfile === true})
    ON CONFLICT (account_id) DO UPDATE SET season = excluded.season, by_name = excluded.by_name, on_profile = excluded.on_profile, updated_at = now()`);
  return seasonBadgeState(accountId);
}
