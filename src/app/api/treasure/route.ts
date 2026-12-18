import { TOURNAMENT_EXCLUSIVE_CHARACTER_IDS } from "@/data/chest-characters";
import { reportRouteFailure, reportSlowRoute } from "@/lib/route-diagnostics";
import { and, desc, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { currentCharacterId, isFormerAchievementCharacter, rosterEntry } from "@/data/roster";
import { ALL_PASS_EXCLUSIVE_IDS, characterById, PLAYABLE_CHARACTERS } from "@/data/playable-characters";
import { isChestCharacterId } from "@/data/chest-characters";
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
    const now = new Date();
    const day = todayKey(now);
    const dailyShop = {
      day,
      serverNow: now.getTime(),
      nextRotationInMs: msUntilNextDay(now),
      offers: getDailyShopOffers(day),
    };

    const captain = await currentCaptain(req);
    if (!captain) {
      return privateJson({
        coins: 0,
        unlockedCharacterIds: [],
        recentOpenings: [],
        unopenedChests: [],
        dailyShop,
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
    const unlockedCharacterIds = [
      ...PLAYABLE_CHARACTERS
        .filter((character) => character.id !== "gear-6" || account.usernameKey === "luffy")
        .filter((character) =>
          ALL_PASS_EXCLUSIVE_IDS.has(character.id)
            ? chestIds.has(character.id)
            : !character.achievementId
              || achievementIds.has(character.achievementId)
              || (isFormerAchievementCharacter(character.id) && chestIds.has(character.id)),
        )
        .map((character) => character.id),
      ...[...chestIds].filter(isChestCharacterId),
    ].map(currentCharacterId).filter((id, i, all) => all.indexOf(id) === i);

    return privateJson({ coins: account.coins, unlockedCharacterIds, recentOpenings, unopenedChests, dailyShop });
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

    // Direct purchase from today's rotating daily shop (e.g. Marco 1,500 / Hancock 750).
    if (body.buyCharacterId !== undefined) {
      if (typeof body.buyCharacterId !== "string") throw new RequestProblem(400, "Choose a daily recruit.");
      if (TOURNAMENT_EXCLUSIVE_CHARACTER_IDS.has(body.buyCharacterId)) throw new RequestProblem(403, "This character is exclusive to the Colosseum tournament.");
      const today = todayKey();
      const offer = getDailyShopOffers(today).find((o) => o.characterId === body.buyCharacterId);
      if (!offer) throw new RequestProblem(400, "That character isn't in today's daily shop rotation.");
      const character = characterById(offer.characterId);
      const bought = await db.transaction(async (tx) => {
        const [account] = await tx.select({ coins: accounts.coins }).from(accounts).where(eq(accounts.id, captain.id)).for("update");
        if (!account) throw new RequestProblem(404, "Captain account not found.");
        const [existingUnlock] = await tx.select({ id: characterUnlocks.characterId })
          .from(characterUnlocks)
          .where(and(eq(characterUnlocks.accountId, captain.id), eq(characterUnlocks.characterId, offer.characterId)))
          .limit(1);
        const legacyAchievementId = rosterEntry(offer.characterId)?.legacyAchievementId;
        const [existingLegacy] = !existingUnlock && legacyAchievementId
          ? await tx.select({ id: achievementUnlocks.achievementId })
              .from(achievementUnlocks)
              .where(and(eq(achievementUnlocks.accountId, captain.id), eq(achievementUnlocks.achievementId, legacyAchievementId)))
              .limit(1)
          : [];
        if (existingUnlock || existingLegacy) {
          throw new RequestProblem(409, `You already own ${character.name}.`);
        }
        if (account.coins < offer.price) {
          throw new RequestProblem(409, `You need ${offer.price.toLocaleString()} berries to recruit ${character.name}.`);
        }
        await tx.insert(characterUnlocks)
          .values({ accountId: captain.id, characterId: offer.characterId, source: "shop" })
          .onConflictDoNothing();
        const coins = account.coins - offer.price;
        await tx.update(accounts).set({ coins }).where(eq(accounts.id, captain.id));
        return {
          coins,
          bought: {
            characterId: offer.characterId,
            characterName: character.name,
            rewardRarity: offer.rarity,
            cost: offer.price,
          },
        };
      });
      return privateJson(bought);
    }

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

    if (typeof body.chest !== "string" || !TREASURE_CHESTS.includes(body.chest as ChestRarity)) {
      throw new RequestProblem(400, "Choose a treasure chest.");
    }
    const chest = body.chest as ChestRarity;
    const cost = CHEST_PRICES[chest];

    const result = await db.transaction(async (tx) => {
      const [account] = await tx.select({ coins: accounts.coins }).from(accounts).where(eq(accounts.id, captain.id)).for("update");
      if (!account) throw new RequestProblem(404, "Captain account not found.");
      if (account.coins < cost) throw new RequestProblem(409, `You need ${cost} berries to open this chest.`);
      const rolled = await rollChestFor(tx, captain.id, chest, cost);
      const coins = account.coins - cost + rolled.duplicateCoins;
      await tx.update(accounts).set({ coins }).where(eq(accounts.id, captain.id));
      return { coins, result: rolled };
    });

    return privateJson(result);
  } catch (error) {
    return failure(error);
  }
}