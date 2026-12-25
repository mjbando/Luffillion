import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { COUNT, NEED } from "@/components/adventure/quest/data";
import { XP_ADVENTURE_CLEAR, XP_ADVENTURE_PLAYED, type MysteryBoxRoll } from "@/data/battle-pass";
import { RequestProblem } from "./account-server";
import { creditXp, ensureBattlePassTables } from "./battle-pass-server";
import { COINS_PER_ADVENTURE_LEVEL } from "./coins";
import { creditCoins } from "./currency-server";
import { clearedLevels, FRESH_VOYAGE, starsFor, type VoyageSave } from "./lost-voyage";
import { rollMysteryBoxReward } from "./mystery-box-server";
import { spendHint } from "./raid-server";

/** Seven right answers can't be typed faster than this. */
const MIN_WIN_MS = 7_000, MAX_RUN_MS = 30 * 60_000;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
interface Run { id: string; level: number; at: number }
let ready: Promise<void> | null = null;
const ensure = () => (ready ??= db.execute(sql.raw(`
  CREATE TABLE IF NOT EXISTS lost_voyages (
    account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
    save jsonb NOT NULL,
    run jsonb,
    updated_at timestamptz NOT NULL DEFAULT now()
  );
  ALTER TABLE lost_voyages ENABLE ROW LEVEL SECURITY
`)).then(() => ensureBattlePassTables()).catch((e) => { ready = null; throw e; }));

async function hold(tx: Tx, accountId: string) {
  await tx.execute(sql`SELECT id FROM captain_accounts WHERE id = ${accountId}::uuid FOR UPDATE`);
  // The account is locked now, so the rest can go in one trip: make whatever is missing and read what was there.
  const { rows: [r] } = await tx.execute<{ save: VoyageSave; run: Run | null }>(sql`WITH p AS (INSERT INTO captain_progression (account_id) VALUES (${accountId}::uuid) ON CONFLICT DO NOTHING), v AS (INSERT INTO lost_voyages (account_id, save) VALUES (${accountId}::uuid, ${JSON.stringify(FRESH_VOYAGE)}::jsonb) ON CONFLICT DO NOTHING)
    SELECT save, run FROM lost_voyages WHERE account_id = ${accountId}::uuid`);
  return { save: { ...FRESH_VOYAGE, ...r?.save }, run: r?.run ?? null };
}
const keep = (tx: Tx, accountId: string, save: VoyageSave, run: Run | null) => tx.execute(sql`UPDATE lost_voyages SET save = ${JSON.stringify(save)}::jsonb, run = ${run ? JSON.stringify(run) : null}::jsonb, updated_at = now() WHERE account_id = ${accountId}::uuid`);

/** Boss boxes earned in Season 1's Adventure and never opened are opened now: that map is gone. */
async function oldBoxes(accountId: string): Promise<string[]> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM captain_accounts WHERE id = ${accountId}::uuid FOR UPDATE`);
    await tx.execute(sql`INSERT INTO adventure_mystery_boxes (account_id, level) SELECT account_id, level FROM adventure_clears WHERE account_id = ${accountId}::uuid AND level BETWEEN 10 AND 100 AND level % 10 = 0 ON CONFLICT DO NOTHING`);
    const { rows } = await tx.execute<{ level: number; reward: MysteryBoxRoll | null }>(sql`SELECT level, reward FROM adventure_mystery_boxes WHERE account_id = ${accountId}::uuid AND revealed_at IS NULL ORDER BY level FOR UPDATE`), out: string[] = [];
    for (const b of rows) {
      const r = b.reward ?? (await rollMysteryBoxReward(tx, accountId, `adv:${b.level}`)); out.push(r.label);
      await tx.execute(sql`UPDATE adventure_mystery_boxes SET reward = ${JSON.stringify(r)}::jsonb, revealed_at = now() WHERE account_id = ${accountId}::uuid AND level = ${b.level}`);
    }
    return out;
  });
}

export async function loadVoyage(accountId: string) {
  await ensure();
  const read = async () => (await db.execute<{ save: VoyageSave | null; hints: number; old: boolean }>(sql`SELECT (SELECT save FROM lost_voyages WHERE account_id = ${accountId}::uuid) AS save, coalesce((SELECT hint_tokens FROM captain_progression WHERE account_id = ${accountId}::uuid), 0) AS hints,
    (EXISTS (SELECT 1 FROM adventure_mystery_boxes WHERE account_id = ${accountId}::uuid AND revealed_at IS NULL) OR EXISTS (SELECT 1 FROM adventure_clears c WHERE c.account_id = ${accountId}::uuid AND c.level BETWEEN 10 AND 100 AND c.level % 10 = 0 AND NOT EXISTS (SELECT 1 FROM adventure_mystery_boxes b WHERE b.account_id = c.account_id AND b.level = c.level))) AS old`)).rows[0];
  // Hardly anybody has old boxes left, so nobody else waits for them. A box can hold hint tokens, hence the second look.
  let r = await read(), boxes: string[] = []; if (r.old) { boxes = await oldBoxes(accountId); r = await read(); }
  return { save: { ...FRESH_VOYAGE, ...r.save }, hints: r.hints, boxes };
}
/** Just the count, for the log. */
export async function voyageProgress(accountId: string) {
  await ensure();
  const { rows: [r] } = await db.execute<{ save: VoyageSave }>(sql`SELECT save FROM lost_voyages WHERE account_id = ${accountId}::uuid`);
  return { cleared: r ? clearedLevels(r.save) : 0, voyage: r?.save.voyage ?? 1, count: COUNT };
}

export async function startLevel(accountId: string, level: unknown) {
  await ensure();
  const n = Number(level); if (!Number.isInteger(n) || n < 1 || n > COUNT) throw new RequestProblem(400, `Choose a level from 1 to ${COUNT}.`);
  const { rows: [r] } = await db.execute<{ save: VoyageSave }>(sql`SELECT save FROM lost_voyages WHERE account_id = ${accountId}::uuid`);
  if (n > clearedLevels({ ...FRESH_VOYAGE, ...r?.save }) + 1) throw new RequestProblem(403, `Clear level ${n - 1} first.`);
  // Only the run is written, so a save made at the same moment is never put back.
  const run: Run = { id: randomUUID(), level: n, at: Date.now() };
  await db.execute(sql`INSERT INTO lost_voyages (account_id, save, run) VALUES (${accountId}::uuid, ${JSON.stringify(FRESH_VOYAGE)}::jsonb, ${JSON.stringify(run)}::jsonb) ON CONFLICT (account_id) DO UPDATE SET run = excluded.run, updated_at = now()`);
  return { run: run.id };
}
/** Saves the result. Berries and clear XP are paid once per level, whichever voyage it is. */
export async function finishLevel(accountId: string, body: Record<string, unknown>) {
  await ensure();
  return db.transaction(async (tx) => {
    const { save, run } = await hold(tx, accountId);
    const seen: Record<string, number> = {};
    if (body.seen && typeof body.seen === "object") for (const [k, v] of Object.entries(body.seen).slice(0, 4000)) if (k.length <= 80 && Number.isFinite(v)) seen[k] = Number(v);
    const next: VoyageSave = { ...save, seen: { ...save.seen, ...seen }, turn: Math.max(save.turn, Math.floor(Number(body.turn) || 0)) };
    let berries = 0, xp = 0;
    if (run && run.id === body.run) {
      const age = Date.now() - run.at, won = body.won === true, right = Math.max(0, Math.min(NEED, Math.floor(Number(body.right) || 0))), key = String(run.level);
      if (won && (age < MIN_WIN_MS || age > MAX_RUN_MS)) throw new RequestProblem(409, "That level can't be counted. Play it once more.");
      if (won) {
        const time = Math.max(MIN_WIN_MS / 1000, Math.min(age / 1000, Number(body.time) || age / 1000));
        next.stars = { ...next.stars, [key]: Math.max(next.stars[key] ?? 0, starsFor(body.hearts)) };
        next.best = { ...next.best, [key]: Math.min(next.best[key] ?? 1e9, time) };
        const paid = await creditCoins(tx, accountId, { source: "adventure", ref: `s2:${key}`, amount: COINS_PER_ADVENTURE_LEVEL }); berries = paid;
      }
      const awards = [...(won ? [{ source: "adventure" as const, ref: `s2:${key}`, amount: XP_ADVENTURE_CLEAR }] : []), ...(won || (right > 0 && age >= MIN_WIN_MS / 2) ? [{ source: "adventure_play" as const, ref: run.id, amount: XP_ADVENTURE_PLAYED }] : [])];
      if (awards.length) xp = await creditXp(tx, accountId, awards, true);
    }
    await keep(tx, accountId, next, null);
    return { save: next, berries, xp };
  });
}
/** Every level cleared: sail again, with less time. */
export async function nextVoyage(accountId: string) {
  await ensure();
  return db.transaction(async (tx) => {
    const { save } = await hold(tx, accountId);
    if (clearedLevels(save) < COUNT) throw new RequestProblem(403, `Clear all ${COUNT} levels first.`);
    const next = { ...save, voyage: save.voyage + 1, stars: {} }; await keep(tx, accountId, next, null);
    return { save: next };
  });
}
export async function voyageHint(accountId: string, run: unknown) {
  await ensure();
  return db.transaction(async (tx) => {
    const h = await hold(tx, accountId);
    if (!h.run || h.run.id !== run) throw new RequestProblem(409, "Hints can only be used during a level.");
    return { hintTokens: await spendHint(tx, accountId, "voyage", h.run.id) };
  });
}
