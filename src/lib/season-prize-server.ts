import { sql } from "drizzle-orm";
import { db } from "@/db";
import { RequestProblem } from "./account-server";
import { SEASON_1 } from "./achievement-season";
import type { CharacterId } from "@/data/playable-characters";
import { checkSkin, readSkin, type SkinRequest } from "./skin-request";

/** The custom skin is Season 1's prize, so it stays open to its champion after Season 2 begins. */
const season1Over = (nowMs: number) => nowMs >= SEASON_1.endsAt;
type Executor = Parameters<Parameters<typeof db.transaction>[0]>[0] | typeof db;

let ready: Promise<void> | null = null;
export function ensurePrizeTable() {
  if (!ready) ready = db.execute(sql`
    CREATE TABLE IF NOT EXISTS ranked_season_prizes (
      season integer PRIMARY KEY,
      winner_id uuid REFERENCES captain_accounts(id) ON DELETE SET NULL,
      winner_name varchar(64) NOT NULL,
      skin_request text,
      requested_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `).then(() => db.execute(sql`ALTER TABLE ranked_season_prizes ADD COLUMN IF NOT EXISTS request_done boolean NOT NULL DEFAULT false`)).then(() => undefined).catch(err => { ready = null; throw err; });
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
  if (!season1Over(nowMs)) return false;
  await ensurePrizeTable();
  if (nowMs < SEASON_1.endsAt + SETTLE_GRACE_MS) return false;
  await saveSeason1Champion(db);
  return true;
}

/** Writes down the #1 captain, unless that has been done. Must run before ranks are reset. */
export async function saveSeason1Champion(run: Executor): Promise<void> {
  await run.execute(sql`
    INSERT INTO ranked_season_prizes (season, winner_id, winner_name)
    SELECT ${SEASON_1.number}, a.id, a.username
      FROM ranked_profiles p JOIN captain_accounts a ON a.id = p.account_id
     WHERE p.wins > 0 AND (p.wins + p.losses + p.draws) > 0 AND a.username_key NOT LIKE '~%'
     ORDER BY p.points DESC, p.wins DESC, a.username
     LIMIT 1
    ON CONFLICT (season) DO NOTHING
  `);
}

export async function readSeasonPrize(accountId: string | null, username: string | null) {
  const nowMs = Date.now();
  if (!season1Over(nowMs)) return { ended: false };
  const settled = await settleChampion(nowMs);
  if (!settled) {
    const live = await readLiveLeader();
    if (!live) return { ended: true, winner: null };
    const isWinner = Boolean(accountId && accountId === live.winner_id);
    return { ended: true, winner: live.winner_name, isWinner, ...(isWinner ? { request: null } : {}) };
  }
  const result = await db.execute(sql`SELECT winner_id, winner_name, skin_request FROM ranked_season_prizes WHERE season = ${SEASON_1.number}`);
  const row = result.rows[0] as { winner_id: string | null; winner_name: string; skin_request: string | null } | undefined;
  if (!row) return { ended: true, winner: null };
  const isWinner = Boolean(accountId && accountId === row.winner_id);
  const isCreator = username?.trim().toLowerCase() === "luffy";
  return { ended: true, winner: row.winner_name, isWinner, ...(isWinner || isCreator ? { request: readSkin(row.skin_request) } : {}) };
}

export async function requestSeasonSkin(accountId: string, body: Record<string, unknown>) {
  const nowMs = Date.now();
  if (!season1Over(nowMs)) throw new RequestProblem(400, "The season has not ended yet.");
  const skin = checkSkin(body);
  if (typeof skin === "string") throw new RequestProblem(400, skin);
  if (nowMs < SEASON_1.endsAt + SETTLE_GRACE_MS) {
    await new Promise(resolve => setTimeout(resolve, SEASON_1.endsAt + SETTLE_GRACE_MS - nowMs));
  }
  await settleChampion(Date.now());
  const updated = await db.execute(sql`
    UPDATE ranked_season_prizes SET skin_request = ${JSON.stringify(skin)}, requested_at = now(), request_done = false
    WHERE season = ${SEASON_1.number} AND winner_id = ${accountId}
    RETURNING winner_name
  `);
  if (!updated.rows.length) throw new RequestProblem(403, "Only the Season 1 champion can request this skin.");
}

/** Messages for the creator's inbox: the skin a season's champion asked for. */
export interface ChampionMessage { id: string; season: number; from: string; characterId: CharacterId | null; skin: SkinRequest; sentAt: string; done: boolean }
export async function readChampionMessages(): Promise<ChampionMessage[]> {
  await ensurePrizeTable();
  const res = await db.execute<{ season: number; winner_name: string; character: string | null; skin_request: string; requested_at: string | Date | null; created_at: string | Date; request_done: boolean }>(sql`
    SELECT p.season, coalesce(a.username, p.winner_name) AS winner_name, a.equipped_character AS character, p.skin_request, p.requested_at, p.created_at, p.request_done
    FROM ranked_season_prizes p LEFT JOIN captain_accounts a ON a.id = p.winner_id WHERE p.skin_request IS NOT NULL ORDER BY p.requested_at DESC NULLS LAST`);
  return res.rows.map((r) => ({ id: `skin-${r.season}`, season: r.season, from: r.winner_name, characterId: r.character as CharacterId | null, skin: readSkin(r.skin_request)!, sentAt: new Date(r.requested_at ?? r.created_at).toISOString(), done: r.request_done }));
}
export async function finishChampionMessage(id: unknown): Promise<void> {
  const season = Number(/^skin-(\d+)$/.exec(String(id))?.[1]);
  if (!season) throw new RequestProblem(400, "That message doesn't exist.");
  await ensurePrizeTable();
  await db.execute(sql`UPDATE ranked_season_prizes SET request_done = true WHERE season = ${season}`);
}
