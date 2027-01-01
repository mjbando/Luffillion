import { sql } from "drizzle-orm";
import { db } from "@/db";
import { RequestProblem } from "./account-server";
import { isBadgeId, MAX_BADGES, wornBadges, type BadgeId } from "./badges";
import { COLOSSEUM_WINNER_BADGE, CORRIDA_BADGE } from "./colosseum";
import { LAUGH_TALE_BADGE, LAUGH_TALE_LEVEL } from "./laugh-tale";
import { RAID_BOSS_BADGE } from "./raid-boss";
import { saveSeasonBadge, seasonBadgeState, type SeasonBadgeState } from "./season-reset-server";

export interface BadgeState extends SeasonBadgeState { owned: BadgeId[]; worn: BadgeId[]; place: 1 | 2 | 3 }

async function podium(accountId: string): Promise<number | null> {
  // The table only exists once a tournament has been held.
  try { return (await db.execute<{ place: number }>(sql`SELECT min(place)::int AS place FROM colosseum_placements WHERE account_id = ${accountId}::uuid AND place BETWEEN 1 AND 3`)).rows[0]?.place ?? null; } catch { return null; }
}
/** Every badge a captain has earned, and the ones they wear. */
export async function badgeState(accountId: string): Promise<BadgeState> {
  const season = await seasonBadgeState(accountId), place = await podium(accountId);
  const { rows: [r] } = await db.execute<{ corrida: boolean; colosseum: boolean; laugh: boolean; raid: boolean; worn: string | null }>(sql`
    SELECT EXISTS (SELECT 1 FROM achievement_unlocks WHERE account_id = ${accountId}::uuid AND achievement_id = ${COLOSSEUM_WINNER_BADGE}) AS colosseum,
           (EXISTS (SELECT 1 FROM achievement_unlocks WHERE account_id = ${accountId}::uuid AND achievement_id = ${LAUGH_TALE_BADGE})
             OR EXISTS (SELECT 1 FROM adventure_progress WHERE account_id = ${accountId}::uuid AND completed >= ${LAUGH_TALE_LEVEL})) AS laugh,
           EXISTS (SELECT 1 FROM achievement_unlocks WHERE account_id = ${accountId}::uuid AND achievement_id = ${RAID_BOSS_BADGE}) AS raid,
           EXISTS (SELECT 1 FROM achievement_unlocks WHERE account_id = ${accountId}::uuid AND achievement_id = ${CORRIDA_BADGE}) AS corrida,
           (SELECT worn FROM captain_badges WHERE account_id = ${accountId}::uuid) AS worn`);
  const owned: BadgeId[] = [...(r.corrida ? ["corrida" as const] : []), ...(r.colosseum || place ? ["colosseum" as const] : []), ...(r.laugh ? ["laugh-tale" as const] : []), ...(r.raid ? ["raid-boss" as const] : []), ...(season.season ? ["season" as const] : [])];
  return { ...season, owned, worn: wornBadges(new Set(owned), r.worn), place: (place as 1 | 2 | 3) ?? 1 };
}
/** Puts on exactly these badges. The whole list is saved at once, so it can never add up to more than three. */
export async function wearBadges(accountId: string, want: unknown): Promise<BadgeState> {
  if (!Array.isArray(want) || !want.every(isBadgeId)) throw new RequestProblem(400, "Choose from your badges.");
  const list = [...new Set(want as BadgeId[])], now = await badgeState(accountId);
  if (list.length > MAX_BADGES) throw new RequestProblem(400, `You can wear ${MAX_BADGES} badges at once. Take one off first.`);
  if (list.some((id) => !now.owned.includes(id))) throw new RequestProblem(403, "You haven't earned that badge yet.");
  await db.execute(sql`INSERT INTO captain_badges (account_id, worn) VALUES (${accountId}::uuid, ${list.join(",")}) ON CONFLICT (account_id) DO UPDATE SET worn = excluded.worn, updated_at = now()`);
  // Putting the season badge back on shows it again, wherever it was hidden before.
  if (list.includes("season") && !now.worn.includes("season")) await saveSeasonBadge(accountId, { byName: true, onProfile: true });
  return badgeState(accountId);
}
