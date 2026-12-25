/** Ranked Season 1: Sat Nov 28, 2026 2:00 PM EST to Thu Dec 24, 2026 6:00 PM EST. */
export const SEASON_1 = { number: 1, name: "Curse of Davy Jones", startsAt: Date.parse("2026-11-28T19:00:00Z"), endsAt: Date.parse("2026-12-24T23:00:00Z") } as const;

/**
 * Achievements start over each season. A season has its own set, with ids of its own, so nobody has
 * earned any of it when it opens, every reward can be paid again, and only play from `startsAt` on
 * counts. Nothing is deleted: old unlocks still own characters and tournament honors, and berries
 * left unclaimed from the season before are paid out automatically.
 */
export const ACHIEVEMENT_SEASON_2 = {
  number: 2,
  name: "Void Century",
  /** Thu Dec 24, 2026 8:00 PM EST: the set switches over by itself, with no deploy needed. */
  startsAt: Date.parse("2026-12-25T01:00:00Z"),
  /** The first Daily Voyage that counts. */
  firstDay: "2026-12-25",
  /** Sun Jan 24, 2027 6:00 PM EST. */
  endsAt: Date.parse("2027-01-24T23:00:00Z"),
} as const;

/** The ranked season on the clock. Between seasons this is still the one that just ended. */
export const rankedSeasonAt = (now: number = Date.now()) => now >= ACHIEVEMENT_SEASON_2.startsAt ? ACHIEVEMENT_SEASON_2 : SEASON_1;

export const achievementSeason = (now: number = Date.now()): 1 | 2 => now >= ACHIEVEMENT_SEASON_2.startsAt ? 2 : 1;
