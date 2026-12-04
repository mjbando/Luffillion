import { BATTLE_PASS_MAX_PLACEMENT_LEVEL, cumulativeXpForLevel } from "@/data/battle-pass";

/** Historical activity used once when Captain Levels are introduced. */
export interface PlacementActivity {
  voyageXp: number;
  adventureXp: number;
  rankedXp: number;
  achievementXp: number;
  games: number;
  wins: number;
  achievements: number;
  activeDays: number;
}

// Level 15 is for established, consistent captains, not just a short burst of play.
export const PLACEMENT_LEVEL_15_REQUIREMENTS = { games: 30, wins: 15, achievements: 10, activeDays: 10 } as const;

export function calculatePlacementXp(activity: PlacementActivity): number {
  const xp = Math.max(0, Math.floor(activity.voyageXp + activity.adventureXp + activity.rankedXp + activity.achievementXp));
  const max = cumulativeXpForLevel(BATTLE_PASS_MAX_PLACEMENT_LEVEL);
  const r = PLACEMENT_LEVEL_15_REQUIREMENTS;
  const consistent = activity.games >= r.games && activity.wins >= r.wins &&
    activity.achievements >= r.achievements && activity.activeDays >= r.activeDays;
  // A player can continue earning Level 15 normally after this one-time placement.
  return Math.min(xp, consistent ? max : max - 1);
}
