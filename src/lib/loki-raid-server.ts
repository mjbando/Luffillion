import { sql } from "drizzle-orm";
import { db } from "@/db";
import { characterUnlocks, cosmeticUnlocks } from "@/db/schema";
import * as R from "@/components/ranked/loki/rules";
import type { Landed, Tier } from "@/components/ranked/loki/rules";
import { RequestProblem } from "./account-server";
import { awardRaidBoss } from "./battle-pass-server";
import { acceptGuess } from "./daily";
import { getRankedQuestion } from "./ranked-questions";
import { LOKI_CELESTIAL, LOKI_FIGHT, LOKI_FINISHER, LOKI_FIGHT_VERSION, LOKI_RAID, RAID_FREE_ATTEMPTS, raidPhase } from "./raid-boss";
import { ensureRaids, raidRun, spendHint, type RaidState } from "./raid-server";

/** The shortest a won fight can last, and the longest a started one may stay open (also past his last evening). */
const MIN_WIN_MS = 165_000, MAX_RUN_MS = 60 * 60_000;
type Reader = Pick<typeof db, "execute">;
async function read(tx: Reader, accountId: string): Promise<RaidState> {
  const { rows: [r] } = await tx.execute<{ today: number; pass: boolean; won: boolean; hints: number }>(sql`
    SELECT (SELECT count(*)::int FROM raid_runs WHERE account_id = ${accountId}::uuid AND boss = ${LOKI_FIGHT} AND (started_at AT TIME ZONE 'America/New_York')::date = (now() AT TIME ZONE 'America/New_York')::date) AS today,
           EXISTS (SELECT 1 FROM battle_pass_entitlements WHERE account_id = ${accountId}::uuid AND season = 2) AS pass,
           EXISTS (SELECT 1 FROM character_unlocks WHERE account_id = ${accountId}::uuid AND character_id = ${LOKI_CELESTIAL}) AS won,
           coalesce((SELECT hint_tokens FROM captain_progression WHERE account_id = ${accountId}::uuid), 0) AS hints`);
  return { open: raidPhase(LOKI_RAID) === "open", unlimited: r.pass, left: r.pass ? null : Math.max(0, RAID_FREE_ATTEMPTS - r.today), won: r.won, hints: r.hints };
}
export async function lokiState(accountId: string): Promise<RaidState> { await ensureRaids(); return read(db, accountId); }

export async function startLoki(accountId: string, fight: unknown) {
  if (fight !== LOKI_FIGHT_VERSION) throw new RequestProblem(409, "This raid was updated. Refresh the page to fight Loki.");
  const phase = raidPhase(LOKI_RAID); if (phase !== "open") throw new RequestProblem(phase === "soon" ? 403 : 410, phase === "soon" ? "Loki is still in chains. Come back when his raid opens." : "Loki has left. This raid is over.");
  await ensureRaids();
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM captain_accounts WHERE id = ${accountId}::uuid FOR UPDATE`);
    const s = await read(tx, accountId); if (s.left === 0) throw new RequestProblem(403, "You have used today's raid attempt. Come back tomorrow, or get the Season II Pass for unlimited attempts.");
    const { rows: [run] } = await tx.execute<{ id: string }>(sql`INSERT INTO raid_runs (account_id, boss) VALUES (${accountId}::uuid, ${LOKI_FIGHT}) RETURNING id`);
    return { run: run.id, state: { ...s, left: s.left === null ? null : s.left - 1 } };
  });
}

const landed = (x: unknown): x is Landed => !!x && typeof x === "object" && typeof (x as Landed).q === "string" && typeof (x as Landed).a === "string" && (x as Landed).a.length <= 60 && Number.isInteger((x as Landed).r) && (x as Landed).r >= 1 && (x as Landed).r <= R.ROUND_LIMIT;
const grade = (x: Landed) => { const q = getRankedQuestion(x.q); return q ? acceptGuess(q, x.a) : null; };
/**
 * Does the page's account of the fight add up? Every answer is graded again here, and together with the most that parries,
 * tricks and clashes can do they must be enough to bring him down. Returns what is wrong, or null.
 */
export function faultIn(report: unknown): string | null {
  const { log, finish, rounds } = (report ?? {}) as { log?: unknown; finish?: unknown; rounds?: unknown };
  if (!Array.isArray(log) || log.length < 6 || log.length > R.ROUND_LIMIT * R.TEMPEST_MAX || !log.every(landed)) return "log"; if (!Number.isInteger(rounds) || (rounds as number) < 6 || (rounds as number) > R.ROUND_LIMIT) return "rounds";
  const tiers: { tier: Tier; r: number }[] = [], seen = new Map<number, { q: string; names: Set<string> }>(), asked = new Set<string>();
  for (const x of log) {
    if (x.r > (rounds as number)) return "round"; const e = grade(x); if (!e) return "answer"; const at = seen.get(x.r);
    if (!at) { if (asked.has(x.q)) return "repeat"; asked.add(x.q); seen.set(x.r, { q: x.q, names: new Set([e.name]) }); } else { if (!R.isSpecial(x.r) || at.q !== x.q || at.names.has(e.name) || at.names.size >= R.TEMPEST_MAX) return "extra"; at.names.add(e.name); }
    tiers.push({ tier: e.tier as Tier, r: x.r });
  }
  if (!landed(finish) || !R.FINISH_TIERS.includes((grade(finish)?.tier ?? "common") as Tier)) return "finish";
  return R.mostDamage(tiers, rounds as number) < R.BOSS_HP ? "damage" : null;
}
export async function finishLoki(accountId: string, run: unknown, won: boolean, report: unknown) {
  await ensureRaids(); const fault = won ? faultIn(report) : null;
  await db.transaction(async (tx) => {
    const r = await raidRun(tx, accountId, run); if (r.finished) return;
    if (r.boss !== LOKI_FIGHT) throw new RequestProblem(409, "This raid was updated while you were in it, so it can't be counted. Refresh the page and try again.");
    if (won && (fault || r.age < MIN_WIN_MS || r.age > MAX_RUN_MS)) { console.warn(`[raid] a Loki win was turned down: ${fault ?? "time"}, account ${accountId}, run ${r.id}`); throw new RequestProblem(409, "That raid can't be counted."); }
    await tx.execute(sql`UPDATE raid_runs SET finished_at = now(), won = ${won} WHERE id = ${r.id}::uuid`); if (!won) return;
    await tx.insert(characterUnlocks).values({ accountId, characterId: LOKI_CELESTIAL, source: "raid" }).onConflictDoNothing(); await tx.insert(cosmeticUnlocks).values({ accountId, kind: "victory", itemId: LOKI_FINISHER }).onConflictDoNothing(); await awardRaidBoss(tx, accountId);
  });
  return { state: await lokiState(accountId) };
}
/** One hint token for a whole raid. */
export async function lokiHint(accountId: string, run: unknown) { await ensureRaids(); return db.transaction(async (tx) => { const r = await raidRun(tx, accountId, run); if (r.finished) throw new RequestProblem(409, "That raid is over."); return { hintTokens: await spendHint(tx, accountId, "raid", r.id) }; }); }
