import type { GrandClashFighterId, GameModeId } from "../types";

export type GrandClashDivisionId =
  | "bronze"
  | "silver"
  | "gold"
  | "grand-line"
  | "new-world"
  | "emperor"
  | "pirate-king";

export interface DivisionInfo {
  id: GrandClashDivisionId;
  name: string;
  minRating: number;
  color: string;
  badge: string;
}

export const GRAND_CLASH_DIVISIONS: DivisionInfo[] = [
  { id: "bronze", name: "Bronze Rookie", minRating: 0, color: "#d97706", badge: "I" },
  { id: "silver", name: "Silver Buccaneer", minRating: 1000, color: "#94a3b8", badge: "II" },
  { id: "gold", name: "Gold Supernova", minRating: 1200, color: "#facc15", badge: "III" },
  { id: "grand-line", name: "Grand Line Veteran", minRating: 1400, color: "#38bdf8", badge: "IV" },
  { id: "new-world", name: "New World Commander", minRating: 1600, color: "#a855f7", badge: "V" },
  { id: "emperor", name: "Emperor of the Sea", minRating: 1800, color: "#f43f5e", badge: "VI" },
  { id: "pirate-king", name: "Pirate King", minRating: 2000, color: "#fde047", badge: "👑" },
];

export function getDivisionForRating(rating: number): DivisionInfo {
  let best = GRAND_CLASH_DIVISIONS[0];
  for (const d of GRAND_CLASH_DIVISIONS) {
    if (rating >= d.minRating) best = d;
  }
  return best;
}

export interface FighterMasteryRecord {
  fighterId: GrandClashFighterId;
  xp: number;
  level: number;
  matches: number;
  wins: number;
  kos: number;
  damageDealt: number;
  ultimatesLanded: number;
}

export interface GrandClashChallengeDef {
  id: string;
  cadence: "daily" | "weekly";
  title: string;
  description: string;
  target: number;
  rewardXp: number;
  rewardTitle?: string;
}

export const GRAND_CLASH_CHALLENGES: GrandClashChallengeDef[] = [
  {
    id: "daily_matches_3",
    cadence: "daily",
    title: "Set Sail for Battle",
    description: "Complete 3 Grand Clash matches in any mode.",
    target: 3,
    rewardXp: 180,
  },
  {
    id: "daily_kos_5",
    cadence: "daily",
    title: "Ring-Out Specialist",
    description: "Score 5 KOs across Grand Clash battles.",
    target: 5,
    rewardXp: 220,
  },
  {
    id: "daily_ultimate_1",
    cadence: "daily",
    title: "Awakened Willpower",
    description: "Land 1 Cinematic Ultimate Finisher.",
    target: 1,
    rewardXp: 160,
  },
  {
    id: "weekly_wins_10",
    cadence: "weekly",
    title: "Conqueror of the Waves",
    description: "Win 10 Grand Clash matches this week.",
    target: 10,
    rewardXp: 650,
    rewardTitle: "Wave Conqueror",
  },
  {
    id: "weekly_damage_1500",
    cadence: "weekly",
    title: "Relentless Barrage",
    description: "Deal 1,500% cumulative damage across battles.",
    target: 1500,
    rewardXp: 550,
    rewardTitle: "Relentless Striker",
  },
];

export interface GrandClashAchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCosmetic: string;
}

export const GRAND_CLASH_ACHIEVEMENTS: GrandClashAchievementDef[] = [
  {
    id: "first_victory",
    title: "First Grand Clash Victory",
    description: "Win your first battle in Grand Clash.",
    rewardCosmetic: "Title: East Blue Challenger",
  },
  {
    id: "parry_master",
    title: "Iron Observation",
    description: "Execute a Perfect Guard in combat.",
    rewardCosmetic: "Banner: Golden Observation Crest",
  },
  {
    id: "ultimate_finisher",
    title: "Willpower Unleashed",
    description: "Connect a full-power Ultimate Finisher.",
    rewardCosmetic: "KO Effect: Crimson Starburst",
  },
  {
    id: "crew_versatility",
    title: "All Hands on Deck",
    description: "Reach Mastery Level 2 with at least 3 different Straw Hat fighters.",
    rewardCosmetic: "Title: Straw Hat Tactician",
  },
  {
    id: "ranked_climber",
    title: "Into the Grand Line",
    description: "Reach 1,200+ Rating in Ranked Clash.",
    rewardCosmetic: "Banner: Supernova Fleet",
  },
];

export interface GrandClashRecentMatch {
  matchId: string;
  mode: GameModeId;
  stageId: string;
  fighterId: GrandClashFighterId;
  placement: number;
  won: boolean;
  kos: number;
  falls: number;
  damageDealt: number;
  ratingDelta: number;
  playedAt: string;
}

export interface GrandClashProfileSummary {
  ownerKey: string;
  displayName: string;
  clashLevel: number;
  clashXp: number;
  rankedRating: number;
  peakRating: number;
  seasonId: string;
  rankedWins: number;
  rankedLosses: number;
  totalMatches: number;
  totalWins: number;
  totalKos: number;
  totalDamageDealt: number;
  equippedTitle: string;
  unlockedTitles: string[];
  unlockedAchievements: string[];
  challengeProgress: Record<string, number>;
  mastery: Record<GrandClashFighterId, FighterMasteryRecord>;
  recentMatches: GrandClashRecentMatch[];
}

export interface GrandClashLeaderboardEntry {
  rank: number;
  displayName: string;
  rating: number;
  division: GrandClashDivisionId;
  wins: number;
  losses: number;
  mainFighter: GrandClashFighterId;
  title: string;
}

export function masteryLevelForXp(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(Math.max(0, xp) / 90)) + 1);
}

export function clashLevelForXp(xp: number): number {
  return Math.max(1, Math.floor(Math.max(0, xp) / 350) + 1);
}
