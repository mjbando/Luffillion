import type { Tier } from "@/data/tiers";
import type { BattleCharacterId, CharacterId } from "@/data/playable-characters";
import type { EquippedCosmetics } from "@/data/battle-pass";
import type { Captain } from "./voyage";
import type { PlayerDeltaBreakdown, RankTierInfo } from "./ranked";

export interface RankedPlayerCard {
  accountId: string;
  username: string;
  title: string;
  bounty: number;
  rankPoints: number;
  rankTier: RankTierInfo["id"];
  rankName: string;
  winStreak: number;
  wins: number;
  losses: number;
  draws: number;
  characterId: BattleCharacterId;
  lives: number;
  /** Season 1 Battle Pass cosmetics (name color / death / victory + level). */
  cosmetics?: EquippedCosmetics;
  /** Same object as `cosmetics`, kept for victory-animation + level access on the battle stage. */
  equipped?: EquippedCosmetics;
  /** Hint Tokens available to spend during this match (1 per match max). */
  hintTokens?: number;
  /** The celestial devil fruits this captain has won. They can turn up on their wheel in Devil Fruit Roulette. */
  fruits?: import("@/lib/celestial-fruits").WonFruit[];
}

export interface RankedRoundPick {
  answer: string;
  tier: Tier;
  answeredAt: number;
}

export interface RankedRoundState {
  questionId: string;
  startedAt: number;
  endsAt: number;
  p1EndsAt?: number;
  p2EndsAt?: number;
  p1BonusSeconds?: number;
  p2BonusSeconds?: number;
  p1?: RankedRoundPick | null;
  p2?: RankedRoundPick | null;
  p1Attempts: number;
  p2Attempts: number;
  /** How the answer was typed (see fair-play-rules). Never sent to clients. */
  p1Trace?: import("./fair-play-rules").Trace;
  p2Trace?: import("./fair-play-rules").Trace;
  resolvedAt?: number;
  /** Who lost a life this round ("both" when neither player answered). */
  loser?: "p1" | "p2" | "both" | null;
  /** Showdown round: when both answer, the less niche pull loses a life. */
  showdown?: boolean;
  /** Showdown only: "tier" = rarer pull won, "speed" = same rarity, the faster answer won (initiative). */
  decidedBy?: "tier" | "speed" | null;
  /** Bot battles only: the bot's planned answer (applied at answeredAt), or null if it will miss. Never sent to clients. */
  botPick?: RankedRoundPick | null;
}

export interface RankedMatchResult {
  outcome: "p1" | "p2" | "draw";
  reason: "knockout" | "rounds" | "forfeit";
  p1: PlayerDeltaBreakdown;
  p2: PlayerDeltaBreakdown;
  /** Achievement ids newly earned in this match: rank chests ("rank-<tier>") and berry achievements. */
  rewards?: { p1: string[]; p2: string[] };
  xpEarned?: { p1: number; p2: number };
  /** Legendary moments that happened for the first time in this battle. */
  moments?: { p1: string[]; p2: string[] };
}

export interface MatchBag { fruits: string[]; borrowed: boolean }
export interface MatchDeck { pirates: string[]; borrowed: boolean }

export interface RankedMatchState {
  mode?: "ranked" | "friendly" | "bot";
  /** Which battle the two captains voted for; matches from before the vote are Classic. */
  gameMode?: import("./ranked").RankedGameMode;
  /** Held before the first round. Matches from before the vote have none. */
  vote?: import("./ranked-vote").RankedVote;
  /** Battles outside Classic: when it opened, and what each captain reported. */
  arena?: { startedAt: number; /** Davy Back Fight: the five pirates each captain brought, and whether they were only borrowed. */ decks?: { p1: MatchDeck; p2: MatchDeck }; /** Devil Fruit Roulette: the fruits each captain can spin, and whether they were only lent. */ bags?: { p1: MatchBag; p2: MatchBag }; /** When the first captain reported. */ toldAt?: number; p1?: import("./ranked-vote").ArenaReport; p2?: import("./ranked-vote").ArenaReport };
  /** Bot battles: difficulty -1 to 0.95, fixed at the start from the captain's rank and win streak. */
  botLevel?: number;
  /** Bot battles: hand-set showdown answer chance (Bronze win streaks), overriding botLevel's. */
  botShowdownChance?: number;
  p1: RankedPlayerCard;
  p2: RankedPlayerCard;
  questionIds: string[];
  roundIndex: number;
  roundStartAt: number;
  roundEndAt: number;
  rounds: Record<number, RankedRoundState>;
  /** Consecutive normal rounds where both players answered correctly. */
  bothAnsweredStreak?: number;
  /** Players who were down to 1 life while their opponent had 3 (for the comeback achievement). */
  comeback?: { p1?: boolean; p2?: boolean };
  result?: RankedMatchResult;
}

export interface RankedRoundView {
  roundNumber: number;
  prompt: string;
  hint: string;
  phase: "intro" | "answering" | "reveal";
  startsAt: number;
  endsAt: number;
  bonusSeconds: number;
  yourPick: RankedRoundPick | null;
  opponentLocked: boolean;
  showdown: boolean;
}

export interface RankedRoundReveal {
  roundNumber: number;
  prompt: string;
  yourPick: RankedRoundPick | null;
  opponentPick: RankedRoundPick | null;
  loser: "you" | "opponent" | "both" | null;
  showdown: boolean;
  /** Showdown only: how a decided Showdown was won ("speed" = same rarity, first answer took initiative). */
  decidedBy: "tier" | "speed" | null;
  /** When the round opened (ms), so answer times can be shown. */
  startedAt: number;
}

export interface RankedMatchView {
  id: string;
  status: "active" | "finished";
  mode: "ranked" | "friendly" | "bot";
  youRole: "p1" | "p2";
  you: RankedPlayerCard;
  opponent: RankedPlayerCard;
  round: RankedRoundView | null;
  lastReveal: RankedRoundReveal | null;
  history: RankedRoundReveal[];
  /** The vote, while it is open or being revealed. */
  vote: import("./ranked-vote").RankedVoteView | null;
  gameMode: import("./ranked").RankedGameMode;
  /** Davy Back Fight only: the crews on both sides. */
  decks?: { you: MatchDeck; foe: MatchDeck } | null;
  /** Devil Fruit Roulette only: the fruits on both sides. */
  bags?: { you: MatchBag; foe: MatchBag } | null;
  /** How hard a bot plays, 0 to 1. Null against another captain. */
  botSkill: number | null;
  /** Progress toward the next Showdown (0 to RANKED_SHOWDOWN_STREAK). */
  showdownMeter: number;
  result: {
    outcome: "win" | "loss" | "draw";
    reason: "knockout" | "rounds" | "forfeit";
    you: PlayerDeltaBreakdown;
    opponent: PlayerDeltaBreakdown;
    rewards: string[];
    xpEarned?: number;
    moments?: string[];
  } | null;
}

export interface OnlinePlayerSummary {
  accountId: string;
  username: string;
  title: string;
  bounty: number;
  rankPoints: number;
  rankTier: RankTierInfo["id"];
  rankName: string;
  winStreak: number;
  characterId: CharacterId;
  inMatch: boolean;
  inQueue: boolean;
  cosmetics?: EquippedCosmetics;
}

/** A friend (or an exact-username search hit) for friendly battles. */
export interface FriendSummary extends OnlinePlayerSummary {
  online: boolean;
  isFriend: boolean;
}

export interface RankedFriendlyInviteView {
  id: string;
  direction: "incoming" | "outgoing";
  opponent: OnlinePlayerSummary;
  expiresAt: number;
}

export interface RankedLeaderboardEntry {
  rank: number;
  accountId: string;
  username: string;
  title: string;
  bounty: number;
  rankPoints: number;
  rankTier: RankTierInfo["id"];
  rankName: string;
  wins: number;
  losses: number;
  draws: number;
  winStreak: number;
  characterId: CharacterId;
  isYou: boolean;
  cosmetics?: EquippedCosmetics;
}

export interface RankedPublicAchievement {
  id: string;
  title: string;
  description: string;
  emblem: import("@/data/achievement-emblems").EmblemKind;
  unlockedAt: string;
}

export interface RankedPublicProfile {
  accountId: string;
  username: string;
  title: string;
  bounty: number;
  rankPoints: number;
  rankTier: RankTierInfo["id"];
  rankName: string;
  wins: number;
  losses: number;
  draws: number;
  winStreak: number;
  bestStreak: number;
  characterId: CharacterId;
  achievements: RankedPublicAchievement[];
  /** Where this captain finished in earlier seasons, newest first. */
  seasons?: RankedSeasonFinish[];
  /** The season badge this captain shows on their card. */
  seasonBadge?: RankedSeasonFinish | null;
  cosmetics?: EquippedCosmetics;
  /** True when this captain finished Top 3 in a Dressrosa Colosseum tournament. */
  colosseumWinner?: boolean;
}

export interface RankedSeasonFinish {
  season: number;
  tier: string;
  rankName: string;
  points: number;
  /** Place on the final leaderboard. */
  position: number | null;
  wins: number;
  losses: number;
  draws: number;
}

/** The highest-bounty captain, shown on the lobby's WANTED poster. */
export interface RankedMostWanted extends RankedPublicProfile {
  /** Position on the RP ladder (1 = top), or null if they've never played Ranked. */
  ladderPosition: number | null;
}

export interface RankedLobbyResponse {
  /** The result is still unaccepted. Resubmit the same report after this delay. */
  arenaRetryMs?: number;
  captain: Captain | null;
  profile: RankedPlayerCard | null;
  inQueue: boolean;
  onlineCount: number;
  /** Your friends list (online first). Nobody else is listed. */
  friends: FriendSummary[];
  /** Exact username match for the search box, or null. */
  searchResult: FriendSummary | null;
  friendlyInvites: RankedFriendlyInviteView[];
  activeMatch: RankedMatchView | null;
  recentMatches: RankedMatchView[];
  leaderboard: RankedLeaderboardEntry[];
  serverNow: number;
  /** True when returning a fast active-battle update without re-querying static lobby lists. */
  partial?: boolean;
  banNotice?: {
    username: string;
    message: string;
    bannedAt: string | null;
  } | null;
  feedback?: {
    kind: "correct" | "wrong";
    suggestion?: string | null;
    pick?: RankedRoundPick;
  };
}
