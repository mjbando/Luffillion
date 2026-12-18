import {
  COLOSSEUM_BARRIER_FINISHER,
  COLOSSEUM_HADOU_FINISHER,
  COLOSSEUM_HAKUBA_FINISHER,
  COLOSSEUM_KING_PUNCH_FINISHER,
  COLOSSEUM_THOR_FINISHER,
} from "@/data/colosseum-gladiators";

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
export const EMET_SKIN = "emet";
export const EMET_FINISHER = "emet-haki-knot";
export const BEAST_LUFFY_SKIN = "beast-luffy";
export const BEAST_LUFFY_FINISHER = "beast-storm-wrath";
export const NIKA_SKIN = "nika";
export const NIKA_FINISHER = "nika-bonfire-dance";
export const SEASON2_FINISHERS = [EMET_FINISHER, BEAST_LUFFY_FINISHER, NIKA_FINISHER] as const;
export type Season2FinisherId = (typeof SEASON2_FINISHERS)[number];
export function isSeason2Finisher(id: string | null | undefined): id is Season2FinisherId {
  return id === EMET_FINISHER || id === BEAST_LUFFY_FINISHER || id === NIKA_FINISHER;
}
export function requiredCharacterForVictory(itemId: string | null | undefined): string | null {
  if (itemId === COLOSSEUM_FINISHER) return COLOSSEUM_SKIN;
  if (itemId === CHINJAO_DRILL_FINISHER) return CHINJAO_DRILL_SKIN;
  if (itemId === COLOSSEUM_THOR_FINISHER) return "colosseum-lucy";
  if (itemId === COLOSSEUM_KING_PUNCH_FINISHER) return "colosseum-elizabello";
  if (itemId === COLOSSEUM_BARRIER_FINISHER) return "colosseum-bartolomeo";
  if (itemId === COLOSSEUM_HAKUBA_FINISHER) return "colosseum-cavendish";
  if (itemId === COLOSSEUM_HADOU_FINISHER) return "colosseum-burgess";
  if (itemId === EMET_FINISHER) return EMET_SKIN;
  if (itemId === BEAST_LUFFY_FINISHER) return BEAST_LUFFY_SKIN;
  if (itemId === NIKA_FINISHER) return NIKA_SKIN;
  return null;
}
export function requiredCharacterLabelForVictory(itemId: string | null | undefined): string | null {
  if (itemId === COLOSSEUM_FINISHER) return "Afro Luffy";
  if (itemId === CHINJAO_DRILL_FINISHER) return "Prime Don Chinjao";
  if (itemId === EMET_FINISHER) return "Emet";
  if (itemId === BEAST_LUFFY_FINISHER) return "Beast Luffy";
  if (itemId === NIKA_FINISHER) return "Sun God Nika";
  return null;
}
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
/** Keep the unlock when skins change, but never play character-bound finishers without their bound skin. */
export function effectiveVictoryAnimation(victory: string | null | undefined, character: string | null | undefined): string {
  const req = requiredCharacterForVictory(victory);
  if (req && character !== req) return "default";
  return victory ?? "default";
}
export function effectiveDeathAnimation(death: string | null | undefined, _character?: string | null | undefined): string {
  return death === COLOSSEUM_FINISHER ? "default" : death ?? "default";
}
export function canEquipColosseumBoxing(itemId: string, character: string | null | undefined): boolean {
  const req = requiredCharacterForVictory(itemId);
  if (req) return character === req;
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
