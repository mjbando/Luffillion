import { sql } from "drizzle-orm";
import { DEFAULT_CHARACTER } from "@/data/playable-characters";
import { RAID_CELESTIAL } from "@/data/season2-characters";
import { db } from "@/db";
import { invalidateCosmeticCache } from "./battle-pass-server";
import { RAID_BOSS_BADGE } from "./raid-boss";

/**
 * On the first evening Imu had about half the health she should have. Everyone who fought her then is put back to
 * where they were: her skin (and the finisher that comes with it) and the raid badge are taken back, the day's
 * attempt and any Hint Token spent on her are returned, and a note tells them why. Each such raid is handled
 * once: it is renamed "imu-undone" in the same step, so running this again finds nothing to do.
 */
let last = 0, tables: Promise<unknown> | null = null, job: Promise<void> | null = null;
const started = Date.now();
export const ensureNotices = () => (tables ??= db.execute(sql.raw(`
  CREATE TABLE IF NOT EXISTS captain_notices (
    account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
    kind varchar(32) NOT NULL,
    detail varchar(32) NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    seen_at timestamptz,
    PRIMARY KEY (account_id, kind)
  );
  ALTER TABLE captain_notices ENABLE ROW LEVEL SECURITY
`)).catch((e) => { tables = null; throw e; }));

export function undoEasyRaids(): Promise<void> {
  // Right after an update the previous version may still finish a raid or two, so it looks again for a while.
  const now = Date.now(); if (job) return job; if (last && (now - last < 30_000 || last - started > 15 * 60_000)) return Promise.resolve();
  return (job = undo().then(() => { last = Date.now(); }).catch((e) => { console.error("Undoing the easy raids failed; nothing was changed, trying again soon:", e); }).finally(() => { job = null; }));
}
async function undo(): Promise<void> {
  const { rows: [t] } = await db.execute<{ there: boolean }>(sql`SELECT to_regclass('public.raid_runs') IS NOT NULL AS there`); if (!t?.there) return;
  await ensureNotices();
  const done = await db.transaction(async (tx) => {
    const { rows } = await tx.execute<{ id: string; won: boolean }>(sql`
      WITH old AS (UPDATE raid_runs SET boss = 'imu-undone' WHERE boss = 'imu' RETURNING id, account_id, won)
      SELECT account_id AS id, bool_or(won) AS won FROM (
        SELECT account_id, won FROM old
        -- an undone raid that the previous version still let someone win a moment later
        UNION ALL SELECT r.account_id, true FROM raid_runs r JOIN character_unlocks u ON u.account_id = r.account_id AND u.character_id = ${RAID_CELESTIAL} AND u.source = 'raid'
          WHERE r.boss = 'imu-undone' AND r.won AND NOT EXISTS (SELECT 1 FROM raid_runs w WHERE w.account_id = r.account_id AND w.won AND w.boss NOT IN ('imu', 'imu-undone'))
      ) x GROUP BY account_id ORDER BY account_id`);
    if (!rows.length) return rows;
    const list = (L: typeof rows) => sql.join(L.map((r) => sql`${r.id}::uuid`), sql`, `), won = rows.filter((r) => r.won);
    if (won.length) {
      // Nobody who has since beaten the real fight loses anything.
      const lose = sql`account_id IN (${list(won)}) AND NOT EXISTS (SELECT 1 FROM raid_runs w WHERE w.account_id = x.account_id AND w.won AND w.boss NOT IN ('imu', 'imu-undone'))`;
      await tx.execute(sql`DELETE FROM character_unlocks x WHERE character_id = ${RAID_CELESTIAL} AND source = 'raid' AND ${lose}`);
      await tx.execute(sql`DELETE FROM achievement_unlocks x WHERE achievement_id = ${RAID_BOSS_BADGE} AND ${lose}`);
      await tx.execute(sql`UPDATE captain_accounts a SET equipped_character = ${DEFAULT_CHARACTER} WHERE a.id IN (${list(won)}) AND a.equipped_character = ${RAID_CELESTIAL}
        AND NOT EXISTS (SELECT 1 FROM character_unlocks u WHERE u.account_id = a.id AND u.character_id = ${RAID_CELESTIAL})`);
    }
    await tx.execute(sql`
      WITH spent AS (DELETE FROM hint_usages h USING raid_runs r WHERE h.mode = 'raid' AND h.account_id = r.account_id AND h.context_key = r.id::text AND r.boss = 'imu-undone' RETURNING h.account_id),
           total AS (SELECT account_id, count(*)::int AS n FROM spent GROUP BY account_id)
      UPDATE captain_progression p SET hint_tokens = p.hint_tokens + total.n, updated_at = now() FROM total WHERE p.account_id = total.account_id`);
    await tx.execute(sql`
      INSERT INTO captain_notices (account_id, kind, detail) VALUES ${sql.join(rows.map((r) => sql`(${r.id}::uuid, 'imu-fixed', ${r.won ? "won" : "played"})`), sql`, `)}
      ON CONFLICT (account_id, kind) DO UPDATE SET detail = CASE WHEN excluded.detail = 'won' THEN 'won' ELSE captain_notices.detail END, seen_at = CASE WHEN excluded.detail = 'won' AND captain_notices.detail <> 'won' THEN NULL ELSE captain_notices.seen_at END`);
    return rows;
  });
  for (const r of done) invalidateCosmeticCache(r.id);
  if (done.length) console.log(`[raid] undid the easy Imu for ${done.length} captains, ${done.filter((r) => r.won).length} of whom had won`);
}

export interface Notice { kind: string; detail: string }
export async function noticeFor(accountId: string): Promise<Notice | null> {
  await undoEasyRaids(); await ensureNotices();
  return (await db.execute<{ kind: string; detail: string }>(sql`SELECT kind, detail FROM captain_notices WHERE account_id = ${accountId}::uuid AND seen_at IS NULL ORDER BY created_at LIMIT 1`)).rows[0] ?? null;
}
export async function seenNotice(accountId: string, kind: string): Promise<void> {
  await ensureNotices(); await db.execute(sql`UPDATE captain_notices SET seen_at = now() WHERE account_id = ${accountId}::uuid AND kind = ${kind} AND seen_at IS NULL`);
}
