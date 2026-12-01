import type { CharacterId } from "@/data/playable-characters";
import type { Tier } from "@/data/tiers";

export const CREATOR_USERNAME_KEY = "luffy";

/** Client-safe check so only captain "luffy" ever sees the Match Stats & Analytics button. */
export function isCreatorUsername(username?: string | null): boolean {
  return typeof username === "string" && username.trim().toLowerCase() === CREATOR_USERNAME_KEY;
}

export type AnalyticsGameFilter =
  | "all"
  | "ranked"
  | "ranked-pvp"
  | "ranked-friendly"
  | "ranked-bot"
  | "daily"
  | "archive"
  | "adventure";

export type AnalyticsTimeWindow = "all" | "1h" | "24h" | "7d";

export interface AnalyticsOnlineCaptain {
  accountId: string;
  username: string;
  characterId: CharacterId;
  rankPoints: number;
  rankName: string;
  inMatch: boolean;
  inQueue: boolean;
  lastSeenAt: string;
}

export interface AnalyticsQueuedCaptain {
  accountId: string;
  username: string;
  characterId: CharacterId;
  rankPoints: number;
  rankName: string;
  winStreak: number;
  queuedAt: string;
}

export interface AnalyticsRoundDetail {
  roundNumber: number;
  prompt: string;
  showdown: boolean;
  decidedBy: "tier" | "speed" | null;
  loser: "p1" | "p2" | "both" | null;
  p1Answer: string | null;
  p1Tier: Tier | null;
  p1TimeSec: number | null;
  p1Attempts: number;
  p2Answer: string | null;
  p2Tier: Tier | null;
  p2TimeSec: number | null;
  p2Attempts: number;
}

export interface AnalyticsMatchPlayer {
  accountId: string;
  username: string;
  characterId: CharacterId;
  rankPoints: number;
  rankName: string;
  lives: number;
  winStreak: number;
  deltaRp: number | null;
  isBot: boolean;
}

export interface OngoingRankedGame {
  id: string;
  mode: "ranked" | "friendly" | "bot";
  liveState: "live" | "stale";
  startedAt: string;
  updatedAt: string;
  durationSec: number;
  roundNumber: number;
  roundsCompleted: number;
  showdown: boolean;
  currentPrompt: string | null;
  roundEndsAtMs: number | null;
  p1Locked: boolean;
  p2Locked: boolean;
  p1: AnalyticsMatchPlayer;
  p2: AnalyticsMatchPlayer;
  rounds: AnalyticsRoundDetail[];
}

export interface OngoingDailyGame {
  accountId: string;
  username: string;
  characterId: CharacterId;
  dayKey: string;
  startedAt: string | null;
  lastActivityAt: string | null;
  currentQuestion: number;
  solvedCount: number;
  expiredCount: number;
  runningScore: number;
  timerActive: boolean;
}

export interface OngoingAdventureGame {
  id: string;
  accountId: string;
  username: string;
  characterId: CharacterId;
  level: number;
  levelName: string;
  cursor: number;
  solvedCount: number;
  score: number;
  startedAt: string;
  updatedAt: string;
  timerActive: boolean;
}

export interface AnalyticsVoyageLeg {
  questionIndex: number;
  prompt: string;
  answer: string | null;
  tier: Tier | null;
  points: number;
}

export interface AnalyticsAdventureLeg {
  questionIndex: number;
  prompt: string;
  answer: string | null;
  correct: boolean;
  points: number;
  attempts: number;
}

export type PastGameEntry =
  | {
      kind: "ranked";
      id: string;
      mode: "ranked" | "friendly" | "bot";
      startedAt: string;
      endedAt: string;
      durationSec: number;
      outcome: "p1" | "p2" | "draw";
      reason: "knockout" | "rounds" | "forfeit";
      roundsPlayed: number;
      p1: AnalyticsMatchPlayer;
      p2: AnalyticsMatchPlayer;
      rounds: AnalyticsRoundDetail[];
    }
  | {
      kind: "daily" | "archive";
      id: string;
      dayKey: string;
      playedAt: string;
      accountId: string | null;
      username: string;
      isGuest: boolean;
      characterId: CharacterId;
      score: number;
      solved: number;
      mistakes: number | null;
      rank: number | null;
      legs: AnalyticsVoyageLeg[];
    }
  | {
      kind: "adventure";
      id: string;
      accountId: string;
      username: string;
      characterId: CharacterId;
      level: number;
      levelName: string;
      status: "passed" | "failed" | "abandoned";
      score: number;
      solved: number;
      startedAt: string;
      endedAt: string;
      durationSec: number;
      legs: AnalyticsAdventureLeg[];
    };

export interface HourlyBucket {
  hourStartIso: string;
  ranked: number;
  daily: number;
  adventure: number;
  total: number;
}

export interface UtcHourOfDayBucket {
  utcHour: number;
  ranked: number;
  daily: number;
  adventure: number;
  total: number;
}

export interface DailyVolumeBucket {
  day: string;
  ranked: number;
  daily: number;
  adventure: number;
  total: number;
}

export interface MatchAnalyticsResponse {
  serverNow: number;
  livePulse: {
    onlineTotal: number;
    onlineCaptainsCount: number;
    onlineGuestsCount: number;
    inQueueCount: number;
    activeRankedLiveCount: number;
    activeRankedStaleCount: number;
    activeDailyCount: number;
    activeAdventureCount: number;
    solvesLast5m: number;
    onlineCaptains: AnalyticsOnlineCaptain[];
    queuedPlayers: AnalyticsQueuedCaptain[];
  };
  summary: {
    captainsTotal: number;
    completedGamesTotal: number;
    gamesLast24h: number;
    rankedTotal: number;
    rankedFinishedTotal: number;
    rankedLast24h: number;
    rankedPvpFinished: number;
    rankedFriendlyFinished: number;
    rankedBotFinished: number;
    rankedUniquePlayers: number;
    rankedAvgDurationSec: number;
    dailyRunsTotal: number;
    dailyRunsLast24h: number;
    dailyRunsSignedIn: number;
    dailyRunsGuest: number;
    archiveRunsTotal: number;
    archiveRunsLast24h: number;
    adventureAttemptsTotal: number;
    adventureFinishedTotal: number;
    adventureLast24h: number;
    adventurePassedTotal: number;
  };
  timeline: {
    last24Hours: HourlyBucket[];
    utcHoursOfDay: UtcHourOfDayBucket[];
    last14Days: DailyVolumeBucket[];
  };
  ongoing: {
    ranked: OngoingRankedGame[];
    daily: OngoingDailyGame[];
    adventure: OngoingAdventureGame[];
  };
  pastGames: {
    items: PastGameEntry[];
    totalMatching: number;
    hasMore: boolean;
    nextOffset: number;
  };
}
