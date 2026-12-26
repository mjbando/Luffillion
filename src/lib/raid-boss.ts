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
