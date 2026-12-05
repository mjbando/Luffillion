import { questionHintWithoutAnswers } from "@/lib/question-hint";
import { and, asc, desc, eq, gt, gte, ilike, inArray, isNotNull, lt, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { accounts, achievementUnlocks, adventureProgress, captainProgression, rankedChallenges, rankedDailyHonors, rankedFriends, rankedMatches, rankedProfiles } from "@/db/schema";
import { UPDATE_LIVE } from "./release";
import { isCharacterId, DEFAULT_CHARACTER, type CharacterId } from "@/data/playable-characters";
import type { Tier } from "@/data/tiers";
import type { Question } from "@/data/questions";
import { RANKED_QUESTIONS, getRankedQuestion } from "./ranked-questions";
import { ACHIEVEMENTS } from "./achievements";
import { grantRankChests } from "./treasure-server";
import { onlineCaptains, touchPresence } from "./presence-server";
import { checkGuess, getQuestionById, parseEntries, suggestGuess, todayKey } from "./daily";

/** A Ranked question by id (falls back to the main bank for matches started before the Ranked pool). */
const rankedQuestion = (id: string): Question | undefined => getRankedQuestion(id) ?? getQuestionById(id);
import { RequestProblem } from "./account-server";
import { COINS_PER_RANKED_WIN } from "./coins";
import { creditCoins } from "./currency-server";
import { cosmeticsForAccount, cosmeticsForAccounts, creditXp, ensureBattlePassTables, hintTokensForAccounts, type XpAward } from "./battle-pass-server";
import { XP_ACHIEVEMENT_STANDARD, XP_RANKED_PLAYED, XP_RANKED_WIN_BOT, XP_RANKED_WIN_PVP } from "@/data/battle-pass";
import { equippedCharacterFor } from "./crew-server";
import { RANKED_BERRY_ACHIEVEMENTS } from "./ranked-achievements";
import { rankedBerryUnlocksSince, recordRankedAnswer, recordShowdownResult, unlockRankedBerryAchievement } from "./berries-server";
import {
  RANKED_INTRO_MS,
  RANKED_MAX_ROUNDS,
  RANKED_ROUND_CAP,
  RANKED_SHOWDOWN_REVEAL_MS,
  RANKED_SHOWDOWN_STREAK,
  RANKED_REVEAL_MS,
  RANKED_SECONDS,
  RANKED_STARTING_LIVES,
  RANKED_TIER_BONUS_SECONDS,
  RANK_TIERS,
  RANKED_MAX_TIER_GAP,
  canMatchRanks,
  matchmakingRankIndex,
  LEADERBOARD_SIZE,
  botOfferAvailable,
  botAllowedTiersForStreak,
  botDifficulty,
  botGuaranteedHitForStreak,
  botShowdownChanceFor,
  botStyle,
  bountyTitle,
  computeBotDelta,
  computeSingleDelta,
  rankedBountyGain,
  rankIndexFor,
  rankTierFor,
  type PlayerDeltaBreakdown,
  rankedSeasonOver,
  RANKED_SEASON,
  RANKED_SEASON_OVER_MESSAGE,
} from "./ranked";
import type {
  OnlinePlayerSummary,
  FriendSummary,
  RankedFriendlyInviteView,
  RankedLeaderboardEntry,
  RankedLobbyResponse,
  RankedMatchState,
  RankedMatchView,
  RankedPlayerCard,
  RankedRoundPick,
  RankedMostWanted,
  RankedPublicProfile,
  RankedRoundReveal,
  RankedRoundState,
} from "./ranked-types";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type MatchRow = typeof rankedMatches.$inferSelect;

const ONLINE_MS = 45_000;
const CHALLENGE_TTL_MS = 60_000;
const MATCH_STALE_ABORT_MS = 3 * 60_000;

let cachedBattleLeaderboard: { rows: RankedLeaderboardEntry[]; expiresAt: number } | null = null;
const lastSeenTouchAt = new Map<string, number>();

// ---------- Practice bot (offered when matchmaking takes a while) ----------
const BOT_USERNAME_KEY = "~marine-bot";
const BOT_CREWMATES: readonly [string, CharacterId][] = [
  ["Koby", "koby" as CharacterId],
  ["Helmeppo", "helmeppo" as CharacterId],
  ["Smoker", "smoker" as CharacterId],
  ["Fullbody", "fullbody" as CharacterId],
];

/** The bot is a real (unloginable) account so match foreign keys hold; it never gets a ranked profile. */
async function ensureBotAccount(tx: Tx): Promise<string> {
  const [found] = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.usernameKey, BOT_USERNAME_KEY)).limit(1);
  if (found) return found.id;
  await tx.insert(accounts).values({
    username: "Marine Bot",
    usernameKey: BOT_USERNAME_KEY,
    // A well-formed hash that no password derives to, so nobody can sign in as the bot.
    passwordHash: `s1:${"00".repeat(16)}:${"00".repeat(64)}`,
  }).onConflictDoNothing();
  const [made] = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.usernameKey, BOT_USERNAME_KEY)).limit(1);
  return made.id;
}

/**
 * Decide the bot's answer for a round. `level` (-1 to 0.95, see botDifficulty) sets how often it
 * answers, how niche its picks are and how fast it is, so it gets tougher as you rank up and
 * with every win in your current streak. At a 7+ win streak the bot hits 100% of rounds with
 * Rare+ answers only; at a 10+ win streak it hits 100% of rounds with Epic+ answers only.
 */
export function planBotPick(
  questionId: string,
  startedAt: number,
  endsAt: number,
  showdown: boolean,
  level = 0.1,
  showdownChance?: number,
  winStreak = 0,
  forceAnswer = false,
): RankedRoundPick | null {
  const style = botStyle(level);
  const guaranteed = forceAnswer || botGuaranteedHitForStreak(winStreak);
  const hitChance = guaranteed ? 1 : (showdown ? (showdownChance ?? style.showdownChance) : style.answerChance);
  if (!guaranteed && Math.random() >= hitChance) return null;
  const question = rankedQuestion(questionId);
  if (!question) return null;
  const entries = parseEntries(question);
  if (!entries.length) return null;
  const allTiers = [...new Set(entries.map((e) => e.tier))];
  const allowed = botAllowedTiersForStreak(winStreak);
  const filtered = allowed ? allTiers.filter((t) => allowed.includes(t)) : allTiers;
  const tiers = filtered.length ? filtered : allTiers;
  const total = tiers.reduce((sum, t) => sum + style.weights[t], 0);
  let roll = Math.random() * total;
  let tier = tiers[0];
  for (const t of tiers) {
    roll -= style.weights[t];
    if (roll < 0) { tier = t; break; }
  }
  const options = entries.filter((e) => e.tier === tier);
  const pick = options[Math.floor(Math.random() * options.length)];
  const earliest = startedAt + style.minDelayMs;
  const window = Math.max(0, endsAt - 1200 - earliest) * style.spread;
  const answeredAt = Math.min(endsAt - 200, Math.round(earliest + Math.pow(Math.random(), style.skew) * window));
  return { answer: pick.name, tier: pick.tier, answeredAt };
}

async function createBotMatch(tx: Tx, humanId: string): Promise<MatchRow> {
  await lockAccounts(tx, [humanId]);
  const [existing] = await tx
    .select({ id: rankedMatches.id })
    .from(rankedMatches)
    .where(and(eq(rankedMatches.status, "active"), or(eq(rankedMatches.player1Id, humanId), eq(rankedMatches.player2Id, humanId))))
    .limit(1);
  if (existing) throw new RequestProblem(409, "You're already in an active match.");
  const botId = await ensureBotAccount(tx);
  const human = await buildPlayerCard(tx, humanId, RANKED_STARTING_LIVES);
  const botLevel = botDifficulty(human.rankPoints, human.winStreak, human.wins);
  const botShowdownChance = botShowdownChanceFor(human.rankPoints, human.winStreak, human.wins) ?? undefined;
  const [name, characterId] = BOT_CREWMATES[Math.floor(Math.random() * BOT_CREWMATES.length)];
  const bot: RankedPlayerCard = {
    accountId: botId,
    username: `Bot · ${name}`,
    title: "Marine Training Bot",
    bounty: 0,
    rankPoints: human.rankPoints,
    rankTier: human.rankTier,
    rankName: human.rankName,
    winStreak: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    characterId: isCharacterId(characterId) ? characterId : DEFAULT_CHARACTER,
    lives: RANKED_STARTING_LIVES,
  };

  const now = Date.now();
  const roundStartAt = now + RANKED_INTRO_MS;
  const roundEndAt = roundStartAt + RANKED_SECONDS * 1000;
  const questions = pickMatchQuestions();
  const state: RankedMatchState = {
    mode: "bot",
    botLevel,
    ...(botShowdownChance !== undefined ? { botShowdownChance } : {}),
    p1: human,
    p2: bot,
    questionIds: questions.map((q) => q.id),
    roundIndex: 0,
    roundStartAt,
    roundEndAt,
    rounds: {
      0: {
        questionId: questions[0].id,
        startedAt: roundStartAt,
        endsAt: roundEndAt,
        p1EndsAt: roundEndAt,
        p2EndsAt: roundEndAt,
        p1BonusSeconds: 0,
        p2BonusSeconds: 0,
        p1: null,
        p2: null,
        p1Attempts: 0,
        p2Attempts: 0,
        botPick: planBotPick(questions[0].id, roundStartAt, roundEndAt, false, botLevel, botShowdownChance, human.winStreak),
      },
    },
  };

  await tx.update(rankedProfiles).set({ queuedAt: null, updatedAt: new Date(now) }).where(eq(rankedProfiles.accountId, humanId));
  await tx
    .update(rankedChallenges)
    .set({ status: "cancelled" })
    .where(and(eq(rankedChallenges.status, "pending"), or(eq(rankedChallenges.fromAccountId, humanId), eq(rankedChallenges.toAccountId, humanId))));
  const [created] = await tx.insert(rankedMatches).values({ player1Id: humanId, player2Id: botId, status: "active", state }).returning();
  return created;
}

const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

function pickMatchQuestions(): Question[] {
  // Every Ranked question has 5+ answers with one in every rarity, so draw from the whole pool
  // (500+ prompts) for maximum variety.
  const pool = [...RANKED_QUESTIONS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, RANKED_MAX_ROUNDS);
}

/** Overtime needs more questions than the regulation set: pick an unused one. */
function extraQuestionId(used: string[]): string {
  const seen = new Set(used);
  const pool = RANKED_QUESTIONS.filter((q) => !seen.has(q.id));
  const list = pool.length ? pool : RANKED_QUESTIONS;
  return list[Math.floor(Math.random() * list.length)].id;
}

async function lockAccounts(tx: Tx, ids: string[]) {
  const unique = [...new Set(ids)].sort();
  if (unique.length) {
    await tx.select({ id: accounts.id }).from(accounts)
      .where(inArray(accounts.id, unique)).orderBy(asc(accounts.id)).for("update");
  }
}

async function ensureRankedProfile(tx: Tx, accountId: string) {
  const created = await tx.insert(rankedProfiles).values({ accountId }).onConflictDoNothing().returning({ id: rankedProfiles.accountId });
  // Every captain starts in Bronze, and Bronze comes with a free chest (existing captains get theirs
  // when they open their achievements or finish a battle).
  if (created.length) await grantRankChests(tx, accountId, 0);
}

async function buildPlayerCard(tx: Tx, accountId: string, lives = RANKED_STARTING_LIVES): Promise<RankedPlayerCard> {
  await ensureRankedProfile(tx, accountId);
  const [row] = await tx
    .select({
      accountId: accounts.id,
      username: accounts.username,
      equippedCharacter: accounts.equippedCharacter,
      points: rankedProfiles.points,
      wins: rankedProfiles.wins,
      losses: rankedProfiles.losses,
      draws: rankedProfiles.draws,
      winStreak: rankedProfiles.winStreak,
      bounty: rankedProfiles.bounty,
      advCompleted: adventureProgress.completed,
    })
    .from(accounts)
    .innerJoin(rankedProfiles, eq(rankedProfiles.accountId, accounts.id))
    .leftJoin(adventureProgress, eq(adventureProgress.accountId, accounts.id))
    .where(eq(accounts.id, accountId))
    .limit(1);

  if (!row) throw new RequestProblem(404, "Captain account not found.");
  const tier = rankTierFor(row.points);
  const [cosmetics, hintMap] = await Promise.all([
    cosmeticsForAccount(row.accountId),
    hintTokensForAccounts([row.accountId]),
  ]);
  const hintTokens = hintMap.get(row.accountId) ?? 0;
  return {
    accountId: row.accountId,
    username: row.username,
    title: bountyTitle(row.bounty ?? 0),
    bounty: row.bounty ?? 0,
    rankPoints: row.points,
    rankTier: tier.id,
    rankName: tier.name,
    winStreak: row.winStreak,
    wins: row.wins,
    losses: row.losses,
    draws: row.draws,
    characterId: isCharacterId(row.equippedCharacter) ? row.equippedCharacter : DEFAULT_CHARACTER,
    lives,
    cosmetics,
    equipped: cosmetics,
    hintTokens,
  };
}

async function createMatch(tx: Tx, p1Id: string, p2Id: string, mode: "ranked" | "friendly" = "ranked"): Promise<MatchRow> {
  await lockAccounts(tx, [p1Id, p2Id]);
  // Ensure neither captain already entered an active match.
  const [existing] = await tx
    .select({ id: rankedMatches.id })
    .from(rankedMatches)
    .where(
      and(
        eq(rankedMatches.status, "active"),
        or(
          eq(rankedMatches.player1Id, p1Id),
          eq(rankedMatches.player2Id, p1Id),
          eq(rankedMatches.player1Id, p2Id),
          eq(rankedMatches.player2Id, p2Id),
        ),
      ),
    )
    .limit(1);
  if (existing) throw new RequestProblem(409, "One of the captains is already in an active match.");

  const p1Card = await buildPlayerCard(tx, p1Id, RANKED_STARTING_LIVES);
  const p2Card = await buildPlayerCard(tx, p2Id, RANKED_STARTING_LIVES);

  const now = Date.now();
  const roundStartAt = now + RANKED_INTRO_MS;
  const roundEndAt = roundStartAt + RANKED_SECONDS * 1000;
  const questions = pickMatchQuestions();

  const state: RankedMatchState = {
    mode,
    p1: p1Card,
    p2: p2Card,
    questionIds: questions.map((q) => q.id),
    roundIndex: 0,
    roundStartAt,
    roundEndAt,
    rounds: {
      0: {
        questionId: questions[0].id,
        startedAt: roundStartAt,
        endsAt: roundEndAt,
        p1EndsAt: roundEndAt,
        p2EndsAt: roundEndAt,
        p1BonusSeconds: 0,
        p2BonusSeconds: 0,
        p1: null,
        p2: null,
        p1Attempts: 0,
        p2Attempts: 0,
      },
    },
  };

  await tx
    .update(rankedProfiles)
    .set({ queuedAt: null, updatedAt: new Date(now) })
    .where(inArray(rankedProfiles.accountId, [p1Id, p2Id]));

  await tx
    .update(rankedChallenges)
    .set({ status: "cancelled" })
    .where(
      and(
        eq(rankedChallenges.status, "pending"),
        or(
          inArray(rankedChallenges.fromAccountId, [p1Id, p2Id]),
          inArray(rankedChallenges.toAccountId, [p1Id, p2Id]),
        ),
      ),
    );

  const [created] = await tx
    .insert(rankedMatches)
    .values({
      player1Id: p1Id,
      player2Id: p2Id,
      status: "active",
      state,
    })
    .returning();

  return created;
}

async function finalizeMatch(
  tx: Tx,
  match: MatchRow,
  outcome: "p1" | "p2" | "draw",
  reason: "knockout" | "rounds" | "forfeit",
): Promise<MatchRow> {
  if (match.status !== "active") return match;
  // Every caller holds the match row lock until this transaction commits. The
  // supplied state includes any just-resolved final round, so re-reading or
  // writing the match before settlement would only add network round trips.
  await lockAccounts(tx, [match.player1Id, match.player2Id]);
  const fresh = match;

  const p1Outcome = outcome === "draw" ? "draw" : outcome === "p1" ? "win" : "loss";
  const p2Outcome = outcome === "draw" ? "draw" : outcome === "p2" ? "win" : "loss";
  // Once the season is over the leaderboard is frozen: a battle that was still running at the
  // deadline finishes like a friendly one (no RP, record, bounty, berries or achievements).
  const friendly = fresh.state.mode === "friendly" || rankedSeasonOver();
  const vsBot = fresh.state.mode === "bot";

  const profileIds = vsBot ? [fresh.player1Id] : [fresh.player1Id, fresh.player2Id];
  const createdProfiles = await tx.insert(rankedProfiles).values(profileIds.map(accountId => ({ accountId })))
    .onConflictDoNothing().returning({ id: rankedProfiles.accountId });
  for (const created of createdProfiles) await grantRankChests(tx, created.id, 0);
  const profiles = await tx.select().from(rankedProfiles).where(inArray(rankedProfiles.accountId, profileIds));
  const rp1 = profiles.find(profile => profile.accountId === fresh.player1Id)!;
  const rp2Row = profiles.find(profile => profile.accountId === fresh.player2Id);
  // The bot has no ranked profile; it mirrors the human's RP for the match.
  const rp2 = rp2Row ?? { ...rp1, accountId: fresh.player2Id, winStreak: 0, bestStreak: 0 };
  const noRankChange = (points: number, streak: number): PlayerDeltaBreakdown => {
    const tier = rankTierFor(points);
    return {
      oldPoints: points,
      newPoints: points,
      delta: 0,
      baseDelta: 0,
      streakBonus: 0,
      oldStreak: streak,
      newStreak: streak,
      oldTier: tier.id,
      newTier: tier.id,
    };
  };

  // Beating the captain who is #1 on the leaderboard right now (same order as the ladder, and
  // they need at least one win, like the Most Wanted poster) doubles the winner's RP.
  let topRankedId: string | null = null;
  if (!friendly && !vsBot && outcome !== "draw") {
    const [top] = await tx
      .select({ accountId: accounts.id, wins: rankedProfiles.wins })
      .from(rankedProfiles)
      .innerJoin(accounts, eq(accounts.id, rankedProfiles.accountId))
      .where(ladderEligible())
      .orderBy(desc(rankedProfiles.points), desc(rankedProfiles.wins), accounts.username)
      .limit(1);
    if (top && top.wins > 0) topRankedId = top.accountId;
  }

  const p1Delta: PlayerDeltaBreakdown = friendly
    ? noRankChange(rp1.points, rp1.winStreak)
    : vsBot
      ? computeBotDelta(rp1.points, rp1.winStreak, p1Outcome)
      : computeSingleDelta(rp1.points, rp2.points, rp1.winStreak, p1Outcome, topRankedId === fresh.player2Id);
  const p2Delta: PlayerDeltaBreakdown = friendly || vsBot
    ? noRankChange(rp2.points, rp2.winStreak)
    : computeSingleDelta(rp2.points, rp1.points, rp2.winStreak, p2Outcome, topRankedId === fresh.player1Id);

  const nowDate = new Date();
  let p1Rewards: string[] = [];
  let p2Rewards: string[] = [];
  let p1XpEarned = 0;
  let p2XpEarned = 0;
  if (!friendly) {
    await ensureBattlePassTables(tx);
    // Ranked and bot battles both count: record, win streak, berries, bounty and achievements.
    // The bot account itself has no ranked profile and never earns anything.
    const sides = [
      { id: fresh.player1Id, rp: rp1, opp: rp2, outcome: p1Outcome, delta: p1Delta, lives: fresh.state.p1.lives, comeback: fresh.state.comeback?.p1 },
      ...(vsBot ? [] : [{ id: fresh.player2Id, rp: rp2, opp: rp1, outcome: p2Outcome, delta: p2Delta, lives: fresh.state.p2.lives, comeback: fresh.state.comeback?.p2 }]),
    ];
    const winGoals = RANKED_BERRY_ACHIEVEMENTS.filter((a) => a.goal === "wins");
    const streakGoals = RANKED_BERRY_ACHIEVEMENTS.filter((a) => a.goal === "streak");
    const rewards: string[][] = [];
    const xpGains: number[] = [];
    const isBotMatch = fresh.state.mode === "bot" || fresh.player2Id.startsWith("~");
    const forfeitedEarly = reason === "forfeit" && Object.keys(fresh.state.rounds ?? {}).length <= 1;
    for (const side of sides) {
      const won = side.outcome === "win";
      if (won && side.delta.delta > 0) {
        // Boosts multiply the complete positive win (including the #1 bounty), and never losses.
        const [boost] = await tx.select({ until: captainProgression.doubleRpUntil }).from(captainProgression)
          .where(eq(captainProgression.accountId, side.id)).for("update");
        if (boost?.until && boost.until.getTime() > nowDate.getTime()) {
          const bonus = side.delta.delta;
          side.delta.rpBoostBonus = bonus;
          side.delta.delta += bonus;
          side.delta.newPoints += bonus;
          side.delta.newTier = rankTierFor(side.delta.newPoints).id;
        }
      } else if (side.outcome === "loss" && side.rp.winStreak > 0) {
        const [shield] = await tx
          .select({ streakProtectors: captainProgression.streakProtectors })
          .from(captainProgression)
          .where(eq(captainProgression.accountId, side.id))
          .for("update");
        if (shield && shield.streakProtectors > 0) {
          await tx
            .update(captainProgression)
            .set({
              streakProtectors: sql`${captainProgression.streakProtectors} - 1`,
              updatedAt: nowDate,
            })
            .where(eq(captainProgression.accountId, side.id));
          side.delta.newStreak = side.rp.winStreak;
          side.delta.streakProtected = true;
        }
      }
      // Bounty: 10,000 a win (50,000 / 100,000 against a captain 1 / 2+ ranks higher), +5,000 for
      // keeping all your lives. It only ever goes up.
      const flawless = reason !== "forfeit" && side.lives >= RANKED_STARTING_LIVES;
      const gain = won ? rankedBountyGain(side.rp.points, side.opp.points, flawless) : 0;
      side.delta.bountyGain = gain;
      await tx
        .update(rankedProfiles)
        .set({
          points: side.delta.newPoints,
          wins: side.rp.wins + (won ? 1 : 0),
          losses: side.rp.losses + (side.outcome === "loss" ? 1 : 0),
          draws: side.rp.draws + (side.outcome === "draw" ? 1 : 0),
          winStreak: side.delta.newStreak,
          bestStreak: Math.max(side.rp.bestStreak, side.delta.newStreak),
          bounty: sql`${rankedProfiles.bounty} + ${gain}`,
          updatedAt: nowDate,
        })
        .where(eq(rankedProfiles.accountId, side.id));
      // Reaching a rank drops that rank's chest (and any lower one still missing) into the unopened chests.
      const earned = await grantRankChests(tx, side.id, side.delta.newPoints);
      if (side.delta.newPoints >= 10_000) {
        // Season 2 does not exist yet. Preserve the award for its eventual redemption.
        await tx.execute(sql`
          INSERT INTO battle_pass_entitlements (account_id, season, source)
          VALUES (${side.id}, ${RANKED_SEASON.number + 1}, 'immortal_rank')
          ON CONFLICT DO NOTHING
        `);
      }
      if (won) {
        await creditCoins(tx, side.id, { source: "ranked", ref: fresh.id, amount: COINS_PER_RANKED_WIN });
        // Insert all qualifying achievements together, still inside the match transaction.
        const earnedIds = [
          ...streakGoals.filter(goal => side.delta.newStreak >= goal.target).map(goal => goal.id),
          ...winGoals.filter(goal => side.rp.wins + 1 >= goal.target).map(goal => goal.id),
          ...(rankIndexFor(side.opp.points) > rankIndexFor(side.rp.points) ? ["ranked-giant-slayer"] : []),
          ...(side.comeback ? ["ranked-comeback"] : []),
        ];
        if (UPDATE_LIVE && earnedIds.length) {
          await tx.insert(achievementUnlocks).values(earnedIds.map(achievementId => ({ accountId: side.id, achievementId }))).onConflictDoNothing();
        }
      }
      // Every berry achievement earned during this battle shows up on the results screen.
      const allEarned = [...earned, ...await rankedBerryUnlocksSince(tx, side.id, fresh.createdAt)];
      rewards.push(allEarned);

      const xpAwards: XpAward[] = [];
      if (!forfeitedEarly) {
        xpAwards.push({ source: "ranked_play", ref: fresh.id, amount: XP_RANKED_PLAYED });
      }
      if (won && !forfeitedEarly) {
        xpAwards.push({ source: "ranked_win", ref: fresh.id, amount: isBotMatch ? XP_RANKED_WIN_BOT : XP_RANKED_WIN_PVP });
      }
      for (const badgeId of allEarned) {
        xpAwards.push({ source: "ranked_badge", ref: `match:${badgeId}`, amount: XP_ACHIEVEMENT_STANDARD });
      }
      xpGains.push(await creditXp(tx, side.id, xpAwards, true));
    }
    p1Rewards = rewards[0] ?? [];
    p2Rewards = rewards[1] ?? [];
    p1XpEarned = xpGains[0] ?? 0;
    p2XpEarned = xpGains[1] ?? 0;
  }

  const nextState: RankedMatchState = {
    ...fresh.state,
    p1: {
      ...fresh.state.p1,
      rankPoints: p1Delta.newPoints,
      rankTier: p1Delta.newTier,
      rankName: rankTierFor(p1Delta.newPoints).name,
      winStreak: p1Delta.newStreak,
    },
    p2: {
      ...fresh.state.p2,
      rankPoints: p2Delta.newPoints,
      rankTier: p2Delta.newTier,
      rankName: rankTierFor(p2Delta.newPoints).name,
      winStreak: p2Delta.newStreak,
    },
    result: {
      outcome,
      reason,
      p1: p1Delta,
      p2: p2Delta,
      rewards: { p1: p1Rewards, p2: p2Rewards },
      xpEarned: { p1: p1XpEarned, p2: p2XpEarned },
    },
  };

  const winnerId = outcome === "p1" ? fresh.player1Id : outcome === "p2" ? fresh.player2Id : null;
  const [saved] = await tx
    .update(rankedMatches)
    .set({
      status: "finished",
      winnerId,
      isDraw: outcome === "draw" ? 1 : 0,
      state: nextState,
      updatedAt: nowDate,
    })
    .where(eq(rankedMatches.id, fresh.id))
    .returning();

  cachedBattleLeaderboard = null;
  return saved;
}

async function advanceMatch(tx: Tx, match: MatchRow): Promise<MatchRow> {
  if (match.status !== "active") return match;

  let current = match;
  const now = Date.now();
  const state: RankedMatchState = structuredClone(current.state);

  // Safety timeout if a match sits stale far beyond all rounds
  if (now - current.updatedAt.getTime() > MATCH_STALE_ABORT_MS && now > state.roundEndAt + MATCH_STALE_ABORT_MS) {
    const expiredRound = state.rounds[state.roundIndex];
    if (expiredRound && state.mode !== "friendly") {
      const missed = [!expiredRound.p1 ? current.player1Id : null, state.mode !== "bot" && !expiredRound.p2 ? current.player2Id : null].filter((id): id is string => Boolean(id)).sort();
      for (const id of missed) await recordRankedAnswer(tx, id, false);
    }
    const p1L = state.p1.lives;
    const p2L = state.p2.lives;
    const outcome = p1L > p2L ? "p1" : p2L > p1L ? "p2" : "draw";
    return finalizeMatch(tx, current, outcome, "rounds");
  }

  let changed = false;
  while (state.roundIndex < RANKED_ROUND_CAP) {
    const r = state.rounds[state.roundIndex];
    if (!r) break;
    if (state.mode === "bot" && r.botPick && !r.p2 && now >= r.botPick.answeredAt) {
      r.p2 = r.botPick;
      changed = true;
    }
    const p1Done = Boolean(r.p1) || now >= (r.p1EndsAt ?? r.endsAt);
    const p2Done = Boolean(r.p2) || now >= (r.p2EndsAt ?? r.endsAt);
    if (!p1Done || !p2Done) break;

    // Resolve this round. A life is only lost for not answering; in a
    // Showdown, when both answered, the less niche pull also loses a life.
    // Showdown initiative: with the same rarity, whoever answered first wins
    // and the slower player loses the life. (Regular rounds ignore speed.)
    const p1Answered = Boolean(r.p1);
    const p2Answered = Boolean(r.p2);
    let p1Hit = !p1Answered;
    let p2Hit = !p2Answered;
    let decidedBy: RankedRoundState["decidedBy"] = null;
    if (r.showdown && r.p1 && r.p2) {
      const p1Pts = RANKED_TIER_BONUS_SECONDS[r.p1.tier];
      const p2Pts = RANKED_TIER_BONUS_SECONDS[r.p2.tier];
      if (p1Pts !== p2Pts) {
        decidedBy = "tier";
        if (p1Pts < p2Pts) p1Hit = true;
        else p2Hit = true;
      } else if (r.p1.answeredAt !== r.p2.answeredAt) {
        // Both rounds open at the same instant, so the earlier answer is the faster one.
        decidedBy = "speed";
        if (r.p1.answeredAt > r.p2.answeredAt) p1Hit = true;
        else p2Hit = true;
      }
    }
    const loser: RankedRoundState["loser"] = p1Hit && p2Hit ? "both" : p1Hit ? "p1" : p2Hit ? "p2" : null;
    if (p1Hit) state.p1.lives = Math.max(0, state.p1.lives - 1);
    if (p2Hit) state.p2.lives = Math.max(0, state.p2.lives - 1);
    // Comeback watch: remember anyone who fell to their last life while the opponent still had 3.
    if (state.p1.lives === 1 && state.p2.lives >= RANKED_STARTING_LIVES) state.comeback = { ...state.comeback, p1: true };
    if (state.p2.lives === 1 && state.p1.lives >= RANKED_STARTING_LIVES) state.comeback = { ...state.comeback, p2: true };

    // Showdown meter: both answering fills it; a miss empties it. A decided
    // Showdown resets it, a tied one (same tier) goes to sudden death.
    const streakBefore = state.bothAnsweredStreak ?? 0;
    state.bothAnsweredStreak = r.showdown
      ? (loser ? 0 : RANKED_SHOWDOWN_STREAK)
      : p1Answered && p2Answered
        ? Math.min(RANKED_SHOWDOWN_STREAK, streakBefore + 1)
        : 0;
    r.resolvedAt = Math.min(now, r.endsAt);
    r.loser = loser;
    r.decidedBy = decidedBy;
    // Ranked (and bot) achievements: a One in a Luffillion pull, and Showdown win streaks.
    // In bot battles only the human (player 1) can earn them.
    if (state.mode !== "friendly") {
      const bot = state.mode === "bot";
      const human = (id: string) => !bot || id === current.player1Id;
      // A missed question ends the streak even when the player made no guesses.
      const missed = [!p1Answered ? current.player1Id : null, !bot && !p2Answered ? current.player2Id : null].filter((id): id is string => Boolean(id)).sort();
      for (const id of missed) await recordRankedAnswer(tx, id, false);
      if (r.p1?.tier === "luffillion") await unlockRankedBerryAchievement(tx, current.player1Id, "ranked-luffillion");
      if (!bot && r.p2?.tier === "luffillion") await unlockRankedBerryAchievement(tx, current.player2Id, "ranked-luffillion");
      if (r.showdown && loser === "both") await recordShowdownResult(tx, null, [current.player1Id, current.player2Id].filter(human));
      else if (r.showdown && loser) {
        const winnerId = loser === "p1" ? current.player2Id : current.player1Id, loserId = loser === "p1" ? current.player1Id : current.player2Id;
        await recordShowdownResult(tx, human(winnerId) ? winnerId : null, [loserId].filter(human));
      }
    }
    changed = true;

    const knockout = state.p1.lives === 0 || state.p2.lives === 0;
    // Matches only end on a knockout; the round cap is a safety stop for endless ties.
    const lastRound = state.roundIndex + 1 >= RANKED_ROUND_CAP;
    if (knockout || lastRound) {
      const outcome = state.p1.lives > state.p2.lives ? "p1" : state.p2.lives > state.p1.lives ? "p2" : "draw";
      return finalizeMatch(tx, { ...current, state }, outcome, knockout ? "knockout" : "rounds");
    }

    // Prepare the next round once both players have answered or timed out.
    const nextIdx = state.roundIndex + 1;
    // Overtime: past regulation, every round is a Showdown until someone falls.
    const nextShowdown = state.bothAnsweredStreak >= RANKED_SHOWDOWN_STREAK || nextIdx >= RANKED_MAX_ROUNDS;
    if (nextIdx >= state.questionIds.length) state.questionIds.push(extraQuestionId(state.questionIds));
    // Keep the reveal on screen long enough for attacks and finishers.
    const nextStart = now + (r.showdown || nextShowdown ? RANKED_SHOWDOWN_REVEAL_MS : RANKED_REVEAL_MS);
    const p1BonusSeconds = r.p1 ? RANKED_TIER_BONUS_SECONDS[r.p1.tier] : 0;
    const p2BonusSeconds = r.p2 ? RANKED_TIER_BONUS_SECONDS[r.p2.tier] : 0;
    const p1EndsAt = nextStart + (RANKED_SECONDS + p1BonusSeconds) * 1000;
    const p2EndsAt = nextStart + (RANKED_SECONDS + p2BonusSeconds) * 1000;
    const nextEnd = Math.max(p1EndsAt, p2EndsAt);
    state.roundIndex = nextIdx;
    state.roundStartAt = nextStart;
    state.roundEndAt = nextEnd;
    state.rounds[nextIdx] = {
      questionId: state.questionIds[nextIdx],
      startedAt: nextStart,
      endsAt: nextEnd,
      p1EndsAt,
      p2EndsAt,
      p1BonusSeconds,
      p2BonusSeconds,
      p1: null,
      p2: null,
      p1Attempts: 0,
      p2Attempts: 0,
      showdown: nextShowdown,
      ...(state.mode === "bot" ? { botPick: planBotPick(state.questionIds[nextIdx], nextStart, p2EndsAt, nextShowdown, state.botLevel, state.botShowdownChance, state.p1.winStreak, !p2Answered) } : {}),
    };
    break;
  }

  if (changed) {
    const [updated] = await tx
      .update(rankedMatches)
      .set({ state, updatedAt: new Date(now) })
      .where(eq(rankedMatches.id, current.id))
      .returning();
    if (updated) current = updated;
  }
  return current;
}

function toReveal(
  idx: number,
  r: RankedRoundState,
  youRole: "p1" | "p2",
): RankedRoundReveal {
  const q = rankedQuestion(r.questionId);
  const yourPick = youRole === "p1" ? r.p1 ?? null : r.p2 ?? null;
  const oppPick = youRole === "p1" ? r.p2 ?? null : r.p1 ?? null;
  const loser = !r.loser ? null : r.loser === "both" ? "both" : r.loser === youRole ? "you" : "opponent";
  return {
    roundNumber: idx + 1,
    prompt: q?.prompt ?? "One Piece Question",
    yourPick,
    opponentPick: oppPick,
    loser,
    showdown: Boolean(r.showdown),
    decidedBy: r.decidedBy ?? null,
    startedAt: r.startedAt,
  };
}

function serializeMatch(match: MatchRow, viewerId: string, now: number): RankedMatchView {
  const youRole: "p1" | "p2" = match.player1Id === viewerId ? "p1" : "p2";
  const state = match.state;
  const you = youRole === "p1" ? state.p1 : state.p2;
  const opponent = youRole === "p1" ? state.p2 : state.p1;

  const history: RankedRoundReveal[] = [];
  for (let i = 0; i < state.questionIds.length; i++) {
    const r = state.rounds[i];
    if (r && r.resolvedAt) history.push(toReveal(i, r, youRole));
  }

  let roundView: RankedMatchView["round"] = null;
  if (match.status === "active") {
    const r = state.rounds[state.roundIndex];
    if (r) {
      const q = rankedQuestion(r.questionId);
      const yourPick = youRole === "p1" ? r.p1 ?? null : r.p2 ?? null;
      const oppPick = youRole === "p1" ? r.p2 ?? null : r.p1 ?? null;
      const phase: "intro" | "answering" | "reveal" = now < r.startedAt ? (state.roundIndex === 0 ? "intro" : "reveal") : "answering";
      roundView = {
        roundNumber: state.roundIndex + 1,
        prompt: q?.prompt ?? "Name a One Piece answer.",
        hint: q ? questionHintWithoutAnswers(q) : "A correct answer adds time to your next question.",
        phase,
        startsAt: r.startedAt,
        endsAt: youRole === "p1" ? (r.p1EndsAt ?? r.endsAt) : (r.p2EndsAt ?? r.endsAt),
        bonusSeconds: youRole === "p1" ? (r.p1BonusSeconds ?? 0) : (r.p2BonusSeconds ?? 0),
        yourPick,
        opponentLocked: Boolean(oppPick),
        showdown: Boolean(r.showdown),
      };
    }
  }

  let resultView: RankedMatchView["result"] = null;
  if (state.result) {
    const raw = state.result;
    const outcome = raw.outcome === "draw" ? "draw" : raw.outcome === youRole ? "win" : "loss";
    resultView = {
      outcome,
      reason: raw.reason,
      you: youRole === "p1" ? raw.p1 : raw.p2,
      opponent: youRole === "p1" ? raw.p2 : raw.p1,
      rewards: (youRole === "p1" ? raw.rewards?.p1 : raw.rewards?.p2) ?? [],
      xpEarned: youRole === "p1" ? raw.xpEarned?.p1 : raw.xpEarned?.p2,
    };
  }

  return {
    id: match.id,
    status: match.status as "active" | "finished",
    mode: state.mode ?? "ranked",
    youRole,
    you,
    opponent,
    round: roundView,
    lastReveal: history.length ? history[history.length - 1] : null,
    history,
    showdownMeter: Math.min(RANKED_SHOWDOWN_STREAK, state.bothAnsweredStreak ?? 0),
    result: resultView,
  };
}

async function fetchLeaderboard(tx: Tx, viewerId: string | null): Promise<RankedLeaderboardEntry[]> {
  const rows = await tx
    .select({
      accountId: accounts.id,
      username: accounts.username,
      equippedCharacter: accounts.equippedCharacter,
      points: rankedProfiles.points,
      wins: rankedProfiles.wins,
      losses: rankedProfiles.losses,
      draws: rankedProfiles.draws,
      winStreak: rankedProfiles.winStreak,
      bounty: rankedProfiles.bounty,
      advCompleted: adventureProgress.completed,
    })
    .from(rankedProfiles)
    .innerJoin(accounts, eq(accounts.id, rankedProfiles.accountId))
    .leftJoin(adventureProgress, eq(adventureProgress.accountId, accounts.id))
    .where(ladderEligible())
    .orderBy(desc(rankedProfiles.points), desc(rankedProfiles.wins), accounts.username)
    .limit(LEADERBOARD_SIZE);

  const cosmeticsMap = await cosmeticsForAccounts(rows.map((r) => r.accountId));
  return rows.map((row, idx) => {
    const tier = rankTierFor(row.points);
    return {
      rank: idx + 1,
      accountId: row.accountId,
      username: row.username,
      title: bountyTitle(row.bounty ?? 0),
      bounty: row.bounty ?? 0,
      rankPoints: row.points,
      rankTier: tier.id,
      rankName: tier.name,
      wins: row.wins,
      losses: row.losses,
      draws: row.draws,
      winStreak: row.winStreak,
      characterId: isCharacterId(row.equippedCharacter) ? row.equippedCharacter : DEFAULT_CHARACTER,
      isYou: row.accountId === viewerId,
      cosmetics: cosmeticsMap.get(row.accountId),
    };
  });
}

export async function readRankedPublicProfile(accountId: string): Promise<RankedPublicProfile> {
  const [row] = await db
    .select({
      accountId: accounts.id,
      username: accounts.username,
      equippedCharacter: accounts.equippedCharacter,
      points: rankedProfiles.points,
      wins: rankedProfiles.wins,
      losses: rankedProfiles.losses,
      draws: rankedProfiles.draws,
      winStreak: rankedProfiles.winStreak,
      bestStreak: rankedProfiles.bestStreak,
      bounty: rankedProfiles.bounty,
      advCompleted: adventureProgress.completed,
    })
    .from(accounts)
    // Captains who never played Ranked still have a public card (Most Wanted can be anyone).
    .leftJoin(rankedProfiles, eq(rankedProfiles.accountId, accounts.id))
    .leftJoin(adventureProgress, eq(adventureProgress.accountId, accounts.id))
    .where(eq(accounts.id, accountId))
    .limit(1);

  if (!row) throw new RequestProblem(404, "Captain profile not found.");
  const points = row.points ?? 0;

  const unlockedRows = await db
    .select({ id: achievementUnlocks.achievementId, at: achievementUnlocks.unlockedAt })
    .from(achievementUnlocks)
    .where(eq(achievementUnlocks.accountId, accountId));
  const unlockedAt = new Map(unlockedRows.map((achievement) => [achievement.id, achievement.at]));
  const tier = rankTierFor(points);
  const cosmetics = await cosmeticsForAccount(row.accountId);

  return {
    accountId: row.accountId,
    username: row.username,
    title: bountyTitle(row.bounty ?? 0),
    bounty: row.bounty ?? 0,
    rankPoints: points,
    rankTier: tier.id,
    rankName: tier.name,
    wins: row.wins ?? 0,
    losses: row.losses ?? 0,
    draws: row.draws ?? 0,
    winStreak: row.winStreak ?? 0,
    bestStreak: row.bestStreak ?? 0,
    characterId: isCharacterId(row.equippedCharacter) ? row.equippedCharacter : DEFAULT_CHARACTER,
    cosmetics,
    achievements: ACHIEVEMENTS.flatMap((achievement) => {
      const unlocked = unlockedAt.get(achievement.id) ?? (achievement.legacyId ? unlockedAt.get(achievement.legacyId) : undefined);
      return unlocked
        ? [{
            id: achievement.id,
            title: achievement.title,
            description: achievement.description,
            emblem: achievement.emblem,
            unlockedAt: unlocked.toISOString(),
          }]
        : [];
    }),
  };
}

/** Only captains who've played a ranked battle (bots count) appear on the leaderboard. */
const ladderEligible = () => sql`(${rankedProfiles.wins} + ${rankedProfiles.losses} + ${rankedProfiles.draws}) > 0 AND ${accounts.usernameKey} NOT LIKE '~%'`;

/**
 * The Most Wanted captain is #1 on the ranked leaderboard (rank points, then wins), as long as
 * they've won at least one battle. They get the WANTED poster and the "Pirate King" tag.
 */
export async function readMostWanted(): Promise<RankedMostWanted | null> {
  const [top] = await db
    .select({ accountId: accounts.id, wins: rankedProfiles.wins })
    .from(rankedProfiles)
    .innerJoin(accounts, eq(accounts.id, rankedProfiles.accountId))
    .where(ladderEligible())
    .orderBy(desc(rankedProfiles.points), desc(rankedProfiles.wins), accounts.username)
    .limit(1);
  if (!top || top.wins <= 0) return null;
  const [profile, characterId] = await Promise.all([readRankedPublicProfile(top.accountId), equippedCharacterFor(top.accountId)]);
  return { ...profile, characterId, ladderPosition: 1 };
}

// ---------- End-of-day honors ----------
/** First Eastern day that can be settled (Season 1 launch). */
const HONORS_START_DAY = "2026-11-28";
let honorsCheckedOn = "";

function nextDayKey(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}
/** The instant an Eastern day ends (midnight Eastern, i.e. 04:00 or 05:00 UTC). */
function dayEndsAt(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const edt = new Date(Date.UTC(y, m - 1, d + 1, 4));
  return todayKey(edt) !== day ? edt : new Date(Date.UTC(y, m - 1, d + 1, 5));
}

/**
 * The ranked leaderboard's top 3 as it stood at `cutoff`, rebuilt from finished battles. Only
 * Season 1 battles count: everyone was reset to 0 RP at launch, so older results don't apply.
 */
async function topThreeAt(tx: Tx, cutoff: Date): Promise<string[]> {
  const seasonStart = new Date(RANKED_SEASON.startsAt);
  const result = await tx.execute(sql`
    WITH m AS (
      SELECT updated_at, player1_id AS acc, (state->'result'->'p1'->>'newPoints')::int AS pts, winner_id
        FROM ${rankedMatches}
       WHERE status = 'finished' AND updated_at >= ${seasonStart} AND updated_at < ${cutoff} AND COALESCE(state->>'mode', 'ranked') <> 'friendly'
      UNION ALL
      SELECT updated_at, player2_id, (state->'result'->'p2'->>'newPoints')::int, winner_id
        FROM ${rankedMatches}
       WHERE status = 'finished' AND updated_at >= ${seasonStart} AND updated_at < ${cutoff} AND COALESCE(state->>'mode', 'ranked') = 'ranked'
    ), last AS (
      SELECT DISTINCT ON (acc) acc, pts FROM m WHERE pts IS NOT NULL ORDER BY acc, updated_at DESC
    ), w AS (
      SELECT acc, count(*) FILTER (WHERE winner_id = acc)::int AS wins FROM m GROUP BY acc
    )
    SELECT last.acc AS acc
      FROM last JOIN w ON w.acc = last.acc JOIN ${accounts} a ON a.id = last.acc
     WHERE a.username_key NOT LIKE '~%' AND w.wins > 0
     ORDER BY last.pts DESC, w.wins DESC, a.username
     LIMIT 3`);
  return (result.rows as { acc: string }[]).map((row) => row.acc);
}

/**
 * Settles every finished Eastern day since launch exactly once: #1 earns "Most Wanted at Dawn"
 * and the top 3 earn "Podium Finish" (one-time berry achievements). Runs lazily whenever ranked
 * achievements or the lobby load, so no scheduled job is needed.
 */
let honorsInFlight: Promise<void> | null = null;

export async function settleRankedDailyHonors(): Promise<void> {
  if (!UPDATE_LIVE) return;
  const today = todayKey();
  if (honorsCheckedOn === today) return;
  if (honorsInFlight) return honorsInFlight;
  honorsInFlight = (async () => {
    try {
      const days: string[] = [];
      for (let day = HONORS_START_DAY; day < today; day = nextDayKey(day)) days.push(day);
      if (days.length) {
        const settled = new Set((await db.select({ day: rankedDailyHonors.dayKey }).from(rankedDailyHonors)
          .where(inArray(rankedDailyHonors.dayKey, days))).map((row) => row.day));
        for (const day of days) {
          if (settled.has(day)) continue;
          await db.transaction(async (tx) => {
            const winners = await topThreeAt(tx, dayEndsAt(day));
            const fresh = await tx.insert(rankedDailyHonors).values({ dayKey: day, winners }).onConflictDoNothing()
              .returning({ day: rankedDailyHonors.dayKey });
            if (!fresh.length) return; // another request settled it first
            if (winners[0]) await unlockRankedBerryAchievement(tx, winners[0], "ranked-day-most-wanted");
            for (const id of winners) await unlockRankedBerryAchievement(tx, id, "ranked-day-top3");
          });
        }
      }
      honorsCheckedOn = today;
    } finally {
      honorsInFlight = null;
    }
  })();
  return honorsInFlight;
}

let lastChallengeSweepAt = 0;
let cachedBusyIds: { ids: Set<string>; expiresAt: number } | null = null;

async function buildLobbyData(
  tx: Tx,
  accountId: string | null,
  searchQuery: string,
  activeMatchRow: MatchRow | null,
): Promise<Omit<RankedLobbyResponse, "captain" | "feedback">> {
  const nowDate = new Date();
  const cutoff = new Date(nowDate.getTime() - ONLINE_MS);

  // Expire stale pending challenges at most once every 15s per worker
  if (nowDate.getTime() - lastChallengeSweepAt >= 15_000) {
    lastChallengeSweepAt = nowDate.getTime();
    await tx
      .update(rankedChallenges)
      .set({ status: "expired" })
      .where(and(eq(rankedChallenges.status, "pending"), sql`${rankedChallenges.expiresAt} < ${nowDate}`));
  }

  // Active match IDs for status flags (cached briefly on root pool to avoid repeated scans)
  const isRootDb = tx === (db as unknown as Tx);
  let busyIds: Set<string>;
  if (isRootDb && cachedBusyIds && nowDate.getTime() < cachedBusyIds.expiresAt) {
    busyIds = cachedBusyIds.ids;
  } else {
    const activeMatches = await tx
      .select({ p1: rankedMatches.player1Id, p2: rankedMatches.player2Id })
      .from(rankedMatches)
      .where(eq(rankedMatches.status, "active"));
    busyIds = new Set<string>();
    for (const m of activeMatches) {
      busyIds.add(m.p1);
      busyIds.add(m.p2);
    }
    if (isRootDb) cachedBusyIds = { ids: busyIds, expiresAt: nowDate.getTime() + 5_000 };
  }

  const summaryColumns = {
    accountId: accounts.id,
    username: accounts.username,
    equippedCharacter: accounts.equippedCharacter,
    points: rankedProfiles.points,
    winStreak: rankedProfiles.winStreak,
    queuedAt: rankedProfiles.queuedAt,
    lastSeenAt: rankedProfiles.lastSeenAt,
    bounty: rankedProfiles.bounty,
    advCompleted: adventureProgress.completed,
  };
  type SummaryRow = {
    accountId: string;
    username: string;
    equippedCharacter: string;
    points: number | null;
    winStreak: number | null;
    queuedAt: Date | null;
    lastSeenAt?: Date | null;
    bounty: number | null;
    advCompleted: number | null;
  };

  const toOnlineSummary = (row: SummaryRow): OnlinePlayerSummary => {
    const points = row.points ?? 0;
    const tier = rankTierFor(points);
    return {
      accountId: row.accountId,
      username: row.username,
      title: bountyTitle(row.bounty ?? 0),
      bounty: row.bounty ?? 0,
      rankPoints: points,
      rankTier: tier.id,
      rankName: tier.name,
      winStreak: row.winStreak ?? 0,
      characterId: isCharacterId(row.equippedCharacter) ? row.equippedCharacter : DEFAULT_CHARACTER,
      inMatch: busyIds.has(row.accountId),
      inQueue: Boolean(row.queuedAt && row.queuedAt > cutoff),
    };
  };

  // Friends only: nobody else is listed. Other captains appear only via an exact username search.
  let friendIds = new Set<string>();
  let friends: FriendSummary[] = [];
  let searchResult: FriendSummary | null = null;
  const toFriend = (row: SummaryRow): FriendSummary => ({
    ...toOnlineSummary(row),
    online: Boolean(row.lastSeenAt && row.lastSeenAt > cutoff),
    isFriend: friendIds.has(row.accountId),
  });
  if (accountId) {
    const friendRows = await tx
      .select(summaryColumns)
      .from(rankedFriends)
      .innerJoin(accounts, eq(accounts.id, rankedFriends.friendId))
      .leftJoin(rankedProfiles, eq(rankedProfiles.accountId, accounts.id))
        .leftJoin(adventureProgress, eq(adventureProgress.accountId, accounts.id))
      .where(eq(rankedFriends.accountId, accountId))
      .orderBy(accounts.usernameKey)
      .limit(100);
    friendIds = new Set(friendRows.map((r) => r.accountId));
    friends = friendRows.map(toFriend).sort((x, y) => Number(y.online) - Number(x.online));

    const key = searchQuery.trim().toLowerCase();
    if (key && key.length <= 24) {
      const [hit] = await tx
        .select(summaryColumns)
        .from(accounts)
        .leftJoin(rankedProfiles, eq(rankedProfiles.accountId, accounts.id))
            .leftJoin(adventureProgress, eq(adventureProgress.accountId, accounts.id))
        .where(and(eq(accounts.usernameKey, key), ne(accounts.id, accountId), ne(accounts.usernameKey, BOT_USERNAME_KEY)))
        .limit(1);
      if (hit) searchResult = toFriend(hit);
    }
  }

  let profile: RankedPlayerCard | null = null;
  let inQueue = false;
  let friendlyInvites: RankedFriendlyInviteView[] = [];
  let recentMatches: RankedMatchView[] = [];

  if (accountId) {
    await ensureRankedProfile(tx, accountId);
    const [selfRow] = await tx
      .select({
        accountId: accounts.id,
        username: accounts.username,
        equippedCharacter: accounts.equippedCharacter,
        points: rankedProfiles.points,
        wins: rankedProfiles.wins,
        losses: rankedProfiles.losses,
        draws: rankedProfiles.draws,
        winStreak: rankedProfiles.winStreak,
        bounty: rankedProfiles.bounty,
        queuedAt: rankedProfiles.queuedAt,
      })
      .from(accounts)
      .innerJoin(rankedProfiles, eq(rankedProfiles.accountId, accounts.id))
      .where(eq(accounts.id, accountId))
      .limit(1);
    if (selfRow) {
      const tier = rankTierFor(selfRow.points);
      profile = {
        accountId: selfRow.accountId,
        username: selfRow.username,
        title: bountyTitle(selfRow.bounty ?? 0),
        bounty: selfRow.bounty ?? 0,
        rankPoints: selfRow.points,
        rankTier: tier.id,
        rankName: tier.name,
        winStreak: selfRow.winStreak,
        wins: selfRow.wins,
        losses: selfRow.losses,
        draws: selfRow.draws,
        characterId: isCharacterId(selfRow.equippedCharacter) ? selfRow.equippedCharacter : DEFAULT_CHARACTER,
        lives: RANKED_STARTING_LIVES,
      };
      inQueue = Boolean(selfRow.queuedAt && selfRow.queuedAt > cutoff);
    }

    const chRows = await tx
      .select()
      .from(rankedChallenges)
      .where(
        and(
          eq(rankedChallenges.status, "pending"),
          or(eq(rankedChallenges.fromAccountId, accountId), eq(rankedChallenges.toAccountId, accountId)),
        ),
      )
      .orderBy(desc(rankedChallenges.createdAt))
      .limit(10);

    const peerIds = [...new Set(chRows.map((c) => (c.fromAccountId === accountId ? c.toAccountId : c.fromAccountId)))];
    const peerMap = new Map<string, OnlinePlayerSummary>();
    if (peerIds.length) {
      const peerRows = await tx
        .select({
          accountId: accounts.id,
          username: accounts.username,
          equippedCharacter: accounts.equippedCharacter,
          points: rankedProfiles.points,
          winStreak: rankedProfiles.winStreak,
          queuedAt: rankedProfiles.queuedAt,
          bounty: rankedProfiles.bounty,
          advCompleted: adventureProgress.completed,
        })
        .from(accounts)
        .innerJoin(rankedProfiles, eq(rankedProfiles.accountId, accounts.id))
            .leftJoin(adventureProgress, eq(adventureProgress.accountId, accounts.id))
        .where(inArray(accounts.id, peerIds));
      for (const r of peerRows) peerMap.set(r.accountId, toOnlineSummary(r));
    }

    friendlyInvites = chRows
      .map((c) => {
        const peerId = c.fromAccountId === accountId ? c.toAccountId : c.fromAccountId;
        const opponent = peerMap.get(peerId);
        if (!opponent) return null;
        return {
          id: c.id,
          direction: c.fromAccountId === accountId ? ("outgoing" as const) : ("incoming" as const),
          opponent,
          expiresAt: c.expiresAt.getTime(),
        };
      })
      .filter((c): c is RankedFriendlyInviteView => Boolean(c));

    const recentRows = await tx
      .select()
      .from(rankedMatches)
      .where(
        and(
          eq(rankedMatches.status, "finished"),
          or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId)),
          gte(rankedMatches.updatedAt, new Date(RANKED_SEASON.startsAt)), // Season 1 only (records reset at launch)
        ),
      )
      .orderBy(desc(rankedMatches.updatedAt))
      .limit(5);
    recentMatches = recentRows.map((m) => serializeMatch(m, accountId, nowDate.getTime()));
  }

  const freshNow = Date.now();
  const activeMatch = activeMatchRow && accountId ? serializeMatch(activeMatchRow, accountId, freshNow) : null;
  const cosmeticTargetIds = [
    ...(profile ? [profile.accountId] : []),
    ...friends.map((f) => f.accountId),
    ...(searchResult ? [searchResult.accountId] : []),
    ...friendlyInvites.map((inv) => inv.opponent.accountId),
    ...(activeMatch ? [activeMatch.you.accountId, activeMatch.opponent.accountId] : []),
  ];
  // Independent reads use separate connections at the root pool. A transaction
  // still serializes them on its own connection and retains its snapshot.
  const [onlineCount, leaderboard, lobbyCosmetics] = await Promise.all([
    onlineCaptains(tx),
    isRootDb && cachedBattleLeaderboard && Date.now() < cachedBattleLeaderboard.expiresAt
      ? getCachedBattleLeaderboard(accountId)
      : (async () => {
          const rows = await fetchLeaderboard(tx, accountId);
          if (isRootDb) cachedBattleLeaderboard = {
            rows: rows.map((r) => ({ ...r, isYou: false })),
            expiresAt: Date.now() + 15_000,
          };
          return rows;
        })(),
    cosmeticsForAccounts(cosmeticTargetIds),
  ]);
  if (profile) {
    profile.cosmetics = lobbyCosmetics.get(profile.accountId);
    profile.equipped = profile.cosmetics;
  }
  friends = friends.map((f) => ({ ...f, cosmetics: lobbyCosmetics.get(f.accountId) }));
  if (searchResult) searchResult = { ...searchResult, cosmetics: lobbyCosmetics.get(searchResult.accountId) };
  friendlyInvites = friendlyInvites.map((inv) => ({
    ...inv,
    opponent: { ...inv.opponent, cosmetics: lobbyCosmetics.get(inv.opponent.accountId) },
  }));
  if (activeMatch) {
    const youCosmetics = lobbyCosmetics.get(activeMatch.you.accountId) ?? activeMatch.you.cosmetics;
    const oppCosmetics = lobbyCosmetics.get(activeMatch.opponent.accountId) ?? activeMatch.opponent.cosmetics;
    const hintMap = await hintTokensForAccounts([activeMatch.you.accountId, activeMatch.opponent.accountId]);
    activeMatch.you = {
      ...activeMatch.you,
      cosmetics: youCosmetics,
      equipped: youCosmetics ?? activeMatch.you.equipped,
      hintTokens: hintMap.get(activeMatch.you.accountId) ?? activeMatch.you.hintTokens ?? 0,
    };
    activeMatch.opponent = {
      ...activeMatch.opponent,
      cosmetics: oppCosmetics,
      equipped: oppCosmetics ?? activeMatch.opponent.equipped,
      hintTokens: hintMap.get(activeMatch.opponent.accountId) ?? activeMatch.opponent.hintTokens ?? 0,
    };
  }

  return {
    profile,
    inQueue,
    onlineCount,
    friends,
    searchResult,
    friendlyInvites,
    activeMatch,
    recentMatches,
    leaderboard,
    serverNow: freshNow,
  };
}

async function getCachedBattleLeaderboard(viewerId: string | null): Promise<RankedLeaderboardEntry[]> {
  const now = Date.now();
  if (!cachedBattleLeaderboard || now >= cachedBattleLeaderboard.expiresAt) {
    const rows = await fetchLeaderboard(db as unknown as Tx, null);
    cachedBattleLeaderboard = { rows, expiresAt: now + 15_000 };
  }
  return cachedBattleLeaderboard.rows.map((entry) => ({
    ...entry,
    isYou: entry.accountId === viewerId,
  }));
}

function maybeTouchBattlePresence(accountId: string): void {
  const now = Date.now();
  const prev = lastSeenTouchAt.get(accountId) ?? 0;
  if (now - prev < 20_000) return;
  lastSeenTouchAt.set(accountId, now);
  if (lastSeenTouchAt.size > 2000) lastSeenTouchAt.clear();
  const nowDate = new Date(now);
  void (async () => {
    await db.update(rankedProfiles).set({ lastSeenAt: nowDate }).where(eq(rankedProfiles.accountId, accountId));
    await touchPresence(db as unknown as Tx, `a:${accountId}`);
  })().catch(() => {});
}

/**
 * Deadlock-free queue pairing:
 * 1. Reads candidate peers outside any transaction (1 fast query when waiting alone).
 * 2. When a candidate exists, locks `accounts` in sorted UUID order FIRST before touching
 *    `ranked_profiles`, preventing lock-order inversion when two captains pair simultaneously.
 * 3. If our peer's concurrent poll already paired us while waiting on `lockAccounts`, returns
 *    that newly created match instead of throwing 409 Conflict.
 */
async function pairQueuedCaptain(accountId: string): Promise<MatchRow | null> {
  if (rankedSeasonOver()) return null;
  const cutoff = new Date(Date.now() - ONLINE_MS);
  const [self] = await db
    .select({ points: rankedProfiles.points, queuedAt: rankedProfiles.queuedAt })
    .from(rankedProfiles)
    .where(eq(rankedProfiles.accountId, accountId))
    .limit(1);
  if (!self?.queuedAt || self.queuedAt <= cutoff) return null;

  const selfPoints = self.points ?? 0;
  const selfTier = matchmakingRankIndex(selfPoints);
  const lowTier = RANK_TIERS[selfTier === matchmakingRankIndex(Infinity) ? rankIndexFor(1000) : Math.max(0, selfTier - RANKED_MAX_TIER_GAP)];
  const highTierIndex = selfTier === rankIndexFor(1000) ? matchmakingRankIndex(Infinity) : Math.min(matchmakingRankIndex(Infinity), selfTier + RANKED_MAX_TIER_GAP);
  const highTier = RANK_TIERS[highTierIndex];

  const candidates = await db
    .select({
      accountId: rankedProfiles.accountId,
      points: rankedProfiles.points,
      queuedAt: rankedProfiles.queuedAt,
    })
    .from(rankedProfiles)
    .where(
      and(
        ne(rankedProfiles.accountId, accountId),
        isNotNull(rankedProfiles.queuedAt),
        gt(rankedProfiles.queuedAt, cutoff),
        gt(rankedProfiles.lastSeenAt, cutoff),
        gte(rankedProfiles.points, lowTier.min),
        highTierIndex === matchmakingRankIndex(Infinity) ? undefined : lt(rankedProfiles.points, highTier.nextMin!),
      ),
    )
    .orderBy(sql`abs(${rankedProfiles.points} - ${selfPoints})`)
    .limit(20);

  if (!candidates.length) return null;

  const eligible = candidates.filter((c) => canMatchRanks(c.points, selfPoints));
  eligible.sort((a, b) => {
    const ta = Math.abs(matchmakingRankIndex(a.points) - selfTier);
    const tb = Math.abs(matchmakingRankIndex(b.points) - selfTier);
    if (ta !== tb) return ta - tb;
    const da = Math.abs(a.points - selfPoints);
    const dbDiff = Math.abs(b.points - selfPoints);
    if (da !== dbDiff) return da - dbDiff;
    return (a.queuedAt?.getTime() ?? 0) - (b.queuedAt?.getTime() ?? 0);
  });

  for (const peer of eligible) {
    const attempt = await db.transaction(async (tx): Promise<{ kind: "paired"; match: MatchRow } | { kind: "next" } | { kind: "stopped" }> => {
      await lockAccounts(tx, [peer.accountId, accountId]);
      const pairCutoff = new Date(Date.now() - ONLINE_MS);

      // If our opponent's concurrent poll just created our match, return it immediately!
      const [alreadyMine] = await tx
        .select()
        .from(rankedMatches)
        .where(
          and(
            eq(rankedMatches.status, "active"),
            or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId)),
          ),
        )
        .orderBy(desc(rankedMatches.createdAt))
        .limit(1);
      if (alreadyMine) return { kind: "paired", match: alreadyMine };

      // A cancellation may have committed while this poll was waiting for the
      // account locks. Re-check and lock both queue rows before pairing.
      const [selfProfile] = await tx.select({ queuedAt: rankedProfiles.queuedAt, lastSeenAt: rankedProfiles.lastSeenAt })
        .from(rankedProfiles).where(eq(rankedProfiles.accountId, accountId)).for("update").limit(1);
      if (!selfProfile?.queuedAt || selfProfile.queuedAt <= pairCutoff || selfProfile.lastSeenAt <= pairCutoff) {
        return { kind: "stopped" };
      }
      const [peerProfile] = await tx
        .select({ queuedAt: rankedProfiles.queuedAt, lastSeenAt: rankedProfiles.lastSeenAt })
        .from(rankedProfiles)
        .where(eq(rankedProfiles.accountId, peer.accountId))
        .for("update").limit(1);
      if (!peerProfile?.queuedAt || peerProfile.queuedAt <= pairCutoff || peerProfile.lastSeenAt <= pairCutoff) {
        return { kind: "next" };
      }

      const [peerBusy] = await tx
        .select({ id: rankedMatches.id })
        .from(rankedMatches)
        .where(
          and(
            eq(rankedMatches.status, "active"),
            or(eq(rankedMatches.player1Id, peer.accountId), eq(rankedMatches.player2Id, peer.accountId)),
          ),
        )
        .limit(1);
      if (peerBusy) return { kind: "next" };

      const match = await createMatch(tx, peer.accountId, accountId, "ranked");
      return { kind: "paired", match };
    });

    if (attempt.kind === "paired") return attempt.match;
    if (attempt.kind === "stopped") return null;
  }

  return null;
}

function matchNeedsAdvance(match: MatchRow, now: number): boolean {
  if (match.status !== "active") return false;
  const state = match.state;
  if (now - match.updatedAt.getTime() > MATCH_STALE_ABORT_MS && now > state.roundEndAt + MATCH_STALE_ABORT_MS) {
    return true;
  }
  const r = state.rounds[state.roundIndex];
  if (!r) return false;
  if (state.mode === "bot" && r.botPick && !r.p2 && now >= r.botPick.answeredAt) {
    return true;
  }
  const p1Done = Boolean(r.p1) || now >= (r.p1EndsAt ?? r.endsAt);
  const p2Done = Boolean(r.p2) || now >= (r.p2EndsAt ?? r.endsAt);
  return p1Done && p2Done;
}

function fastQueuePayload(inQueue: boolean): Omit<RankedLobbyResponse, "captain"> {
  return {
    profile: null, inQueue, onlineCount: 0, friends: [], searchResult: null,
    friendlyInvites: [], activeMatch: null, recentMatches: [], leaderboard: [],
    serverNow: Date.now(), partial: true,
  };
}

function fastBattlePayload(
  match: MatchRow,
  accountId: string,
  feedback?: RankedLobbyResponse["feedback"],
): Omit<RankedLobbyResponse, "captain"> {
  const freshNow = Date.now();
  return {
    profile: null,
    inQueue: false,
    onlineCount: 0,
    friends: [],
    searchResult: null,
    friendlyInvites: [],
    activeMatch: serializeMatch(match, accountId, freshNow),
    recentMatches: [],
    leaderboard: [],
    serverNow: freshNow,
    partial: true,
    ...(feedback ? { feedback } : {}),
  };
}

export async function readRankedLobby(
  accountId: string | null,
  searchQuery = "",
  matchId?: string | null,
  queuePoll = false,
): Promise<Omit<RankedLobbyResponse, "captain" | "feedback">> {
  await ensureBattlePassTables();
  // Fast lock-free path while polling an active battle every 800ms: only open a FOR UPDATE
  // transaction when a round deadline or bot pick actually needs advancing.
  if (accountId && isUuid(matchId) && !searchQuery.trim()) {
    const [found] = await db
      .select()
      .from(rankedMatches)
      .where(
        and(
          eq(rankedMatches.id, matchId),
          or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId)),
        ),
      )
      .limit(1);

    if (found && (found.status === "active" || found.status === "finished")) {
      maybeTouchBattlePresence(accountId);
      let current = found;
      if (found.status === "active" && matchNeedsAdvance(found, Date.now())) {
        current = await db.transaction(async (tx) => {
          const [locked] = await tx
            .select()
            .from(rankedMatches)
            .where(eq(rankedMatches.id, matchId))
            .for("update")
            .limit(1);
          if (!locked || locked.status !== "active") return locked ?? found;
          return advanceMatch(tx, locked);
        });
      }
      // The results screen only needs this match. Refresh the full lobby when it is closed.
      // A match cancelled while we waited for its lock still falls through to the lobby.
      if (current.status === "active" || current.status === "finished") {
        if (current.status === "finished") cachedBattleLeaderboard = null;
        return fastBattlePayload(current, accountId);
      }
    }
  }

  // Fast deadlock-free path while polling in matchmaking queue every 1.2s.
  if (accountId && queuePoll && !searchQuery.trim() && !matchId) {
    maybeTouchBattlePresence(accountId);
    const [live] = await db
      .select()
      .from(rankedMatches)
      .where(
        and(
          eq(rankedMatches.status, "active"),
          or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId)),
        ),
      )
      .orderBy(desc(rankedMatches.createdAt))
      .limit(1);
    if (live) {
      let current = live;
      if (matchNeedsAdvance(live, Date.now())) {
        current = await db.transaction(async (tx) => {
          const [locked] = await tx.select().from(rankedMatches).where(eq(rankedMatches.id, live.id)).for("update").limit(1);
          return locked && locked.status === "active" ? advanceMatch(tx, locked) : (locked ?? live);
        });
      }
      if (current.status === "active") {
        return fastBattlePayload(current, accountId);
      }
    }

    const [self] = await db
      .select({ queuedAt: rankedProfiles.queuedAt })
      .from(rankedProfiles)
      .where(eq(rankedProfiles.accountId, accountId))
      .limit(1);
    const cutoffMs = Date.now() - ONLINE_MS;
    if (self?.queuedAt && rankedSeasonOver()) {
      await db.update(rankedProfiles).set({ queuedAt: null }).where(eq(rankedProfiles.accountId, accountId));
      return buildLobbyData(db as unknown as Tx, accountId, searchQuery, null);
    }
    const stillQueued = Boolean(self?.queuedAt && self.queuedAt.getTime() > cutoffMs);
    if (stillQueued) {
      const paired = await pairQueuedCaptain(accountId);
      if (paired) {
        return fastBattlePayload(paired, accountId);
      }
    }
    return {
      profile: null,
      inQueue: stillQueued,
      onlineCount: 0,
      friends: [],
      searchResult: null,
      friendlyInvites: [],
      activeMatch: null,
      recentMatches: [],
      leaderboard: [],
      serverNow: Date.now(),
      partial: true,
    };
  }

  let activeMatch: MatchRow | null = null;
  if (accountId) {
    await ensureRankedProfile(db as unknown as Tx, accountId);
    const nowDate = new Date();
    lastSeenTouchAt.set(accountId, nowDate.getTime());
    await Promise.all([
      db.update(rankedProfiles).set({ lastSeenAt: nowDate }).where(eq(rankedProfiles.accountId, accountId)),
      touchPresence(db as unknown as Tx, `a:${accountId}`),
    ]);

    if (isUuid(matchId)) {
      const [found] = await db
        .select()
        .from(rankedMatches)
        .where(
          and(
            eq(rankedMatches.id, matchId),
            or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId)),
          ),
        )
        .limit(1);
      if (found) {
        activeMatch = found.status === "active" && matchNeedsAdvance(found, Date.now())
          ? await db.transaction(async (tx) => {
              const [locked] = await tx.select().from(rankedMatches).where(eq(rankedMatches.id, found.id)).for("update").limit(1);
              return locked && locked.status === "active" ? advanceMatch(tx, locked) : (locked ?? found);
            })
          : found;
      }
    }

    if (!activeMatch) {
      const [live] = await db
        .select()
        .from(rankedMatches)
        .where(
          and(
            eq(rankedMatches.status, "active"),
            or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId)),
          ),
        )
        .orderBy(desc(rankedMatches.createdAt))
        .limit(1);
      if (live) {
        activeMatch = matchNeedsAdvance(live, Date.now())
          ? await db.transaction(async (tx) => {
              const [locked] = await tx.select().from(rankedMatches).where(eq(rankedMatches.id, live.id)).for("update").limit(1);
              return locked && locked.status === "active" ? advanceMatch(tx, locked) : (locked ?? live);
            })
          : live;
      }
    }

    // If still queued and no active match yet, try deadlock-free pairing too!
    if (!activeMatch || activeMatch.status !== "active") {
      const [self] = await db
        .select({ queuedAt: rankedProfiles.queuedAt })
        .from(rankedProfiles)
        .where(eq(rankedProfiles.accountId, accountId))
        .limit(1);
      if (self?.queuedAt && rankedSeasonOver()) {
        await db.update(rankedProfiles).set({ queuedAt: null }).where(eq(rankedProfiles.accountId, accountId));
      } else if (self?.queuedAt && self.queuedAt.getTime() > Date.now() - ONLINE_MS) {
        const paired = await pairQueuedCaptain(accountId);
        if (paired) activeMatch = paired;
      }
    }
  }

  return buildLobbyData(db as unknown as Tx, accountId, searchQuery, activeMatch);
}

/**
 * The match row is already locked by the caller. Save the answer, its streak,
 * and any exact-threshold unlock in one round trip and the same transaction.
 * This keeps resets, duplicate submissions and rewards authoritative while
 * avoiding a separate network wait for every guess.
 */
async function saveRankedGuess(
  tx: Tx, match: MatchRow, state: RankedMatchState, accountId: string, correct: boolean, now: Date,
): Promise<MatchRow> {
  if (!UPDATE_LIVE || state.mode === "friendly") {
    const [saved] = await tx.update(rankedMatches).set({ state, updatedAt: now })
      .where(eq(rankedMatches.id, match.id)).returning();
    return saved ?? match;
  }
  const milestones = RANKED_BERRY_ACHIEVEMENTS.filter(def => def.goal === "answer-streak");
  const goals = milestones.length
    ? sql`VALUES ${sql.join(milestones.map(def => sql`(${def.id}::text, ${def.target}::integer)`), sql`, `)}`
    : sql`SELECT NULL::text, NULL::integer WHERE false`;
  const result = await tx.execute<{ state: RankedMatchState; updated_at: string | Date }>(sql`
    WITH saved AS (
      UPDATE ranked_matches SET state = ${JSON.stringify(state)}::jsonb, updated_at = ${now.toISOString()}::timestamptz
      WHERE id = ${match.id} RETURNING state, updated_at
    ), streak AS (
      INSERT INTO ranked_answer_streaks (account_id, current_streak)
      SELECT ${accountId}::uuid, ${correct ? 1 : 0} FROM saved
      ON CONFLICT (account_id) DO UPDATE
      SET current_streak = ${correct ? sql`ranked_answer_streaks.current_streak + 1` : sql`0`}
      RETURNING current_streak
    ), awards AS (
      INSERT INTO achievement_unlocks (account_id, achievement_id)
      SELECT ${accountId}::uuid, goals.id
      FROM streak JOIN (${goals}) AS goals(id, target) ON goals.target = streak.current_streak
      WHERE ${correct}
      ON CONFLICT DO NOTHING
      RETURNING achievement_id
    )
    SELECT saved.state, saved.updated_at, (SELECT count(*) FROM awards) AS award_count FROM saved
  `);
  const row = result.rows[0];
  return row ? { ...match, state: row.state, updatedAt: new Date(row.updated_at) } : match;
}

export interface RankedActionTimings {
  setupMs?: number;
  lockMs?: number;
  saveMs?: number;
  resolveMs?: number;
}

export async function rankedAction(
  accountId: string,
  body: Record<string, unknown>,
  timings?: RankedActionTimings,
): Promise<Omit<RankedLobbyResponse, "captain">> {
  const setupStart = performance.now();
  await ensureBattlePassTables();
  if (timings) timings.setupMs = performance.now() - setupStart;
  const action = typeof body.action === "string" ? body.action : "";
  const searchQuery = typeof body.q === "string" ? body.q : "";

  // Ultra-fast dedicated path for live answer submissions: lock ONLY ranked_matches by PK,
  // validate & save the guess, and release the lock immediately without running 12 lobby queries.
  if (action === "guess") {
    const matchId = body.matchId;
    if (!isUuid(matchId)) throw new RequestProblem(400, "Invalid match.");
    const guess = typeof body.guess === "string" ? body.guess.trim().slice(0, 80) : "";
    if (!guess) throw new RequestProblem(400, "Type an answer.");

    maybeTouchBattlePresence(accountId);

    const lockStart = performance.now();
    const outcome = await db.transaction(async (tx): Promise<{ match: MatchRow; feedback?: RankedLobbyResponse["feedback"]; wrongQuestion?: Question }> => {
      const [rawMatch] = await tx
        .select()
        .from(rankedMatches)
        .where(
          and(
            eq(rankedMatches.id, matchId),
            or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId)),
          ),
        )
        .for("update")
        .limit(1);
      if (timings) timings.lockMs = performance.now() - lockStart;
      if (!rawMatch) throw new RequestProblem(404, "Match not found.");
      // Check and timestamp answers after acquiring the match lock.
      const nowDate = new Date();
      const now = nowDate.getTime();

      let match = await advanceMatch(tx, rawMatch);
      if (match.status !== "active") {
        return { match };
      }

      const role: "p1" | "p2" = match.player1Id === accountId ? "p1" : "p2";
      const state: RankedMatchState = structuredClone(match.state);
      const r = state.rounds[state.roundIndex];
      if (!r || now + 250 < r.startedAt) {
        throw new RequestProblem(409, "Wait for the round timer to start.");
      }
      const personalEndsAt = role === "p1" ? (r.p1EndsAt ?? r.endsAt) : (r.p2EndsAt ?? r.endsAt);
      if (now >= personalEndsAt) {
        match = await advanceMatch(tx, match);
        return { match };
      }

      const alreadyPicked = role === "p1" ? r.p1 : r.p2;
      if (alreadyPicked) {
        return { match };
      }

      const question = rankedQuestion(r.questionId);
      if (!question) throw new RequestProblem(500, "Question missing.");

      if (role === "p1") r.p1Attempts++;
      else r.p2Attempts++;

      const hit = checkGuess(question, guess);
      if (!hit) {
        const saveStart = performance.now();
        const saved = await saveRankedGuess(tx, match, state, accountId, false, nowDate);
        if (timings) timings.saveMs = performance.now() - saveStart;
        // Spell-check is only presentation: release the match lock before
        // calculating it so the opponent's answer is not held up by it.
        return { match: saved, wrongQuestion: question };
      }

      const pick: RankedRoundPick = {
        answer: hit.name,
        tier: hit.tier,
        answeredAt: Math.max(now, r.startedAt),
      };
      if (role === "p1") r.p1 = pick;
      else r.p2 = pick;

      const saveStart = performance.now();
      const saved = await saveRankedGuess(tx, match, state, accountId, true, nowDate);
      if (timings) timings.saveMs = performance.now() - saveStart;
      const resolveStart = performance.now();
      const finalMatch = await advanceMatch(tx, saved);
      if (timings) timings.resolveMs = performance.now() - resolveStart;
      return {
        match: finalMatch,
        feedback: { kind: "correct", pick },
      };
    });

    // Even the decisive answer can respond with the finished match immediately.
    // The lobby refreshes when the captain leaves the results screen.
    if (outcome.match.status !== "active") cachedBattleLeaderboard = null;
    const feedback = outcome.wrongQuestion
      ? { kind: "wrong" as const, suggestion: suggestGuess(outcome.wrongQuestion, guess) }
      : outcome.feedback;
    return fastBattlePayload(outcome.match, accountId, feedback);
  }

  if (action === "forfeit") {
    const matchId = body.matchId;
    if (!isUuid(matchId)) throw new RequestProblem(400, "Invalid match.");
    const match = await db.transaction(async tx => {
      const [raw] = await tx.select().from(rankedMatches)
        .where(and(eq(rankedMatches.id, matchId), or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId))))
        .for("update").limit(1);
      if (!raw) throw new RequestProblem(404, "Match not found.");
      const settled = await advanceMatch(tx, raw);
      if (settled.status !== "active") return settled;
      return finalizeMatch(tx, settled, settled.player1Id === accountId ? "p2" : "p1", "forfeit");
    });
    return fastBattlePayload(match, accountId);
  }

  if (action === "queue") {
    await ensureRankedProfile(db as unknown as Tx, accountId);
    const [live] = await db
      .select()
      .from(rankedMatches)
      .where(
        and(
          eq(rankedMatches.status, "active"),
          or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId)),
        ),
      )
      .orderBy(desc(rankedMatches.createdAt))
      .limit(1);
    if (live) {
      const advanced = matchNeedsAdvance(live, Date.now())
        ? await db.transaction(async (tx) => {
            const [locked] = await tx.select().from(rankedMatches).where(eq(rankedMatches.id, live.id)).for("update").limit(1);
            return locked && locked.status === "active" ? advanceMatch(tx, locked) : (locked ?? live);
          })
        : live;
      if (advanced.status === "active") {
        return fastBattlePayload(advanced, accountId);
      }
    }
    if (rankedSeasonOver()) throw new RequestProblem(409, RANKED_SEASON_OVER_MESSAGE);
    const nowDate = new Date();
    lastSeenTouchAt.set(accountId, nowDate.getTime());
    await db
      .update(rankedProfiles)
      .set({ queuedAt: nowDate, lastSeenAt: nowDate, updatedAt: nowDate })
      .where(eq(rankedProfiles.accountId, accountId));
    // Queue entry is committed. Confirm it immediately; the queue poll starts
    // right away and performs matchmaking without holding up this response.
    return fastQueuePayload(true);
  }

  return db.transaction(async (tx) => {
    await ensureRankedProfile(tx, accountId);
    const nowDate = new Date();
    const now = nowDate.getTime();
    await tx.update(rankedProfiles).set({ lastSeenAt: nowDate }).where(eq(rankedProfiles.accountId, accountId));

    // Helper: check if viewer already has an active match (after advancing expired rounds)
    const getLiveMatch = async (): Promise<MatchRow | null> => {
      const [live] = await tx
        .select()
        .from(rankedMatches)
        .where(
          and(
            eq(rankedMatches.status, "active"),
            or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId)),
          ),
        )
        .for("update")
        .limit(1);
      if (!live) return null;
      const advanced = await advanceMatch(tx, live);
      return advanced.status === "active" ? advanced : null;
    };

    if (action === "playBot") {
      const current = await getLiveMatch();
      if (current) return fastBattlePayload(current, accountId);
      if (rankedSeasonOver()) throw new RequestProblem(409, RANKED_SEASON_OVER_MESSAGE);
      // A direct API call must follow the same queue wait as the lobby UI.
      await lockAccounts(tx, [accountId]);
      const [profile] = await tx.select({ queuedAt: rankedProfiles.queuedAt })
        .from(rankedProfiles).where(eq(rankedProfiles.accountId, accountId)).limit(1);
      if (!botOfferAvailable(profile?.queuedAt?.getTime() ?? null, now) || !profile?.queuedAt || profile.queuedAt.getTime() <= now - ONLINE_MS) {
        throw new RequestProblem(409, "Join matchmaking and wait 20 seconds before playing a bot.");
      }
      const match = await createBotMatch(tx, accountId);
      return fastBattlePayload(match, accountId);
    }

    if (action === "unqueue") {
      await tx
        .update(rankedProfiles)
        .set({ queuedAt: null, updatedAt: nowDate })
        .where(eq(rankedProfiles.accountId, accountId));
      const current = await getLiveMatch();
      return current ? fastBattlePayload(current, accountId) : fastQueuePayload(false);
    }

    if (action === "addFriend") {
      let targetId = isUuid(body.targetId) ? body.targetId : null;
      if (!targetId && typeof body.targetUsername === "string" && body.targetUsername.trim()) {
        const [target] = await tx
          .select({ id: accounts.id })
          .from(accounts)
          .where(eq(accounts.usernameKey, body.targetUsername.trim().toLowerCase()))
          .limit(1);
        if (!target || body.targetUsername.trim().toLowerCase() === BOT_USERNAME_KEY) throw new RequestProblem(404, "No captain with that username was found.");
        targetId = target.id;
      }
      if (!targetId) throw new RequestProblem(400, "Search for a captain's exact username to add them.");
      if (targetId === accountId) throw new RequestProblem(400, "You can't add yourself as a friend.");
      const [exists] = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, targetId)).limit(1);
      if (!exists) throw new RequestProblem(404, "No captain with that username was found.");
      const [{ count }] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(rankedFriends)
        .where(eq(rankedFriends.accountId, accountId));
      if (count >= 100) throw new RequestProblem(409, "Your friends list is full (100 captains).");
      await tx.insert(rankedFriends).values({ accountId, friendId: targetId }).onConflictDoNothing();
      return { ...(await buildLobbyData(tx, accountId, searchQuery, await getLiveMatch())) };
    }

    if (action === "removeFriend") {
      if (!isUuid(body.targetId)) throw new RequestProblem(400, "Choose a friend to remove.");
      await tx
        .delete(rankedFriends)
        .where(and(eq(rankedFriends.accountId, accountId), eq(rankedFriends.friendId, body.targetId)));
      return { ...(await buildLobbyData(tx, accountId, searchQuery, await getLiveMatch())) };
    }

    if (action === "friendlyInvite") {
      const current = await getLiveMatch();
      if (current) throw new RequestProblem(409, "Finish your current battle before sending a friendly invite.");

      let targetId = isUuid(body.targetId) ? body.targetId : null;
      if (!targetId && typeof body.targetUsername === "string" && body.targetUsername.trim()) {
        const key = body.targetUsername.trim().toLowerCase();
        const [target] = await tx
          .select({ id: accounts.id })
          .from(accounts)
          .where(eq(accounts.usernameKey, key))
          .limit(1);
        if (!target) throw new RequestProblem(404, "No captain with that username was found.");
        targetId = target.id;
      }
      if (!targetId) throw new RequestProblem(400, "Choose an online captain to invite.");
      if (targetId === accountId) throw new RequestProblem(400, "You cannot invite yourself.");
      const [friendship] = await tx
        .select({ id: rankedFriends.friendId })
        .from(rankedFriends)
        .where(and(eq(rankedFriends.accountId, accountId), eq(rankedFriends.friendId, targetId)))
        .limit(1);
      if (!friendship) throw new RequestProblem(403, "Add this captain as a friend before challenging them.");

      await ensureRankedProfile(tx, targetId);
      const [targetStatus] = await tx
        .select({ lastSeenAt: rankedProfiles.lastSeenAt })
        .from(rankedProfiles)
        .where(eq(rankedProfiles.accountId, targetId))
        .limit(1);
      if (!targetStatus || targetStatus.lastSeenAt.getTime() < now - ONLINE_MS) {
        throw new RequestProblem(409, "That captain is not currently online.");
      }
      const [targetBusy] = await tx
        .select({ id: rankedMatches.id })
        .from(rankedMatches)
        .where(
          and(
            eq(rankedMatches.status, "active"),
            or(eq(rankedMatches.player1Id, targetId), eq(rankedMatches.player2Id, targetId)),
          ),
        )
        .limit(1);
      if (targetBusy) throw new RequestProblem(409, "That captain is already in a battle.");

      // Replace any duplicate pending invite from this sender to this target.
      await tx
        .update(rankedChallenges)
        .set({ status: "cancelled" })
        .where(
          and(
            eq(rankedChallenges.fromAccountId, accountId),
            eq(rankedChallenges.toAccountId, targetId),
            eq(rankedChallenges.status, "pending"),
          ),
        );

      await tx.insert(rankedChallenges).values({
        fromAccountId: accountId,
        toAccountId: targetId,
        status: "pending",
        expiresAt: new Date(now + CHALLENGE_TTL_MS),
      });

      return { ...(await buildLobbyData(tx, accountId, searchQuery, null)) };
    }

    if (action === "acceptInvite") {
      const challengeId = body.challengeId;
      if (!isUuid(challengeId)) throw new RequestProblem(400, "Invalid invite.");
      const [ch] = await tx
        .select()
        .from(rankedChallenges)
        .where(and(eq(rankedChallenges.id, challengeId), eq(rankedChallenges.toAccountId, accountId)))
        .for("update")
        .limit(1);
      if (!ch || ch.status !== "pending" || ch.expiresAt.getTime() < now) {
        throw new RequestProblem(409, "That invite has expired.");
      }
      const match = await createMatch(tx, ch.fromAccountId, ch.toAccountId, "friendly");
      await tx
        .update(rankedChallenges)
        .set({ status: "accepted", matchId: match.id })
        .where(eq(rankedChallenges.id, ch.id));
      return { ...(await buildLobbyData(tx, accountId, searchQuery, match)) };
    }

    if (action === "declineInvite") {
      const challengeId = body.challengeId;
      if (!isUuid(challengeId)) throw new RequestProblem(400, "Invalid invite.");
      await tx
        .update(rankedChallenges)
        .set({ status: "declined" })
        .where(and(eq(rankedChallenges.id, challengeId), eq(rankedChallenges.toAccountId, accountId), eq(rankedChallenges.status, "pending")));
      return { ...(await buildLobbyData(tx, accountId, searchQuery, null)) };
    }

    if (action === "cancelInvite") {
      const challengeId = body.challengeId;
      if (!isUuid(challengeId)) throw new RequestProblem(400, "Invalid invite.");
      await tx
        .update(rankedChallenges)
        .set({ status: "cancelled" })
        .where(and(eq(rankedChallenges.id, challengeId), eq(rankedChallenges.fromAccountId, accountId), eq(rankedChallenges.status, "pending")));
      return { ...(await buildLobbyData(tx, accountId, searchQuery, null)) };
    }

    if (action === "guess") {
      const matchId = body.matchId;
      if (!isUuid(matchId)) throw new RequestProblem(400, "Invalid match.");
      const guess = typeof body.guess === "string" ? body.guess.trim().slice(0, 80) : "";
      if (!guess) throw new RequestProblem(400, "Type an answer.");

      const [rawMatch] = await tx
        .select()
        .from(rankedMatches)
        .where(
          and(
            eq(rankedMatches.id, matchId),
            or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId)),
          ),
        )
        .for("update")
        .limit(1);
      if (!rawMatch) throw new RequestProblem(404, "Match not found.");

      let match = await advanceMatch(tx, rawMatch);
      if (match.status !== "active") {
        return { ...(await buildLobbyData(tx, accountId, searchQuery, match)) };
      }

      const role: "p1" | "p2" = match.player1Id === accountId ? "p1" : "p2";
      const state: RankedMatchState = structuredClone(match.state);
      const r = state.rounds[state.roundIndex];
      if (!r || now < r.startedAt) {
        throw new RequestProblem(409, "Wait for the round timer to start.");
      }
      const personalEndsAt = role === "p1" ? (r.p1EndsAt ?? r.endsAt) : (r.p2EndsAt ?? r.endsAt);
      if (now >= personalEndsAt) {
        match = await advanceMatch(tx, match);
        return { ...(await buildLobbyData(tx, accountId, searchQuery, match)) };
      }

      const alreadyPicked = role === "p1" ? r.p1 : r.p2;
      if (alreadyPicked) {
        return { ...(await buildLobbyData(tx, accountId, searchQuery, match)) };
      }

      const question = rankedQuestion(r.questionId);
      if (!question) throw new RequestProblem(500, "Question missing.");

      if (role === "p1") r.p1Attempts++;
      else r.p2Attempts++;

      const hit = checkGuess(question, guess);
      if (state.mode !== "friendly") await recordRankedAnswer(tx, accountId, Boolean(hit));
      if (!hit) {
        const [saved] = await tx
          .update(rankedMatches)
          .set({ state, updatedAt: nowDate })
          .where(eq(rankedMatches.id, match.id))
          .returning();
        return {
          ...(await buildLobbyData(tx, accountId, searchQuery, saved ?? match)),
          feedback: { kind: "wrong", suggestion: suggestGuess(question, guess) },
        };
      }

      const pick = {
        answer: hit.name,
        tier: hit.tier,
        answeredAt: now,
      };
      if (role === "p1") r.p1 = pick;
      else r.p2 = pick;

      const [saved] = await tx
        .update(rankedMatches)
        .set({ state, updatedAt: nowDate })
        .where(eq(rankedMatches.id, match.id))
        .returning();

      // If both players have now answered, resolve the round immediately!
      const finalMatch = await advanceMatch(tx, saved ?? match);
      return {
        ...(await buildLobbyData(tx, accountId, searchQuery, finalMatch)),
        feedback: { kind: "correct", pick },
      };
    }

    throw new RequestProblem(400, "Unknown ranked action.");
  });
}
