/** Badges a captain can wear beside their name and on their player card, in the order they are filled in by default. */
export const BADGES = [
  { id: "corrida", name: "King of the Corrida", detail: "Top 3 of The Grand Corrida" },
  { id: "colosseum", name: "Colosseum Champion", detail: "Top 3 of a Colosseum tournament" },
  { id: "laugh-tale", name: "Laugh Tale", detail: "Reached the last island" },
  { id: "raid-boss", name: "Raid Boss Slayer", detail: "Defeated a Weekly Raid boss" },
  { id: "season", name: "Season rank", detail: "Your final rank that season" },
] as const;
export type BadgeId = (typeof BADGES)[number]["id"];
export const isBadgeId = (id: unknown): id is BadgeId => BADGES.some((b) => b.id === id);
/** No captain can wear more than this many at once. */
export const MAX_BADGES = 3;
/** What is worn right now. Until a captain chooses, it is the first three they own. */
export function wornBadges(owned: ReadonlySet<BadgeId>, saved: string | null | undefined): BadgeId[] {
  const pick = saved === null || saved === undefined ? BADGES.map((b) => b.id) : saved.split(",").filter(isBadgeId);
  return [...new Set(pick)].filter((id) => owned.has(id)).slice(0, MAX_BADGES);
}
