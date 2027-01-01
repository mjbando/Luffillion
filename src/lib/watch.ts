import type { BlockId } from "./colosseum";
import type { Tier } from "@/data/tiers";

/** One of the two captains being watched. */
export interface WatchSide { username: string; characterId: string; rank: string; rankName: string; /** Their standing in the tournament, when it is on. */ points?: number; place?: number; block?: BlockId }
export type WatchMode = "classic" | "showdown" | "davyback" | "roulette";
export const MODE_NAME: Record<WatchMode, string> = { classic: "Classic", showdown: "Execution Grounds", davyback: "Davy Back Fight", roulette: "Devil Fruit Roulette" };
export interface WatchCard { id: string; mode: WatchMode | null; p1: WatchSide; p2: WatchSide; /** Both are in the final 100. */ final: boolean; /** Hearts left, in Classic. */ lives: [number, number] | null; since: number; watching: number }
export interface WatchPick { answer: string; tier: Tier; seconds: number }
export interface WatchRound { n: number; prompt: string; p1: WatchPick | null; p2: WatchPick | null; loser: "p1" | "p2" | "both" | null; showdown: boolean }
/** What a captain did, a few seconds ago. `r` is who. */
export interface WatchMove { r: "p1" | "p2"; t: number; d: { k: string; [x: string]: unknown } }
export interface WatchView extends WatchCard {
  now: number; phase: "vote" | "live" | "over"; /** Everything before this has been handed over. */ next: number; moves: WatchMove[]; rounds: WatchRound[];
  round: { n: number; prompt: string; startsAt: number; endsAt: number; locked: [boolean, boolean]; showdown: boolean } | null;
  result: { winner: "p1" | "p2" | "draw"; forfeit: boolean } | null;
}
/** The bigger battles are shown this far behind, so nobody can be told what to answer. */
export const WATCH_DELAY_MS = 6000;
