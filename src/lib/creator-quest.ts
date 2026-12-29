import { RANKED_MODES, type VoteMode } from "./ranked-vote";
import type { ChestRarity } from "./treasure";
/**
 * The road to the Last Stop: nine challenges for one creator, in order. Only the stop they are parked at counts, and
 * one thing they do never moves them more than one stop. The raid boss is the exception: raids come and go, so beating
 * one counts whenever it happens, and the last stop is finished as soon as they reach it.
 */
export type CreatorPart = "fruit" | "skin" | "film";
export interface QuestStop { place: string; ask: string; how: string; need: number; /** What the number counts. */ unit: string; reward: { chest: ChestRarity } | { part: CreatorPart } }
export const QUEST_STOPS: readonly QuestStop[] = [
  { place: "Bus Depot", ask: "Play a match", how: "Finish any Ranked match. Win or lose, it counts.", need: 1, unit: "played", reward: { chest: "common" } },
  { place: "Victory Beach", ask: "Win a match", how: "Win any Ranked match.", need: 1, unit: "won", reward: { chest: "uncommon" } },
  { place: "Overlord’s Keep", ask: "Defeat a higher rank", how: "Beat an opponent whose rank is higher than yours. Bots always share your rank, so it has to be a real captain.", need: 1, unit: "defeated", reward: { chest: "rare" } },
  { place: "Tree of Knowledge", ask: "Give 10 Epic answers", how: "Epic or better. Type them in any Ranked match or the Daily Voyage.", need: 10, unit: "answers", reward: { chest: "epic" } },
  { place: "Mount Hat Trick", ask: "Win 3 matches in a row", how: "Any Ranked gamemode. A loss starts the count over.", need: 3, unit: "in a row", reward: { chest: "legendary" } },
  { place: "Stairway Summit", ask: "Rank up", how: "Climb to the next Ranked rank.", need: 1, unit: "climbed", reward: { chest: "mythic" } },
  { place: "Four Winds Isles", ask: "Win in every gamemode", how: "One win in each Ranked gamemode.", need: RANKED_MODES.length, unit: "gamemodes", reward: { part: "fruit" } },
  { place: "Shrine of the Name", ask: "Answer “Jack”", how: "Type Jack as a right answer in any Ranked match or the Daily Voyage.", need: 1, unit: "answered", reward: { part: "skin" } },
  { place: "Last Stop", ask: "Defeat a raid boss", how: "Beat the boss of a Weekly Raid. This one can be done early, but it can only be collected once every other stop is finished.", need: 1, unit: "defeated", reward: { part: "film" } },
];
export const QUEST_MODES: readonly VoteMode[] = RANKED_MODES.map((m) => m.id);
export interface QuestState { /** How many stops are finished. */ step: number; /** Progress at the one they are parked at. */ n: number; /** Gamemodes won, for the seventh. */ won: string[]; /** Which rewards have been collected. */ claimed: number[]; /** Has beaten a raid boss, whenever that was. */ boss?: boolean }
export interface CreatorQuest extends QuestState { skin: string; accountId: string; /** Has been shown the road. */ seen: boolean }
export type QuestEvent =
  | { is: "match"; result: "win" | "loss" | "draw"; /** Walked out of it themselves. */ left: boolean; mode: VoteMode | null; higher: boolean; rankUp: boolean }
  | { is: "answers"; epic: number; jack: boolean }
  | { is: "raid" };
/** What one event does. Returns the same object when it changes nothing. */
export function questNext(s: QuestState, e: QuestEvent): QuestState {
  const to = move(e.is === "raid" && !s.boss ? { ...s, boss: true } : s, e); return to.step === RAID_STOP && to.boss ? { ...to, step: to.step + 1, n: 0, won: [] } : to;
}
export const RAID_STOP = 8;
function move(s: QuestState, e: QuestEvent): QuestState {
  const stop = QUEST_STOPS[s.step]; if (!stop) return s; let n = s.n, won = s.won; const win = e.is === "match" && e.result === "win";
  switch (s.step) {
    case 0: if (e.is === "match" && !e.left) n = 1; break;
    case 1: if (win) n = 1; break;
    case 2: if (win && e.higher) n = 1; break;
    case 3: if (e.is === "answers") n += e.epic; break;
    case 4: if (win) n += 1; else if (e.is === "match" && e.result === "loss") n = 0; break;
    case 5: if (e.is === "match" && e.rankUp) n = 1; break;
    case 6: if (win && e.mode && !won.includes(e.mode)) { won = [...won, e.mode]; n = won.length; } break;
    case 7: if (e.is === "answers" && e.jack) n = 1; break;
  }
  if (n === s.n && won === s.won) return s;
  return n >= stop.need ? { ...s, step: s.step + 1, n: 0, won: [] } : { ...s, n, won };
}
/** Rewards that are waiting to be collected, in order. */
export const questWaiting = (s: Pick<QuestState, "step" | "claimed">) => QUEST_STOPS.map((_, i) => i).filter((i) => i < s.step && !s.claimed.includes(i));
export const stopOfPart = (p: CreatorPart) => QUEST_STOPS.findIndex((q) => "part" in q.reward && q.reward.part === p);
/** Answers that count for the quest, out of what somebody gave. */
export const questAnswers = (L: readonly { name?: string | null; tier?: string | null }[]) => ({ epic: L.filter((a) => a.tier === "epic" || a.tier === "luffillion").length, jack: L.some((a) => a.name === "Jack") });
