/**
 * The Laugh Tale badge: for captains who cleared level 100 of Adventure, the last island. Only
 * Adventure earns it; Daily Voyages, Ranked and shop purchases never do. It is saved as an
 * achievement unlock, so it is kept through season resets, even if Adventure itself starts over.
 */
export const LAUGH_TALE_BADGE = "laugh-tale";
export const LAUGH_TALE_LEVEL = 100;

export const LAUGH_TALE_ACHIEVEMENT = {
  id: LAUGH_TALE_BADGE,
  title: "Reached Laugh Tale",
  description: "Cleared all 100 Adventure levels and reached the last island.",
  detail: "Earned only in Adventure. Daily Voyages don't count toward it.",
  emblem: "pirate-king" as const,
};
