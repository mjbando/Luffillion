import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { achievementUnlocks, captainProgression, characterUnlocks, hintUsages } from "@/db/schema";
import { RAID_CELESTIAL } from "@/data/season2-characters";
import { RequestProblem } from "./account-server";
import type { Proven } from "./answer-proof";
import { foundLuffillion, raidFinds } from "./berries-server";
import { IMPOSSIBLE_FINDS } from "./ranked-moments";
import { questEvent } from "./creator-quest-server";
import { awardRaidBoss, ensureBattlePassTables } from "./battle-pass-server";
import { IMU_FIGHT, IMU_FIGHT_VERSION, imuRaidOpen, RAID_FREE_ATTEMPTS } from "./raid-boss";
import { undoEasyRaids } from "./raid-undo-server";

/** Shortest fight that can be a win, and the longest a started one may stay open (also past his last evening). */
const MIN_WIN_MS = 210_000, MAX_RUN_MS = 60 * 60_000, RAID_RIGHT = 4;
let ready: Promise<void> | null = null;
const ensure = () => (ready ??= db.execute(sql.raw(`
  CREATE TABLE IF NOT EXISTS raid_runs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
    boss varchar(16) NOT NULL,
    started_at timestamptz NOT NULL DEFAULT now(),
    finished_at timestamptz,
    won boolean NOT NULL DEFAULT false
  );
  ALTER TABLE raid_runs ADD COLUMN IF NOT EXISTS gold smallint NOT NULL DEFAULT 0;
  ALTER TABLE raid_runs ADD COLUMN IF NOT EXISTS proof boolean NOT NULL DEFAULT false;
  CREATE INDEX IF NOT EXISTS raid_runs_account_idx ON raid_runs(account_id, started_at);
  ALTER TABLE raid_runs ENABLE ROW LEVEL SECURITY
`)).then(() => ensureBattlePassTables()).catch((e) => { ready = null; throw e; })).then(undoEasyRaids);

export interface RaidState { open: boolean; unlimited: boolean; /** Free tries left today; null when there is no limit. */ left: number | null; won: boolean; hints: number }
type Reader = Pick<typeof db, "execute">;
async function read(tx: Reader, accountId: string): Promise<RaidState> {
  const { rows: [r] } = await tx.execute<{ today: number; pass: boolean; won: boolean; hints: number }>(sql`
    SELECT (SELECT count(*)::int FROM raid_runs WHERE account_id = ${accountId}::uuid AND boss = ${IMU_FIGHT} AND (started_at AT TIME ZONE 'America/New_York')::date = (now() AT TIME ZONE 'America/New_York')::date) AS today,
           EXISTS (SELECT 1 FROM battle_pass_entitlements WHERE account_id = ${accountId}::uuid AND season = 2) AS pass,
           EXISTS (SELECT 1 FROM character_unlocks WHERE account_id = ${accountId}::uuid AND character_id = ${RAID_CELESTIAL}) AS won,
           coalesce((SELECT hint_tokens FROM captain_progression WHERE account_id = ${accountId}::uuid), 0) AS hints`);
  return { open: imuRaidOpen(), unlimited: r.pass, left: r.pass ? null : Math.max(0, RAID_FREE_ATTEMPTS - r.today), won: r.won, hints: r.hints };
}
export async function raidState(accountId: string): Promise<RaidState> { await ensure(); return read(db, accountId); }

export async function startRaid(accountId: string, fight: unknown) {
  if (fight !== IMU_FIGHT_VERSION) throw new RequestProblem(409, "This raid was updated. Refresh the page to fight the real Imu.");
  await ensure();
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM captain_accounts WHERE id = ${accountId}::uuid FOR UPDATE`);
    const s = await read(tx, accountId);
    if (!s.open) throw new RequestProblem(410, "Imu has left. This raid is over.");
    if (s.left === 0) throw new RequestProblem(403, `You have used today's raid attempt. Come back tomorrow, or get the Season II Pass for unlimited attempts.`);
    const { rows: [run] } = await tx.execute<{ id: string }>(sql`INSERT INTO raid_runs (account_id, boss, proof) VALUES (${accountId}::uuid, ${IMU_FIGHT}, true) RETURNING id`);
    return { run: run.id, state: { ...s, left: s.left === null ? null : s.left - 1 } };
  });
}
const mine = async (tx: Reader, accountId: string, run: unknown) => {
  if (typeof run !== "string" || !/^[0-9a-f-]{36}$/i.test(run)) throw new RequestProblem(400, "Start a raid first.");
  const { rows: [r] } = await tx.execute<{ age: number; finished: boolean; won: boolean; boss: string; proof: boolean }>(sql`SELECT (extract(epoch FROM now() - started_at) * 1000)::float8 AS age, finished_at IS NOT NULL AS finished, won, boss, proof FROM raid_runs WHERE id = ${run}::uuid AND account_id = ${accountId}::uuid FOR UPDATE`);
  if (!r) throw new RequestProblem(404, "That raid wasn't found.");
  return { ...r, id: run };
};
export async function finishRaid(accountId: string, run: unknown, won: boolean, told: Partial<Proven> = {}) {
  await ensure();
  await db.transaction(async (tx) => {
    const r = await mine(tx, accountId, run);
    if (r.finished) return;
    if (r.boss !== IMU_FIGHT) { if (won) throw new RequestProblem(409, "This raid was updated while you were in it, so it can't be counted. You have your attempt back: refresh the page and try again."); return; }
    if (won && (r.age < MIN_WIN_MS || r.age > MAX_RUN_MS)) throw new RequestProblem(409, "That raid can't be counted.");
    // Nobody gets through his four forms without answering anything. Raids that were already open when this came in are let through.
    if (won && r.proof && (told.right ?? 0) < RAID_RIGHT) throw new RequestProblem(409, "That raid can't be counted.");
    await tx.execute(sql`UPDATE raid_runs SET finished_at = now(), won = ${won}, gold = ${told.gold ?? 0} WHERE id = ${r.id}::uuid`);
    if (told.gold) { await foundLuffillion(tx, [accountId]); if (await raidFinds(tx, accountId) >= IMPOSSIBLE_FINDS) await tx.insert(achievementUnlocks).values({ accountId, achievementId: "moment-impossible" }).onConflictDoNothing(); }
    const { rows: [who] } = await tx.execute<{ name: string }>(sql`SELECT username_key AS name FROM captain_accounts WHERE id = ${accountId}::uuid`); await questEvent(tx, accountId, who?.name, { is: "answers", epic: told.epic ?? 0, jack: told.jack === true });
    if (!won) return;
    await tx.insert(characterUnlocks).values({ accountId, characterId: RAID_CELESTIAL, source: "raid" }).onConflictDoNothing();
    await awardRaidBoss(tx, accountId);
    await questEvent(tx, accountId, who?.name, { is: "raid" });
  });
  return { state: await raidState(accountId) };
}
/** One hint token for a whole raid. */
export async function raidHint(accountId: string, run: unknown) {
  await ensure();
  return db.transaction(async (tx) => {
    const r = await mine(tx, accountId, run);
    if (r.finished) throw new RequestProblem(409, "That raid is over.");
    return { hintTokens: await spendHint(tx, accountId, "raid", r.id) };
  });
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
/** Takes one token for `key`, once. */
export async function spendHint(tx: Tx, accountId: string, mode: string, key: string): Promise<number> {
  const [p] = await tx.select({ n: captainProgression.hintTokens }).from(captainProgression).where(eq(captainProgression.accountId, accountId)).for("update").limit(1);
  const [used] = await tx.select({ k: hintUsages.contextKey }).from(hintUsages).where(and(eq(hintUsages.accountId, accountId), eq(hintUsages.mode, mode), eq(hintUsages.contextKey, key))).limit(1);
  if (used) throw new RequestProblem(400, "You already used your one Hint Token here.");
  if (!p || p.n < 1) throw new RequestProblem(400, "You have no Hint Tokens. Claim more from the Season Pass.");
  await tx.insert(hintUsages).values({ accountId, mode, contextKey: key, revealedClue: "" });
  await tx.update(captainProgression).set({ hintTokens: sql`${captainProgression.hintTokens} - 1`, updatedAt: new Date() }).where(eq(captainProgression.accountId, accountId));
  return p.n - 1;
}
