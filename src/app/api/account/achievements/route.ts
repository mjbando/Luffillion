import { and, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { claimVoyageAchievement, loadAchievements } from "@/lib/achievements-server";
import { claimMilestone, claimRankedBerryAchievement, loadMilestones, loadRankedBerryAchievements } from "@/lib/berries-server";
import { settleRankedDailyHonors } from "@/lib/ranked-server";
import { chestUnlockedCharactersFor, equippedCharacterFor, ownedCharacterIdsFor } from "@/lib/crew-server";
import { db } from "@/db";
import { accounts, achievementUnlocks } from "@/db/schema";
import { UPDATE_LIVE } from "@/lib/release";
import { ensureBattlePassTables } from "@/lib/battle-pass-server";
import { listUnopenedChests, loadRankedAchievements } from "@/lib/treasure-server";
import { COLOSSEUM_WINNER_ACHIEVEMENT, COLOSSEUM_WINNER_BADGE } from "@/lib/colosseum";
import type { ColosseumHonorStatus } from "@/lib/ranked-achievements";

export const dynamic = "force-dynamic";

async function berriesOf(accountId: string) {
  const [row] = await db.select({ coins: accounts.coins }).from(accounts).where(eq(accounts.id, accountId)).limit(1);
  return row?.coins ?? 0;
}

async function colosseumHonorOf(accountId: string): Promise<ColosseumHonorStatus> {
  const [row] = await db
    .select({ at: achievementUnlocks.unlockedAt })
    .from(achievementUnlocks)
    .where(and(eq(achievementUnlocks.accountId, accountId), eq(achievementUnlocks.achievementId, COLOSSEUM_WINNER_BADGE)))
    .limit(1);
  return {
    id: COLOSSEUM_WINNER_ACHIEVEMENT.id,
    title: COLOSSEUM_WINNER_ACHIEVEMENT.title,
    description: COLOSSEUM_WINNER_ACHIEVEMENT.description,
    detail: COLOSSEUM_WINNER_ACHIEVEMENT.detail,
    unlocked: Boolean(row),
    unlockedAt: row ? row.at.toISOString() : null,
  };
}

export async function GET(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to view your achievements.");
    if (UPDATE_LIVE) await ensureBattlePassTables();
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
    const [equippedCharacter, chestUnlockedCharacterIds, ownedCharacterIds, berries, ranked, milestones, colosseumHonor] = await Promise.all([
      equippedCharacterFor(captain.id), chestUnlockedCharactersFor(captain.id), ownedCharacterIdsFor(captain.id),
      berriesOf(captain.id), loadRankedAchievements(db, captain.id), loadMilestones(db, captain.id), colosseumHonorOf(captain.id),
    ]);
    const [rankedBerryAchievements, unopenedChests] = await Promise.all([
      loadRankedBerryAchievements(db, captain.id, ownedCharacterIds), listUnopenedChests(db, captain.id),
    ]);
    return privateJson({
      ...report, equippedCharacter, chestUnlockedCharacterIds, ownedCharacterIds,
      bounty: milestones.bounty, berries, ranked, rankedBerryAchievements, milestones, unopenedChests, colosseumHonor,
    });
  } catch (err) { return failure(err); }
}

/** Claims a berry reward: { claim: "voyage" | "milestone" | "ranked", id } ("legacy" = "voyage"). */
export async function POST(req: NextRequest) {
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    await ensureBattlePassTables();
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
