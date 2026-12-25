import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { accounts, battlePassClaims, captainProgression } from "@/db/schema";
import type { PassReward } from "@/data/battle-pass";
import { VOID_HEAD_START, VOID_LEVELS, VOID_THRESHOLDS } from "@/components/ranked/void/void-pass-data";
import { RequestProblem } from "./account-server";
import { ACHIEVEMENT_SEASON_2 } from "./achievement-season";
import { applySingleReward, claimAllBattlePassRewards, ensureBattlePassTables, ensureCaptainXpBackfilled, invalidateCosmeticCache } from "./battle-pass-server";
import { ensureSeasonReset, seasonOpenedAt, seasonResetApplied } from "./season-reset-server";
import type { SeasonPassState, SeasonPassTrack } from "./void-pass";

const SEASON = ACHIEVEMENT_SEASON_2.number, MAX = VOID_LEVELS.length;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Tiers reached from play, plus the nine that come with the pass. */
export const seasonTier = (xp: number, premium: boolean) => Math.min(MAX, Math.max(1, VOID_THRESHOLDS.filter((n) => xp >= n).length) + (premium ? VOID_HEAD_START : 0));

/** Only XP earned after everyone was reset counts; the one-time placement from Season 1 does not. */
async function progress(tx: Pick<Tx, "execute">, accountId: string) {
  const { rows: [r] } = await tx.execute<{ xp: number; premium: boolean }>(sql`
    SELECT (SELECT coalesce(sum(amount), 0)::int FROM xp_ledger WHERE account_id = ${accountId}::uuid AND source <> 'season_placement'
              AND created_at >= ${new Date(seasonOpenedAt()).toISOString()}::timestamptz AND created_at < ${new Date(ACHIEVEMENT_SEASON_2.endsAt).toISOString()}::timestamptz) AS xp,
           EXISTS (SELECT 1 FROM battle_pass_entitlements WHERE account_id = ${accountId}::uuid AND season = ${SEASON}) AS premium`);
  const xp = Math.max(0, r?.xp ?? 0), premium = !!r?.premium;
  return { xp, premium, tier: seasonTier(xp, premium) };
}
const claimsOf = async (tx: Pick<Tx, "select">, accountId: string) => new Set((await tx.select({ level: battlePassClaims.level, track: battlePassClaims.track }).from(battlePassClaims)
  .where(and(eq(battlePassClaims.accountId, accountId), eq(battlePassClaims.season, SEASON)))).map((c) => `${c.track}:${c.level}`));

/** Rewards reached on the Season 1 pass and never collected are handed over once, the first time a captain comes back. */
async function settleSeason1(accountId: string): Promise<number> {
  const [done] = await db.select({ level: battlePassClaims.level }).from(battlePassClaims)
    .where(and(eq(battlePassClaims.accountId, accountId), eq(battlePassClaims.season, SEASON), eq(battlePassClaims.level, 0))).limit(1);
  if (done || !seasonResetApplied()) return 0;
  await ensureCaptainXpBackfilled(accountId);
  const { rows: [old] } = await db.execute<{ xp: number | null }>(sql`SELECT season1_xp AS xp FROM captain_progression WHERE account_id = ${accountId}::uuid`);
  const { claimedCount } = await claimAllBattlePassRewards(accountId, old?.xp ?? 0);
  await db.insert(battlePassClaims).values({ accountId, season: SEASON, level: 0, track: "s1" }).onConflictDoNothing();
  return claimedCount;
}

export async function loadSeasonPass(accountId: string | null): Promise<SeasonPassState> {
  if (!accountId) return { signedIn: false, premium: false, xp: 0, tier: 1, claimed: [], fromSeason1: 0 };
  await ensureBattlePassTables();
  await ensureSeasonReset();
  const fromSeason1 = await settleSeason1(accountId);
  const [p, claimed] = await Promise.all([progress(db, accountId), claimsOf(db, accountId)]);
  claimed.delete("s1:0");
  return { signedIn: true, ...p, claimed: [...claimed], fromSeason1 };
}

/** Collects one reward, or every reward that is ready when `only` is left out. Each slot pays once. */
export async function claimSeasonPass(accountId: string, only?: { level: number; track: SeasonPassTrack }) {
  await ensureBattlePassTables();
  if (only && !VOID_LEVELS[only.level - 1]?.[only.track]) throw new RequestProblem(400, "There is no reward on that slot.");
  const got = await db.transaction(async (tx) => {
    await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, accountId)).for("update");
    await tx.insert(captainProgression).values({ accountId }).onConflictDoNothing();
    await tx.select({ id: captainProgression.accountId }).from(captainProgression).where(eq(captainProgression.accountId, accountId)).for("update");
    const { tier, premium } = await progress(tx, accountId), have = await claimsOf(tx, accountId), out: { level: number; track: SeasonPassTrack }[] = [];
    if (only?.track === "paid" && !premium) throw new RequestProblem(403, "Get the Season II Pass to collect that reward.");
    if (only && only.level > tier) throw new RequestProblem(403, `Reach tier ${only.level} first.`);
    for (const l of VOID_LEVELS) for (const track of ["free", "paid"] as const) {
      const r = l[track];
      if (!r || l.level > tier || (track === "paid" && !premium) || have.has(`${track}:${l.level}`) || (only && (only.level !== l.level || only.track !== track))) continue;
      const slot = await tx.insert(battlePassClaims).values({ accountId, season: SEASON, level: l.level, track }).onConflictDoNothing().returning({ level: battlePassClaims.level });
      if (!slot.length) continue;
      await applySingleReward(tx, accountId, l.level, track, r as PassReward, SEASON);
      out.push({ level: l.level, track });
    }
    return out;
  });
  invalidateCosmeticCache(accountId);
  return { got, state: await loadSeasonPass(accountId) };
}
