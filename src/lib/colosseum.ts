import {
  COLOSSEUM_BARRIER_FINISHER,
  COLOSSEUM_HADOU_FINISHER,
  COLOSSEUM_HAKUBA_FINISHER,
  COLOSSEUM_KING_PUNCH_FINISHER,
  COLOSSEUM_THOR_FINISHER,
} from "@/data/colosseum-gladiators";
import { SEASON2_WEARER } from "@/data/battle-pass";

/** This is a wins leaderboard within Ranked, not a separate elimination mode. */
export const COLOSSEUM_DURATION_MS = 24 * 60 * 60 * 1000;
/** Monday, December 7, 2026 at 00:00 EST (UTC-5) through tournament close on Tuesday, December 8, 2026 at 6:00 PM EST. */
export const COLOSSEUM_TOURNAMENT_DAY_START_ISO = "2026-12-07T05:00:00.000Z";
/** Monday, December 7, 2026 at 6:00 PM EST (UTC-5) -> Tuesday, December 8, 2026 at 6:00 PM EST. */
export const COLOSSEUM_SCHEDULED_START_ISO = "2026-12-07T23:00:00.000Z";
export const COLOSSEUM_SCHEDULED_END_ISO = "2026-12-08T23:00:00.000Z";

/**
 * True throughout today's Dressrosa Colosseum Tournament Day (Dec 7 EST -> Dec 8 6:00 PM EST)
 * as well as whenever a live Colosseum event is active on the server.
 */
export function isColosseumTournamentDay(nowMs: number = Date.now(), liveEventActive = false): boolean {
  if (liveEventActive) return true;
  const startMs = Date.parse(COLOSSEUM_TOURNAMENT_DAY_START_ISO);
  const endMs = Date.parse(COLOSSEUM_SCHEDULED_END_ISO);
  return nowMs >= startMs && nowMs < endMs;
}
export const COLOSSEUM_SKIN = "afro-luffy";
export const COLOSSEUM_FINISHER = "colosseum-boxing";
export const COLOSSEUM_WINNER_BADGE = "colosseum-champion";
export const CHINJAO_DRILL_SKIN = "chinjao-drill";
export const CHINJAO_DRILL_FINISHER = "chinjao-drill-meteor";
export {
  COLOSSEUM_THOR_FINISHER,
  COLOSSEUM_KING_PUNCH_FINISHER,
  COLOSSEUM_BARRIER_FINISHER,
  COLOSSEUM_HAKUBA_FINISHER,
  COLOSSEUM_HADOU_FINISHER,
};

export const COLOSSEUM_WINNER_ACHIEVEMENT = {
  id: COLOSSEUM_WINNER_BADGE,
  title: "Colosseum Champion",
  description: "Finished Top 3 in the Dressrosa Colosseum 24-hour Ranked Tournament.",
  detail: "Exclusive tournament winner honor awarded only to the top 3 gladiators when a Dressrosa Colosseum tournament settles.",
  emblem: "colosseum-champion" as const,
};

export interface ColosseumPlaceReward {
  tier: "top3" | "top10" | "top25";
  berries: number;
  chestRarity: "legendary" | "epic" | null;
  skin: typeof COLOSSEUM_SKIN | null;
  victoryAnimation: typeof COLOSSEUM_FINISHER | null;
  winnerBadge: typeof COLOSSEUM_WINNER_BADGE | null;
}

export function colosseumRewardForPlace(place: number): ColosseumPlaceReward | null {
  if (!Number.isInteger(place) || place < 1 || place > 25) return null;
  if (place <= 3) {
    return {
      tier: "top3",
      berries: 1000,
      chestRarity: null,
      skin: COLOSSEUM_SKIN,
      victoryAnimation: COLOSSEUM_FINISHER,
      winnerBadge: COLOSSEUM_WINNER_BADGE,
    };
  }
  if (place <= 10) {
    return {
      tier: "top10",
      berries: 500,
      chestRarity: "legendary",
      skin: null,
      victoryAnimation: null,
      winnerBadge: null,
    };
  }
  return {
    tier: "top25",
    berries: 500,
    chestRarity: "epic",
    skin: null,
    victoryAnimation: null,
    winnerBadge: null,
  };
}
/** Keep the unlock when skins change, but never play character-bound finishers without their Mythic skin. */
export function effectiveVictoryAnimation(victory: string | null | undefined, character: string | null | undefined): string {
  if (victory === COLOSSEUM_FINISHER && character !== COLOSSEUM_SKIN) return "default";
  if (victory === CHINJAO_DRILL_FINISHER && character !== CHINJAO_DRILL_SKIN) return "default";
  if (victory === COLOSSEUM_THOR_FINISHER && character !== "colosseum-lucy") return "default";
  if (victory === COLOSSEUM_KING_PUNCH_FINISHER && character !== "colosseum-elizabello") return "default";
  if (victory === COLOSSEUM_BARRIER_FINISHER && character !== "colosseum-bartolomeo") return "default";
  if (victory === COLOSSEUM_HAKUBA_FINISHER && character !== "colosseum-cavendish") return "default";
  if (victory === COLOSSEUM_HADOU_FINISHER && character !== "colosseum-burgess") return "default";
  const wearer = victory ? SEASON2_WEARER[victory] : undefined;
  if (wearer && character !== wearer) return "default";
  return victory ?? "default";
}
export function effectiveDeathAnimation(death: string | null | undefined, _character?: string | null | undefined): string {
  return death === COLOSSEUM_FINISHER ? "default" : death ?? "default";
}
export function canEquipColosseumBoxing(itemId: string, character: string | null | undefined): boolean {
  if (itemId === COLOSSEUM_FINISHER) return character === COLOSSEUM_SKIN;
  if (itemId === CHINJAO_DRILL_FINISHER) return character === CHINJAO_DRILL_SKIN;
  return true;
}
export interface ColosseumEntry { place: number; username: string; wins: number; isYou: boolean }
export interface ColosseumViewerResult {
  place: number;
  wins: number;
  username: string;
  reward: ColosseumPlaceReward | null;
}
export interface ColosseumView {
  status: "unavailable" | "waiting" | "active" | "finished";
  startsAt?: string | null;
  endsAt: string | null;
  entries: ColosseumEntry[];
  creator: boolean;
  signedIn?: boolean;
  yourResult?: ColosseumViewerResult | null;
}

export interface ColosseumClock { starts_at: Date | null; ends_at: Date | null; settled_at: Date | null; clock: Date }
export function eventIsActive(row: ColosseumClock | null): boolean {
  return !!row?.starts_at && !!row.ends_at && !row.settled_at && row.clock >= row.starts_at && row.clock < row.ends_at;
}
/** A draw, friendly battle, or bot victory never earns tournament wins. */
export function eligibleWinner(mode: string | undefined, outcome: "p1" | "p2" | "draw", seasonOver: boolean): boolean {
  return !seasonOver && mode !== "friendly" && outcome !== "draw" && !(mode === "bot" && outcome === "p2");
}
