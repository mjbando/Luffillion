import { sql } from "drizzle-orm";
import { adventureXpFactor, XP_ADVENTURE_CLEAR, XP_ADVENTURE_PLAYED } from "@/data/battle-pass";
import { DEFAULT_CHARACTER } from "@/data/playable-characters";
import { VOID_LEVELS } from "@/components/ranked/void/void-pass-data";
import { db } from "@/db";
import { ACHIEVEMENT_SEASON_2 } from "./achievement-season";
import { invalidateCosmeticCache } from "./battle-pass-server";
import { ensureNotices } from "./raid-undo-server";
import { computeBotDelta, computeSingleDelta, rankTierFor, RANK_TIERS, seasonRankFor, type RankedGameMode } from "./ranked";
import { RANK_CHEST_SOURCE } from "./ranked-achievements";
import { ensureSeasonReset, seasonOpenedAt, seasonResetApplied, seasonRef } from "./season-reset-server";
import { seasonTier } from "./void-pass-server";

/**
 * The first day of Season II paid too much RP and far too much Adventure XP. Once for each captain, this puts them
 * where the new rules would have:
 *
 * 1. RP: every ranked match of the season is played again on paper, in order, with the new rules. Nobody goes up.
 * 2. XP: every Adventure payout of the season is paid again at the new rate.
 * 3. Rewards of ranks and pass tiers a captain no longer holds are taken back. They can be earned again.
 *
 * Wins, losses, streaks, bounty, characters from bought chests, purchases and passes are not touched, and berries
 * bought with money are never taken. Captains are done one at a time, each in a transaction of their own, so nobody
 * else has to wait. What each one had is kept in balance_backup (scripts/undo-balance.sql puts it all back), and that
 * row also says they are done, so a restart halfway simply carries on.
 */
export const BALANCE_MARKER = "s2_balance_v1", BALANCE_NOTICE = "balance-v1";
/** The version before this one may still be finishing its last matches when this one starts. */
const SETTLE_SECONDS = Number(process.env.BALANCE_AFTER ?? 75);
/** From here on Adventure already pays the new XP. */
const BOOTED = new Date(Date.now() - process.uptime() * 1000).toISOString();
const OLD_CLEAR = 95, OLD_PLAY = 25;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

let done = false, retryAt = 0, job: Promise<void> | null = null;
/** Never throws and never makes anybody wait. */
export function ensureBalance(): void {
  if (done || job || Date.now() < retryAt || process.uptime() < SETTLE_SECONDS) return;
  job = run().then(() => { done = true; }).catch((e) => { retryAt = Date.now() + 60_000; console.error("[balance] failed; nothing was changed, trying again in a minute:", e); }).finally(() => { job = null; });
}

/** Tries again when the database had to cancel one of two saves that were waiting for each other. */
async function patiently<T>(work: () => Promise<T>): Promise<T> {
  for (let tries = 1; ; tries++) try { return await work(); } catch (error) {
    const e = error as { code?: string; cause?: { code?: string } }, code = e?.cause?.code ?? e?.code;
    if ((code !== "55P03" && code !== "40P01") || tries >= 20) throw error;
    await new Promise((go) => setTimeout(go, 150 + Math.random() * 500));
  }
}

interface MatchLine { p1: string; p2: string; winner: string | null; draw: number; mode: string; game: RankedGameMode | null; r1: Extras | null; r2: Extras | null }
interface Extras { topRankBonus?: number; rpBoostBonus?: number; streakProtected?: boolean }
/** Every finished match of the season, once more, with today's rules. */
export function replay(matches: MatchLine[]): Map<string, { points: number; games: number }> {
  const at = new Map<string, { points: number; streak: number; games: number }>(), met = new Map<string, number>();
  const of = (id: string) => at.get(id) ?? at.set(id, { points: 0, streak: 0, games: 0 }).get(id)!;
  for (const m of matches) {
    const a = of(m.p1), b = of(m.p2), bot = m.mode === "bot" || m.p2.startsWith("~"), pair = [m.p1, m.p2].sort().join(), before = met.get(pair) ?? 0;
    const out = (id: string) => (m.draw ? "draw" : m.winner === id ? "win" : "loss") as "win" | "loss" | "draw";
    const step = (me: typeof a, foe: typeof a, id: string, x: Extras | null) => {
      const o = out(id), d = bot ? computeBotDelta(me.points, me.streak, o, me.points) : computeSingleDelta(me.points, foe.points, me.streak, o, (x?.topRankBonus ?? 0) > 0, { mode: m.game ?? "classic", met: before });
      return { points: d.newPoints + (o === "win" && (x?.rpBoostBonus ?? 0) > 0 ? d.delta : 0), streak: x?.streakProtected ? me.streak : d.newStreak, games: me.games + 1 };
    };
    const na = step(a, b, m.p1, m.r1), nb = bot ? null : step(b, a, m.p2, m.r2);
    at.set(m.p1, na); if (nb) at.set(m.p2, nb); if (!bot) met.set(pair, before + 1);
  }
  return at;
}

async function run(): Promise<void> {
  await ensureSeasonReset(); if (!seasonResetApplied()) throw new Error("Season II has not opened yet.");
  await ensureNotices();
  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS balance_backup (
      account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
      before jsonb NOT NULL, taken jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
    );
    ALTER TABLE balance_backup ENABLE ROW LEVEL SECURITY`));
  if ((await db.execute(sql`SELECT 1 FROM battle_pass_migrations WHERE name = ${BALANCE_MARKER}`)).rows.length) return;
  const t0 = Date.now(), people = await rebalance();
  await db.execute(sql`INSERT INTO battle_pass_migrations (name) VALUES (${BALANCE_MARKER}) ON CONFLICT DO NOTHING`);
  console.log(`[balance] finished ${people} captains in ${Date.now() - t0} ms`);
}

interface Row { id: string; points: number; games: number; xp: number; coins: number; premium: boolean; season_xp: number; bought: number }
async function rebalance(): Promise<number> {
  const from = new Date(seasonOpenedAt()).toISOString(), to = new Date(ACHIEVEMENT_SEASON_2.endsAt).toISOString();
  // One moment in time for the matches, the levels and everybody's RP.
  const { matches, levels, everyone } = await db.transaction(async (tx) => ({
    matches: (await tx.execute<MatchLine & Record<string, unknown>>(sql`
      SELECT player1_id::text AS p1, player2_id::text AS p2, winner_id::text AS winner, is_draw AS draw, coalesce(state->>'mode', 'ranked') AS mode, state->>'gameMode' AS game,
             state->'result'->'p1' AS r1, state->'result'->'p2' AS r2
      FROM ranked_matches WHERE status = 'finished' AND created_at >= ${from}::timestamptz AND coalesce(state->>'mode', 'ranked') <> 'friendly' ORDER BY updated_at, id`)).rows,
    levels: (await tx.execute<{ id: string; source: string; ref: string; amount: number; day: string; at: number }>(sql`
      SELECT account_id AS id, source, ref, amount, (created_at AT TIME ZONE 'America/New_York')::date::text AS day, (extract(epoch FROM created_at) * 1000)::float8 AS at
      FROM xp_ledger WHERE source IN ('adventure', 'adventure_play') AND amount > 0 AND created_at >= ${from}::timestamptz AND created_at < ${BOOTED}::timestamptz ORDER BY account_id, created_at, source`)).rows,
    everyone: (await tx.execute<{ id: string; points: number }>(sql`
      SELECT a.id, greatest(coalesce(p.points, 0), 0) AS points FROM captain_accounts a LEFT JOIN ranked_profiles p ON p.account_id = a.id
      WHERE a.username_key NOT LIKE '~%' AND (coalesce(p.wins + p.losses + p.draws, 0) > 0 OR EXISTS (SELECT 1 FROM xp_ledger x WHERE x.account_id = a.id AND x.created_at >= ${from}::timestamptz AND x.source <> 'season_placement'))
        AND NOT EXISTS (SELECT 1 FROM balance_backup b WHERE b.account_id = a.id) ORDER BY 2 DESC, 1`)).rows,
  }), { isolationLevel: "repeatable read" });
  const paper = replay(matches);

  // Adventure, level by level, in the order they were played.
  const repaid: { id: string; source: string; ref: string; was: number; now: number }[] = [], lost = new Map<string, number>();
  let key = "", played = 0, pending = 0, moment = 0;
  for (const l of levels) {
    if (key !== `${l.id}${l.day}`) { key = `${l.id}${l.day}`; played = pending = 0; moment = l.at; }
    if (l.at !== moment) { played += pending; pending = 0; moment = l.at; } // both halves of one level are saved in the same instant
    const clear = l.source === "adventure", times = l.amount >= 2 * (clear ? OLD_CLEAR : OLD_PLAY) ? 2 : 1;
    const now = Math.min(l.amount, Math.max(1, Math.round((clear ? XP_ADVENTURE_CLEAR : XP_ADVENTURE_PLAYED) * adventureXpFactor(played))) * times);
    if (!clear) pending++;
    if (now < l.amount) { repaid.push({ id: l.id, source: l.source, ref: l.ref, was: l.amount, now }); lost.set(l.id, (lost.get(l.id) ?? 0) + l.amount - now); }
  }

  const byId = new Map<string, typeof repaid>(); for (const r of repaid) byId.set(r.id, [...(byId.get(r.id) ?? []), r]);

  const sum = { people: everyone.length, rpDown: 0, xpDown: 0, rankDown: 0, tierDown: 0, passRewards: 0, rankChests: 0, characters: 0, berries: 0 }, tiers: Record<string, [number, number]> = {};
  for (const e of everyone) await patiently(() => db.transaction(async (tx) => {
    // In the order the rest of the game takes them: the account, the ranked profile, the progression.
    await tx.execute(sql`SELECT 1 FROM captain_accounts WHERE id = ${e.id}::uuid FOR UPDATE`); await tx.execute(sql`SELECT 1 FROM ranked_profiles WHERE account_id = ${e.id}::uuid FOR UPDATE`); await tx.execute(sql`SELECT 1 FROM captain_progression WHERE account_id = ${e.id}::uuid FOR UPDATE`);
    const { rows: [p] } = await tx.execute<Row & Record<string, unknown>>(sql`
      SELECT a.id, greatest(coalesce(p.points, 0), 0) AS points, coalesce(p.wins + p.losses + p.draws, 0) AS games, coalesce(c.xp, 0) AS xp, a.coins,
             EXISTS (SELECT 1 FROM battle_pass_entitlements e WHERE e.account_id = a.id AND e.season = 2) AS premium,
             coalesce((SELECT sum(amount) FROM xp_ledger x WHERE x.account_id = a.id AND x.source <> 'season_placement' AND x.created_at >= ${from}::timestamptz AND x.created_at < ${to}::timestamptz), 0)::int AS season_xp,
             coalesce((SELECT sum(amount) FROM coin_ledger l WHERE l.account_id = a.id AND l.source = 'stripe'), 0)::int AS bought
      FROM captain_accounts a LEFT JOIN ranked_profiles p ON p.account_id = a.id LEFT JOIN captain_progression c ON c.account_id = a.id WHERE a.id = ${e.id}::uuid`);
    if (!p) return;
    const paperNow = paper.get(p.id), mine = byId.get(p.id) ?? [];
    // Matches against accounts that have since been deleted are gone; the rest stand in for them. A match won or lost since the list was read counts on top.
    const points = Math.max(0, Math.min(p.points, paperNow ? Math.round(paperNow.points * Math.max(1, p.games / paperNow.games)) + p.points - e.points : p.points));
    if (mine.length) await tx.execute(sql`UPDATE xp_ledger l SET amount = v.now FROM (VALUES ${sql.join(mine.map((r) => sql`(${r.source}::text, ${r.ref}::text, ${r.now}::int)`), sql`, `)}) AS v(source, ref, now) WHERE l.account_id = ${p.id}::uuid AND l.source = v.source AND l.ref = v.ref`);
    const oldTier = seasonTier(p.season_xp, p.premium), was = rankTierNameBefore(p.points), rank = rankTierFor(points);
    // The XP that came with reaching a rank goes back along with the rank.
    const { rows: rankXp } = await tx.execute<{ source: string; ref: string; amount: number }>(sql`
      DELETE FROM xp_ledger WHERE account_id = ${p.id}::uuid AND source = 'ranked_badge' AND ref IN (${sql.join(["-", ...tooHigh(points).map((t) => `match:${seasonRef(`rank-${t}`)}`)].map((r) => sql`${r}`), sql`, `)}) AND created_at >= ${from}::timestamptz RETURNING source, ref, amount`);
    const down = (lost.get(p.id) ?? 0) + rankXp.reduce((n, r) => n + r.amount, 0), tier = seasonTier(Math.max(0, p.season_xp - down), p.premium);
    const taken = await takeBack(tx, p, points, tier);
    if (points < p.points) await tx.execute(sql`UPDATE ranked_profiles SET points = ${points}, updated_at = now() WHERE account_id = ${p.id}::uuid`);
    if (down) await tx.execute(sql`UPDATE captain_progression SET xp = greatest(0, xp - ${down}), updated_at = now() WHERE account_id = ${p.id}::uuid`);
    await tx.execute(sql`INSERT INTO balance_backup (account_id, before, taken) VALUES (${p.id}::uuid, ${JSON.stringify({ points: p.points, xp: p.xp, coins: p.coins, tier: oldTier, ...taken.worn })}::jsonb, ${JSON.stringify({ adventure: mine, rankXp, ...taken.gone, now: { points, xp: Math.max(0, p.xp - down), tier } })}::jsonb) ON CONFLICT DO NOTHING`);
    const gone = taken.count; await tx.execute(sql`INSERT INTO captain_notices (account_id, kind, detail) VALUES (${p.id}::uuid, ${BALANCE_NOTICE}, ${`${p.points}>${points};${oldTier}>${tier};${gone}`}) ON CONFLICT DO NOTHING`);
    if (points < p.points) sum.rpDown++; if (down) sum.xpDown++; if (was !== rank.name) sum.rankDown++; if (tier < oldTier) sum.tierDown++;
    sum.passRewards += taken.pass; sum.rankChests += taken.chests; sum.characters += taken.characters; sum.berries += taken.berries;
    (tiers[was] ??= [0, 0])[0]++; (tiers[rank.name] ??= [0, 0])[1]++;
    invalidateCosmeticCache(p.id);
  }));
  const { rows: celestials } = await db.execute(sql`SELECT character_id, source, count(*)::int AS n FROM character_unlocks WHERE character_id LIKE 'celestial-%' GROUP BY 1, 2 ORDER BY 3 DESC`);
  const top = everyone.slice(0, 5).map((p) => `${p.points}>${Math.min(p.points, paper.get(p.id)?.points ?? p.points)}`);
  console.log(`[balance] ${matches.length} matches, ${JSON.stringify(sum)} ranks before/after ${JSON.stringify(tiers)} top five ${top.join(" ")} celestials ${JSON.stringify(celestials)}`);
  return everyone.length;
}
/** What the rank was called before the ranks moved apart: they stood where they did in Season 1. */
const rankTierNameBefore = (points: number) => seasonRankFor(1, points).name;
const tooHigh = (points: number) => RANK_TIERS.filter((t) => t.min > points).map((t) => t.id);

type Gone = { claims: unknown[]; chests: unknown[]; openings: unknown[]; characters: unknown[]; cosmetics: unknown[]; coins: unknown[] };
/** Rewards of ranks and tiers above the new ones, whether they were still wrapped or already used. */
async function takeBack(tx: Tx, p: Row, points: number, tier: number) {
  const id = sql`${p.id}::uuid`, gone: Gone = { claims: [], chests: [], openings: [], characters: [], cosmetics: [], coins: [] };
  const { rows: claims } = await tx.execute<{ level: number; track: "free" | "paid" }>(sql`DELETE FROM battle_pass_claims WHERE account_id = ${id} AND season = 2 AND level > ${tier} AND track IN ('free', 'paid') RETURNING *`);
  const refs = tooHigh(points).map((t) => seasonRef(t)), passRefs = claims.map((c) => `s2:${c.track}:${c.level}`);
  const { rows: chests } = await tx.execute<{ id: string; chest_rarity: string; opened: string | null; source: string }>(sql`
    DELETE FROM reward_chests WHERE account_id = ${id} AND ((source = ${RANK_CHEST_SOURCE} AND ref IN (${sql.join([...refs, "-"].map((r) => sql`${r}`), sql`, `)})) OR (source = 'battle_pass' AND ref IN (${sql.join([...passRefs, "-"].map((r) => sql`${r}`), sql`, `)})))
    RETURNING *, opened_at::text AS opened`);
  gone.claims = claims; gone.chests = chests;
  let berries = 0; const tokens = { hint_token: 0, double_xp: 0, double_rp: 0, streak_protector: 0 };
  const before = await tx.execute(sql`SELECT a.equipped_character, c.equipped_name_color, c.equipped_victory, c.equipped_death, c.hint_tokens, c.double_xp_tokens, c.double_rp_tokens, c.streak_protectors FROM captain_accounts a LEFT JOIN captain_progression c ON c.account_id = a.id WHERE a.id = ${id}`);

  const drop = async (character: string, source: string) => {
    const { rows } = await tx.execute(sql`DELETE FROM character_unlocks WHERE account_id = ${id} AND character_id = ${character} AND source = ${source} RETURNING *`); if (!rows.length) return;
    gone.characters.push(...rows); await tx.execute(sql`UPDATE captain_accounts SET equipped_character = ${DEFAULT_CHARACTER} WHERE id = ${id} AND equipped_character = ${character}`);
  };
  for (const c of claims) {
    const r = VOID_LEVELS[c.level - 1]?.[c.track]; if (!r) continue;
    if (r.type in tokens) tokens[r.type as keyof typeof tokens] += r.amount ?? 1;
    if (r.type === "character") await drop(r.itemId, "battle_pass");
    if (r.type === "name_color" || r.type === "victory" || r.type === "death_anim") {
      gone.cosmetics.push(...(await tx.execute(sql`DELETE FROM cosmetic_unlocks WHERE account_id = ${id} AND kind = ${r.type} AND item_id = ${r.itemId} RETURNING *`)).rows);
      const worn = sql.raw({ name_color: "equipped_name_color", victory: "equipped_victory", death_anim: "equipped_death" }[r.type]);
      await tx.execute(sql`UPDATE captain_progression SET ${worn} = 'default' WHERE account_id = ${id} AND ${worn} = ${r.itemId}`);
    }
  }
  if (passRefs.length) { const { rows } = await tx.execute<{ amount: number }>(sql`DELETE FROM coin_ledger WHERE account_id = ${id} AND source = 'pass' AND ref IN (${sql.join(passRefs.map((r) => sql`${r}`), sql`, `)}) RETURNING *`); gone.coins.push(...rows); berries += rows.reduce((n, r) => n + r.amount, 0); }
  // A chest that was already opened: what came out of it goes back too. A free chest's roll is the free one saved in the same moment.
  for (const c of chests) if (c.opened) {
    const { rows: [o] } = await tx.execute<{ id: string; character_id: string; duplicate_coins: number; at: string }>(sql`
      DELETE FROM treasure_chest_openings WHERE id = (SELECT id FROM treasure_chest_openings WHERE account_id = ${id} AND chest_rarity = ${c.chest_rarity} AND cost = 0
        AND created_at BETWEEN ${c.opened}::timestamptz - interval '5 seconds' AND ${c.opened}::timestamptz + interval '5 seconds' ORDER BY abs(extract(epoch FROM created_at - ${c.opened}::timestamptz)) LIMIT 1) RETURNING *, created_at::text AS at`);
    if (!o) continue; gone.openings.push(o);
    if (o.duplicate_coins) { berries += o.duplicate_coins; continue; }
    // Found again since, in another chest: that one now counts as the first, so its refund goes instead of the character.
    const { rows: [again] } = await tx.execute<{ id: string; duplicate_coins: number }>(sql`SELECT id, duplicate_coins FROM treasure_chest_openings WHERE account_id = ${id} AND character_id = ${o.character_id} AND duplicate_coins > 0 ORDER BY created_at LIMIT 1`);
    if (again) { berries += again.duplicate_coins; await tx.execute(sql`UPDATE treasure_chest_openings SET duplicate_coins = 0 WHERE id = ${again.id}`); gone.openings.push({ ...again, zeroed: true }); }
    else await drop(o.character_id, "chest");
  }
  // Never below the berries they paid money for.
  if (berries) await tx.execute(sql`UPDATE captain_accounts SET coins = greatest(least(coins, ${p.bought}), coins - ${berries}) WHERE id = ${id}`);
  if (Object.values(tokens).some(Boolean)) await tx.execute(sql`UPDATE captain_progression SET hint_tokens = greatest(0, hint_tokens - ${tokens.hint_token}), double_xp_tokens = greatest(0, double_xp_tokens - ${tokens.double_xp}), double_rp_tokens = greatest(0, double_rp_tokens - ${tokens.double_rp}), streak_protectors = greatest(0, streak_protectors - ${tokens.streak_protector}) WHERE account_id = ${id}`);
  return { gone, worn: before.rows[0] ?? {}, count: claims.length + chests.filter((c) => c.source === RANK_CHEST_SOURCE).length, pass: claims.length, chests: chests.length, characters: gone.characters.length, berries };
}
