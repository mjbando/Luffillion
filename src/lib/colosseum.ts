import {
  COLOSSEUM_BARRIER_FINISHER,
  COLOSSEUM_HADOU_FINISHER,
  COLOSSEUM_HAKUBA_FINISHER,
  COLOSSEUM_KING_PUNCH_FINISHER,
  COLOSSEUM_THOR_FINISHER,
} from "@/data/colosseum-gladiators";
import { SEASON2_WEARER } from "@/data/battle-pass";

/** What a win is worth on the tournament board. The longer the battle, the more it counts; everything else is worth one. */
export type ColosseumWorth = 1 | 2 | 3;
const WORTH: Readonly<Record<string, ColosseumWorth>> = { roulette: 2, davyback: 3 };
export const colosseumWinWorth = (mode: string | null | undefined): ColosseumWorth => (mode && Object.hasOwn(WORTH, mode) ? WORTH[mode] : 1);

/** This is a wins leaderboard within Ranked, not a separate elimination mode. */
export const COLOSSEUM_DURATION_MS = 24 * 60 * 60 * 1000;
/** Colosseum II, the Grand Corrida. December's tournament keeps its own tables, results and badges. */
export const COLOSSEUM_NAME = "The Grand Corrida";
/** Thursday, December 31, 2026 at 00:00 EST: every rank collides from here until the tournament closes. */
export const COLOSSEUM_TOURNAMENT_DAY_START_ISO = "2026-12-31T05:00:00.000Z";
/** Thursday, December 31, 2026 at 6:00 PM EST (UTC-5), the moment the Imu raid leaves -> Friday, January 1, 2027 at 6:00 PM EST. */
export const COLOSSEUM_SCHEDULED_START_ISO = "2026-12-31T23:00:00.000Z";
export const COLOSSEUM_SCHEDULED_END_ISO = "2027-01-01T23:00:00.000Z";
export const COLOSSEUM_WHEN = "THU, DEC 31 · 6 PM ET";
/** How long the closing ceremony waits for captains who were away when the last bell rang. */
export const COLOSSEUM_CEREMONY_MS = 5 * 24 * 60 * 60 * 1000;

/** The arena changes with the clock: a golden opening, night games, the cage, and the last hour. */
export const COLOSSEUM_ACTS = [
  { id: "gold", name: "OPENING GAMES", at: 0, line: "The gates are open and the sand is clean." },
  { id: "night", name: "NIGHT GAMES", at: 6, line: "Torches lit. The best stories happen after dark." },
  { id: "cage", name: "THE CAGE", at: 18, line: "Strings fall from the sky. Nobody leaves." },
  { id: "last", name: "FINAL HOUR", at: 23, line: "One hour left. Every win could be the one." },
] as const;
export type ColosseumActId = (typeof COLOSSEUM_ACTS)[number]["id"];
/** Which act is on, 0 to 3, and how far into it the day is. */
export function colosseumAct(startsAtMs: number, nowMs: number): { act: 0 | 1 | 2 | 3; k: number; nextAtMs: number } {
  const h = Math.max(0, (nowMs - startsAtMs) / 3_600_000);
  let act = 0; for (let i = 0; i < COLOSSEUM_ACTS.length; i++) if (h >= COLOSSEUM_ACTS[i].at) act = i;
  const from = COLOSSEUM_ACTS[act].at, to = COLOSSEUM_ACTS[act + 1]?.at ?? 24;
  return { act: act as 0 | 1 | 2 | 3, k: Math.min(1, (h - from) / (to - from)), nextAtMs: startsAtMs + to * 3_600_000 };
}

/**
 * True throughout Colosseum Tournament Day (midnight before the opening bell until it closes, 6:00 PM EST)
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
/** What the top 3 of Colosseum II win. December's Afro Luffy and K.O. stay with the captains who earned them. */
export const CORRIDA_SKIN = "colosseum-lucy";
export const CORRIDA_FINISHER = COLOSSEUM_THOR_FINISHER;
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
  skin: typeof CORRIDA_SKIN | null;
  victoryAnimation: typeof CORRIDA_FINISHER | null;
  winnerBadge: typeof COLOSSEUM_WINNER_BADGE | null;
}

export function colosseumRewardForPlace(place: number): ColosseumPlaceReward | null {
  if (!Number.isInteger(place) || place < 1 || place > 25) return null;
  if (place <= 3) {
    return {
      tier: "top3",
      berries: 1000,
      chestRarity: null,
      skin: CORRIDA_SKIN,
      victoryAnimation: CORRIDA_FINISHER,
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
  if (itemId === CORRIDA_FINISHER) return character === CORRIDA_SKIN;
  if (itemId === CHINJAO_DRILL_FINISHER) return character === CHINJAO_DRILL_SKIN;
  return true;
}
export interface ColosseumEntry { place: number; username: string; wins: number; isYou: boolean; /** Who they sail as. */ characterId?: string }
/** One victory, as the crier calls it out: whose, how many wins it was worth, and how many they have now. */
export interface ColosseumShout { id: string; username: string; characterId?: string; nth: number; worth: number; at: string }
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
  /** The captains right ahead of and right behind you. */
  rivals?: { ahead: ColosseumEntry | null; behind: ColosseumEntry | null } | null;
  feed?: ColosseumShout[];
  /** Everyone with at least one win, and how many matches have been won. */
  gladiators?: number;
  battles?: number;
  /** The statues at the gate: the top 3 of the last tournament. */
  champions?: ColosseumEntry[];
}

export interface ColosseumClock { starts_at: Date | null; ends_at: Date | null; settled_at: Date | null; clock: Date }
export function eventIsActive(row: ColosseumClock | null): boolean {
  return !!row?.starts_at && !!row.ends_at && !row.settled_at && row.clock >= row.starts_at && row.clock < row.ends_at;
}
/** A draw, friendly battle, or bot victory never earns tournament wins. */
export function eligibleWinner(mode: string | undefined, outcome: "p1" | "p2" | "draw", seasonOver: boolean): boolean {
  return !seasonOver && mode !== "friendly" && outcome !== "draw" && !(mode === "bot" && outcome === "p2");
}
