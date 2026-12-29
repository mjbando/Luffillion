import { TOURNAMENT_EXCLUSIVE_CHARACTER_IDS } from "@/data/chest-characters";
import { reportRouteFailure, reportSlowRoute } from "@/lib/route-diagnostics";
import { and, desc, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { currentCharacterId, isFormerAchievementCharacter, rosterEntry } from "@/data/roster";
import { wearsCreator } from "@/lib/creator-quest-server";
import { characterById, CREATOR_CHARACTERS, PLAYABLE_CHARACTERS, type CharacterId } from "@/data/playable-characters";
import { isChestCharacterId } from "@/data/chest-characters";
import { CELESTIAL_CHEST_PRICE, isSeason2CharacterId } from "@/data/season2-characters";
import { db } from "@/db";
import { accounts, achievementUnlocks, characterUnlocks, treasureChestOpenings } from "@/db/schema";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { ensureScheduledCharacterGrants } from "@/lib/crew-server";
import { msUntilNextDay, todayKey } from "@/lib/daily";
import { CHEST_PRICES, getDailyShopOffers, TREASURE_CHESTS, type ChestRarity } from "@/lib/treasure";
import { listUnopenedChests, openRewardChest, rollChestFor } from "@/lib/treasure-server";

import { UPDATE_LIVE } from "@/lib/release";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    const captain = await currentCaptain(req);
    if (!captain) {
      return privateJson({
        coins: 0,
        unlockedCharacterIds: [],
        recentOpenings: [],
        unopenedChests: [],
      });
    }

    await ensureScheduledCharacterGrants();

    const [[account], chestCharacters, achievements, recentOpenings, unopenedChests] = await Promise.all([
      db.select({ coins: accounts.coins, usernameKey: accounts.usernameKey })
        .from(accounts).where(eq(accounts.id, captain.id)).limit(1),
      db.select({ characterId: characterUnlocks.characterId })
        .from(characterUnlocks).where(eq(characterUnlocks.accountId, captain.id)),
      db.select({ achievementId: achievementUnlocks.achievementId })
        .from(achievementUnlocks).where(eq(achievementUnlocks.accountId, captain.id)),
      db.select({ chestRarity: treasureChestOpenings.chestRarity, rewardRarity: treasureChestOpenings.rewardRarity,
        characterId: treasureChestOpenings.characterId, duplicateCoins: treasureChestOpenings.duplicateCoins,
        cost: treasureChestOpenings.cost, createdAt: treasureChestOpenings.createdAt })
        .from(treasureChestOpenings).where(eq(treasureChestOpenings.accountId, captain.id))
        .orderBy(desc(treasureChestOpenings.createdAt)).limit(8),
      listUnopenedChests(db, captain.id),
    ]);
    if (!account) throw new RequestProblem(404, "Captain account not found.");

    const chestIds = new Set(chestCharacters.map((row) => row.characterId));
    const achievementIds = new Set(achievements.map((row) => row.achievementId));
    const mine = new Set<string>(); for (const id of CREATOR_CHARACTERS) if (await wearsCreator(id, captain.id, account.usernameKey)) mine.add(id);
    const unlockedCharacterIds = [
      ...PLAYABLE_CHARACTERS
        .filter((character) => !CREATOR_CHARACTERS.has(character.id) || mine.has(character.id))
        .filter((character) => !character.achievementId || achievementIds.has(character.achievementId)
          || (isFormerAchievementCharacter(character.id) && chestIds.has(character.id)))
        .map((character) => character.id),
      ...[...chestIds].filter((id): id is CharacterId => isChestCharacterId(id) || isSeason2CharacterId(id)),
    ].map(currentCharacterId).filter((id, i, all) => all.indexOf(id) === i);

    return privateJson({ coins: account.coins, unlockedCharacterIds, recentOpenings, unopenedChests });
  } catch (error) {
    if (!(error instanceof RequestProblem)) reportRouteFailure("treasure", error);
    return failure(error);
  } finally { reportSlowRoute("treasure", startedAt); }
}

export async function POST(req: NextRequest) {
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to open treasure chests.");
    const body = await readMutation(req, 2048);

    // The daily board is gone, so its discounted recruits can no longer be bought.
    if (body.buyCharacterId !== undefined) throw new RequestProblem(410, "The daily recruits have sailed. Characters come from treasure chests now.");

    // Free reward chest (e.g. ranked achievement) waiting in the player's unopened chests.
    if (body.rewardChestId !== undefined) {
      const id = body.rewardChestId;
      if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) throw new RequestProblem(400, "Choose an unopened chest.");
      const opened = await db.transaction(async (tx) => {
        const out = await openRewardChest(tx, captain.id, id);
        if (!out) throw new RequestProblem(404, "Captain account not found.");
        if (!out.chest) throw new RequestProblem(409, "That chest has already been opened.");
        return { coins: out.account.coins, result: out.chest, unopenedChests: await listUnopenedChests(tx, captain.id) };
      });
      return privateJson(opened);
    }

    if (typeof body.chest !== "string" || (body.chest !== "celestial" && !TREASURE_CHESTS.includes(body.chest as ChestRarity))) {
      throw new RequestProblem(400, "Choose a treasure chest.");
    }
    const chest = body.chest as ChestRarity | "celestial";
    const cost = chest === "celestial" ? CELESTIAL_CHEST_PRICE : CHEST_PRICES[chest];

    const result = await db.transaction(async (tx) => {
      const [account] = await tx.select({ coins: accounts.coins }).from(accounts).where(eq(accounts.id, captain.id)).for("update");
      if (!account) throw new RequestProblem(404, "Captain account not found.");
      if (account.coins < cost) throw new RequestProblem(409, `You need ${cost.toLocaleString("en-US")} berries to open this chest.`);
      const rolled = await rollChestFor(tx, captain.id, chest, cost);
      const coins = account.coins - cost + rolled.duplicateCoins;
      await tx.update(accounts).set({ coins }).where(eq(accounts.id, captain.id));
      return { coins, result: rolled, ...(rolled.celestialChest ? { unopenedChests: await listUnopenedChests(tx, captain.id) } : {}) };
    });

    return privateJson(result);
  } catch (error) {
    return failure(error);
  }
}