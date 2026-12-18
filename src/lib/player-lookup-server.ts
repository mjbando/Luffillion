import { and, desc, eq, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  accounts,
  achievementUnlocks,
  adventureAttempts,
  adventureClears,
  adventureProgress,
  archiveRuns,
  battlePassClaims,
  battlePassPurchases,
  bounties,
  bountyGains,
  captainProgression,
  characterUnlocks,
  checkpoints,
  codeRedemptions,
  coinLedger,
  cosmeticUnlocks,
  hintUsages,
  rankedAnswerStreaks,
  rankedChallenges,
  rankedDailyHonors,
  rankedFriends,
  rankedMatches,
  rankedProfiles,
  rewardChests,
  runs,
  sessions,
  treasureChestOpenings,
  xpLedger,
} from "@/db/schema";
import { BATTLE_PASS_SEASON, computeLevelProgress } from "@/data/battle-pass";
import type { Tier } from "@/data/tiers";
import { RequestProblem } from "./account-server";
import { ensureBattlePassTables, isSeasonPremiumRow } from "./battle-pass-server";
import { getAdminRecoveryInspect, type AdminRecoveryInspect } from "./account-recovery-server";
import { getQuestionById } from "./daily";
import { getRankedQuestion } from "./ranked-questions";
import { peekRankedBanInfo, type RankedBanInfo } from "./ranked-moderation-server";
import type { RankedMatchState, RankedRoundState } from "./ranked-types";

export interface RankedAuditRoundSample {
  matchId: string;
  createdAt: Date;
  mode: "ranked" | "bot" | "friendly";
  opponentUsername: string;
  isBot: boolean;
  roundNumber: number;
  prompt: string;
  answer: string;
  tier: Tier;
  responseMs: number;
  attempts: number;
}

export interface RankedCheatAudit {
  ban: RankedBanInfo;
  matchesScanned: number;
  answeredRounds: number;
  zeroMsCount: number;
  under500MsCount: number;
  under1000MsCount: number;
  under1500MsCount: number;
  under1000Pct: number;
  fastestMs: number | null;
  medianMs: number | null;
  averageMs: number | null;
  verdict: "clean" | "suspicious" | "flagged";
  reasons: string[];
  fastestRounds: RankedAuditRoundSample[];
  recentRounds: RankedAuditRoundSample[];
}

export interface RankedOpponentSummary {
  opponentId: string;
  opponentUsername: string;
  isBot: boolean;
  matches: number;
  rankedMatches: number;
  friendlyMatches: number;
  wins: number;
  losses: number;
  draws: number;
  rpGained: number;
  rpLost: number;
  netRp: number;
  oppForfeits: number;
  instantOppForfeits: number;
  selfForfeits: number;
  avgDurationSec: number;
  firstPlayedAt: Date;
  lastPlayedAt: Date;
}

export interface RankedMatchRoundEntry {
  roundNumber: number;
  prompt: string;
  showdown: boolean;
  decidedBy: "tier" | "speed" | null;
  loser: "you" | "opponent" | "both" | null;
  yourAnswer: string | null;
  yourTier: Tier | null;
  yourMs: number | null;
  yourAttempts: number;
  oppAnswer: string | null;
  oppTier: Tier | null;
  oppMs: number | null;
  oppAttempts: number;
}

export interface RankedMatchHistoryEntry {
  id: string;
  createdAt: Date;
  endedAt: Date;
  durationSec: number;
  status: string;
  mode: "ranked" | "bot" | "friendly";
  botLevel: number | null;
  outcome: "win" | "loss" | "draw" | "ongoing" | "unknown";
  reason: "knockout" | "rounds" | "forfeit" | null;
  roundsPlayed: number;
  youLives: number | null;
  oppLives: number | null;
  opponentId: string;
  opponentUsername: string;
  opponentCardName: string;
  isBot: boolean;
  oppPoints: number | null;
  oppRankName: string | null;
  oldPoints: number | null;
  newPoints: number | null;
  deltaRp: number | null;
  baseDelta: number | null;
  streakBonus: number | null;
  rpBoostBonus: number | null;
  topRankBonus: number | null;
  rankProtected: boolean;
  streakProtected: boolean;
  oldStreak: number | null;
  newStreak: number | null;
  bountyGain: number | null;
  xpEarned: number | null;
  colosseumWin: boolean;
  rounds: RankedMatchRoundEntry[];
}

export interface RankedModeBucket {
  matches: number;
  wins: number;
  losses: number;
  draws: number;
  rpGained: number;
  rpLost: number;
  netRp: number;
}

export interface RankedTelemetry {
  matchesScanned: number;
  ongoingCount: number;
  pvp: RankedModeBucket;
  bot: RankedModeBucket;
  friendly: { matches: number; wins: number; losses: number; draws: number };
  rpSources: {
    baseNetRp: number;
    streakBonusRp: number;
    rpBoostBonusRp: number;
    boostedWins: number;
    topRankBonusRp: number;
    topRankWins: number;
    rankProtectedLosses: number;
    streakProtectedLosses: number;
    totalBountyFromMatches: number;
    totalXpFromMatches: number;
    colosseumWinsFromMatches: number;
  };
  forfeits: {
    opponentForfeitWins: number;
    instantOpponentForfeitWins: number;
    forfeitRpGained: number;
    selfForfeitLosses: number;
    instantSelfForfeits: number;
  };
  opponents: RankedOpponentSummary[];
  matchHistory: RankedMatchHistoryEntry[];
}

function resolvePrompt(questionId: string): string {
  return getRankedQuestion(questionId)?.prompt ?? getQuestionById(questionId)?.prompt ?? questionId;
}

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

function emptyBucket(): RankedModeBucket {
  return { matches: 0, wins: 0, losses: 0, draws: 0, rpGained: 0, rpLost: 0, netRp: 0 };
}

function analyzeRankedHistory(
  accountId: string,
  ban: RankedBanInfo,
  matches: Array<{
    id: string;
    player1Id: string;
    player2Id: string;
    status: string;
    winnerId: string | null;
    isDraw: number;
    state: RankedMatchState;
    createdAt: Date;
    updatedAt: Date;
  }>,
  accountLookup: Map<string, { username: string; usernameKey: string }>,
): { audit: RankedCheatAudit; telemetry: RankedTelemetry } {
  const samples: RankedAuditRoundSample[] = [];
  const pvp = emptyBucket();
  const bot = emptyBucket();
  const friendly = { matches: 0, wins: 0, losses: 0, draws: 0 };
  let ongoingCount = 0;

  const rpSources = {
    baseNetRp: 0,
    streakBonusRp: 0,
    rpBoostBonusRp: 0,
    boostedWins: 0,
    topRankBonusRp: 0,
    topRankWins: 0,
    rankProtectedLosses: 0,
    streakProtectedLosses: 0,
    totalBountyFromMatches: 0,
    totalXpFromMatches: 0,
    colosseumWinsFromMatches: 0,
  };

  const forfeits = {
    opponentForfeitWins: 0,
    instantOpponentForfeitWins: 0,
    forfeitRpGained: 0,
    selfForfeitLosses: 0,
    instantSelfForfeits: 0,
  };

  const oppMap = new Map<
    string,
    RankedOpponentSummary & { totalDurationSec: number }
  >();
  const matchHistory: RankedMatchHistoryEntry[] = [];

  for (let mIdx = 0; mIdx < matches.length; mIdx++) {
    const match = matches[mIdx];
    const isP1 = match.player1Id === accountId;
    const oppId = isP1 ? match.player2Id : match.player1Id;
    const youCard = isP1 ? match.state?.p1 : match.state?.p2;
    const oppCard = isP1 ? match.state?.p2 : match.state?.p1;
    const oppAcct = accountLookup.get(oppId);
    const isBot =
      match.state?.mode === "bot" ||
      Boolean(oppAcct?.usernameKey?.startsWith("~")) ||
      oppId.startsWith("~") ||
      Boolean(oppCard?.username?.startsWith("Bot · "));

    const mode: "ranked" | "bot" | "friendly" = isBot
      ? "bot"
      : match.state?.mode === "friendly"
        ? "friendly"
        : "ranked";

    const opponentCardName = oppCard?.username || oppAcct?.username || (isBot ? "Marine Bot" : oppId.slice(0, 8));
    const opponentUsername = isBot ? "Marine Bot" : (oppAcct?.username || oppCard?.username || oppId.slice(0, 8));

    const roundsObj = match.state?.rounds ?? {};
    const indices = Object.keys(roundsObj)
      .map((k) => Number(k))
      .filter((n) => Number.isInteger(n) && n >= 0)
      .sort((a, b) => a - b);

    const matchSamples: RankedAuditRoundSample[] = [];
    const roundEntries: RankedMatchRoundEntry[] = [];

    for (const idx of indices) {
      const r: RankedRoundState | undefined = roundsObj[idx];
      if (!r) continue;
      const startedAt = typeof r.startedAt === "number" ? r.startedAt : null;
      const youPick = isP1 ? r.p1 : r.p2;
      const oppPick = isP1 ? r.p2 : r.p1;
      const youMs =
        startedAt !== null && youPick && typeof youPick.answeredAt === "number"
          ? Math.max(0, Math.round(youPick.answeredAt - startedAt))
          : null;
      const oppMs =
        startedAt !== null && oppPick && typeof oppPick.answeredAt === "number"
          ? Math.max(0, Math.round(oppPick.answeredAt - startedAt))
          : null;
      const prompt = resolvePrompt(r.questionId);
      const youAttempts = isP1 ? (r.p1Attempts ?? (youPick ? 1 : 0)) : (r.p2Attempts ?? (youPick ? 1 : 0));
      const oppAttempts = isP1 ? (r.p2Attempts ?? (oppPick ? 1 : 0)) : (r.p1Attempts ?? (oppPick ? 1 : 0));

      if (youMs !== null && youPick) {
        matchSamples.push({
          matchId: match.id,
          createdAt: match.createdAt,
          mode,
          opponentUsername,
          isBot,
          roundNumber: idx + 1,
          prompt,
          answer: youPick.answer,
          tier: youPick.tier,
          responseMs: youMs,
          attempts: youAttempts,
        });
      }

      if (mIdx < 200) {
        const loser: "you" | "opponent" | "both" | null =
          r.loser === "both"
            ? "both"
            : r.loser === (isP1 ? "p1" : "p2")
              ? "you"
              : r.loser === (isP1 ? "p2" : "p1")
                ? "opponent"
                : null;
        roundEntries.push({
          roundNumber: idx + 1,
          prompt,
          showdown: Boolean(r.showdown),
          decidedBy: r.decidedBy ?? null,
          loser,
          yourAnswer: youPick?.answer ?? null,
          yourTier: youPick?.tier ?? null,
          yourMs: youMs,
          yourAttempts: youAttempts,
          oppAnswer: oppPick?.answer ?? null,
          oppTier: oppPick?.tier ?? null,
          oppMs,
          oppAttempts,
        });
      }
    }

    for (let i = matchSamples.length - 1; i >= 0; i--) {
      samples.push(matchSamples[i]);
    }

    const res = match.state?.result;
    const youDelta = res ? (isP1 ? res.p1 : res.p2) : null;
    const xpEarned = res?.xpEarned ? (isP1 ? res.xpEarned.p1 : res.xpEarned.p2) : null;
    const reason = res?.reason ?? null;
    const durationSec = Math.max(
      0,
      Math.round(((match.updatedAt?.getTime?.() ?? match.createdAt.getTime()) - match.createdAt.getTime()) / 1000),
    );
    const roundsPlayed = indices.length;

    const outcome: "win" | "loss" | "draw" | "ongoing" | "unknown" =
      match.status !== "finished"
        ? "ongoing"
        : match.isDraw
          ? "draw"
          : match.winnerId === accountId
            ? "win"
            : match.winnerId
              ? "loss"
              : res?.outcome === "draw"
                ? "draw"
                : res?.outcome === (isP1 ? "p1" : "p2")
                  ? "win"
                  : res?.outcome
                    ? "loss"
                    : "unknown";

    const deltaRp = youDelta ? youDelta.delta : 0;

    if (match.status !== "finished") {
      ongoingCount++;
    } else if (mode === "friendly") {
      friendly.matches++;
      if (outcome === "win") friendly.wins++;
      else if (outcome === "loss") friendly.losses++;
      else if (outcome === "draw") friendly.draws++;
    } else {
      const bucket = mode === "bot" ? bot : pvp;
      bucket.matches++;
      if (outcome === "win") bucket.wins++;
      else if (outcome === "loss") bucket.losses++;
      else if (outcome === "draw") bucket.draws++;
      if (deltaRp > 0) bucket.rpGained += deltaRp;
      else if (deltaRp < 0) bucket.rpLost += Math.abs(deltaRp);
      bucket.netRp += deltaRp;

      if (youDelta) {
        rpSources.baseNetRp += youDelta.baseDelta ?? 0;
        rpSources.streakBonusRp += youDelta.streakBonus ?? 0;
        if ((youDelta.rpBoostBonus ?? 0) > 0) {
          rpSources.rpBoostBonusRp += youDelta.rpBoostBonus ?? 0;
          rpSources.boostedWins++;
        }
        if ((youDelta.topRankBonus ?? 0) > 0) {
          rpSources.topRankBonusRp += youDelta.topRankBonus ?? 0;
          rpSources.topRankWins++;
        }
        if (youDelta.rankProtected) rpSources.rankProtectedLosses++;
        if (youDelta.streakProtected) rpSources.streakProtectedLosses++;
        rpSources.totalBountyFromMatches += youDelta.bountyGain ?? 0;
        if (youDelta.colosseumWin) rpSources.colosseumWinsFromMatches++;
      }
      if (xpEarned) rpSources.totalXpFromMatches += xpEarned;

      if (reason === "forfeit") {
        if (outcome === "win") {
          forfeits.opponentForfeitWins++;
          if (roundsPlayed <= 1) forfeits.instantOpponentForfeitWins++;
          if (deltaRp > 0) forfeits.forfeitRpGained += deltaRp;
        } else if (outcome === "loss") {
          forfeits.selfForfeitLosses++;
          if (roundsPlayed <= 1) forfeits.instantSelfForfeits++;
        }
      }
    }

    const oppKey = isBot ? "~marine_bot" : oppId;
    let oppSummary = oppMap.get(oppKey);
    if (!oppSummary) {
      oppSummary = {
        opponentId: oppId,
        opponentUsername,
        isBot,
        matches: 0,
        rankedMatches: 0,
        friendlyMatches: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        rpGained: 0,
        rpLost: 0,
        netRp: 0,
        oppForfeits: 0,
        instantOppForfeits: 0,
        selfForfeits: 0,
        avgDurationSec: 0,
        totalDurationSec: 0,
        firstPlayedAt: match.createdAt,
        lastPlayedAt: match.createdAt,
      };
      oppMap.set(oppKey, oppSummary);
    }
    oppSummary.matches++;
    if (mode === "friendly") oppSummary.friendlyMatches++;
    else oppSummary.rankedMatches++;
    if (outcome === "win") oppSummary.wins++;
    else if (outcome === "loss") oppSummary.losses++;
    else if (outcome === "draw") oppSummary.draws++;
    if (mode !== "friendly" && match.status === "finished") {
      if (deltaRp > 0) oppSummary.rpGained += deltaRp;
      else if (deltaRp < 0) oppSummary.rpLost += Math.abs(deltaRp);
      oppSummary.netRp += deltaRp;
      if (reason === "forfeit") {
        if (outcome === "win") {
          oppSummary.oppForfeits++;
          if (roundsPlayed <= 1) oppSummary.instantOppForfeits++;
        } else if (outcome === "loss") {
          oppSummary.selfForfeits++;
        }
      }
    }
    oppSummary.totalDurationSec += durationSec;
    if (match.createdAt < oppSummary.firstPlayedAt) oppSummary.firstPlayedAt = match.createdAt;
    if (match.createdAt > oppSummary.lastPlayedAt) oppSummary.lastPlayedAt = match.createdAt;

    if (mIdx < 200) {
      matchHistory.push({
        id: match.id,
        createdAt: match.createdAt,
        endedAt: match.updatedAt ?? match.createdAt,
        durationSec,
        status: match.status,
        mode,
        botLevel: typeof match.state?.botLevel === "number" ? match.state.botLevel : null,
        outcome,
        reason,
        roundsPlayed,
        youLives: typeof youCard?.lives === "number" ? youCard.lives : null,
        oppLives: typeof oppCard?.lives === "number" ? oppCard.lives : null,
        opponentId: oppId,
        opponentUsername,
        opponentCardName,
        isBot,
        oppPoints: typeof oppCard?.rankPoints === "number" ? oppCard.rankPoints : null,
        oppRankName: oppCard?.rankName ?? null,
        oldPoints: youDelta?.oldPoints ?? null,
        newPoints: youDelta?.newPoints ?? null,
        deltaRp: youDelta ? youDelta.delta : null,
        baseDelta: youDelta?.baseDelta ?? null,
        streakBonus: youDelta?.streakBonus ?? null,
        rpBoostBonus: youDelta?.rpBoostBonus ?? null,
        topRankBonus: youDelta?.topRankBonus ?? null,
        rankProtected: Boolean(youDelta?.rankProtected),
        streakProtected: Boolean(youDelta?.streakProtected),
        oldStreak: youDelta?.oldStreak ?? null,
        newStreak: youDelta?.newStreak ?? null,
        bountyGain: youDelta?.bountyGain ?? null,
        xpEarned: xpEarned ?? null,
        colosseumWin: Boolean(youDelta?.colosseumWin),
        rounds: roundEntries,
      });
    }
  }

  const opponents: RankedOpponentSummary[] = [...oppMap.values()]
    .map(({ totalDurationSec, ...rest }) => ({
      ...rest,
      avgDurationSec: rest.matches > 0 ? Math.round(totalDurationSec / rest.matches) : 0,
    }))
    .sort((a, b) => b.matches - a.matches || Math.abs(b.netRp) - Math.abs(a.netRp));

  const answeredRounds = samples.length;
  let zeroMsCount = 0;
  let under500MsCount = 0;
  let under1000MsCount = 0;
  let under1500MsCount = 0;
  let totalMs = 0;
  const sortedMs: number[] = [];

  for (const s of samples) {
    if (s.responseMs === 0) zeroMsCount++;
    if (s.responseMs < 500) under500MsCount++;
    if (s.responseMs < 1000) under1000MsCount++;
    if (s.responseMs < 1500) under1500MsCount++;
    totalMs += s.responseMs;
    sortedMs.push(s.responseMs);
  }
  sortedMs.sort((a, b) => a - b);

  const fastestMs = sortedMs.length ? sortedMs[0] : null;
  const medianMs = sortedMs.length
    ? sortedMs.length % 2 === 1
      ? sortedMs[(sortedMs.length - 1) / 2]
      : Math.round((sortedMs[sortedMs.length / 2 - 1] + sortedMs[sortedMs.length / 2]) / 2)
    : null;
  const averageMs = sortedMs.length ? Math.round(totalMs / sortedMs.length) : null;
  const under1000Pct = answeredRounds > 0 ? Math.round((under1000MsCount / answeredRounds) * 100) : 0;

  const reasons: string[] = [];
  let verdict: "clean" | "suspicious" | "flagged" = "clean";

  if (zeroMsCount >= 2) {
    verdict = "flagged";
    reasons.push(`${zeroMsCount} rounds locked at 0ms (pre-start submission exploit).`);
  } else if (zeroMsCount === 1) {
    verdict = "suspicious";
    reasons.push("1 round locked at 0ms (pre-start submission timing).");
  }

  if (under500MsCount >= 2) {
    verdict = "flagged";
    reasons.push(`${under500MsCount} rounds answered in under 500ms (automated script speed).`);
  } else if (under500MsCount === 1 && verdict === "clean") {
    verdict = "suspicious";
    reasons.push("1 round answered in under 500ms.");
  }

  if (answeredRounds >= 5 && under1000Pct >= 40) {
    verdict = "flagged";
    reasons.push(`${under1000MsCount}/${answeredRounds} rounds (${under1000Pct}%) answered in under 1.00s.`);
  } else if ((answeredRounds >= 4 && under1000Pct >= 20) || under1000MsCount >= 3) {
    if (verdict === "clean") verdict = "suspicious";
    reasons.push(`${under1000MsCount}/${answeredRounds} rounds (${under1000Pct}%) answered in under 1.00s.`);
  }

  if (answeredRounds >= 5 && medianMs !== null && medianMs < 1100) {
    verdict = "flagged";
    reasons.push(`Median answer time is ${medianMs}ms across ${answeredRounds} rounds.`);
  } else if (answeredRounds >= 5 && medianMs !== null && medianMs < 1500 && verdict === "clean") {
    verdict = "suspicious";
    reasons.push(`Unusually fast median answer time (${medianMs}ms across ${answeredRounds} rounds).`);
  }

  // Detect forfeit win-trading / single-opponent boosting
  for (const opp of opponents) {
    if (!opp.isBot && opp.instantOppForfeits >= 3) {
      verdict = "flagged";
      reasons.push(
        `${opp.opponentUsername} forfeited in ≤1 round ${opp.instantOppForfeits} times (+${opp.netRp} net RP from ${opp.opponentUsername}).`,
      );
    } else if (!opp.isBot && opp.oppForfeits >= 4 && opp.netRp >= 150) {
      if (verdict === "clean") verdict = "suspicious";
      reasons.push(
        `${opp.opponentUsername} forfeited ${opp.oppForfeits}/${opp.rankedMatches} ranked games (+${opp.netRp} net RP).`,
      );
    } else if (!opp.isBot && opp.rankedMatches >= 10 && opp.wins / opp.rankedMatches >= 0.9 && opp.netRp >= 400) {
      if (verdict === "clean") verdict = "suspicious";
      reasons.push(
        `Farmed +${opp.netRp} net RP vs ${opp.opponentUsername} (${opp.wins}W–${opp.losses}L across ${opp.rankedMatches} ranked games).`,
      );
    }
  }

  const totalNetRp = pvp.netRp + bot.netRp;
  if (bot.matches >= 15 && bot.netRp >= 500 && totalNetRp > 0) {
    const botShare = Math.round((bot.netRp / Math.max(1, totalNetRp)) * 100);
    reasons.push(
      `Marine Bot share: +${bot.netRp.toLocaleString()} net RP across ${bot.matches} bot games (${botShare}% of net match RP).`,
    );
  }

  const fastestRounds = [...samples]
    .sort((a, b) => a.responseMs - b.responseMs || b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 20);
  const recentRounds = samples.slice(0, 30);

  return {
    audit: {
      ban,
      matchesScanned: matches.length,
      answeredRounds,
      zeroMsCount,
      under500MsCount,
      under1000MsCount,
      under1500MsCount,
      under1000Pct,
      fastestMs,
      medianMs,
      averageMs,
      verdict,
      reasons,
      fastestRounds,
      recentRounds,
    },
    telemetry: {
      matchesScanned: matches.length,
      ongoingCount,
      pvp,
      bot,
      friendly,
      rpSources,
      forfeits,
      opponents,
      matchHistory,
    },
  };
}

/** Only deliberately selected game data is returned. Never expose password hashes, sessions,
 * payment metadata, or other accounts' secrets. No backfills or writes on an inspection. */
export async function searchPlayers(query: string) {
  const term = query.trim().toLowerCase();
  if (!/^[a-z0-9_-]{2,24}$/.test(term)) throw new RequestProblem(400, "Search using 2–24 letters, numbers, underscores or dashes.");
  // Escape LIKE metacharacters so '_' is a literal username character.
  const escaped = term.replace(/[_%\\]/g, "\\$&");
  return db.select({ id: accounts.id, username: accounts.username })
    .from(accounts).where(sql`${accounts.usernameKey} LIKE ${`%${escaped}%`} ESCAPE '\\'`)
    .orderBy(accounts.usernameKey).limit(21);
}

export async function inspectPlayer(id: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new RequestProblem(400, "Invalid captain.");
  await ensureBattlePassTables();
  const [account] = await db.select({ id: accounts.id, username: accounts.username, createdAt: accounts.createdAt, character: accounts.equippedCharacter, berries: accounts.coins })
    .from(accounts).where(eq(accounts.id, id)).limit(1);
  if (!account) throw new RequestProblem(404, "Captain not found.");

  const [
    [progress],
    [ranked],
    [bounty],
    [adventure],
    characters,
    achievements,
    cosmetics,
    claims,
    purchases,
    chests,
    openings,
    daily,
    archive,
    clears,
    matches,
    ban,
    berryBySource,
    recentBerryLedger,
    xpBySource,
    recentXpLedger,
    redemptions,
    hints,
    outgoingFriends,
    incomingFriends,
    challengesRows,
    [answerStreakRow],
    dailyHonorsRows,
    colosseumWinsCount,
    activeSessionsCount,
    dailyBountyGains,
    activeCheckpoints,
    recentAdventureAttempts,
    recovery,
  ] = await Promise.all([
    db.select({
      xp: captainProgression.xp,
      premiumS1: captainProgression.premiumS1,
      premiumUnlockedAt: captainProgression.premiumUnlockedAt,
      premiumS2: captainProgression.premiumS2,
      premiumS2UnlockedAt: captainProgression.premiumS2UnlockedAt,
      hintTokens: captainProgression.hintTokens,
      doubleXpTokens: captainProgression.doubleXpTokens,
      doubleXpUntil: captainProgression.doubleXpUntil,
      doubleRpTokens: captainProgression.doubleRpTokens,
      doubleRpUntil: captainProgression.doubleRpUntil,
      streakProtectors: captainProgression.streakProtectors,
      nameColor: captainProgression.equippedNameColor,
      frame: captainProgression.equippedFrame,
      banner: captainProgression.equippedBanner,
      victory: captainProgression.equippedVictory,
      death: captainProgression.equippedDeath,
    }).from(captainProgression).where(eq(captainProgression.accountId, id)).limit(1),
    db.select({
      points: rankedProfiles.points,
      wins: rankedProfiles.wins,
      losses: rankedProfiles.losses,
      draws: rankedProfiles.draws,
      winStreak: rankedProfiles.winStreak,
      bestStreak: rankedProfiles.bestStreak,
      showdownStreak: rankedProfiles.showdownStreak,
      bounty: rankedProfiles.bounty,
      queuedAt: rankedProfiles.queuedAt,
      lastSeenAt: rankedProfiles.lastSeenAt,
      updatedAt: rankedProfiles.updatedAt,
    }).from(rankedProfiles).where(eq(rankedProfiles.accountId, id)).limit(1),
    db.select({ total: bounties.total, lastDay: bounties.lastDay }).from(bounties).where(eq(bounties.accountId, id)).limit(1),
    db.select({ completed: adventureProgress.completed }).from(adventureProgress).where(eq(adventureProgress.accountId, id)).limit(1),
    db.select({ id: characterUnlocks.characterId, source: characterUnlocks.source, unlockedAt: characterUnlocks.unlockedAt })
      .from(characterUnlocks).where(eq(characterUnlocks.accountId, id)).orderBy(desc(characterUnlocks.unlockedAt)),
    db.select({ id: achievementUnlocks.achievementId, unlockedAt: achievementUnlocks.unlockedAt })
      .from(achievementUnlocks).where(eq(achievementUnlocks.accountId, id)).orderBy(desc(achievementUnlocks.unlockedAt)),
    db.select({ kind: cosmeticUnlocks.kind, id: cosmeticUnlocks.itemId, unlockedAt: cosmeticUnlocks.unlockedAt })
      .from(cosmeticUnlocks).where(eq(cosmeticUnlocks.accountId, id)).orderBy(cosmeticUnlocks.kind, cosmeticUnlocks.itemId),
    db.select({ season: battlePassClaims.season, level: battlePassClaims.level, track: battlePassClaims.track, claimedAt: battlePassClaims.claimedAt })
      .from(battlePassClaims).where(eq(battlePassClaims.accountId, id)).orderBy(desc(battlePassClaims.season), battlePassClaims.track, battlePassClaims.level),
    db.select({ provider: battlePassPurchases.provider, status: battlePassPurchases.status, amountCents: battlePassPurchases.amountCents, createdAt: battlePassPurchases.createdAt })
      .from(battlePassPurchases).where(eq(battlePassPurchases.accountId, id)).orderBy(desc(battlePassPurchases.createdAt)).limit(20),
    db.select({ rarity: rewardChests.chestRarity, source: rewardChests.source, ref: rewardChests.ref, createdAt: rewardChests.createdAt, openedAt: rewardChests.openedAt })
      .from(rewardChests).where(eq(rewardChests.accountId, id)).orderBy(desc(rewardChests.createdAt)).limit(60),
    db.select({
      chest: treasureChestOpenings.chestRarity,
      reward: treasureChestOpenings.rewardRarity,
      character: treasureChestOpenings.characterId,
      duplicateCoins: treasureChestOpenings.duplicateCoins,
      cost: treasureChestOpenings.cost,
      createdAt: treasureChestOpenings.createdAt,
    }).from(treasureChestOpenings).where(eq(treasureChestOpenings.accountId, id)).orderBy(desc(treasureChestOpenings.createdAt)).limit(40),
    db.select({
      day: runs.dayKey,
      score: runs.score,
      solved: runs.solved,
      niche: runs.niche,
      mistakes: runs.mistakes,
      rank: runs.rank,
      createdAt: runs.createdAt,
    }).from(runs).where(eq(runs.accountId, id)).orderBy(desc(runs.dayKey)).limit(30),
    db.select({
      day: archiveRuns.dayKey,
      score: archiveRuns.score,
      solved: archiveRuns.solved,
      niche: archiveRuns.niche,
      mistakes: archiveRuns.mistakes,
      createdAt: archiveRuns.createdAt,
    }).from(archiveRuns).where(eq(archiveRuns.accountId, id)).orderBy(desc(archiveRuns.dayKey)).limit(30),
    db.select({ level: adventureClears.level, score: adventureClears.bestScore, clearedAt: adventureClears.clearedAt })
      .from(adventureClears).where(eq(adventureClears.accountId, id)).orderBy(desc(adventureClears.level)).limit(40),
    db.select({
      id: rankedMatches.id,
      player1Id: rankedMatches.player1Id,
      player2Id: rankedMatches.player2Id,
      status: rankedMatches.status,
      winnerId: rankedMatches.winnerId,
      isDraw: rankedMatches.isDraw,
      state: rankedMatches.state,
      createdAt: rankedMatches.createdAt,
      updatedAt: rankedMatches.updatedAt,
    }).from(rankedMatches).where(or(eq(rankedMatches.player1Id, id), eq(rankedMatches.player2Id, id))).orderBy(desc(rankedMatches.createdAt)).limit(1500),
    peekRankedBanInfo(id),
    safe(
      () =>
        db
          .select({
            source: coinLedger.source,
            entries: sql<number>`count(*)::int`,
            totalAmount: sql<number>`coalesce(sum(${coinLedger.amount}), 0)::int`,
          })
          .from(coinLedger)
          .where(eq(coinLedger.accountId, id))
          .groupBy(coinLedger.source),
      [],
    ),
    safe(
      () =>
        db
          .select({
            source: coinLedger.source,
            ref: coinLedger.ref,
            amount: coinLedger.amount,
            createdAt: coinLedger.createdAt,
          })
          .from(coinLedger)
          .where(eq(coinLedger.accountId, id))
          .orderBy(desc(coinLedger.createdAt))
          .limit(40),
      [],
    ),
    safe(
      () =>
        db
          .select({
            source: xpLedger.source,
            entries: sql<number>`count(*)::int`,
            totalAmount: sql<number>`coalesce(sum(${xpLedger.amount}), 0)::int`,
          })
          .from(xpLedger)
          .where(eq(xpLedger.accountId, id))
          .groupBy(xpLedger.source),
      [],
    ),
    safe(
      () =>
        db
          .select({
            source: xpLedger.source,
            ref: xpLedger.ref,
            amount: xpLedger.amount,
            createdAt: xpLedger.createdAt,
          })
          .from(xpLedger)
          .where(eq(xpLedger.accountId, id))
          .orderBy(desc(xpLedger.createdAt))
          .limit(40),
      [],
    ),
    safe(
      () =>
        db
          .select({ code: codeRedemptions.code, redeemedAt: codeRedemptions.redeemedAt })
          .from(codeRedemptions)
          .where(eq(codeRedemptions.accountId, id))
          .orderBy(desc(codeRedemptions.redeemedAt)),
      [],
    ),
    safe(
      () =>
        db
          .select({
            mode: hintUsages.mode,
            contextKey: hintUsages.contextKey,
            revealedClue: hintUsages.revealedClue,
            usedAt: hintUsages.usedAt,
          })
          .from(hintUsages)
          .where(eq(hintUsages.accountId, id))
          .orderBy(desc(hintUsages.usedAt))
          .limit(30),
      [],
    ),
    safe(
      () =>
        db
          .select({ friendId: rankedFriends.friendId, createdAt: rankedFriends.createdAt })
          .from(rankedFriends)
          .where(eq(rankedFriends.accountId, id)),
      [],
    ),
    safe(
      () =>
        db
          .select({ accountId: rankedFriends.accountId, createdAt: rankedFriends.createdAt })
          .from(rankedFriends)
          .where(eq(rankedFriends.friendId, id)),
      [],
    ),
    safe(
      () =>
        db
          .select({
            id: rankedChallenges.id,
            fromAccountId: rankedChallenges.fromAccountId,
            toAccountId: rankedChallenges.toAccountId,
            status: rankedChallenges.status,
            matchId: rankedChallenges.matchId,
            createdAt: rankedChallenges.createdAt,
          })
          .from(rankedChallenges)
          .where(or(eq(rankedChallenges.fromAccountId, id), eq(rankedChallenges.toAccountId, id)))
          .orderBy(desc(rankedChallenges.createdAt))
          .limit(40),
      [],
    ),
    safe(
      () =>
        db
          .select({ currentStreak: rankedAnswerStreaks.currentStreak })
          .from(rankedAnswerStreaks)
          .where(eq(rankedAnswerStreaks.accountId, id))
          .limit(1),
      [],
    ),
    safe(
      () =>
        db
          .select({ dayKey: rankedDailyHonors.dayKey, winners: rankedDailyHonors.winners })
          .from(rankedDailyHonors)
          .orderBy(desc(rankedDailyHonors.dayKey))
          .limit(60),
      [],
    ),
    safe(async () => {
      const reg = await db.execute<{ present: boolean }>(
        sql`SELECT to_regclass('public.colosseum_wins') IS NOT NULL AS present`,
      );
      if (!reg.rows[0]?.present) return 0;
      const r = await db.execute<{ cnt: number }>(
        sql`SELECT count(*)::int AS cnt FROM colosseum_wins WHERE account_id = ${id}::uuid`,
      );
      return Number(r.rows[0]?.cnt ?? 0);
    }, 0),
    safe(async () => {
      const r = await db
        .select({ cnt: sql<number>`count(*)::int` })
        .from(sessions)
        .where(and(eq(sessions.accountId, id), sql`${sessions.expiresAt} > now()`));
      return Number(r[0]?.cnt ?? 0);
    }, 0),
    safe(
      () =>
        db
          .select({ dayKey: bountyGains.dayKey, amount: bountyGains.amount })
          .from(bountyGains)
          .where(eq(bountyGains.accountId, id))
          .orderBy(desc(bountyGains.dayKey))
          .limit(20),
      [],
    ),
    safe(
      () =>
        db
          .select({ dayKey: checkpoints.dayKey, progress: checkpoints.progress })
          .from(checkpoints)
          .where(eq(checkpoints.accountId, id))
          .orderBy(desc(checkpoints.dayKey))
          .limit(5),
      [],
    ),
    safe(
      () =>
        db
          .select({
            id: adventureAttempts.id,
            level: adventureAttempts.level,
            status: adventureAttempts.status,
            createdAt: adventureAttempts.createdAt,
            updatedAt: adventureAttempts.updatedAt,
          })
          .from(adventureAttempts)
          .where(eq(adventureAttempts.accountId, id))
          .orderBy(desc(adventureAttempts.updatedAt))
          .limit(20),
      [],
    ),
    safe<AdminRecoveryInspect>(
      () => getAdminRecoveryInspect(id),
      {
        hasPersonalKey: false,
        personalKeyHint: null,
        personalKeyUpdatedAt: null,
        activeAdminCodeHint: null,
        activeAdminCodeExpiresAt: null,
      },
    ),
  ]);

  // Batch-resolve usernames for all referenced peer accounts (opponents, friends, challenges)
  const peerIds = new Set<string>();
  for (const m of matches) {
    const oppId = m.player1Id === id ? m.player2Id : m.player1Id;
    if (oppId && /^[0-9a-f-]{36}$/i.test(oppId)) peerIds.add(oppId);
  }
  for (const f of outgoingFriends) peerIds.add(f.friendId);
  for (const f of incomingFriends) peerIds.add(f.accountId);
  for (const c of challengesRows) {
    peerIds.add(c.fromAccountId === id ? c.toAccountId : c.fromAccountId);
  }
  peerIds.delete(id);

  const peerRows =
    peerIds.size > 0
      ? await db
          .select({ id: accounts.id, username: accounts.username, usernameKey: accounts.usernameKey })
          .from(accounts)
          .where(inArray(accounts.id, [...peerIds]))
      : [];
  const accountLookup = new Map(peerRows.map((r) => [r.id, { username: r.username, usernameKey: r.usernameKey }]));

  const { audit: rankedAudit, telemetry: rankedTelemetry } = analyzeRankedHistory(id, ban, matches, accountLookup);

  // Merge outgoing + incoming friend links
  const friendMap = new Map<string, { id: string; username: string; direction: "added" | "addedBy" | "mutual"; createdAt: Date }>();
  for (const f of outgoingFriends) {
    const peer = accountLookup.get(f.friendId);
    if (peer?.usernameKey?.startsWith("~")) continue;
    friendMap.set(f.friendId, {
      id: f.friendId,
      username: peer?.username ?? f.friendId.slice(0, 8),
      direction: "added",
      createdAt: f.createdAt,
    });
  }
  for (const f of incomingFriends) {
    const peer = accountLookup.get(f.accountId);
    if (peer?.usernameKey?.startsWith("~")) continue;
    const prev = friendMap.get(f.accountId);
    if (prev) {
      prev.direction = "mutual";
      if (f.createdAt < prev.createdAt) prev.createdAt = f.createdAt;
    } else {
      friendMap.set(f.accountId, {
        id: f.accountId,
        username: peer?.username ?? f.accountId.slice(0, 8),
        direction: "addedBy",
        createdAt: f.createdAt,
      });
    }
  }

  const recentHonors: Array<{ dayKey: string; placement: number }> = [];
  let dailyTop1Count = 0;
  let dailyTop3Count = 0;
  for (const h of dailyHonorsRows) {
    const idx = Array.isArray(h.winners) ? h.winners.indexOf(id) : -1;
    if (idx !== -1) {
      const placement = idx + 1;
      if (placement === 1) dailyTop1Count++;
      if (placement <= 3) dailyTop3Count++;
      recentHonors.push({ dayKey: h.dayKey, placement });
    }
  }

  const unopenedChests = chests.filter((c) => !c.openedAt);

  return {
    account: {
      ...account,
      activeSessionsCount,
    },
    recovery,
    progression: progress ?? null,
    levels: computeLevelProgress(progress?.xp ?? 0, isSeasonPremiumRow(progress, BATTLE_PASS_SEASON)),
    ranked: ranked ?? null,
    rankedAudit,
    rankedTelemetry,
    streaksAndHonors: {
      answerStreak: answerStreakRow?.currentStreak ?? 0,
      showdownStreak: ranked?.showdownStreak ?? 0,
      colosseumWins: colosseumWinsCount,
      dailyTop1Count,
      dailyTop3Count,
      recentHonors,
    },
    berryLedger: {
      bySource: [...berryBySource].sort((a, b) => b.totalAmount - a.totalAmount),
      recent: recentBerryLedger,
    },
    xpLedger: {
      bySource: [...xpBySource].sort((a, b) => b.totalAmount - a.totalAmount),
      recent: recentXpLedger,
    },
    codeRedemptions: redemptions,
    hintUsages: hints,
    friends: [...friendMap.values()].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    challenges: challengesRows.map((c) => {
      const sent = c.fromAccountId === id;
      const otherId = sent ? c.toAccountId : c.fromAccountId;
      return {
        id: c.id,
        direction: sent ? ("sent" as const) : ("received" as const),
        otherId,
        otherUsername: accountLookup.get(otherId)?.username ?? otherId.slice(0, 8),
        status: c.status,
        matchId: c.matchId,
        createdAt: c.createdAt,
      };
    }),
    dailyBounty: bounty?.total ?? 0,
    dailyBountyLastDay: bounty?.lastDay ?? null,
    dailyBountyGains,
    adventureCompleted: adventure?.completed ?? 0,
    recentAdventureAttempts,
    liveCheckpoints: activeCheckpoints.map((cp) => {
      const states = Object.values(cp.progress?.q ?? {});
      const solvedCount = states.filter((s) => s?.status === "solved").length;
      const expiredCount = states.filter((s) => s?.status === "expired").length;
      return {
        dayKey: cp.dayKey,
        solvedCount,
        expiredCount,
        completed: solvedCount + expiredCount >= 7,
      };
    }),
    characters,
    achievements,
    cosmetics,
    claims,
    purchases,
    unopenedChests,
    allRewardChests: chests,
    recentChestOpenings: openings,
    recentDaily: daily,
    recentArchive: archive,
    recentAdventureClears: clears,
    recentRanked: rankedTelemetry.matchHistory.slice(0, 20).map((m) => ({
      status: m.status,
      isDraw: m.outcome === "draw" ? 1 : 0,
      createdAt: m.createdAt,
      outcome: m.outcome,
    })),
  };
}
