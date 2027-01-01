import { allPicks } from "@/components/ranked/questions";
import { HEALTH, MEALS, ROUNDS, STAKES } from "@/components/ranked/roulette/data";
import { proveAnswers } from "./answer-proof";
import { bagsForMatch, ensureFruitTables, shine } from "@/lib/fruit-tree-server";
import { decksForMatch, ensureDeckTables, openPlunder } from "@/lib/davy-deck-server";
import { voteLockReason, VOTE_COUNT_MS, advanceVote, canVote, type VoteMode, isVoteMode, openVote, voteNeedsAdvance, voteView } from "./ranked-vote";
import { luffillionFinds, IMPOSSIBLE_FINDS, momentsEarned } from "./ranked-moments";
import { COLOSSEUM_WINNER_ACHIEVEMENT, COLOSSEUM_WINNER_BADGE, effectiveDeathAnimation, effectiveVictoryAnimation, CORRIDA_ACHIEVEMENT, CORRIDA_BADGE, isColosseumTournamentDay } from "./colosseum";
import { readColosseum, scoreCorrida } from "./colosseum-server";
import { pickColosseumTournamentBot } from "@/data/colosseum-gladiators";
import { assertNotRankedBanned, ensureRankedModerationTables, isRankedBanned, onRankedModerationChange } from "./ranked-moderation-server";
import { questionHintWithoutAnswers } from "@/lib/question-hint";
import { and, asc, desc, eq, gt, gte, ilike, inArray, isNotNull, lt, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { accounts, achievementUnlocks, adventureClears, adventureProgress, captainProgression, rankedChallenges, rankedDailyHonors, rankedFriends, rankedMatches, rankedProfiles } from "@/db/schema";
import { UPDATE_LIVE } from "./release";
import { EMPTY_MS } from "./arena-link";
import { ensureArenaTables } from "./arena-tables";
import { isBattleCharacterId, isCharacterId, DEFAULT_CHARACTER, type CharacterId } from "@/data/playable-characters";
import type { Tier } from "@/data/tiers";
import type { Question } from "@/data/questions";
import { RANKED_QUESTIONS, getRankedQuestion } from "./ranked-questions";
import { readTrace } from "./fair-play-rules";
import { activeAchievements } from "./achievements";
import { ACHIEVEMENT_SEASON_2, achievementSeason, SEASON_1 } from "./achievement-season";
import { LAUGH_TALE_ACHIEVEMENT, LAUGH_TALE_BADGE, LAUGH_TALE_LEVEL } from "./laugh-tale";
import { RAID_BOSS_ACHIEVEMENT, RAID_BOSS_BADGE } from "./raid-boss";
import { badgeState } from "./badges-server";
import { ensureSeasonReset, seasonOpenedAt, seasonRef } from "./season-reset-server";
import { grantRankChests } from "./treasure-server";
import { onlineCaptains, touchPresence } from "./presence-server";
import { acceptGuess, getQuestionById, parseEntries, suggestGuess, todayKey, warmQuestion } from "./daily";

/** A Ranked question by id (falls back to the main bank for matches started before the Ranked pool). */
const rankedQuestion = (id: string): Question | undefined => getRankedQuestion(id) ?? getQuestionById(id);
import { RequestProblem } from "./account-server";
import { COINS_PER_RANKED_WIN } from "./coins";
import { battleOf, questEvent, questSkin } from "./creator-quest-server";
import { questAnswers } from "./creator-quest";
import { CREATOR_FILMS } from "./celestial-fruits";
import { hasCreatorFilm, wonFruits, cosmeticsForAccount, cosmeticsForAccounts, ensureBattlePassTables, hintTokensForAccounts, invalidateCosmeticCache, type XpAward } from "./battle-pass-server";
import { DEFAULT_EQUIPPED_COSMETICS, rankedXpFactor, XP_ACHIEVEMENT_STANDARD, XP_RANKED_PLAYED, XP_RANKED_WIN_BOT, XP_RANKED_WIN_PVP } from "@/data/battle-pass";
import { ensureScheduledCharacterGrants, equippedCharacterFor } from "./crew-server";
import { activeRankedAchievements, OUTSIDE_BATTLE_GOALS, RANKED_ACHIEVEMENTS, rankedAchievementFor, rankOfChestRef, RANK_CHEST_SOURCE } from "./ranked-achievements";
import { recordRankedAnswer, recordShowdownResult, resetRankedAnswerStreaks, seasonRecordFor, foundLuffillion, raidFinds, unlockRankedBerryAchievement } from "./berries-server";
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
  publicDelta,
  rankedBountyGain,
  rankIndexFor,
  rankTierFor,
  type PlayerDeltaBreakdown,
  rankedSeasonOver,
  RANKED_SEASON,
  rankedSeasonOverMessage,
  IMMORTAL_MIN,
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

/**
 * Every Ranked transaction takes its locks in one order, so two of them can never wait for each other:
 * the match first, then the captains' accounts (sorted), then their ranked profiles.
 * If the database still has to cancel one (another part of the game can hold a captain's rows), nothing of it
 * was saved, so it simply runs again.
 */
async function inTransaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
  for (let tries = 1; ; tries++) {
    try { return await db.transaction(work); } catch (error) {
      const e = error as { code?: string; cause?: { code?: string } } | null, code = e?.cause?.code ?? e?.code;
      if (code !== "40P01" || tries >= 3) throw error;
      await new Promise((go) => setTimeout(go, 20 + Math.random() * 80 * tries));
    }
  }
}
type MatchRow = typeof rankedMatches.$inferSelect;

const ONLINE_MS = 45_000;
const CHALLENGE_TTL_MS = 60_000;
const MATCH_STALE_ABORT_MS = 3 * 60_000;
/** Minimum human visual + typing floor after round start on live HTTP answer submissions. */
export const MIN_RANKED_HUMAN_ANSWER_MS = 450;

let cachedBattleLeaderboard: { rows: RankedLeaderboardEntry[]; expiresAt: number } | null = null;
const lastSeenTouchAt = new Map<string, number>();

onRankedModerationChange(() => {
  cachedBattleLeaderboard = null;
});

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

async function isColosseumModeLive(nowMs = Date.now()): Promise<boolean> {
  if (isColosseumTournamentDay(nowMs)) return true;
  const view = await readColosseum(null, false).catch(() => null);
  return view?.status === "active";
}

async function createBotMatch(tx: Tx, humanId: string, gear: Gear, colosseumActive: boolean): Promise<MatchRow> {
  await lockAccounts(tx, [humanId]);
  const [existing] = await tx
    .select({ id: rankedMatches.id })
    .from(rankedMatches)
    .where(and(eq(rankedMatches.status, "active"), or(eq(rankedMatches.player1Id, humanId), eq(rankedMatches.player2Id, humanId))))
    .limit(1);
  if (existing) throw new RequestProblem(409, "You're already in an active match.");
  const botId = await ensureBotAccount(tx);
  const human = await buildPlayerCard(tx, humanId, gear, RANKED_STARTING_LIVES);
  const now = Date.now();

  let bot: RankedPlayerCard;
  let botLevel: number;
  let botShowdownChance: number | undefined;

  if (colosseumActive) {
    const gladiator = pickColosseumTournamentBot(human.rankPoints);
    const effectiveWins = gladiator.rankIndex === 0 && human.wins <= 0 ? 0 : Math.max(1, human.wins);
    botLevel = botDifficulty(gladiator.rankPoints, human.winStreak, effectiveWins);
    botShowdownChance = botShowdownChanceFor(gladiator.rankPoints, human.winStreak, effectiveWins) ?? undefined;
    const bossCosmetics = gladiator.victoryAnimation
      ? {
          ...DEFAULT_EQUIPPED_COSMETICS,
          captainLevel: 30,
          victory: gladiator.victoryAnimation,
        }
      : undefined;
    bot = {
      accountId: botId,
      username: gladiator.name,
      title: gladiator.title,
      bounty: gladiator.bounty,
      rankPoints: gladiator.rankPoints,
      rankTier: gladiator.rankTier,
      rankName: gladiator.rankName,
      winStreak: gladiator.rankIndex >= 4 ? gladiator.rankIndex - 2 : 0,
      wins: 0,
      losses: 0,
      draws: 0,
      characterId: isBattleCharacterId(gladiator.characterId) ? gladiator.characterId : DEFAULT_CHARACTER,
      lives: RANKED_STARTING_LIVES,
      ...(bossCosmetics ? { cosmetics: bossCosmetics, equipped: bossCosmetics } : {}),
    };
  } else {
    botLevel = botDifficulty(human.rankPoints, human.winStreak, human.wins);
    botShowdownChance = botShowdownChanceFor(human.rankPoints, human.winStreak, human.wins) ?? undefined;
    const [name, characterId] = BOT_CREWMATES[Math.floor(Math.random() * BOT_CREWMATES.length)];
    bot = {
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
  }

  const roundStartAt = now + RANKED_INTRO_MS;
  const roundEndAt = roundStartAt + RANKED_SECONDS * 1000;
  const questions = pickMatchQuestions();
  const state: RankedMatchState = {
    mode: "bot",
    vote: openVote(now, true, { p1: await lockedModes(tx, humanId), p2: [] }),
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

/** The battles a captain can't be put in yet: nobody has a crew or a fruit until they have opened their own. */
async function lockedModes(tx: Tx, id: string): Promise<VoteMode[]> {
  const [[deck], [bag]] = [await decksForMatch(tx, [id]), await bagsForMatch(tx, [id])];
  return [...(deck.borrowed ? ["davyback" as const] : []), ...(bag.borrowed ? ["roulette" as const] : [])];
}
/** The start of the ranked season on the clock. For Season 2 that is the moment everyone was reset. */
const rankedOpenedAt = () => (achievementSeason() === 2 ? seasonOpenedAt() : RANKED_SEASON.startsAt);

/** Two captains vote and share every battle, the same as against a bot. RANKED_ARENA_PVP=0 puts them back on Classic only. */
const ARENA_PVP = process.env.RANKED_ARENA_PVP !== "0";
/** How long the server waits for the second captain's word on who won. */
const ARENA_WORD_MS = 12_000;
/** Longest an arena battle may stay open, and the shortest one that can be won. */
const ARENA_MAX_MS = 20 * 60_000, ARENA_MIN_WIN_MS: Partial<Record<string, number>> = { davyback: 60_000, roulette: 40_000, showdown: 40_000 };
/** A win against a bot with no answers behind it has to have taken this long at least. */
const UNPROVEN_WIN_MS = 150_000;
/** The Tree gets no light from a battle over sooner than this. */
const SUN_MS = 30_000;
/** How long one captain's claim waits on a rival whose fight is still running, and how far back disagreements are remembered. */
const CLAIM_MS = 90_000, DISPUTE_DAYS = 14;
const provenCounts = (said: unknown) => { const p = proveAnswers(said); return { ...(p.epic ? { epic: p.epic } : {}), ...(p.gold ? { gold: p.gold } : {}), ...(p.jack ? { jack: true as const } : {}) }; };
/** Cross-check a quick knockout against our question banks and replay the
 * reported HP changes, including healing, swaps, overkill and second lives.
 * This is consistency evidence from a client, never a source of reward counts. */
function rouletteKnockout(raw: unknown, typedRight: number): boolean {
  if (!raw || typeof raw !== "object") return false;
  const { picks, healthLog, dealt, hp, round } = raw as Record<string, unknown>;
  if (!Array.isArray(picks) || picks.length > 8 || !Array.isArray(healthLog) ||
      !healthLog.length || healthLog.length > 250 || hp !== 0 ||
      typeof round !== "number" || !Number.isInteger(round) || round < 1 || round > ROUNDS) return false;
  const seen = new Set<number>();
  for (const pair of picks) {
    if (!Array.isArray(pair) || pair.length !== 2) return false;
    const [id, value] = pair;
    if (!Number.isSafeInteger(id) || !id || seen.has(id) || typeof value !== "string") return false;
    const meal = MEALS[-id - 1];
    const expected = id > 0 ? allPicks()[id - 1]?.from[0] : meal?.meal[meal.flip ? 0 : 2];
    if (expected !== value) return false;
    seen.add(id);
  }
  const right = typedRight + seen.size;
  if (!right) return false;
  let remaining = HEALTH as number, total = 0;
  const stake = STAKES[round - 1];
  for (const delta of healthLog) {
    if (!Number.isSafeInteger(delta) || !delta || Math.abs(delta) > 1400 * stake) return false;
    if (remaining === 0 && delta !== -300) return false;
    if (delta > 0) total += delta;
    remaining = Math.max(0, Math.min(HEALTH, remaining - delta));
  }
  return remaining === 0 && total === dealt && total <= right * 480 * stake;
}

function arenaDelay(state: RankedMatchState, now: number, won: boolean, draw: boolean, said: unknown, evidence?: unknown): number {
  if (!state.arena || (!won && !draw)) return 0;
  const elapsed = now - state.arena.startedAt;
  const minimum = ARENA_MIN_WIN_MS[state.gameMode ?? ""] ?? 40_000;
  if (state.mode !== "bot" || !won) return Math.max(0, minimum - elapsed);
  if (elapsed >= UNPROVEN_WIN_MS) return 0;
  const right = proveAnswers(said).right;
  if (elapsed >= 0 && state.gameMode === "roulette" && rouletteKnockout(evidence, right)) return 0;
  if (elapsed >= 0 && state.gameMode !== "roulette" && right >= 3) return 0;
  // Legacy clients have no HP log. Keep the old thresholds for incomplete evidence.
  return Math.max(0, (right ? minimum : UNPROVEN_WIN_MS) - elapsed);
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
  const picked = pool.slice(0, RANKED_MAX_ROUNDS);
  queueMicrotask(() => {
    for (const q of picked) warmQuestion(q);
  });
  return picked;
}

/** Overtime needs more questions than the regulation set: pick an unused one. */
function extraQuestionId(used: string[]): string {
  const seen = new Set(used);
  const pool = RANKED_QUESTIONS.filter((q) => !seen.has(q.id));
  const list = pool.length ? pool : RANKED_QUESTIONS;
  const q = list[Math.floor(Math.random() * list.length)];
  queueMicrotask(() => warmQuestion(q));
  return q.id;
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

/**
 * What a captain wears and carries into battle. Read before the transaction that makes the match: a transaction
 * already holds one database connection, and when it is busy, asking for another leaves everybody waiting for each other.
 */
type Gear = Map<string, { cosmetics: Awaited<ReturnType<typeof cosmeticsForAccount>>; hintTokens: number; fruits: Awaited<ReturnType<typeof wonFruits>> }>;
async function readGear(ids: string[]): Promise<Gear> {
  const [worn, hints, fruits] = await Promise.all([Promise.all(ids.map(cosmeticsForAccount)), hintTokensForAccounts(ids), Promise.all(ids.map((id) => wonFruits(id)))]);
  return new Map(ids.map((id, i) => [id, { cosmetics: worn[i], hintTokens: hints.get(id) ?? 0, fruits: fruits[i] }]));
}

async function buildPlayerCard(tx: Tx, accountId: string, gear: Gear, lives = RANKED_STARTING_LIVES): Promise<RankedPlayerCard> {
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
  const { cosmetics, hintTokens, fruits } = gear.get(row.accountId)!;
  const film = CREATOR_FILMS.some((f) => f.skin === row.equippedCharacter) && await hasCreatorFilm(row.accountId);
  const matchCosmetics = { ...cosmetics, ...(film ? { creatorFilm: true } : {}), death: effectiveDeathAnimation(cosmetics.death, row.equippedCharacter), victory: effectiveVictoryAnimation(cosmetics.victory, row.equippedCharacter) };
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
    cosmetics: matchCosmetics,
    equipped: matchCosmetics,
    hintTokens,
    ...(fruits.length ? { fruits } : {}),
  };
}

async function createMatch(tx: Tx, p1Id: string, p2Id: string, gear: Gear, mode: "ranked" | "friendly" = "ranked"): Promise<MatchRow> {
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

  const p1Card = await buildPlayerCard(tx, p1Id, gear, RANKED_STARTING_LIVES);
  const p2Card = await buildPlayerCard(tx, p2Id, gear, RANKED_STARTING_LIVES);

  const now = Date.now();
  const roundStartAt = now + RANKED_INTRO_MS;
  const roundEndAt = roundStartAt + RANKED_SECONDS * 1000;
  const questions = pickMatchQuestions();

  const state: RankedMatchState = {
    mode,
    ...(ARENA_PVP ? { vote: openVote(now, false, { p1: await lockedModes(tx, p1Id), p2: await lockedModes(tx, p2Id) }) } : {}),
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

const matchBerryAchievementIds = () => activeRankedAchievements()
  .filter((a) => !OUTSIDE_BATTLE_GOALS.includes(a.goal))
  .map((a) => a.id);

const rankChestTierMin = (tier: string) => RANK_TIERS.find((t) => t.id === tier)?.min ?? Infinity;

async function finalizeMatch(
  tx: Tx,
  match: MatchRow,
  outcome: "p1" | "p2" | "draw",
  reason: "knockout" | "rounds" | "forfeit",
): Promise<MatchRow> {
  if (match.status !== "active") return match;
  // A battle left over from last season can still be settled, but it never moves this season's ranks.
  const seasonEnded = rankedSeasonOver() || match.createdAt.getTime() < rankedOpenedAt();
  const friendly = match.state.mode === "friendly" || seasonEnded;
  const vsBot = match.state.mode === "bot";
  await lockAccounts(tx, [match.player1Id, match.player2Id]);
  const fresh = match;
  // Ranked Roulette shines on both captains' trees, brighter on the winner's. Walking out earns nothing.
  if (!friendly && fresh.state.gameMode === "roulette" && fresh.state.arena?.bags && Date.now() - fresh.state.arena.startedAt >= SUN_MS) await shine(tx, fresh.id, (["p1", "p2"] as const).flatMap((r) => {
    const id = r === "p1" ? fresh.player1Id : fresh.player2Id, won = outcome === r; if (id.startsWith("~") || (vsBot && !won) || (reason === "forfeit" && !won)) return []; return [{ id, how: vsBot ? "bot" as const : won ? "win" as const : "loss" as const }]; }));
  // Both captains brought crews of their own, so the winner takes one pirate from the other. Quitting doesn't save them.
  const crews = fresh.state.arena?.decks;
  if (!friendly && !vsBot && outcome !== "draw" && fresh.state.gameMode === "davyback" && crews && !crews.p1.borrowed && !crews.p2.borrowed)
    await openPlunder(tx, fresh.id, outcome === "p1" ? fresh.player1Id : fresh.player2Id, outcome === "p1" ? fresh.player2Id : fresh.player1Id, crews[outcome === "p1" ? "p2" : "p1"].pirates);
  const p1Outcome = outcome === "draw" ? "draw" : outcome === "p1" ? "win" : "loss";
  const p2Outcome = outcome === "draw" ? "draw" : outcome === "p2" ? "win" : "loss";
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

  const profileIds = vsBot ? [fresh.player1Id] : [fresh.player1Id, fresh.player2Id];
  const sortedProfileIds = [...new Set(profileIds)].sort();
  const nowDate = new Date();
  const nowMs = nowDate.getTime();
  const nowIso = nowDate.toISOString();

  let p1Delta: PlayerDeltaBreakdown;
  let p2Delta: PlayerDeltaBreakdown;
  let p1Rewards: string[] = [];
  let p2Rewards: string[] = [];
  let p1XpEarned = 0;
  let p2XpEarned = 0;

  if (friendly) {
    const createdProfiles = await tx.insert(rankedProfiles).values(sortedProfileIds.map((accountId) => ({ accountId })))
      .onConflictDoNothing().returning({ id: rankedProfiles.accountId });
    for (const created of createdProfiles) await grantRankChests(tx, created.id, 0);
    const profiles = await tx.select().from(rankedProfiles).where(inArray(rankedProfiles.accountId, sortedProfileIds));
    const rp1 = profiles.find((profile) => profile.accountId === fresh.player1Id)!;
    const rp2 = profiles.find((profile) => profile.accountId === fresh.player2Id) ?? { ...rp1, accountId: fresh.player2Id, winStreak: 0, bestStreak: 0 };
    p1Delta = noRankChange(rp1.points, rp1.winStreak);
    p2Delta = noRankChange(rp2.points, rp2.winStreak);
  } else {
    await ensureBattlePassTables(tx);

    // Ensure both ranked_profiles and captain_progression rows exist in 1 round trip.
    const idValuesSql = sql.join(sortedProfileIds.map((id) => sql`(${id}::uuid)`), sql`, `);
    await tx.execute(sql`
      WITH new_rp AS (
        INSERT INTO ranked_profiles (account_id)
        VALUES ${idValuesSql}
        ON CONFLICT (account_id) DO NOTHING
      )
      INSERT INTO captain_progression (account_id)
      VALUES ${idValuesSql}
      ON CONFLICT (account_id) DO NOTHING
    `);

    // Read profiles, lock progression in deterministic order, count today's XP plays,
    // read prior match berry unlocks, and look up the #1 ladder captain in 1 round trip.
    type SettlementRow = {
      account_id: string;
      points: number;
      wins: number;
      losses: number;
      draws: number;
      win_streak: number;
      best_streak: number;
      bounty: number;
      double_rp_until: Date | string | null;
      double_xp_until: Date | string | null;
      streak_protectors: number;
      daily_ranked_plays: number;
      prior_berry_unlocks: string[] | null;
      top_ranked_id: string | null;
    };
    const priorUnlocksExpr = UPDATE_LIVE
      ? sql`(
          SELECT to_jsonb(coalesce(array_agg(au.achievement_id), ARRAY[]::text[]))
          FROM achievement_unlocks au
          WHERE au.account_id = rp.account_id
            AND au.achievement_id IN (${sql.join(matchBerryAchievementIds().map((id) => sql`${id}`), sql`, `)})
            AND au.unlocked_at >= ${fresh.createdAt.toISOString()}::timestamptz
        )`
      : sql`'[]'::jsonb`;
    const topLeaderExpr = !vsBot && outcome !== "draw"
      ? sql`(
          SELECT CASE WHEN top.wins > 0 THEN top.id ELSE NULL END
          FROM (
            SELECT a.id, l.wins
            FROM ranked_profiles l
            INNER JOIN captain_accounts a ON a.id = l.account_id
            WHERE (l.wins + l.losses + l.draws) > 0 AND a.username_key NOT LIKE '~%'
            ORDER BY l.points DESC, l.wins DESC, a.username ASC
            LIMIT 1
          ) top
        )`
      : sql`NULL::uuid`;

    const settlementRes = await tx.execute<SettlementRow>(sql`
      SELECT
        rp.account_id,
        rp.points,
        rp.wins,
        rp.losses,
        rp.draws,
        rp.win_streak,
        rp.best_streak,
        rp.bounty,
        cp.double_rp_until,
        cp.double_xp_until,
        cp.streak_protectors,
        (
          SELECT count(*)::int FROM xp_ledger xl
          WHERE xl.account_id = rp.account_id
            AND xl.source = 'ranked_play'
            AND xl.amount > 0
            AND (xl.created_at AT TIME ZONE 'America/New_York')::date = (now() AT TIME ZONE 'America/New_York')::date
        ) AS daily_ranked_plays,
        ${priorUnlocksExpr} AS prior_berry_unlocks,
        ${topLeaderExpr} AS top_ranked_id
      FROM ranked_profiles rp
      INNER JOIN captain_progression cp ON cp.account_id = rp.account_id
      WHERE rp.account_id IN (${sql.join(sortedProfileIds.map((id) => sql`${id}::uuid`), sql`, `)})
      ORDER BY rp.account_id ASC
      FOR UPDATE OF cp
    `);

    const rowMap = new Map(settlementRes.rows.map((r) => [r.account_id, r]));
    const s1 = rowMap.get(fresh.player1Id)!;
    const s2 = rowMap.get(fresh.player2Id);
    const rp2Points = s2?.points ?? fresh.state.p2?.rankPoints ?? s1.points;
    const topRankedId = s1.top_ranked_id ?? null;
    // How often these two have already finished a ranked match this season, not counting this one.
    const metRes = vsBot || !s2 ? null : await tx.execute<{ met: number }>(sql`
      SELECT count(*)::int AS met FROM ranked_matches m
      WHERE m.status = 'finished' AND m.id <> ${fresh.id}
        AND coalesce(m.state->>'mode', 'ranked') NOT IN ('friendly', 'bot')
        AND m.created_at >= ${new Date(rankedOpenedAt()).toISOString()}::timestamptz
        AND ((m.player1_id = ${fresh.player1Id}::uuid AND m.player2_id = ${fresh.player2Id}::uuid)
          OR (m.player1_id = ${fresh.player2Id}::uuid AND m.player2_id = ${fresh.player1Id}::uuid))
    `);
    const pay = { met: Number(metRes?.rows[0]?.met ?? 0), mode: fresh.state.gameMode };

    p1Delta = vsBot
      ? computeBotDelta(s1.points, s1.win_streak, p1Outcome, rp2Points)
      : computeSingleDelta(s1.points, rp2Points, s1.win_streak, p1Outcome, topRankedId === fresh.player2Id, pay);
    p2Delta = vsBot || !s2
      ? noRankChange(rp2Points, 0)
      : computeSingleDelta(s2.points, s1.points, s2.win_streak, p2Outcome, topRankedId === fresh.player1Id, pay);

    const toTime = (v: Date | string | null | undefined) => (v ? new Date(v).getTime() : 0);
    // A boost that was running at any point in the battle pays, even if it ran out before the last answer.
    const boostFrom = Math.min(nowMs, toTime(fresh.createdAt) || nowMs);
    const sides = [
      { id: fresh.player1Id, row: s1, oppPoints: rp2Points, outcome: p1Outcome, delta: p1Delta, lives: fresh.state.p1.lives, comeback: fresh.state.comeback?.p1 },
      ...(vsBot || !s2 ? [] : [{ id: fresh.player2Id, row: s2, oppPoints: s1.points, outcome: p2Outcome, delta: p2Delta, lives: fresh.state.p2.lives, comeback: fresh.state.comeback?.p2 }]),
    ];

    const newSeason = achievementSeason() === 2;
    const winGoals = activeRankedAchievements().filter((a) => a.goal === "wins");
    const streakGoals = activeRankedAchievements().filter((a) => a.goal === "streak");
    const isBotMatch = fresh.state.mode === "bot" || fresh.player2Id.startsWith("~");
    const forfeitedEarly = reason === "forfeit" && Object.keys(fresh.state.rounds ?? {}).length <= 1;

    const chestRows: { accountId: string; chestRarity: string; ref: string }[] = [];
    const winAchievementRows: { accountId: string; achievementId: string }[] = [];
    const immortalIds: string[] = [];
    let wonSideId: string | null = null;

    for (const side of sides) {
      const won = side.outcome === "win";
      if (won && side.delta.delta > 0 && toTime(side.row.double_rp_until) > boostFrom) {
        const bonus = side.delta.delta;
        side.delta.rpBoostBonus = bonus;
        side.delta.delta += bonus;
        side.delta.newPoints += bonus;
        side.delta.newTier = rankTierFor(side.delta.newPoints).id;
      } else if (side.outcome === "loss" && side.row.win_streak > 0 && Number(side.row.streak_protectors ?? 0) > 0) {
        side.delta.newStreak = side.row.win_streak;
        side.delta.streakProtected = true;
      }

      const flawless = reason !== "forfeit" && (fresh.state.gameMode ?? "classic") === "classic" && side.lives >= RANKED_STARTING_LIVES;
      side.delta.bountyGain = won ? rankedBountyGain(side.row.points, side.oppPoints, flawless) : 0;

      if (UPDATE_LIVE && !side.id.startsWith("~")) {
        for (const a of RANKED_ACHIEVEMENTS) {
          if (rankChestTierMin(a.tier) <= Math.max(0, side.delta.newPoints)) {
            chestRows.push({ accountId: side.id, chestRarity: a.chest, ref: seasonRef(a.tier) });
          }
        }
      }
      if (side.delta.newPoints >= IMMORTAL_MIN) immortalIds.push(side.id);

      if (won) {
        wonSideId = side.id;
        if (UPDATE_LIVE) {
          // A new season counts its own wins; this battle isn't saved yet, so it is added here.
          const record = newSeason && !side.id.startsWith("~") ? await seasonRecordFor(tx, side.id) : null;
          const wins = record ? record.wins + 1 : side.row.wins + 1;
          const streak = record ? record.streak + 1 : side.delta.newStreak;
          const pvpWins = record && !isBotMatch ? record.pvpWins + 1 : 0;
          const earnedIds = [
            ...streakGoals.filter((goal) => streak >= goal.target).map((goal) => goal.id),
            ...winGoals.filter((goal) => wins >= goal.target).map((goal) => goal.id),
            ...activeRankedAchievements().filter((goal) => goal.goal === "pvp-wins" && pvpWins >= goal.target).map((goal) => goal.id),
            ...(rankIndexFor(side.oppPoints) > rankIndexFor(side.row.points) ? [rankedAchievementFor("giant-slayer")] : []),
            ...(side.comeback ? [rankedAchievementFor("comeback")] : []),
            ...(flawless ? [rankedAchievementFor("flawless")] : []),
          ].filter((id): id is string => id !== null);
          for (const achievementId of earnedIds) {
            winAchievementRows.push({ accountId: side.id, achievementId });
          }
        }
      }
    }

    // Consolidated write #1: update ranked_profiles, grant rank chests, credit win berries,
    // unlock match-end achievements, and record any Immortal entitlement in 1 round trip.
    const profileValuesSql = sql.join(
      sides.map((side) => {
        const won = side.outcome === "win";
        return sql`(
          ${side.id}::uuid,
          ${side.delta.newPoints}::integer,
          ${side.row.wins + (won ? 1 : 0)}::integer,
          ${side.row.losses + (side.outcome === "loss" ? 1 : 0)}::integer,
          ${side.row.draws + (side.outcome === "draw" ? 1 : 0)}::integer,
          ${side.delta.newStreak}::integer,
          ${Math.max(side.row.best_streak, side.delta.newStreak)}::integer,
          ${side.delta.bountyGain ?? 0}::integer
        )`;
      }),
      sql`, `,
    );
    const chestsCte = chestRows.length
      ? sql`INSERT INTO reward_chests (account_id, chest_rarity, source, ref)
          VALUES ${sql.join(chestRows.map((c) => sql`(${c.accountId}::uuid, ${c.chestRarity}, ${RANK_CHEST_SOURCE}, ${c.ref})`), sql`, `)}
          ON CONFLICT (account_id, source, ref) DO NOTHING
          RETURNING account_id, ref`
      : sql`SELECT NULL::uuid AS account_id, NULL::varchar AS ref WHERE false`;
    const achCte = winAchievementRows.length
      ? sql`INSERT INTO achievement_unlocks (account_id, achievement_id)
          VALUES ${sql.join(winAchievementRows.map((a) => sql`(${a.accountId}::uuid, ${a.achievementId})`), sql`, `)}
          ON CONFLICT (account_id, achievement_id) DO NOTHING
          RETURNING account_id, achievement_id`
      : sql`SELECT NULL::uuid AS account_id, NULL::varchar AS achievement_id WHERE false`;

    const extraCtes = [
      ...(immortalIds.length
        ? [sql`ins_immortal AS (
            INSERT INTO battle_pass_entitlements (account_id, season, source)
            VALUES ${sql.join(immortalIds.map((id) => sql`(${id}::uuid, ${RANKED_SEASON.number + 1}::integer, 'immortal_rank')`), sql`, `)}
            ON CONFLICT DO NOTHING
          )`]
        : []),
      ...(UPDATE_LIVE && wonSideId && COINS_PER_RANKED_WIN > 0
        ? [
            sql`ins_coin AS (
              INSERT INTO coin_ledger (account_id, source, ref, amount)
              VALUES (${wonSideId}::uuid, 'ranked', ${fresh.id.slice(0, 64)}, ${COINS_PER_RANKED_WIN}::integer)
              ON CONFLICT (account_id, source, ref) DO NOTHING
              RETURNING account_id, amount
            )`,
            sql`upd_coin AS (
              UPDATE captain_accounts AS a
              SET coins = a.coins + c.amount
              FROM ins_coin c
              WHERE a.id = c.account_id
            )`,
          ]
        : []),
    ];

    const write1Res = await tx.execute<{
      chests: { accountId: string; ref: string }[];
      achievements: { accountId: string; id: string }[];
    }>(sql`
      WITH upd_rp AS (
        UPDATE ranked_profiles AS rp
        SET
          points = v.points,
          wins = v.wins,
          losses = v.losses,
          draws = v.draws,
          win_streak = v.win_streak,
          best_streak = v.best_streak,
          bounty = rp.bounty + v.bounty_gain,
          updated_at = ${nowIso}::timestamptz
        FROM (VALUES ${profileValuesSql}) AS v(account_id, points, wins, losses, draws, win_streak, best_streak, bounty_gain)
        WHERE rp.account_id = v.account_id
      ),
      ins_chests AS (${chestsCte}),
      ins_ach AS (${achCte})
      ${extraCtes.length ? sql`, ${sql.join(extraCtes, sql`, `)}` : sql``}
      SELECT
        coalesce((SELECT jsonb_agg(jsonb_build_object('accountId', account_id, 'ref', ref)) FROM ins_chests), '[]'::jsonb) AS chests,
        coalesce((SELECT jsonb_agg(jsonb_build_object('accountId', account_id, 'id', achievement_id)) FROM ins_ach), '[]'::jsonb) AS achievements
    `);

    const w1 = write1Res.rows[0] ?? { chests: [], achievements: [] };
    const xpRowMap = new Map<string, { accountId: string; source: string; ref: string; amount: number }>();

    const rewards: string[][] = [];
    for (const side of sides) {
      const won = side.outcome === "win";
      const earnedRankIds = w1.chests
        .filter((c) => c.accountId === side.id)
        .map((c) => `rank-${rankOfChestRef(c.ref)}`);
      const priorBerry = !side.id.startsWith("~") && Array.isArray(side.row.prior_berry_unlocks)
        ? side.row.prior_berry_unlocks
        : [];
      const newBerry = !side.id.startsWith("~")
        ? w1.achievements.filter((a) => a.accountId === side.id).map((a) => a.id)
        : [];
      const berrySinceMatchStart = UPDATE_LIVE ? [...new Set([...priorBerry, ...newBerry])] : [];
      const allEarned = [...earnedRankIds, ...berrySinceMatchStart];
      rewards.push(allEarned);

      if (side.id.startsWith("~")) continue;

      const xpAwards: XpAward[] = [];
      if (!forfeitedEarly) {
        xpAwards.push({ source: "ranked_play", ref: fresh.id, amount: XP_RANKED_PLAYED });
      }
      if (won && !forfeitedEarly) {
        xpAwards.push({ source: "ranked_win", ref: fresh.id, amount: isBotMatch ? XP_RANKED_WIN_BOT : XP_RANKED_WIN_PVP });
      }
      for (const badgeId of allEarned) {
        xpAwards.push({ source: "ranked_badge", ref: `match:${badgeId.startsWith("rank-") ? seasonRef(badgeId) : badgeId}`, amount: XP_ACHIEVEMENT_STANDARD });
      }
      const validAwards = xpAwards.filter((a) => a.ref && Number.isSafeInteger(a.amount) && a.amount > 0);
      if (!validAwards.length) continue;

      const multiplier = toTime(side.row.double_xp_until) > boostFrom ? 2 : 1;
      const battleFactor = validAwards.some((a) => a.source === "ranked_play")
        ? rankedXpFactor(Number(side.row.daily_ranked_plays ?? 0))
        : 1;
      for (const a of validAwards) {
        const ref = a.ref.slice(0, 64);
        const key = `${side.id}:${a.source}:${ref}`;
        if (xpRowMap.has(key)) continue;
        const scaled = (a.source === "ranked_play" || a.source === "ranked_win"
          ? Math.max(1, Math.round(a.amount * battleFactor))
          : a.amount) * multiplier;
        xpRowMap.set(key, { accountId: side.id, source: a.source, ref, amount: scaled });
      }
    }

    // Consolidated write #2: insert XP ledger rows and update captain_progression (XP + shields) in 1 round trip.
    const xpRows = [...xpRowMap.values()];
    const anyShieldUsed = sides.some((s) => s.delta.streakProtected);
    const gainedMap = new Map<string, number>();
    if (xpRows.length > 0 || anyShieldUsed) {
      const xpInsertSql = xpRows.length
        ? sql`INSERT INTO xp_ledger (account_id, source, ref, amount)
            VALUES ${sql.join(xpRows.map((r) => sql`(${r.accountId}::uuid, ${r.source}, ${r.ref}, ${r.amount}::integer)`), sql`, `)}
            ON CONFLICT (account_id, source, ref) DO NOTHING
            RETURNING account_id, amount`
        : sql`SELECT NULL::uuid AS account_id, 0::integer AS amount WHERE false`;
      const sideShieldValuesSql = sql.join(
        sides.map((s) => sql`(${s.id}::uuid, ${s.delta.streakProtected ? 1 : 0}::integer)`),
        sql`, `,
      );
      const xpRes = await tx.execute<{ account_id: string; gained: number }>(sql`
        WITH ins_xp AS (${xpInsertSql}),
        gained_by_side AS (
          SELECT
            s.account_id,
            s.shield_used,
            coalesce((SELECT sum(ix.amount)::int FROM ins_xp ix WHERE ix.account_id = s.account_id), 0) AS gained
          FROM (VALUES ${sideShieldValuesSql}) AS s(account_id, shield_used)
        ),
        upd_cp AS (
          UPDATE captain_progression AS cp
          SET
            xp = cp.xp + g.gained,
            streak_protectors = cp.streak_protectors - g.shield_used,
            updated_at = ${nowIso}::timestamptz
          FROM gained_by_side g
          WHERE cp.account_id = g.account_id AND (g.gained > 0 OR g.shield_used > 0)
        )
        SELECT account_id, gained FROM gained_by_side
      `);
      for (const row of xpRes.rows) {
        const gained = Number(row.gained ?? 0);
        gainedMap.set(row.account_id, gained);
        if (gained > 0) invalidateCosmeticCache(row.account_id);
      }
    }

    p1Rewards = rewards[0] ?? [];
    p2Rewards = rewards[1] ?? [];
    p1XpEarned = gainedMap.get(fresh.player1Id) ?? 0;
    p2XpEarned = gainedMap.get(fresh.player2Id) ?? 0;
  }

  const winnerId = outcome === "p1" ? fresh.player1Id : outcome === "p2" ? fresh.player2Id : null;
  const height = (points: number) => RANK_TIERS.findIndex((t) => t.id === rankTierFor(points).id);
  // The Grand Corrida rides on Ranked: a win scores and a loss costs a life. A draw does neither.
  if (!friendly) {
    const bouts = await scoreCorrida(tx, { id: fresh.id, began: fresh.createdAt, mode: fresh.state.gameMode, bot: vsBot, winner: outcome === "draw" ? null : outcome, p1: { id: fresh.player1Id, rank: height(fresh.state.p1.rankPoints) }, p2: { id: fresh.player2Id, rank: height(fresh.state.p2.rankPoints) } });
    if (bouts.p1) p1Delta.corrida = bouts.p1;
    if (bouts.p2) p2Delta.corrida = bouts.p2;
  }

  const moments: { p1: string[]; p2: string[] } = { p1: [], p2: [] };
  if (!friendly) {
    // Classic counts these as each round ends; the other battles say how many there were when they are over.
    await foundLuffillion(tx, [...(fresh.state.arena?.p1?.gold ? [fresh.player1Id] : []), ...(!vsBot && fresh.state.arena?.p2?.gold ? [fresh.player2Id] : [])]);
    // A creator's road moves on with what they did here: first the answers they typed, then the match itself.
    for (const [side, foe, id, result, delta] of [["p1", "p2", fresh.player1Id, p1Outcome, p1Delta], ["p2", "p1", fresh.player2Id, p2Outcome, p2Delta]] as const) {
      if ((vsBot && side === "p2") || !questSkin(fresh.state[side].username)) continue; const told = fresh.state.arena?.[side];
      if (told) await questEvent(tx, id, fresh.state[side].username, { is: "answers", epic: told.epic ?? 0, jack: told.jack === true });
      await questEvent(tx, id, fresh.state[side].username, { is: "match", result, left: reason === "forfeit" && result === "loss", mode: battleOf(fresh.state), higher: height(fresh.state[foe].rankPoints) > height(fresh.state[side].rankPoints), rankUp: height(delta.newPoints) > height(delta.oldPoints) });
    }
    for (const [side, id, result] of [["p1", fresh.player1Id, p1Outcome], ["p2", fresh.player2Id, p2Outcome]] as const) {
      if (vsBot && side === "p2") continue;
      let finds = luffillionFinds(fresh.state, side);
      if (finds && finds < IMPOSSIBLE_FINDS) {
        const before = await tx.execute<{ n: number }>(sql`
          SELECT coalesce(sum(CASE WHEN jsonb_typeof(m.state->'rounds') = 'object' THEN (SELECT count(*) FROM jsonb_each(m.state->'rounds') r WHERE r.value->(CASE WHEN m.first THEN 'p1' ELSE 'p2' END)->>'tier' = 'luffillion') ELSE 0 END
            + coalesce((m.state->'arena'->(CASE WHEN m.first THEN 'p1' ELSE 'p2' END)->>'gold')::int, 0)), 0)::int AS n FROM (
            -- Only this captain's own matches are opened; without this every match in the game was read, and the last answer hung.
            SELECT state, player1_id = ${id}::uuid AS first FROM ranked_matches
            WHERE (player1_id = ${id}::uuid OR player2_id = ${id}::uuid) AND status = 'finished' AND id <> ${fresh.id}
              AND NOT EXISTS (SELECT 1 FROM achievement_unlocks WHERE account_id = ${id}::uuid AND achievement_id = 'moment-impossible') OFFSET 0
          ) m WHERE coalesce(m.state->>'mode', 'ranked') <> 'friendly'`);
        finds += Number(before.rows[0]?.n ?? 0) + await raidFinds(tx, id);
      }
      const earned = momentsEarned(fresh.state, side, result === "win", reason === "forfeit", finds);
      if (!earned.length) continue;
      const added = await tx.insert(achievementUnlocks).values(earned.map((achievementId) => ({ accountId: id, achievementId }))).onConflictDoNothing().returning({ id: achievementUnlocks.achievementId });
      moments[side] = added.map((a) => a.id);
    }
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
      moments,
    },
  };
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

/**
 * Who won a shared battle. Both captains' screens report it. Nobody lies about losing, so when they disagree
 * and both say they won, it counts as a draw, as does a fight that ended level. When only one has spoken, the other gets a moment to answer.
 */
function arenaVerdict(state: RankedMatchState, now: number): "p1" | "p2" | "draw" | null {
  const a = state.arena; if (!a || state.mode === "bot" || (!a.p1 && !a.p2)) return null;
  if (a.p1?.draw || a.p2?.draw) { if ((a.p1 && a.p2) || now - (a.toldAt ?? now) >= ARENA_WORD_MS) return "draw"; return null; }
  if (a.p1 && a.p2) return a.p1.won === a.p2.won ? "draw" : a.p1.won ? "p1" : "p2";
  if (now - (a.toldAt ?? now) < ARENA_WORD_MS) return null;
  return a.p1 ? (a.p1.won ? "p1" : "p2") : a.p2!.won ? "p2" : "p1";
}
/** Checks a verdict that rests on somebody's word. Null while the other captain is plainly still fighting. */
async function fairVerdict(tx: Tx, match: MatchRow, said: "p1" | "p2" | "draw", now: number): Promise<"p1" | "p2" | "draw" | null> {
  const a = match.state.arena!;
  if (a.p1 && a.p2) {
    // Both say they won, or only one says it was level. Honest screens hardly ever disagree, so a captain who keeps ending up here against different people loses the argument.
    if (!(a.p1.won && a.p2.won) && !!a.p1.draw === !!a.p2.draw) return said;
    const past = async (id: string) => Number((await tx.execute<{ n: number }>(sql`
      SELECT count(DISTINCT CASE WHEN player1_id = ${id}::uuid THEN player2_id ELSE player1_id END)::int AS n FROM ranked_matches
      WHERE (player1_id = ${id}::uuid OR player2_id = ${id}::uuid) AND status = 'finished' AND id <> ${match.id}::uuid AND updated_at > now() - ${DISPUTE_DAYS} * interval '1 day'
        AND state->'arena' ? 'p1' AND state->'arena' ? 'p2' AND coalesce(state->>'mode', 'ranked') = 'ranked'
        AND ((state->'arena'->'p1'->>'won' = 'true' AND state->'arena'->'p2'->>'won' = 'true') OR coalesce(state->'arena'->'p1'->>'draw', 'false') <> coalesce(state->'arena'->'p2'->>'draw', 'false'))`)).rows[0]?.n ?? 0);
    const one = await past(match.player1Id), two = await past(match.player2Id); if (one >= 2 && one >= two * 2 + 1) return "p2"; if (two >= 2 && two >= one * 2 + 1) return "p1"; return said;
  }
  const by = a.p1 ? "p1" as const : "p2" as const, foe = by === "p1" ? "p2" as const : "p1" as const, word = a[by]!; if (!word.won && !word.draw) return said;
  const { rows } = await tx.execute<{ role: string; seen: number; moved: number }>(sql`SELECT s.role, (extract(epoch FROM s.seen_at) * 1000)::float8 AS seen, coalesce((SELECT extract(epoch FROM max(m.created_at)) * 1000 FROM arena_moves m WHERE m.match_id = s.match_id AND m.role = s.role), 0)::float8 AS moved FROM arena_seats s WHERE s.match_id = ${match.id}::uuid`);
  const of = (r: string) => rows.find((x) => x.role === r); if (!of(foe) || now - Number(of(foe)!.seen) > 9000) return said; if (now - (a.toldAt ?? now) < CLAIM_MS) return null;
  // They have gone on fighting long after the one who says it is over stopped: it wasn't.
  return Number(of(foe)!.moved) - Number(of(by)?.moved ?? 0) > 25_000 ? foe : said;
}
async function settleArena(tx: Tx, match: MatchRow, outcome: "p1" | "p2" | "draw"): Promise<MatchRow> {
  const state: RankedMatchState = structuredClone(match.state);
  for (const side of ["p1", "p2"] as const) state[side].lives = outcome === "draw" ? 0 : outcome === side ? Math.max(1, state.arena?.[side]?.lives ?? 1) : 0;
  return finalizeMatch(tx, { ...match, state }, outcome, "knockout");
}
async function recordArena(tx: Tx, match: MatchRow, role: "p1" | "p2", body: Record<string, unknown>, now: number): Promise<MatchRow> {
  const state: RankedMatchState = structuredClone(match.state), n = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0))), draw = body.draw === true, won = !draw && body.won === true;
  if (!state.arena) throw new RequestProblem(409, "This battle isn't played there.");
  if (state.arena[role]) return match;
  if (arenaDelay(state, now, won, draw, body.said) > 0) throw new RequestProblem(409, "That battle ended too soon.");
  state.arena[role] = { won, ...(draw ? { draw } : {}), lives: won ? Math.max(1, n(body.lives, 3)) : 0, stolen: n(body.stolen, 5), lost: n(body.lost, 5), ...provenCounts(body.said) }; state.arena.toldAt ??= now;
  return advanceMatch(tx, { ...match, state }, now, true);
}
const lockArena = (tx: Tx, accountId: string, matchId: string) => tx.select().from(rankedMatches)
  .where(and(eq(rankedMatches.id, matchId), or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId)))).for("update").limit(1);
/** One captain's screen says how a shared battle ended. Returns whether the match is still open. */
export async function reportArena(accountId: string, matchId: string, body: Record<string, unknown>): Promise<boolean> {
  const m = await inTransaction(async (tx) => { const [raw] = await lockArena(tx, accountId, matchId); if (!raw || raw.status !== "active") return raw; return recordArena(tx, raw, raw.player1Id === accountId ? "p1" : "p2", body, Date.now()); });
  if (m?.status !== "active") cachedBattleLeaderboard = null; return m?.status === "active";
}
/** The other captain has been gone too long. The caller has already checked that. */
export async function claimArena(accountId: string, matchId: string): Promise<boolean> {
  const m = await inTransaction(async (tx) => { const [raw] = await lockArena(tx, accountId, matchId); if (!raw || raw.status !== "active") return raw; const settled = await advanceMatch(tx, raw); return settled.status !== "active" ? settled : finalizeMatch(tx, settled, settled.player1Id === accountId ? "p1" : "p2", "forfeit"); });
  if (m?.status !== "active") cachedBattleLeaderboard = null; return m?.status === "active";
}

/**
 * Ends a shared battle that both captains have dropped out of, so neither is sent back into a fight that is no
 * longer there. Whoever stayed longer wins, and if they went together (a restart, say) it is a draw.
 */
const emptyCheckedAt = new Map<string, number>();
async function endEmptyArena(accountId: string, now = Date.now(), known?: MatchRow): Promise<boolean> {
  if (now - (emptyCheckedAt.get(accountId) ?? 0) < 1000) return false;
  if (emptyCheckedAt.size > 5000) emptyCheckedAt.clear();
  emptyCheckedAt.set(accountId, now);
  try {
    const open = known ?? (await db.select().from(rankedMatches)
      .where(and(eq(rankedMatches.status, "active"), or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId))))
      .orderBy(desc(rankedMatches.createdAt)).limit(1))[0];
    const startedAt = open?.state.arena?.startedAt;
    if (!open || !startedAt || open.state.mode === "bot" || now - startedAt < EMPTY_MS + 20_000) return false;
    await ensureArenaTables();
    return await inTransaction(async (tx) => {
      const [raw] = await lockArena(tx, accountId, open.id);
      if (!raw || raw.status !== "active") return true;
      const { rows } = await tx.execute<{ role: "p1" | "p2"; seen: number }>(sql`SELECT role, (extract(epoch FROM seen_at) * 1000)::float8 AS seen FROM arena_seats WHERE match_id = ${open.id}::uuid`);
      // Somebody who never got in counts from when they should have.
      const seen = (r: "p1" | "p2") => Number(rows.find((s) => s.role === r)?.seen ?? startedAt + 20_000), a = seen("p1"), b = seen("p2");
      if (Date.now() - Math.max(a, b) < EMPTY_MS) return false;
      const settled = await advanceMatch(tx, raw);
      if (settled.status === "active") await finalizeMatch(tx, settled, Math.abs(a - b) < 6000 ? "draw" : a > b ? "p1" : "p2", "forfeit");
      return true;
    });
  } catch (e) { console.error("empty battle:", e instanceof Error ? e.message : e); return true; }
}

async function advanceMatch(tx: Tx, match: MatchRow, nowOverride?: number, forcePersist = false): Promise<MatchRow> {
  if (match.status !== "active") return match;
  const now = nowOverride ?? Date.now();
  if (!forcePersist && !matchNeedsAdvance(match, now)) return match;

  let current = match;
  const state: RankedMatchState = structuredClone(current.state);

  // The vote comes first. Classic opens its first round when the result has been shown.
  if (state.vote && !state.gameMode) {
    const chosen = advanceVote(state.vote, now);
    if (chosen) {
      state.gameMode = state.vote.result!;
      const opens = state.vote.opensAt!;
      if (state.gameMode === "classic") {
        const start = opens + VOTE_COUNT_MS, end = start + RANKED_SECONDS * 1000, r = state.rounds[0];
        Object.assign(state, { roundStartAt: start, roundEndAt: end });
        Object.assign(r, { startedAt: start, endsAt: end, p1EndsAt: end, p2EndsAt: end, ...(state.mode === "bot" ? { botPick: planBotPick(r.questionId, start, end, false, state.botLevel, state.botShowdownChance, state.p1.winStreak) } : {}) });
      } else {
        state.arena = { startedAt: opens };
        if (state.gameMode === "davyback") { const [a, b] = await decksForMatch(tx, [current.player1Id, state.mode === "bot" ? null : current.player2Id]); state.arena.decks = { p1: a, p2: b }; }
        if (state.gameMode === "roulette") { const [a, b] = await bagsForMatch(tx, [current.player1Id, state.mode === "bot" ? null : current.player2Id]); state.arena.bags = { p1: a, p2: b }; }
        Object.assign(state, { rounds: {}, roundStartAt: opens, roundEndAt: opens + ARENA_MAX_MS });
      }
    }
    const [saved] = await tx.update(rankedMatches).set({ state, updatedAt: new Date(now) }).where(eq(rankedMatches.id, current.id)).returning();
    return saved ?? current;
  }

  const settled = arenaVerdict(state, now), fair = settled && (await fairVerdict(tx, { ...current, state }, settled, now));
  if (fair) return settleArena(tx, current, fair);
  if (settled && !forcePersist) return current;

  // Safety timeout if a match sits stale far beyond all rounds
  if (now - current.updatedAt.getTime() > MATCH_STALE_ABORT_MS && now > state.roundEndAt + MATCH_STALE_ABORT_MS) {
    const expiredRound = state.rounds[state.roundIndex];
    if (expiredRound && state.mode !== "friendly") {
      const missed = [!expiredRound.p1 ? current.player1Id : null, state.mode !== "bot" && !expiredRound.p2 ? current.player2Id : null].filter((id): id is string => Boolean(id));
      await resetRankedAnswerStreaks(tx, missed);
    }
    const p1L = state.p1.lives;
    const p2L = state.p2.lives;
    const outcome = p1L > p2L ? "p1" : p2L > p1L ? "p2" : "draw";
    return finalizeMatch(tx, current, outcome, "rounds");
  }

  let changed = forcePersist;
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
    // That holds on a last life too: the first to answer wins the match.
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
      // A Showdown writes both captains' records, so their accounts are locked first, as everywhere else.
      if (r.showdown) await lockAccounts(tx, [current.player1Id, current.player2Id]);
      const missed = [!p1Answered ? current.player1Id : null, !bot && !p2Answered ? current.player2Id : null].filter((id): id is string => Boolean(id));
      await resetRankedAnswerStreaks(tx, missed);
      await foundLuffillion(tx, [...(r.p1?.tier === "luffillion" ? [current.player1Id] : []), ...(!bot && r.p2?.tier === "luffillion" ? [current.player2Id] : [])]);
      for (const [pick, id, who] of [[r.p1, current.player1Id, state.p1.username], [bot ? null : r.p2, current.player2Id, state.p2.username]] as const) if (pick) await questEvent(tx, id, who, { is: "answers", ...questAnswers([{ name: pick.answer, tier: pick.tier }]) });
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
    const revealMs = r.showdown || nextShowdown ? RANKED_SHOWDOWN_REVEAL_MS : RANKED_REVEAL_MS;
    const nextStart = now + revealMs;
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

  const voting = Boolean(state.vote && match.status === "active" && now < (state.vote.opensAt ?? Infinity));
  let roundView: RankedMatchView["round"] = null;
  if (match.status === "active" && !voting) {
    const r = state.rounds[state.roundIndex];
    if (r) {
      const q = rankedQuestion(r.questionId);
      if (q) queueMicrotask(() => warmQuestion(q));
      const yourPick = youRole === "p1" ? r.p1 ?? null : r.p2 ?? null;
      const oppPick = youRole === "p1" ? r.p2 ?? null : r.p1 ?? null;
      const phase: "intro" | "answering" | "reveal" = now < r.startedAt ? (state.roundIndex === 0 ? "intro" : "reveal") : "answering";
      const questionVisible = phase === "answering";
      roundView = {
        roundNumber: state.roundIndex + 1,
        prompt: questionVisible ? (q?.prompt ?? "Name a One Piece answer.") : "",
        hint: questionVisible ? (q ? questionHintWithoutAnswers(q) : "A correct answer adds time to your next question.") : "",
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
      you: publicDelta(youRole === "p1" ? raw.p1 : raw.p2),
      opponent: publicDelta(youRole === "p1" ? raw.p2 : raw.p1),
      rewards: (youRole === "p1" ? raw.rewards?.p1 : raw.rewards?.p2) ?? [],
      xpEarned: youRole === "p1" ? raw.xpEarned?.p1 : raw.xpEarned?.p2,
      moments: (youRole === "p1" ? raw.moments?.p1 : raw.moments?.p2) ?? [],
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
    vote: voting && state.vote ? voteView(state.vote, youRole) : null,
    gameMode: state.gameMode ?? "classic",
    decks: state.arena?.decks ? { you: state.arena.decks[youRole], foe: state.arena.decks[youRole === "p1" ? "p2" : "p1"] } : null,
    bags: state.arena?.bags ? { you: state.arena.bags[youRole], foe: state.arena.bags[youRole === "p1" ? "p2" : "p1"] } : null,
    botSkill: state.mode === "bot" ? Math.max(0, Math.min(1, ((state.botLevel ?? 0) + 0.9) / 1.85)) : null,
    showdownMeter: Math.min(RANKED_SHOWDOWN_STREAK, state.bothAnsweredStreak ?? 0),
    result: resultView,
  };
}

async function fetchLeaderboard(tx: Tx, viewerId: string | null): Promise<RankedLeaderboardEntry[]> {
  await ensureRankedModerationTables(tx);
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
      advUpdatedAt: adventureProgress.updatedAt,
    })
    .from(accounts)
    // Captains who never played Ranked still have a public card (Most Wanted can be anyone).
    .leftJoin(rankedProfiles, eq(rankedProfiles.accountId, accounts.id))
    .leftJoin(adventureProgress, eq(adventureProgress.accountId, accounts.id))
    .where(eq(accounts.id, accountId))
    .limit(1);

  if (!row) throw new RequestProblem(404, "Captain profile not found.");
  const points = row.points ?? 0;

  const badge = await badgeState(accountId), seasons = badge.finishes;
  const unlockedRows = await db
    .select({ id: achievementUnlocks.achievementId, at: achievementUnlocks.unlockedAt })
    .from(achievementUnlocks)
    .where(eq(achievementUnlocks.accountId, accountId));
  const unlockedAt = new Map(unlockedRows.map((achievement) => [achievement.id, achievement.at]));
  const colosseumUnlocked = unlockedAt.get(COLOSSEUM_WINNER_BADGE);
  // The badge is earned in Adventure alone. Captains who got there before it existed are dated to that clear.
  const raidBossAt = unlockedAt.get(RAID_BOSS_BADGE);
  let laughTaleAt = unlockedAt.get(LAUGH_TALE_BADGE);
  if (!laughTaleAt && (row.advCompleted ?? 0) >= LAUGH_TALE_LEVEL) {
    const [clear] = await db.select({ at: adventureClears.clearedAt }).from(adventureClears)
      .where(and(eq(adventureClears.accountId, accountId), eq(adventureClears.level, LAUGH_TALE_LEVEL))).limit(1);
    laughTaleAt = clear?.at ?? row.advUpdatedAt ?? undefined;
  }
  const tier = rankTierFor(points);
  // The badges on the card are the ones worn; everything earned is still in the achievements list below.
  const cosmetics = { ...(await cosmeticsForAccount(row.accountId)), colosseumWinner: badge.worn.includes("colosseum"), laughTale: badge.worn.includes("laugh-tale"), raidBoss: badge.worn.includes("raid-boss"), corrida: badge.worn.includes("corrida") };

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
    colosseumWinner: badge.worn.includes("colosseum"),
    seasons,
    seasonBadge: badge.onProfile && badge.worn.includes("season") ? seasons.find((s) => s.season === badge.season) ?? null : null,
    achievements: [
      ...(colosseumUnlocked
        ? [{
            id: COLOSSEUM_WINNER_ACHIEVEMENT.id,
            title: COLOSSEUM_WINNER_ACHIEVEMENT.title,
            description: COLOSSEUM_WINNER_ACHIEVEMENT.description,
            emblem: COLOSSEUM_WINNER_ACHIEVEMENT.emblem,
            unlockedAt: colosseumUnlocked.toISOString(),
          }]
        : []),
      ...(unlockedAt.get(CORRIDA_BADGE) ? [{ id: CORRIDA_ACHIEVEMENT.id, title: CORRIDA_ACHIEVEMENT.title, description: CORRIDA_ACHIEVEMENT.description, emblem: COLOSSEUM_WINNER_ACHIEVEMENT.emblem, unlockedAt: unlockedAt.get(CORRIDA_BADGE)!.toISOString() }] : []),
      ...(raidBossAt
        ? [{
            id: RAID_BOSS_ACHIEVEMENT.id,
            title: RAID_BOSS_ACHIEVEMENT.title,
            description: RAID_BOSS_ACHIEVEMENT.description,
            emblem: RAID_BOSS_ACHIEVEMENT.emblem,
            unlockedAt: raidBossAt.toISOString(),
          }]
        : []),
      ...(laughTaleAt
        ? [{
            id: LAUGH_TALE_ACHIEVEMENT.id,
            title: LAUGH_TALE_ACHIEVEMENT.title,
            description: LAUGH_TALE_ACHIEVEMENT.description,
            emblem: LAUGH_TALE_ACHIEVEMENT.emblem,
            unlockedAt: laughTaleAt.toISOString(),
          }]
        : []),
      ...activeAchievements().flatMap((achievement) => {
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
    ],
  };
}

/** Only captains who've played a ranked battle (bots count) and are not banned appear on the leaderboard. */
const ladderEligible = () => sql`(${rankedProfiles.wins} + ${rankedProfiles.losses} + ${rankedProfiles.draws}) > 0 AND ${accounts.usernameKey} NOT LIKE '~%' AND NOT EXISTS (SELECT 1 FROM ranked_bans rb WHERE rb.account_id = ${accounts.id})`;

/**
 * The Most Wanted captain is #1 on the ranked leaderboard (rank points, then wins), as long as
 * they've won at least one battle. They get the WANTED poster and the "Pirate King" tag.
 */
export async function readMostWanted(): Promise<RankedMostWanted | null> {
  await ensureRankedModerationTables(db);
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
 * The ranked leaderboard's top 3 as it stood when `day` ended, rebuilt from finished battles. Only
 * battles from that day's season count: everyone is reset to 0 RP when a season starts.
 */
async function topThreeAt(tx: Tx, day: string): Promise<string[]> {
  await ensureRankedModerationTables(tx);
  // Dec 24 belongs to Season 1: its honors go to the final Season 1 standings.
  const season = day >= ACHIEVEMENT_SEASON_2.firstDay ? ACHIEVEMENT_SEASON_2 : SEASON_1;
  const seasonStart = new Date(season === SEASON_1 ? season.startsAt : seasonOpenedAt()), cutoff = new Date(Math.min(dayEndsAt(day).getTime(), season === SEASON_1 ? seasonOpenedAt() : Infinity));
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
     WHERE a.username_key NOT LIKE '~%'
       AND w.wins > 0
       AND NOT EXISTS (SELECT 1 FROM ranked_bans rb WHERE rb.account_id = last.acc)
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
  await ensureSeasonReset();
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
          await inTransaction(async (tx) => {
            const winners = await topThreeAt(tx, day);
            const fresh = await tx.insert(rankedDailyHonors).values({ dayKey: day, winners }).onConflictDoNothing()
              .returning({ day: rankedDailyHonors.dayKey });
            if (!fresh.length) return; // another request settled it first
            const prefix = day >= ACHIEVEMENT_SEASON_2.firstDay ? "s2-" : "";
            if (winners[0]) await unlockRankedBerryAchievement(tx, winners[0], `${prefix}ranked-day-most-wanted`);
            for (const id of winners) await unlockRankedBerryAchievement(tx, id, `${prefix}ranked-day-top3`);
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
          gte(rankedMatches.updatedAt, new Date(rankedOpenedAt())), // this season only (records reset when it starts)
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
    const youRawCosmetics = lobbyCosmetics.get(activeMatch.you.accountId) ?? activeMatch.you.cosmetics;
    const oppRawCosmetics = lobbyCosmetics.get(activeMatch.opponent.accountId) ?? activeMatch.opponent.cosmetics;
    const youCosmetics = youRawCosmetics && { ...youRawCosmetics, death: effectiveDeathAnimation(youRawCosmetics.death, activeMatch.you.characterId) };
    const oppCosmetics = oppRawCosmetics && { ...oppRawCosmetics, death: effectiveDeathAnimation(oppRawCosmetics.death, activeMatch.opponent.characterId) };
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
  const filtered: RankedLeaderboardEntry[] = [];
  for (const entry of cachedBattleLeaderboard.rows) {
    if (!(await isRankedBanned(entry.accountId))) {
      filtered.push({
        ...entry,
        rank: filtered.length + 1,
        isYou: entry.accountId === viewerId,
      });
    }
  }
  return filtered;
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
  if (await isRankedBanned(accountId)) {
    await db.update(rankedProfiles).set({ queuedAt: null, updatedAt: new Date() }).where(eq(rankedProfiles.accountId, accountId));
    return null;
  }
  const cutoff = new Date(Date.now() - ONLINE_MS);
  const [self] = await db
    .select({ points: rankedProfiles.points, queuedAt: rankedProfiles.queuedAt })
    .from(rankedProfiles)
    .where(eq(rankedProfiles.accountId, accountId))
    .limit(1);
  if (!self?.queuedAt || self.queuedAt <= cutoff) return null;

  const selfPoints = self.points ?? 0;
  const selfTier = matchmakingRankIndex(selfPoints);
  const colosseumCollide = await isColosseumModeLive();
  const lowTier = RANK_TIERS[Math.max(0, selfTier - RANKED_MAX_TIER_GAP)];
  const highTierIndex = Math.min(matchmakingRankIndex(Infinity), selfTier + RANKED_MAX_TIER_GAP);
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
        colosseumCollide ? undefined : gte(rankedProfiles.points, lowTier.min),
        colosseumCollide || highTierIndex === matchmakingRankIndex(Infinity) ? undefined : lt(rankedProfiles.points, highTier.nextMin!),
      ),
    )
    .orderBy(sql`abs(${rankedProfiles.points} - ${selfPoints})`)
    .limit(20);

  if (!candidates.length) return null;

  const unbannedCandidates: typeof candidates = [];
  for (const c of candidates) {
    if (!(await isRankedBanned(c.accountId))) {
      unbannedCandidates.push(c);
    }
  }
  if (!unbannedCandidates.length) return null;

  const eligible = unbannedCandidates.filter((c) => canMatchRanks(c.points, selfPoints, colosseumCollide));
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
    const gear = await readGear([peer.accountId, accountId]);
    const attempt = await inTransaction(async (tx): Promise<{ kind: "paired"; match: MatchRow } | { kind: "next" } | { kind: "stopped" }> => {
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

      const match = await createMatch(tx, peer.accountId, accountId, gear, "ranked");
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
  if (state.vote && !state.gameMode) return voteNeedsAdvance(state.vote, now);
  if (arenaVerdict(state, now)) return true;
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

// Limit simultaneous refresh reads per worker. When the DB slows down,
// drain queued reads together instead of filling the connection pool ahead
// of answer writes. No completed result is cached, even for a single tick.
type BattlePoll = {
  id: string;
  viewer: string;
  resolve: (row: MatchRow | undefined) => void;
  reject: (reason: unknown) => void;
};
const pendingPolls: BattlePoll[] = [];
let activePollReads = 0;

function readBattlePoll(matchId: string, accountId: string): Promise<MatchRow | undefined> {
  // A malformed UUID must never cause the whole batch to fail.
  if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(matchId)) {
    throw new RequestProblem(400, "Invalid match.");
  }
  return new Promise((resolve, reject) => {
    pendingPolls.push({ id: matchId.toLowerCase(), viewer: accountId, resolve, reject });
    void drainBattlePolls();
  });
}

async function drainBattlePolls() {
  if (activePollReads >= 3 || !pendingPolls.length) return;
  activePollReads++;
  const batch = pendingPolls.splice(0, 32);
  try {
    const rows = await db.select().from(rankedMatches).where(or(...batch.map(({ id, viewer }) =>
      and(eq(rankedMatches.id, id), or(eq(rankedMatches.player1Id, viewer), eq(rankedMatches.player2Id, viewer)))
    )));
    for (const { id, viewer, resolve } of batch) {
      // Another viewer in the same batch may be allowed to see a row we aren't.
      resolve(rows.find(row => row.id === id && (row.player1Id === viewer || row.player2Id === viewer)));
    }
  } catch (err) {
    for (const poll of batch) poll.reject(err);
  } finally {
    activePollReads--;
    void drainBattlePolls();
  }
}

export async function readRankedLobby(
  accountId: string | null,
  searchQuery = "",
  matchId?: string | null,
  queuePoll = false,
): Promise<Omit<RankedLobbyResponse, "captain" | "feedback">> {
  await Promise.all([ensureBattlePassTables(), ensureScheduledCharacterGrants(), ensureDeckTables(), ensureFruitTables()]);
  // A Classic round has no arena seats. Avoid scanning the player's active
  // matches a second time merely to discover that on every refresh.
  if (accountId && isUuid(matchId) && !searchQuery.trim()) {
    let found = await readBattlePoll(matchId, accountId);
    if (found?.status === "active" && found.state.arena?.startedAt && await endEmptyArena(accountId, Date.now(), found)) {
      // Cleanup may have settled this arena. Never serialize a pre-cleanup result.
      found = await readBattlePoll(matchId, accountId);
    }

    if (found && (found.status === "active" || found.status === "finished")) {
      maybeTouchBattlePresence(accountId);
      let current = found;
      if (found.status === "active" && matchNeedsAdvance(found, Date.now())) {
        current = await inTransaction(async (tx) => {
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

  if (accountId) await endEmptyArena(accountId);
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
        current = await inTransaction(async (tx) => {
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
          ? await inTransaction(async (tx) => {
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
          ? await inTransaction(async (tx) => {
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
  const milestones = activeRankedAchievements().filter(def => def.goal === "answer-streak");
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

export interface RankedActionOptions {
  enforceHumanReactionFloor?: boolean;
}

/** Forfeit any live Ranked matches involving `accountId` (used when moderating/banning a cheater). */
export async function forfeitActiveMatchesForAccount(accountId: string): Promise<void> {
  const active = await db
    .select({ id: rankedMatches.id })
    .from(rankedMatches)
    .where(
      and(
        eq(rankedMatches.status, "active"),
        or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId)),
      ),
    );
  for (const row of active) {
    await inTransaction(async (tx) => {
      const [raw] = await tx
        .select()
        .from(rankedMatches)
        .where(eq(rankedMatches.id, row.id))
        .for("update")
        .limit(1);
      if (!raw || raw.status !== "active") return;
      const settled = await advanceMatch(tx, raw);
      if (settled.status !== "active") return;
      await finalizeMatch(tx, settled, settled.player1Id === accountId ? "p2" : "p1", "forfeit");
    });
  }
}

export async function rankedAction(
  accountId: string,
  body: Record<string, unknown>,
  timings?: RankedActionTimings,
  options?: RankedActionOptions,
): Promise<Omit<RankedLobbyResponse, "captain">> {
  const setupStart = performance.now();
  await Promise.all([ensureBattlePassTables(), ensureDeckTables(), ensureFruitTables()]);
  const action = typeof body.action === "string" ? body.action : "";
  if (["guess", "queue", "playBot", "friendlyInvite", "acceptInvite"].includes(action)) {
    await assertNotRankedBanned(accountId);
  }
  if (["queue", "playBot", "forfeit", "friendlyInvite", "acceptInvite"].includes(action)) await endEmptyArena(accountId);
  if (timings) timings.setupMs = performance.now() - setupStart;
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
    const outcome = await inTransaction(async (tx): Promise<{ match: MatchRow; feedback?: RankedLobbyResponse["feedback"]; wrongQuestion?: Question }> => {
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

      let match = await advanceMatch(tx, rawMatch, now);
      if (match.status !== "active") {
        return { match };
      }

      const role: "p1" | "p2" = match.player1Id === accountId ? "p1" : "p2";
      const state: RankedMatchState = structuredClone(match.state);
      const r = state.rounds[state.roundIndex];
      if (state.vote && !state.gameMode) throw new RequestProblem(409, "Vote for a battle first.");
      if (!r || now < r.startedAt) {
        throw new RequestProblem(409, "Wait for the round timer to start.");
      }
      if (options?.enforceHumanReactionFloor && now - r.startedAt < MIN_RANKED_HUMAN_ANSWER_MS) {
        throw new RequestProblem(409, "Too fast — wait for the question to appear.");
      }
      const personalEndsAt = role === "p1" ? (r.p1EndsAt ?? r.endsAt) : (r.p2EndsAt ?? r.endsAt);
      if (now >= personalEndsAt) {
        match = await advanceMatch(tx, match, now);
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

      const hit = acceptGuess(question, guess);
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
        answeredAt: now,
      };
      const trace = readTrace(body.trace);
      if (role === "p1") { r.p1 = pick; if (trace) r.p1Trace = trace; }
      else { r.p2 = pick; if (trace) r.p2Trace = trace; }

      // In bot battles, once the human locks in a correct answer, settle the AI's planned
      // pick (or miss) immediately so the player never sits waiting 5-10s on a fake bot timer!
      // Preserves exact Showdown initiative: if the bot was scheduled after `now`, keep
      // `answeredAt: now + 1` so `p1.answeredAt < p2.answeredAt` remains strictly true.
      if (state.mode === "bot" && role === "p1" && !r.p2) {
        if (r.botPick) {
          r.p2 = r.botPick.answeredAt > now ? { ...r.botPick, answeredAt: now + 1 } : r.botPick;
        } else {
          r.p2EndsAt = now;
          r.endsAt = Math.min(r.endsAt, now);
        }
      }

      const candidate: MatchRow = { ...match, state };
      if (!matchNeedsAdvance(candidate, now)) {
        const saveStart = performance.now();
        const saved = await saveRankedGuess(tx, match, state, accountId, true, nowDate);
        if (timings) {
          timings.saveMs = performance.now() - saveStart;
          timings.resolveMs = 0;
        }
        return {
          match: saved,
          feedback: { kind: "correct", pick },
        };
      }

      const saveStart = performance.now();
      if (UPDATE_LIVE && state.mode !== "friendly") {
        await recordRankedAnswer(tx, accountId, true);
      }
      if (timings) timings.saveMs = performance.now() - saveStart;
      const resolveStart = performance.now();
      const finalMatch = await advanceMatch(tx, candidate, now, true);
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

  if (action === "vote" || action === "arenaResult") {
    const matchId = body.matchId;
    if (!isUuid(matchId)) throw new RequestProblem(400, "Invalid match.");
    await Promise.all([ensureDeckTables(), ensureFruitTables()]);
    const match = await inTransaction(async (tx) => {
      const [raw] = await tx.select().from(rankedMatches)
        .where(and(eq(rankedMatches.id, matchId), or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId))))
        .for("update").limit(1);
      if (!raw) throw new RequestProblem(404, "Match not found.");
      const now = Date.now(), role: "p1" | "p2" = raw.player1Id === accountId ? "p1" : "p2";
      const current = await advanceMatch(tx, raw, now);
      if (current.status !== "active") return current;
      const state: RankedMatchState = structuredClone(current.state);
      if (action === "vote") {
        if (!isVoteMode(body.mode)) throw new RequestProblem(400, "Pick one of the battles.");
        if (!state.vote || state.gameMode) return current;
        if (!canVote(state.vote, body.mode)) {
          const locks = state.vote.locked!;
          throw new RequestProblem(409, voteLockReason(body.mode, locks[role].includes(body.mode), locks[role === "p1" ? "p2" : "p1"].includes(body.mode)));
        }
        state.vote[role] = body.mode;
        return advanceMatch(tx, { ...current, state }, now, true);
      }
      if (!state.arena || !state.gameMode || state.gameMode === "classic") throw new RequestProblem(409, "This battle isn't played there.");
      const draw = body.draw === true, won = !draw && body.won === true;
      const retry = arenaDelay(state, now, won, draw, body.said, body.roulette);
      if (retry > 0 && won && state.mode === "bot") {
        console.warn("Ranked bot result pending verification", { matchId, mode: state.gameMode, retry });
      }
      if (retry > 0) return { pendingMatch: current, retry };
      if (state.mode !== "bot") return recordArena(tx, current, role, body, now);
      const n = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
      state.arena[role] = { won, ...(draw ? { draw } : {}), lives: n(body.lives, 3), stolen: n(body.stolen, 5), lost: n(body.lost, 5), ...provenCounts(body.said) };
      const foe = role === "p1" ? "p2" : "p1"; state[role].lives = won ? Math.max(1, n(body.lives, 3)) : 0; state[foe].lives = won || draw ? 0 : 1;
      return finalizeMatch(tx, { ...current, state }, draw ? "draw" : won ? role : foe, "knockout");
    });
    if ("pendingMatch" in match) return { ...fastBattlePayload(match.pendingMatch, accountId), arenaRetryMs: match.retry };
    if (match.status !== "active") cachedBattleLeaderboard = null;
    return fastBattlePayload(match, accountId);
  }

  if (action === "forfeit") {
    const matchId = body.matchId;
    if (!isUuid(matchId)) throw new RequestProblem(400, "Invalid match.");
    const match = await inTransaction(async tx => {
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
        ? await inTransaction(async (tx) => {
            const [locked] = await tx.select().from(rankedMatches).where(eq(rankedMatches.id, live.id)).for("update").limit(1);
            return locked && locked.status === "active" ? advanceMatch(tx, locked) : (locked ?? live);
          })
        : live;
      if (advanced.status === "active") {
        return fastBattlePayload(advanced, accountId);
      }
    }
    if (rankedSeasonOver()) throw new RequestProblem(409, rankedSeasonOverMessage());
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

  // Everything the transaction below would otherwise ask another connection for.
  // Accepting an invite starts a match, so both captains are read and locked together.
  const [inviter] = action === "acceptInvite" && isUuid(body.challengeId)
    ? await db.select({ id: rankedChallenges.fromAccountId }).from(rankedChallenges)
        .where(and(eq(rankedChallenges.id, body.challengeId), eq(rankedChallenges.toAccountId, accountId))).limit(1)
    : [];
  const gear = inviter || action === "playBot" ? await readGear(inviter ? [accountId, inviter.id] : [accountId]) : new Map() as Gear;
  const colosseumActive = action === "playBot" && await isColosseumModeLive();
  const done = await inTransaction(async (tx): Promise<{ answer: Awaited<ReturnType<typeof rankedAction>> } | { lobby: MatchRow | null }> => {
    const nowDate = new Date();
    const now = nowDate.getTime();
    const mine = and(eq(rankedMatches.status, "active"), or(eq(rankedMatches.player1Id, accountId), eq(rankedMatches.player2Id, accountId)));

    // The match comes first (settling one locks both captains), then the accounts, then the profiles.
    const [open] = await tx.select().from(rankedMatches).where(mine).for("update").limit(1);
    const advanced = open ? await advanceMatch(tx, open) : null;
    const settled = advanced?.status === "active" ? advanced : null;
    await lockAccounts(tx, inviter ? [accountId, inviter.id] : [accountId]);
    // Matchmaking may have paired this captain just before the lock was ours.
    const live = settled ?? (await tx.select().from(rankedMatches).where(mine).orderBy(desc(rankedMatches.createdAt)).limit(1))[0] ?? null;
    await ensureRankedProfile(tx, accountId);
    await tx.update(rankedProfiles).set({ lastSeenAt: nowDate }).where(eq(rankedProfiles.accountId, accountId));

    if (action === "playBot") {
      if (live) return { answer: fastBattlePayload(live, accountId) };
      if (rankedSeasonOver()) throw new RequestProblem(409, rankedSeasonOverMessage());
      // A direct API call must follow the same queue wait as the lobby UI.
      const [profile] = await tx.select({ queuedAt: rankedProfiles.queuedAt })
        .from(rankedProfiles).where(eq(rankedProfiles.accountId, accountId)).limit(1);
      if (!botOfferAvailable(profile?.queuedAt?.getTime() ?? null, now) || !profile?.queuedAt || profile.queuedAt.getTime() <= now - ONLINE_MS) {
        throw new RequestProblem(409, "Join matchmaking and wait 15 seconds before playing a bot.");
      }
      const match = await createBotMatch(tx, accountId, gear, colosseumActive);
      return { answer: fastBattlePayload(match, accountId) };
    }

    if (action === "unqueue") {
      await tx
        .update(rankedProfiles)
        .set({ queuedAt: null, updatedAt: nowDate })
        .where(eq(rankedProfiles.accountId, accountId));
      return { answer: live ? fastBattlePayload(live, accountId) : fastQueuePayload(false) };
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
      return { lobby: live };
    }

    if (action === "removeFriend") {
      if (!isUuid(body.targetId)) throw new RequestProblem(400, "Choose a friend to remove.");
      await tx
        .delete(rankedFriends)
        .where(and(eq(rankedFriends.accountId, accountId), eq(rankedFriends.friendId, body.targetId)));
      return { lobby: live };
    }

    if (action === "friendlyInvite") {
      if (live) throw new RequestProblem(409, "Finish your current battle before sending a friendly invite.");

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
      if (await isRankedBanned(targetId)) throw new RequestProblem(403, "That captain is suspended from Ranked play.");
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

      return { lobby: null };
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
      const match = await createMatch(tx, ch.fromAccountId, ch.toAccountId, gear, "friendly");
      await tx
        .update(rankedChallenges)
        .set({ status: "accepted", matchId: match.id })
        .where(eq(rankedChallenges.id, ch.id));
      return { lobby: match };
    }

    if (action === "declineInvite") {
      const challengeId = body.challengeId;
      if (!isUuid(challengeId)) throw new RequestProblem(400, "Invalid invite.");
      await tx
        .update(rankedChallenges)
        .set({ status: "declined" })
        .where(and(eq(rankedChallenges.id, challengeId), eq(rankedChallenges.toAccountId, accountId), eq(rankedChallenges.status, "pending")));
      return { lobby: null };
    }

    if (action === "cancelInvite") {
      const challengeId = body.challengeId;
      if (!isUuid(challengeId)) throw new RequestProblem(400, "Invalid invite.");
      await tx
        .update(rankedChallenges)
        .set({ status: "cancelled" })
        .where(and(eq(rankedChallenges.id, challengeId), eq(rankedChallenges.fromAccountId, accountId), eq(rankedChallenges.status, "pending")));
      return { lobby: null };
    }

    throw new RequestProblem(400, "Unknown ranked action.");
  });
  // The lobby is read once the change is saved and its connection is free again.
  return "answer" in done ? done.answer : buildLobbyData(db as unknown as Tx, accountId, searchQuery, done.lobby);
}
