import { sql } from "drizzle-orm";
import { db } from "@/db";
import { RequestProblem } from "./account-server";
import { RANKED_SEASON, rankedSeasonOver } from "./ranked";

let ready: Promise<void> | null = null;
function ensurePrizeTable() {
  if (!ready) ready = db.execute(sql`
    CREATE TABLE IF NOT EXISTS ranked_season_prizes (
      season integer PRIMARY KEY,
      winner_id uuid REFERENCES captain_accounts(id) ON DELETE SET NULL,
      winner_name varchar(64) NOT NULL,
      skin_request text,
      requested_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `).then(() => undefined).catch(err => { ready = null; throw err; });
  return ready;
}

const SETTLE_GRACE_MS = 2_000;

async function readLiveLeader() {
  const res = await db.execute(sql`
    SELECT a.id AS winner_id, a.username AS winner_name
      FROM ranked_profiles p JOIN captain_accounts a ON a.id = p.account_id
     WHERE p.wins > 0 AND (p.wins + p.losses + p.draws) > 0 AND a.username_key NOT LIKE '~%'
     ORDER BY p.points DESC, p.wins DESC, a.username
     LIMIT 1
  `);
  return res.rows[0] as { winner_id: string; winner_name: string } | undefined;
}

/**
 * Captures the exact frozen #1 captain (same ordering as the ranked leaderboard, requiring at
 * least one win like Most Wanted) once per season, after a short commit grace past the deadline.
 */
async function settleChampion(nowMs = Date.now()): Promise<boolean> {
  if (!rankedSeasonOver(nowMs)) return false;
  await ensurePrizeTable();
  if (nowMs < RANKED_SEASON.endsAt + SETTLE_GRACE_MS) return false;
  await db.execute(sql`
    INSERT INTO ranked_season_prizes (season, winner_id, winner_name)
    SELECT ${RANKED_SEASON.number}, a.id, a.username
      FROM ranked_profiles p JOIN captain_accounts a ON a.id = p.account_id
     WHERE p.wins > 0 AND (p.wins + p.losses + p.draws) > 0 AND a.username_key NOT LIKE '~%'
     ORDER BY p.points DESC, p.wins DESC, a.username
     LIMIT 1
    ON CONFLICT (season) DO NOTHING
  `);
  return true;
}

export async function readSeasonPrize(accountId: string | null, username: string | null) {
  const nowMs = Date.now();
  if (!rankedSeasonOver(nowMs)) return { ended: false };
  const settled = await settleChampion(nowMs);
  if (!settled) {
    const live = await readLiveLeader();
    if (!live) return { ended: true, winner: null };
    const isWinner = Boolean(accountId && accountId === live.winner_id);
    return { ended: true, winner: live.winner_name, isWinner, ...(isWinner ? { request: null } : {}) };
  }
  const result = await db.execute(sql`SELECT winner_id, winner_name, skin_request FROM ranked_season_prizes WHERE season = ${RANKED_SEASON.number}`);
  const row = result.rows[0] as { winner_id: string | null; winner_name: string; skin_request: string | null } | undefined;
  if (!row) return { ended: true, winner: null };
  const isWinner = Boolean(accountId && accountId === row.winner_id);
  const isCreator = username?.trim().toLowerCase() === "luffy";
  return { ended: true, winner: row.winner_name, isWinner, ...(isWinner || isCreator ? { request: row.skin_request } : {}) };
}

export async function requestSeasonSkin(accountId: string, description: string) {
  const nowMs = Date.now();
  if (!rankedSeasonOver(nowMs)) throw new RequestProblem(400, "The season has not ended yet.");
  const text = description.trim();
  if (text.length < 3 || text.length > 500) throw new RequestProblem(400, "Describe your skin in 3–500 characters.");
  if (nowMs < RANKED_SEASON.endsAt + SETTLE_GRACE_MS) {
    await new Promise(resolve => setTimeout(resolve, RANKED_SEASON.endsAt + SETTLE_GRACE_MS - nowMs));
  }
  await settleChampion(Date.now());
  const updated = await db.execute(sql`
    UPDATE ranked_season_prizes SET skin_request = ${text}, requested_at = now()
    WHERE season = ${RANKED_SEASON.number} AND winner_id = ${accountId}
    RETURNING winner_name
  `);
  if (!updated.rows.length) throw new RequestProblem(403, `Only the Season ${RANKED_SEASON.number} champion can request this skin.`);
}
