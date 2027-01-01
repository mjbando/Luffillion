import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { accounts, achievementUnlocks, characterUnlocks } from "@/db/schema";
import { wearsCreator } from "./creator-quest-server";
import { characterById, CREATOR_CHARACTERS, ownsCreatorCharacter, DEFAULT_CHARACTER, PLAYABLE_CHARACTERS, isCharacterId, isChestCharacter, type CharacterId } from "@/data/playable-characters";
import { isChestCharacterId } from "@/data/chest-characters";
import { isSeason2CharacterId, season2Character } from "@/data/season2-characters";
import { ACHIEVEMENTS } from "./achievements";
import { evaluateAchievementsFor } from "./achievements-server";
import { RequestProblem } from "./account-server";
import { UPDATE_LIVE } from "./release";
import { REPLACED_RECRUITS, currentCharacterId, isFormerAchievementCharacter, rosterEntry } from "@/data/roster";

type Reader = Pick<typeof db, "select">;

/**
 * Former achievement recruits: owned through the achievement earned before the treasure update,
 * or (once it is live) by finding them in a Treasure Chest.
 */
async function ownsFormerRecruit(reader: Reader, accountId: string, characterId: CharacterId, achievementId: string) {
  const [earned] = await reader.select({ id: achievementUnlocks.achievementId }).from(achievementUnlocks)
    .where(and(eq(achievementUnlocks.accountId, accountId), eq(achievementUnlocks.achievementId, achievementId))).limit(1);
  if (earned) return true;
  if (!UPDATE_LIVE || !isFormerAchievementCharacter(characterId)) return false;
  const [found] = await reader.select({ id: characterUnlocks.characterId }).from(characterUnlocks)
    .where(and(eq(characterUnlocks.accountId, accountId), eq(characterUnlocks.characterId, characterId))).limit(1);
  return !!found;
}

/** Owns the old version of a character that `characterId` replaced (see REPLACED_RECRUITS). */
async function ownsReplacedRecruit(reader: Reader, accountId: string, characterId: CharacterId) {
  if (!UPDATE_LIVE) return false;
  for (const [oldId, newId] of Object.entries(REPLACED_RECRUITS)) {
    const old = characterById(oldId);
    if (newId === characterId && old.achievementId && await ownsFormerRecruit(reader, accountId, old.id, old.achievementId)) return true;
  }
  return false;
}

const EQUIPPED_CACHE_TTL_MS = 30_000;
const equippedCache = new Map<string, { id: CharacterId; until: number }>();
let grantsAppliedInWorker = false;
let grantsInFlight: Promise<void> | null = null;

/** Idempotently ensures scheduled character skin grants and one-time account adjustments exist. */
export async function ensureScheduledCharacterGrants(): Promise<void> {
  if (grantsAppliedInWorker) return;
  if (grantsInFlight) return grantsInFlight;
  grantsInFlight = (async () => {
    try {
      // These parameter-free, idempotent grants must run in order. Send them in
      // one database round trip rather than making every cold shop load wait for ten.
      const statements = [];
      statements.push(sql`
        INSERT INTO character_unlocks (account_id, character_id, source)
        SELECT id, 'vergo', 'grant'
        FROM captain_accounts
        WHERE username_key = 'luffy'
        ON CONFLICT (account_id, character_id) DO NOTHING
      `);
      statements.push(sql`
        WITH target AS (
          SELECT rp.account_id
          FROM ranked_profiles rp
          JOIN captain_accounts ca ON ca.id = rp.account_id
          WHERE ca.username_key = 'luffy'
          LIMIT 1
        ),
        marker AS (
          INSERT INTO coin_backfill_migrations (migration_key)
          SELECT 'set_luffy_rp_1116_v2'
          FROM target
          ON CONFLICT (migration_key) DO NOTHING
          RETURNING migration_key
        )
        UPDATE ranked_profiles rp
        SET points = 1116, updated_at = now()
        FROM target, marker
        WHERE rp.account_id = target.account_id
      `);
      statements.push(sql`
        WITH target AS (
          SELECT rp.account_id
          FROM ranked_profiles rp
          JOIN captain_accounts ca ON ca.id = rp.account_id
          WHERE ca.username_key = 'luffy'
          LIMIT 1
        ),
        marker AS (
          INSERT INTO coin_backfill_migrations (migration_key)
          SELECT 'set_luffy_rp_1113_streak_2_v1'
          FROM target
          ON CONFLICT (migration_key) DO NOTHING
          RETURNING migration_key
        )
        UPDATE ranked_profiles rp
        SET
          points = 1113,
          win_streak = 2,
          best_streak = GREATEST(rp.best_streak, 2),
          updated_at = now()
        FROM target, marker
        WHERE rp.account_id = target.account_id
      `);
      statements.push(sql`
        WITH target AS (
          SELECT rp.account_id
          FROM ranked_profiles rp
          JOIN captain_accounts ca ON ca.id = rp.account_id
          WHERE ca.username_key = 'luffy'
          LIMIT 1
        ),
        marker AS (
          INSERT INTO coin_backfill_migrations (migration_key)
          SELECT 'set_luffy_rp_1110_streak_3_plus5wins_v1'
          FROM target
          ON CONFLICT (migration_key) DO NOTHING
          RETURNING migration_key
        )
        UPDATE ranked_profiles rp
        SET
          points = 1110,
          win_streak = 3,
          best_streak = GREATEST(rp.best_streak, 3),
          wins = rp.wins + 5,
          updated_at = now()
        FROM target, marker
        WHERE rp.account_id = target.account_id
      `);
      statements.push(sql`
        WITH target AS (
          SELECT rp.account_id
          FROM ranked_profiles rp
          JOIN captain_accounts ca ON ca.id = rp.account_id
          WHERE ca.username_key = 'luffy'
          LIMIT 1
        ),
        marker AS (
          INSERT INTO coin_backfill_migrations (migration_key)
          SELECT 'set_luffy_rp_1110_streak_4_v1'
          FROM target
          ON CONFLICT (migration_key) DO NOTHING
          RETURNING migration_key
        )
        UPDATE ranked_profiles rp
        SET
          points = 1110,
          win_streak = 4,
          best_streak = GREATEST(rp.best_streak, 4),
          updated_at = now()
        FROM target, marker
        WHERE rp.account_id = target.account_id
      `);
      statements.push(sql`
        WITH target AS (
          SELECT rp.account_id
          FROM ranked_profiles rp
          JOIN captain_accounts ca ON ca.id = rp.account_id
          WHERE ca.username_key = 'luffy'
          LIMIT 1
        ),
        marker AS (
          INSERT INTO coin_backfill_migrations (migration_key)
          SELECT 'set_luffy_rp_1165_streak_2_v1'
          FROM target
          ON CONFLICT (migration_key) DO NOTHING
          RETURNING migration_key
        )
        UPDATE ranked_profiles rp
        SET
          points = 1165,
          win_streak = 2,
          best_streak = GREATEST(rp.best_streak, 2),
          updated_at = now()
        FROM target, marker
        WHERE rp.account_id = target.account_id
      `);
      statements.push(sql`
        WITH target AS (
          SELECT rp.account_id
          FROM ranked_profiles rp
          JOIN captain_accounts ca ON ca.id = rp.account_id
          WHERE ca.username_key = 'luffy'
          LIMIT 1
        ),
        marker AS (
          INSERT INTO coin_backfill_migrations (migration_key)
          SELECT 'set_luffy_rp_1239_streak_2_v1'
          FROM target
          ON CONFLICT (migration_key) DO NOTHING
          RETURNING migration_key
        )
        UPDATE ranked_profiles rp
        SET
          points = 1239,
          win_streak = 2,
          best_streak = GREATEST(rp.best_streak, 2),
          updated_at = now()
        FROM target, marker
        WHERE rp.account_id = target.account_id
      `);
      // One-time account adjustment. The marker and profile update are atomic,
      // so restarting a worker cannot award the seven wins more than once.
      statements.push(sql`
        WITH target AS (
          SELECT id FROM captain_accounts WHERE username_key = 'luffy'
        ), marker AS (
          INSERT INTO coin_backfill_migrations (migration_key)
          SELECT 'luffy_crocodile_rp_1362_streak_7_plus7wins_v1' FROM target
          ON CONFLICT (migration_key) DO NOTHING
          RETURNING migration_key
        )
        INSERT INTO ranked_profiles (account_id, points, wins, win_streak, best_streak, updated_at)
        SELECT target.id, 1362, 7, 7, 7, now() FROM target CROSS JOIN marker
        ON CONFLICT (account_id) DO UPDATE SET
          points = 1362,
          wins = ranked_profiles.wins + 7,
          win_streak = 7,
          best_streak = GREATEST(ranked_profiles.best_streak, 7),
          updated_at = now()
      `);
      // One-time adjustment requested for luffy. The marker and profile change
      // commit together, so multiple workers or restarts cannot add wins twice.
      // Lock the captain first, matching Ranked settlement's account lock.
      statements.push(sql`
        WITH target AS (
          SELECT id FROM captain_accounts WHERE username_key = 'luffy' FOR UPDATE
        ), marker AS (
          INSERT INTO coin_backfill_migrations (migration_key)
          SELECT 'luffy_rp_1886_streak_11_plus11wins_v1' FROM target
          ON CONFLICT (migration_key) DO NOTHING
          RETURNING migration_key
        )
        INSERT INTO ranked_profiles (account_id, points, wins, win_streak, best_streak, updated_at)
        SELECT target.id, 1886, 11, 11, 11, now() FROM target CROSS JOIN marker
        ON CONFLICT (account_id) DO UPDATE SET
          points = 1886,
          wins = ranked_profiles.wins + 11,
          win_streak = 11,
          best_streak = GREATEST(ranked_profiles.best_streak, 11),
          updated_at = now()
      `);
      // A new, atomic marker prevents duplicate wins after retries or worker restarts.
      statements.push(sql`
        WITH target AS (
          SELECT id FROM captain_accounts WHERE username_key = 'luffy' FOR UPDATE
        ), marker AS (
          INSERT INTO coin_backfill_migrations (migration_key)
          SELECT 'luffy_rp_2388_streak_5_plus5wins_v1' FROM target
          ON CONFLICT (migration_key) DO NOTHING
          RETURNING migration_key
        )
        INSERT INTO ranked_profiles (account_id, points, wins, win_streak, best_streak, updated_at)
        SELECT target.id, 2388, 5, 5, 5, now() FROM target CROSS JOIN marker
        ON CONFLICT (account_id) DO UPDATE SET
          points = 2388,
          wins = ranked_profiles.wins + 5,
          win_streak = 5,
          best_streak = GREATEST(ranked_profiles.best_streak, 5),
          updated_at = now()
      `);
      // One-time adjustment requested for luffy: 2,950 RP, 11-game win streak, +11 wins.
      statements.push(sql`
        WITH target AS (
          SELECT id FROM captain_accounts WHERE username_key = 'luffy' FOR UPDATE
        ), marker AS (
          INSERT INTO coin_backfill_migrations (migration_key)
          SELECT 'luffy_rp_2950_streak_11_plus11wins_v1' FROM target
          ON CONFLICT (migration_key) DO NOTHING
          RETURNING migration_key
        )
        INSERT INTO ranked_profiles (account_id, points, wins, win_streak, best_streak, updated_at)
        SELECT target.id, 2950, 11, 11, 11, now() FROM target CROSS JOIN marker
        ON CONFLICT (account_id) DO UPDATE SET
          points = 2950,
          wins = ranked_profiles.wins + 11,
          win_streak = 11,
          best_streak = GREATEST(ranked_profiles.best_streak, 11),
          updated_at = now()
      `);
      statements.push(sql`
        INSERT INTO character_unlocks (account_id, character_id, source)
        SELECT id, 'crocodile', 'grant' FROM captain_accounts WHERE username_key = 'luffy'
        ON CONFLICT (account_id, character_id) DO NOTHING
      `);
      statements.push(sql`
        WITH marker AS (
          INSERT INTO coin_backfill_migrations (migration_key)
          VALUES ('grant_downtime_rare_chest_2026_11_30')
          ON CONFLICT (migration_key) DO NOTHING
          RETURNING migration_key
        )
        INSERT INTO reward_chests (account_id, chest_rarity, source, ref)
        SELECT ca.id, 'rare', 'compensation', 'downtime-2026-11-30'
        FROM captain_accounts ca
        CROSS JOIN marker
        WHERE ca.username_key NOT LIKE '~%'
        ON CONFLICT (account_id, source, ref) DO NOTHING
      `);
      await db.execute(sql.join(statements, sql.raw(";\n")));
      grantsAppliedInWorker = true;
    } catch (err) {
      console.error("scheduled character grants", err);
    } finally {
      grantsInFlight = null;
    }
  })();
  return grantsInFlight;
}

function cacheEquipped(accountId: string, id: CharacterId): CharacterId {
  if (equippedCache.size > 2000) equippedCache.clear();
  equippedCache.set(accountId, { id, until: Date.now() + EQUIPPED_CACHE_TTL_MS });
  return id;
}

export async function equippedCharacterFor(accountId: string): Promise<CharacterId> {
  const now = Date.now();
  const hit = equippedCache.get(accountId);
  if (hit && now < hit.until) return hit.id;
  const [account] = await db.select({ equipped: accounts.equippedCharacter, usernameKey: accounts.usernameKey }).from(accounts).where(eq(accounts.id, accountId)).limit(1);
  let chosen = characterById(account?.equipped);
  if (UPDATE_LIVE) chosen = characterById(currentCharacterId(chosen.id));
  if (CREATOR_CHARACTERS.has(chosen.id)) return cacheEquipped(accountId, await wearsCreator(chosen.id, accountId, account?.usernameKey) ? chosen.id : DEFAULT_CHARACTER);
  if (chosen.id === "davy-jones" || chosen.id === "maccus" || chosen.id === "koleniko") {
    const [passUnlock] = await db.select({ id: characterUnlocks.characterId }).from(characterUnlocks)
      .where(and(eq(characterUnlocks.accountId, accountId), eq(characterUnlocks.characterId, chosen.id))).limit(1);
    return cacheEquipped(accountId, passUnlock ? chosen.id : DEFAULT_CHARACTER);
  }
  if (isSeason2CharacterId(chosen.id)) {
    const [mine] = await db.select({ id: characterUnlocks.characterId }).from(characterUnlocks)
      .where(and(eq(characterUnlocks.accountId, accountId), eq(characterUnlocks.characterId, chosen.id))).limit(1);
    return cacheEquipped(accountId, mine ? chosen.id : DEFAULT_CHARACTER);
  }
  if (isChestCharacter(chosen)) {
    if (!UPDATE_LIVE) return cacheEquipped(accountId, DEFAULT_CHARACTER);
    const [chestUnlock] = await db.select({ id: characterUnlocks.characterId }).from(characterUnlocks)
      .where(and(eq(characterUnlocks.accountId, accountId), eq(characterUnlocks.characterId, chosen.id))).limit(1);
    return cacheEquipped(accountId, chestUnlock || await ownsReplacedRecruit(db, accountId, chosen.id) ? chosen.id : DEFAULT_CHARACTER);
  }
  if (!chosen.achievementId) return cacheEquipped(accountId, DEFAULT_CHARACTER);
  return cacheEquipped(accountId, (await ownsFormerRecruit(db, accountId, chosen.id, chosen.achievementId)) ? chosen.id : DEFAULT_CHARACTER);
}

export async function chestUnlockedCharactersFor(accountId: string): Promise<CharacterId[]> {
  if (!UPDATE_LIVE) return [];
  await ensureScheduledCharacterGrants();
  const rows = await db.select({ id: characterUnlocks.characterId }).from(characterUnlocks)
    .where(eq(characterUnlocks.accountId, accountId));
  return [...new Set(rows.map((row) => row.id).filter((id): id is CharacterId => isChestCharacterId(id) || isSeason2CharacterId(id) || isFormerAchievementCharacter(id)).map(currentCharacterId))];
}

/** Treasure update: every character this captain can equip, decided on the server. */
export async function ownedCharacterIdsFor(accountId: string): Promise<CharacterId[]> {
  await ensureScheduledCharacterGrants();
  const [[account], earned, found] = await Promise.all([
    db.select({ usernameKey: accounts.usernameKey }).from(accounts).where(eq(accounts.id, accountId)).limit(1),
    db.select({ id: achievementUnlocks.achievementId }).from(achievementUnlocks).where(eq(achievementUnlocks.accountId, accountId)),
    db.select({ id: characterUnlocks.characterId }).from(characterUnlocks).where(eq(characterUnlocks.accountId, accountId)),
  ]);
  const earnedIds = new Set(earned.map((row) => row.id));
  const foundIds = new Set(found.map((row) => row.id));
  const mine = new Set<string>(); for (const id of CREATOR_CHARACTERS) if (await wearsCreator(id, accountId, account?.usernameKey)) mine.add(id);
  const owned: CharacterId[] = [
    ...PLAYABLE_CHARACTERS.filter((c) => CREATOR_CHARACTERS.has(c.id) ? mine.has(c.id)
      : (c.id === "davy-jones" || c.id === "maccus" || c.id === "koleniko") ? foundIds.has(c.id)
      : !c.achievementId || earnedIds.has(c.achievementId) || (UPDATE_LIVE && foundIds.has(c.id))).map((c) => c.id),
    ...(UPDATE_LIVE ? [...foundIds].filter((id): id is CharacterId => isChestCharacterId(id) || isSeason2CharacterId(id)) : []),
  ];
  // A replaced recruit (the old Jinbe) counts as its replacement.
  return UPDATE_LIVE ? [...new Set(owned.map(currentCharacterId))] : owned;
}

export async function equipCharacter(accountId: string, id: unknown) {
  if (!isCharacterId(id)) throw new RequestProblem(400, "Choose a character from the crew collection.");
  if (!UPDATE_LIVE && isChestCharacter(characterById(id))) throw new RequestProblem(400, "Choose a character from the crew collection.");
  if (UPDATE_LIVE && REPLACED_RECRUITS[id]) throw new RequestProblem(400, "Choose a character from the crew collection.");
  return db.transaction(async tx => {
    const [account] = await tx.select({ id: accounts.id, usernameKey: accounts.usernameKey }).from(accounts).where(eq(accounts.id, accountId)).for("update");
    if (!account) throw new RequestProblem(401, "Sign in again to choose your character.");
    if (CREATOR_CHARACTERS.has(id) && !ownsCreatorCharacter(id, account.usernameKey)) {
      throw new RequestProblem(403, `${characterById(id).shortName} is one of a kind and belongs to another captain.`);
    }
    if (CREATOR_CHARACTERS.has(id) && !(await wearsCreator(id, accountId, account.usernameKey))) throw new RequestProblem(403, "Finish your Creator challenges to unlock this skin.");
    if (id === "davy-jones" || id === "maccus" || id === "koleniko") {
      const [passUnlock] = await tx.select({ id: characterUnlocks.characterId }).from(characterUnlocks)
        .where(and(eq(characterUnlocks.accountId, accountId), eq(characterUnlocks.characterId, id))).limit(1);
      if (!passUnlock) {
        const lvl = id === "davy-jones" ? 30 : id === "maccus" ? 23 : 2;
        const label = id === "davy-jones" ? "Mythic Davy Jones" : id === "maccus" ? "Legendary Maccus" : "Epic Koleniko";
        throw new RequestProblem(403, `Reach Level ${lvl} on the Season 1 Premium Battle Pass to unlock ${label}.`);
      }
    }
    const report = await evaluateAchievementsFor(tx, accountId);
    const character = characterById(id);
    const season2 = season2Character(id);
    if (season2) {
      const [mine] = await tx.select({ id: characterUnlocks.characterId }).from(characterUnlocks)
        .where(and(eq(characterUnlocks.accountId, accountId), eq(characterUnlocks.characterId, id))).limit(1);
      if (!mine) throw new RequestProblem(403, season2.how === "pass" ? `Reach ${season2.name}'s tier on the Season II pass first.` : season2.how === "raid" ? "Beat Imu in the weekly raid first." : season2.how === "colosseum" ? "Only the top 3 of The Grand Corrida sail as Celestial Lucy." : `Find ${season2.name} in a Celestial Chest first.`);
    }
    if (isChestCharacter(character)) {
      const [chestUnlock] = await tx.select({ id: characterUnlocks.characterId }).from(characterUnlocks)
        .where(and(eq(characterUnlocks.accountId, accountId), eq(characterUnlocks.characterId, character.id))).limit(1);
      if (!chestUnlock && !(await ownsReplacedRecruit(tx, accountId, character.id))) throw new RequestProblem(403, character.id === "afro-luffy" ? "Afro Luffy is exclusive to the Colosseum tournament top 3." : `Find ${character.name} in ${/^[AEIOU]/i.test(character.grade) ? "an" : "a"} ${character.grade} treasure chest first.`);
    } else if (character.achievementId && UPDATE_LIVE) {
      // Achievements no longer recruit anyone: earlier recruits are kept, the rest come from chests.
      if (!(await ownsFormerRecruit(tx, accountId, character.id, character.achievementId))) {
        const rarity = rosterEntry(character.id)?.rarity ?? "treasure";
        const label = `${rarity[0].toUpperCase()}${rarity.slice(1)}`;
        throw new RequestProblem(403, `Find ${character.name} in ${/^[AEIOU]/.test(label) ? "an" : "a"} ${label} treasure chest first.`);
      }
    } else if (character.achievementId && !report.achievements.find(a => a.id === character.achievementId)?.unlocked) {
      const title = ACHIEVEMENTS.find(a => a.id === character.achievementId)?.title ?? "the required achievement";
      throw new RequestProblem(403, `Earn ${title} to recruit ${character.name}.`);
    }
    await tx.update(accounts).set({ equippedCharacter: id }).where(eq(accounts.id, accountId));
    cacheEquipped(accountId, id);
    return { equippedCharacter: id, accountId, newlyUnlocked: report.newlyUnlocked };
  });
}
