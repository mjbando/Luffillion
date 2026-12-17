import { TIER_CONFIG, type Tier } from "@/data/tiers";
import type { ParsedEntry } from "./daily";
import type { QState } from "./voyage";

// Grandfather the previously awarded niche tiers for this specific re-tiering.
// Call only with a checkpoint read from the database, never with a client payload.
const previousTiers: Readonly<Record<string, Tier>> = {
  Harald: "rare",
  Reuven: "rare",
  Candelle: "rare",
  Douzan: "epic",
  "Rocks D. Xebec": "luffillion",
};

export function savedDec17ImuRarity(day: string, questionId: string, match: ParsedEntry, saved: QState): { tier: Tier; points: number } | null {
  if (day !== "2026-12-17" || questionId !== "daily-dec17-04" || saved.status !== "solved" || saved.answer !== match.name) return null;
  const tier = previousTiers[match.name];
  if (!tier || saved.tier !== tier || saved.points !== TIER_CONFIG[tier].points) return null;
  return { tier, points: TIER_CONFIG[tier].points };
}
