import { sql } from "drizzle-orm";
import { db } from "@/db";
import { RequestProblem } from "./account-server";
import { SEASON_1 } from "./achievement-season";
import type { CharacterId } from "@/data/playable-characters";
import { readSkin, type SkinRequest } from "./skin-request";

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
