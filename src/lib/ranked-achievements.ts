import type { ChestRarity } from "./treasure";
import { achievementSeason } from "./achievement-season";

import type { RankTierInfo } from "./ranked";

/**
 * Rank chests: reaching each rank pays out a reward chest once, kept unopened until the player
 * opens it. Bronze is free for every captain.
 */
export interface RankedAchievementDef {
  id: `rank-${RankTierInfo["id"]}`;
  tier: RankTierInfo["id"];
  title: string;
  description: string;
  detail: string;
  chest: ChestRarity;
}

const rankChest = (tier: RankTierInfo["id"], name: string, chest: ChestRarity, detail: string): RankedAchievementDef => ({
  id: `rank-${tier}`,
  tier,
  title: `${name} Rank`,
  description: tier === "bronze" ? "Every captain starts in Bronze: this chest is on the house." : `Reach ${name} rank in Ranked.`,
  detail,
  chest,
});

export const RANKED_ACHIEVEMENTS: readonly RankedAchievementDef[] = [
  rankChest("bronze", "Bronze", "uncommon", "A free welcome chest for every captain."),
  rankChest("silver", "Silver", "uncommon", "Reach 300 RP. Ranked and bot battles both count."),
  rankChest("gold", "Gold", "rare", "Reach 800 RP. Ranked and bot battles both count."),
  rankChest("platinum", "Platinum", "epic", "Reach 1,600 RP. Ranked and bot battles both count."),
  rankChest("diamond", "Diamond", "epic", "Reach 3,000 RP. Ranked and bot battles both count."),
  rankChest("champion", "Champion", "legendary", "Reach 5,000 RP. Ranked and bot battles both count."),
  rankChest("legend", "Legend I", "mythic", "Reach 7,500 RP. Ranked and bot battles both count."),
  rankChest("legend2", "Legend II", "mythic", "Reach 9,000 RP. Ranked and bot battles both count."),
  rankChest("legend3", "Legend III", "mythic", "Reach 10,500 RP. Ranked and bot battles both count."),
  rankChest("legend4", "Legend IV", "mythic", "Reach 12,000 RP. Ranked and bot battles both count."),
  rankChest("legend5", "Legend V", "mythic", "Reach 13,500 RP. Ranked and bot battles both count."),
  rankChest("immortal", "Immortal", "mythic", "Reach 15,000 RP. Ranked and bot battles both count. Earns a free next-season pass entitlement."),
];

/** Rank tier of a rank chest. From Season 2 on the ref starts with its season ("s2:gold"). */
export const rankOfChestRef = (ref: string) => ref.replace(/^s\d+:/, "");
/** reward_chests.source for rank chests (ref = rank tier id). */
export const RANK_CHEST_SOURCE = "ranked-rank";
/** reward_chests.source for the retired win-streak chests (ref = old achievement id). */
export const RANKED_REWARD_SOURCE = "ranked-ach";
const LEGACY_STREAK_CHEST_TITLES: Record<string, string> = {
  "ranked-streak-3": "Winning Streak",
  "ranked-streak-5": "Unbeatable Crew",
  "ranked-streak-10": "Conqueror's Haki",
};

export interface RankedAchievementStatus extends RankedAchievementDef {
  unlocked: boolean;
  unlockedAt: string | null;
  /** RP needed to reach this rank. */
  minPoints: number;
  /** The captain's current RP, capped at minPoints. */
  progress: number;
  /** Id of the reward chest if it is still waiting to be opened. */
  unopenedChestId: string | null;
}

export interface UnopenedChest {
  id: string;
  chestRarity: ChestRarity | "celestial";
  source: string;
  ref: string;
  label: string;
  createdAt: string;
}

export function rewardChestLabel(source: string, ref: string): string {
  if (source === RANK_CHEST_SOURCE) {
    const def = RANKED_ACHIEVEMENTS.find((a) => a.tier === rankOfChestRef(ref));
    if (def) return `Ranked · ${def.title}`;
  }
  if (source === RANKED_REWARD_SOURCE && LEGACY_STREAK_CHEST_TITLES[ref]) return `Ranked · ${LEGACY_STREAK_CHEST_TITLES[ref]}`;
  if (source === "battle_pass") {
    const [season, track, lvl] = ref.split(":");
    if (season === "s2" && lvl) return `Season II · ${track === "paid" ? "Pass" : "Free"} tier ${lvl}`;
    return lvl ? `Season Pass · ${track === "paid" ? "Premium " : "Free "}Lv. ${lvl}` : "Season Pass";
  }
  if (source === "celestial-bonus") return "A rare find inside another chest";
  if (source === "colosseum" && ref === "grand-corrida") return "The Grand Corrida";
  if (source === "colosseum") {
    const [, place] = ref.split(":");
    return place ? `Colosseum Tournament · #${place}` : "Colosseum Tournament";
  }
  if (source === "code") return `Code · ${ref.split(":")[0]}`;
  if (source === "compensation") return "Gift · Sorry for the Downtime!";
  return "Reward";
}

export interface ColosseumHonorStatus {
  id: string;
  title: string;
  description: string;
  detail: string;
  unlocked: boolean;
  unlockedAt: string | null;
}

/**
 * Ranked achievements that pay berries (the chest currency). Unlocks are recorded in
 * achievement_unlocks under these ids; the reward is claimed into the berry ledger
 * (source "ranked-badge", ref = id), so it can only ever be paid once.
 */
export type RankedBerryGoal = "wins" | "streak" | "answer-streak" | "comeback" | "day-most-wanted" | "day-top3" | "luffillion" | "giant-slayer" | "showdowns" | "crew" | "straw-hats" | "pvp-wins" | "flawless" | "chests" | "recruits";

/** The base version of every Straw Hat: owning all of them earns "Straw Hat Crew". */
export const STRAW_HAT_CREW = ["luffy", "zoro", "nami", "usopp", "sanji", "chopper", "robin", "franky", "brook", "jinbe-warlord"] as const;
export interface RankedBerryAchievementDef {
  id: string;
  title: string;
  description: string;
  detail: string;
  berries: number;
  goal: RankedBerryGoal;
  target: number;
}

export const RANKED_BERRY_ACHIEVEMENTS: readonly RankedBerryAchievementDef[] = [
  { id: "ranked-wins-1", goal: "wins", target: 1, berries: 50, title: "First Blood",
    description: "Win a ranked battle.",
    detail: "Any ranked win counts, including bot battles. Friendly battles don't." },
  { id: "ranked-wins-10", goal: "wins", target: 10, berries: 100, title: "Rising Rookie",
    description: "Win 10 ranked battles.",
    detail: "Total ranked wins, not in a row. Bot battles count; friendly battles don't." },
  { id: "ranked-wins-50", goal: "wins", target: 50, berries: 250, title: "Supernova",
    description: "Win 50 ranked battles.",
    detail: "Total ranked wins, not in a row. Bot battles count; friendly battles don't." },
  { id: "ranked-wins-100", goal: "wins", target: 100, berries: 1_000, title: "Pirate Emperor",
    description: "Win 100 ranked battles.",
    detail: "Total ranked wins, not in a row. Bot battles count; friendly battles don't." },
  { id: "ranked-streak-3", goal: "streak", target: 3, berries: 100, title: "Winning Streak",
    description: "Win 3 ranked battles in a row.",
    detail: "Three ranked wins without a loss in between. Bot battles count; draws don't break the streak; friendly battles don't count." },
  { id: "ranked-streak-5", goal: "streak", target: 5, berries: 200, title: "Unbeatable Crew",
    description: "Win 5 ranked battles in a row.",
    detail: "Five ranked wins without a loss in between. Bot battles count; draws don't break the streak; friendly battles don't count." },
  { id: "ranked-streak-10", goal: "streak", target: 10, berries: 500, title: "Conqueror's Haki",
    description: "Win 10 ranked battles in a row.",
    detail: "Ten ranked wins without a loss in between. Bot battles count; draws don't break the streak; friendly battles don't count." },
  { id: "ranked-answers-10", goal: "answer-streak", target: 10, berries: 50, title: "Sharp Mind",
    description: "Get 10 answers correct in a row.",
    detail: "Ranked and bot battles count, even across matches. A wrong guess or missed question breaks your streak. Friendly battles don't count." },
  { id: "ranked-answers-25", goal: "answer-streak", target: 25, berries: 100, title: "Walking Encyclopedia",
    description: "Get 25 answers correct in a row.",
    detail: "Ranked and bot battles count, even across matches. A wrong guess or missed question breaks your streak. Friendly battles don't count." },
  { id: "ranked-answers-50", goal: "answer-streak", target: 50, berries: 250, title: "Lore Master",
    description: "Get 50 answers correct in a row.",
    detail: "Ranked and bot battles count, even across matches. A wrong guess or missed question breaks your streak. Friendly battles don't count." },
  { id: "ranked-answers-100", goal: "answer-streak", target: 100, berries: 500, title: "Unstoppable Mind",
    description: "Get 100 answers correct in a row.",
    detail: "Ranked and bot battles count, even across matches. A wrong guess or missed question breaks your streak. Friendly battles don't count." },
  { id: "ranked-comeback", goal: "comeback", target: 1, berries: 100, title: "Never Give Up",
    description: "Win a ranked battle after being down to 1 life while your opponent had all 3.",
    detail: "Fall to your last life while your opponent still has 3, then come back and win. Ranked battles only." },
  { id: "ranked-day-most-wanted", goal: "day-most-wanted", target: 1, berries: 1_000, title: "Most Wanted at Dawn",
    description: "End the day as the Most Wanted captain (#1 on the ranked leaderboard).",
    detail: "Be #1 on the ranked leaderboard when the day ends at midnight Eastern. It's awarded the next time you open your achievements." },
  { id: "ranked-day-top3", goal: "day-top3", target: 1, berries: 500, title: "Podium Finish",
    description: "End the day in the top 3 of the ranked leaderboard.",
    detail: "Be in the top 3 of the ranked leaderboard when the day ends at midnight Eastern. It's awarded the next time you open your achievements." },
  { id: "ranked-luffillion", goal: "luffillion", target: 1, berries: 300, title: "One in a Luffillion",
    description: "Land a One in a Luffillion answer in a ranked battle.",
    detail: "Any 100-point pull in a ranked or bot battle counts. Friendly battles don't." },
  { id: "ranked-giant-slayer", goal: "giant-slayer", target: 1, berries: 250, title: "Giant Slayer",
    description: "Win a ranked battle against an opponent in a higher rank.",
    detail: "Your opponent's rank must be above yours when the battle starts." },
  { id: "ranked-showdowns-3", goal: "showdowns", target: 3, berries: 100, title: "Showdown King",
    description: "Win 3 Showdowns in a row.",
    detail: "Ranked Showdowns only. Losing a Showdown resets the count; a standoff doesn't." },
  { id: "crew-5", goal: "crew", target: 5, berries: 100, title: "Crew Assembled",
    description: "Unlock 5 characters.",
    detail: "Every character you own counts, from chests or old achievements. Your starting Luffy doesn't." },
  { id: "crew-10", goal: "crew", target: 10, berries: 250, title: "Growing Fleet",
    description: "Unlock 10 characters.",
    detail: "Every character you own counts, from chests or old achievements. Your starting Luffy doesn't." },
  { id: "crew-25", goal: "crew", target: 25, berries: 500, title: "Grand Fleet",
    description: "Unlock 25 characters.",
    detail: "Every character you own counts, from chests or old achievements. Your starting Luffy doesn't." },
  { id: "straw-hat-crew", goal: "straw-hats", target: STRAW_HAT_CREW.length, berries: 1_000, title: "Straw Hat Crew",
    description: "Recruit the whole Straw Hat crew.",
    detail: "The base version of every Straw Hat: Luffy, Zoro, Nami, Usopp, Sanji, Chopper, Robin, Franky, Brook and Jinbe. Other forms don't count." },
];

const ANY_WIN = "Total ranked wins this season, not in a row. Bot battles count; friendly battles don't.";
const IN_A_ROW = "Bot battles count; draws don't break the streak; friendly battles don't count.";
const ANSWERS = "Ranked and bot battles count, even across matches. A wrong guess or missed question breaks your streak. Friendly battles don't count.";
const ranked2 = (id: string, goal: RankedBerryGoal, target: number, berries: number, title: string, description: string, detail: string): RankedBerryAchievementDef =>
  ({ id: `s2-${id}`, goal, target, berries, title, description, detail });

/** Season 2. Counts only what happens after the season starts (see achievement-season.ts). */
export const SEASON_2_RANKED_ACHIEVEMENTS: readonly RankedBerryAchievementDef[] = [
  ranked2("ranked-wins-1", "wins", 1, 50, "First Blood", "Win a ranked battle.", "Any ranked win counts, including bot battles. Friendly battles don't."),
  ranked2("ranked-wins-10", "wins", 10, 100, "Rising Rookie", "Win 10 ranked battles.", ANY_WIN),
  ranked2("ranked-wins-25", "wins", 25, 200, "Supernova", "Win 25 ranked battles.", ANY_WIN),
  ranked2("ranked-wins-50", "wins", 50, 300, "Warlord of the Sea", "Win 50 ranked battles.", ANY_WIN),
  ranked2("ranked-wins-100", "wins", 100, 1_000, "Pirate Emperor", "Win 100 ranked battles.", ANY_WIN),
  ranked2("ranked-pvp-10", "pvp-wins", 10, 300, "Real Rivals", "Win 10 ranked battles against real players.", "Bot battles and friendly battles don't count."),
  ranked2("ranked-streak-3", "streak", 3, 100, "Winning Streak", "Win 3 ranked battles in a row.", IN_A_ROW),
  ranked2("ranked-streak-5", "streak", 5, 200, "Unbeatable Crew", "Win 5 ranked battles in a row.", IN_A_ROW),
  ranked2("ranked-streak-10", "streak", 10, 500, "Conqueror's Haki", "Win 10 ranked battles in a row.", IN_A_ROW),
  ranked2("ranked-flawless", "flawless", 1, 100, "Untouchable", "Win a ranked battle without losing a life.", "Finish with all 3 lives. Bot battles count; wins by forfeit and friendly battles don't."),
  ranked2("ranked-answers-10", "answer-streak", 10, 50, "Sharp Mind", "Get 10 answers correct in a row.", ANSWERS),
  ranked2("ranked-answers-25", "answer-streak", 25, 100, "Walking Encyclopedia", "Get 25 answers correct in a row.", ANSWERS),
  ranked2("ranked-answers-50", "answer-streak", 50, 250, "Lore Master", "Get 50 answers correct in a row.", ANSWERS),
  ranked2("ranked-answers-100", "answer-streak", 100, 500, "Unstoppable Mind", "Get 100 answers correct in a row.", ANSWERS),
  ranked2("ranked-comeback", "comeback", 1, 100, "Never Give Up", "Win a ranked battle after being down to 1 life while your opponent had all 3.", "Fall to your last life while your opponent still has 3, then come back and win. Ranked battles only."),
  ranked2("ranked-luffillion", "luffillion", 1, 300, "One in a Luffillion", "Land a One in a Luffillion answer in a ranked battle.", "Any 100-point pull in a ranked or bot battle counts. Friendly battles don't."),
  ranked2("ranked-giant-slayer", "giant-slayer", 1, 250, "Giant Slayer", "Win a ranked battle against an opponent in a higher rank.", "Your opponent's rank must be above yours when the battle starts."),
  ranked2("ranked-showdowns-3", "showdowns", 3, 100, "Showdown King", "Win 3 Showdowns in a row.", "Ranked Showdowns only. Losing a Showdown resets the count; a standoff doesn't."),
  ranked2("ranked-day-top3", "day-top3", 1, 500, "Podium Finish", "End the day in the top 3 of the ranked leaderboard.", "Be in the top 3 of the ranked leaderboard when the day ends at midnight Eastern. It's awarded the next time you open your achievements."),
  ranked2("ranked-day-most-wanted", "day-most-wanted", 1, 1_000, "Most Wanted at Dawn", "End the day as the Most Wanted captain (#1 on the ranked leaderboard).", "Be #1 on the ranked leaderboard when the day ends at midnight Eastern. It's awarded the next time you open your achievements."),
  ranked2("chests-5", "chests", 5, 100, "Treasure Hunter", "Open 5 Treasure Chests.", "Every chest you open this season counts, bought or earned."),
  ranked2("chests-20", "chests", 20, 300, "Treasure Fleet", "Open 20 Treasure Chests.", "Every chest you open this season counts, bought or earned."),
  ranked2("recruits-5", "recruits", 5, 200, "Fresh Faces", "Recruit 5 new characters.", "Characters you didn't own before. The ones you already have stay yours, but only new ones count."),
  ranked2("recruits-15", "recruits", 15, 500, "Grand Fleet", "Recruit 15 new characters.", "Characters you didn't own before. The ones you already have stay yours, but only new ones count."),
];

/** The ranked set captains are working on right now. */
export const activeRankedAchievements = (now?: number): readonly RankedBerryAchievementDef[] =>
  achievementSeason(now) === 2 ? SEASON_2_RANKED_ACHIEVEMENTS : RANKED_BERRY_ACHIEVEMENTS;
/** Looks a ranked achievement up in every season. */
export const rankedAchievementById = (id: string) => RANKED_BERRY_ACHIEVEMENTS.find((a) => a.id === id) ?? SEASON_2_RANKED_ACHIEVEMENTS.find((a) => a.id === id);
/** Id of the running season's one-off achievement for a goal ("comeback", "luffillion", …). */
export const rankedAchievementFor = (goal: RankedBerryGoal, now?: number): string | null => activeRankedAchievements(now).find((a) => a.goal === goal)?.id ?? null;
/** Goals that aren't decided by a single battle, so the results screen never announces them. */
export const OUTSIDE_BATTLE_GOALS: readonly RankedBerryGoal[] = ["crew", "straw-hats", "day-most-wanted", "day-top3", "chests", "recruits"];

export interface RankedBerryAchievementStatus extends RankedBerryAchievementDef {
  unlocked: boolean;
  unlockedAt: string | null;
  claimed: boolean;
  progress: number;
}

/** Bounty milestones: reaching each bounty total pays berries once (claimed in the Ranked menu). */
export const BOUNTY_MILESTONES: readonly { bounty: number; berries: number }[] = [
  { bounty: 50_000, berries: 50 },
  { bounty: 100_000, berries: 50 },
  { bounty: 250_000, berries: 100 },
  { bounty: 500_000, berries: 100 },
  { bounty: 1_000_000, berries: 250 },
  { bounty: 1_500_000, berries: 250 },
  { bounty: 2_000_000, berries: 500 },
  { bounty: 3_000_000, berries: 500 },
  { bounty: 5_000_000, berries: 1_000 },
];

export interface MilestoneStatus { bounty: number; berries: number; reached: boolean; claimed: boolean }
export interface MilestoneReport { bounty: number; milestones: MilestoneStatus[] }
