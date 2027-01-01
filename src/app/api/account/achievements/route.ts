import { and, eq, inArray } from "drizzle-orm";
import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { claimVoyageAchievement, loadAchievements } from "@/lib/achievements-server";
import { claimMilestone, claimRankedBerryAchievement, loadMilestones, loadRankedBerryAchievements } from "@/lib/berries-server";
import { settleRankedDailyHonors } from "@/lib/ranked-server";
import { chestUnlockedCharactersFor, equippedCharacterFor, ownedCharacterIdsFor } from "@/lib/crew-server";
import { db } from "@/db";
import { accounts, achievementUnlocks, adventureClears } from "@/db/schema";
import { UPDATE_LIVE } from "@/lib/release";
import { ensureBattlePassTables } from "@/lib/battle-pass-server";
import { ensureSeasonReset } from "@/lib/season-reset-server";
import { listUnopenedChests, loadRankedAchievements } from "@/lib/treasure-server";
import { COLOSSEUM_WINNER_ACHIEVEMENT, COLOSSEUM_WINNER_BADGE, CORRIDA_ACHIEVEMENT, CORRIDA_BADGE } from "@/lib/colosseum";
import { LAUGH_TALE_ACHIEVEMENT, LAUGH_TALE_BADGE, LAUGH_TALE_LEVEL } from "@/lib/laugh-tale";
import { RAID_BOSS_ACHIEVEMENT, RAID_BOSS_BADGE, RAID_LIVE } from "@/lib/raid-boss";
import type { ColosseumHonorStatus } from "@/lib/ranked-achievements";

export const dynamic = "force-dynamic";

async function berriesOf(accountId: string) {
  const [row] = await db.select({ coins: accounts.coins }).from(accounts).where(eq(accounts.id, accountId)).limit(1);
  return row?.coins ?? 0;
}

/** The honors that show beside a captain's name. */
async function honorsOf(accountId: string): Promise<{ colosseumHonor: ColosseumHonorStatus; honors: ColosseumHonorStatus[] }> {
  const [rows, [clear]] = await Promise.all([
    db.select({ id: achievementUnlocks.achievementId, at: achievementUnlocks.unlockedAt }).from(achievementUnlocks)
      .where(and(eq(achievementUnlocks.accountId, accountId), inArray(achievementUnlocks.achievementId, [COLOSSEUM_WINNER_BADGE, CORRIDA_BADGE, LAUGH_TALE_BADGE, RAID_BOSS_BADGE]))),
    db.select({ at: adventureClears.clearedAt }).from(adventureClears)
      .where(and(eq(adventureClears.accountId, accountId), eq(adventureClears.level, LAUGH_TALE_LEVEL))).limit(1),
  ]);
  const at = new Map(rows.map((row) => [row.id, row.at]));
  if (clear && !at.has(LAUGH_TALE_BADGE)) at.set(LAUGH_TALE_BADGE, clear.at);
  const status = ({ id, title, description, detail }: Pick<ColosseumHonorStatus, "id" | "title" | "description" | "detail">): ColosseumHonorStatus =>
    ({ id, title, description, detail, unlocked: at.has(id), unlockedAt: at.get(id)?.toISOString() ?? null });
  const raid = status(RAID_BOSS_ACHIEVEMENT);
  return { colosseumHonor: status(COLOSSEUM_WINNER_ACHIEVEMENT), honors: [status(CORRIDA_ACHIEVEMENT), status(LAUGH_TALE_ACHIEVEMENT), ...(RAID_LIVE || raid.unlocked ? [raid] : [])] };
}

export async function GET(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to view your achievements.");
    if (UPDATE_LIVE) { await ensureBattlePassTables(); await ensureSeasonReset(); }
    // Preserve the dependency order: voyage achievements may unlock crew, and
    // rank rewards must be granted before unopened chests are read. Independent
    // reads need not each wait for a separate database round trip.
    const [report] = await Promise.all([
      loadAchievements(captain.id),
      UPDATE_LIVE ? settleRankedDailyHonors().catch((err) => console.error("ranked honors", err)) : Promise.resolve(),
    ]);
    if (!UPDATE_LIVE) {
      const [equippedCharacter, chestUnlockedCharacterIds] = await Promise.all([
        equippedCharacterFor(captain.id), chestUnlockedCharactersFor(captain.id),
      ]);
      return privateJson({ ...report, equippedCharacter, chestUnlockedCharacterIds });
    }
    const [equippedCharacter, chestUnlockedCharacterIds, ownedCharacterIds, ranked, milestones, honors] = await Promise.all([
      equippedCharacterFor(captain.id), chestUnlockedCharactersFor(captain.id), ownedCharacterIdsFor(captain.id),
      loadRankedAchievements(db, captain.id), loadMilestones(db, captain.id), honorsOf(captain.id),
    ]);
    const [rankedBerryAchievements, unopenedChests] = await Promise.all([
      loadRankedBerryAchievements(db, captain.id, ownedCharacterIds), listUnopenedChests(db, captain.id),
    ]);
    // Read last: opening the list can pay out berries left over from the season before.
    const berries = await berriesOf(captain.id);
    return privateJson({
      ...report, equippedCharacter, chestUnlockedCharacterIds, ownedCharacterIds,
      bounty: milestones.bounty, berries, ranked, rankedBerryAchievements, milestones, unopenedChests, ...honors,
    });
  } catch (err) { return failure(err); }
}

/** Claims a berry reward: { claim: "voyage" | "milestone" | "ranked", id } ("legacy" = "voyage"). */
export async function POST(req: NextRequest) {
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    await ensureBattlePassTables();
    await ensureSeasonReset();
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to claim rewards.");
    const body = await readMutation(req, 1024);
    if (body.claim === "voyage" || body.claim === "legacy") {
      const report = await claimVoyageAchievement(captain.id, body.id);
      return privateJson({ ...report, berries: await berriesOf(captain.id) });
    }
    if (body.claim === "milestone") return privateJson(await claimMilestone(captain.id, body.id));
    if (body.claim === "ranked") return privateJson(await claimRankedBerryAchievement(captain.id, body.id));
    throw new RequestProblem(400, "Choose a reward to claim.");
  } catch (err) { return failure(err); }
}
