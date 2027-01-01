/**
 * The Raid Boss Slayer achievement: for captains who won a Weekly Raid. One win, against any boss, is
 * enough, and it is kept through season resets like the other honors.
 */
export const RAID_BOSS_BADGE = "raid-boss-slayer";
/** Lists the achievement for everyone now that the Weekly Raid can be fought. */
export const RAID_LIVE = true;
/** Tries a captain gets each day without the season pass. With it there is no limit. */
export const RAID_FREE_ATTEMPTS = 1;

export const RAID_BOSS_ACHIEVEMENT = {
  id: RAID_BOSS_BADGE,
  title: "Raid Boss Slayer",
  description: "Defeated a boss in the Weekly Raid.",
  detail: "Any Weekly Raid boss counts. One win is enough, and it's yours for good.",
  emblem: "pirate-king" as const,
};

/** Imu can be fought until Thu Dec 31, 2026, 6:00 PM Eastern. After that she and her finisher can no longer be won. */
export const IMU_RAID_ENDS_AT = Date.parse("2026-12-31T18:00:00-05:00");
export const imuRaidOpen = (now: number = Date.now()) => now < IMU_RAID_ENDS_AT;
/**
 * Which version of the fight a raid was. The first evening's ("imu") had about half her health; those raids were undone
 * and don't count. The second ("imu-2") could be fought with computer crewmates; its wins stand. A page that was open since before the fix can't start or win the new one.
 */
export const IMU_FIGHT = "imu-3", IMU_FIGHT_VERSION = 3;
/** What beating her pays: all of it, the first time. */
export const IMU_RAID_PRIZES = [{ kind: "character", name: "Celestial Imu" }, { kind: "victory", name: "Domi Reversi" }, { kind: "devil_fruit", name: "Akuma no Mi" }] as const;

/** A weekly raid's place in the calendar. */
export interface RaidDates { opens: number; ends: number; opensText: string; endsText: string }
export const raidPhase = (r: RaidDates, now: number = Date.now()): "soon" | "open" | "over" => (now < r.opens ? "soon" : now < r.ends ? "open" : "over");
/**
 * When Loki's raid opens. It stays shut, with no date shown to anyone, until the owner says when: then put the moment
 * here, such as Date.parse("2027-01-08T18:00:00-05:00"), and it runs for one week from there. Never set it unasked.
 */
export const LOKI_RAID_OPENS_AT: number | null = null;
const inET = (t: number) => `${new Date(t).toLocaleString("en-US", { timeZone: "America/New_York", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).replace(" at ", ", ")} ET`;
/** One week from `opens`, or not in the calendar at all. */
export const lokiDates = (opens: number | null): RaidDates => (opens === null ? { opens: Infinity, ends: Infinity, opensText: "", endsText: "" } : { opens, ends: opens + 7 * 86_400_000, opensText: inET(opens), endsText: inET(opens + 7 * 86_400_000) });
export const LOKI_RAID: RaidDates = lokiDates(LOKI_RAID_OPENS_AT);
export const LOKI_FIGHT = "loki-1";
export const LOKI_FIGHT_VERSION = 1;
export const LOKI_CELESTIAL = "celestial-loki";
export const LOKI_RAID_PRIZES = [{ kind: "character", name: "Celestial Loki" }, { kind: "victory", name: "Ragnarök" }, { kind: "victory", name: "Ragnir: Worldbreaker" }] as const;
/** His second finisher, a Mythic. Winning the raid unlocks it, and it plays in place of Ragnarök while it is equipped. */
export const LOKI_FINISHER = "world-breaker";
/** Which raid the lobby should show. Between two raids it is the next one, still to come. */
export const currentRaid = (now: number = Date.now()): "imu" | "loki" => (now < IMU_RAID_ENDS_AT ? "imu" : "loki");
