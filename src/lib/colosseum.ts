import {
  COLOSSEUM_BARRIER_FINISHER,
  COLOSSEUM_HADOU_FINISHER,
  COLOSSEUM_HAKUBA_FINISHER,
  COLOSSEUM_KING_PUNCH_FINISHER,
  COLOSSEUM_THOR_FINISHER,
} from "@/data/colosseum-gladiators";
import { SEASON2_WEARER } from "@/data/battle-pass";

/**
 * The Grand Corrida: 48 hours in two halves of 24. Everyone is drawn into one of four blocks, the top 25 of each block
 * become the final 100, and the finals start from zero. It rides on ordinary Ranked battles.
 * December's tournament keeps its own tables, results and badges.
 */
export const COLOSSEUM_NAME = "The Grand Corrida";
const HOUR = 3_600_000;
/** The only place the date is written. Saturday, January 2, 2027, 6:00 PM EST (UTC-5). */
export const COLOSSEUM_SCHEDULED_START_ISO = "2027-01-02T23:00:00.000Z";
/** Each half lasts a day. */
export const COLOSSEUM_HALF_MS = 24 * HOUR, COLOSSEUM_DURATION_MS = 2 * COLOSSEUM_HALF_MS;
export const COLOSSEUM_SCHEDULED_FINALS_ISO = new Date(Date.parse(COLOSSEUM_SCHEDULED_START_ISO) + COLOSSEUM_HALF_MS).toISOString();
export const COLOSSEUM_SCHEDULED_END_ISO = new Date(Date.parse(COLOSSEUM_SCHEDULED_START_ISO) + COLOSSEUM_DURATION_MS).toISOString();
/** Which picture comes with a link to the game right now. */
export const linkPicture = (now: number): "soon" | "live" | "home" => (now < Date.parse(COLOSSEUM_SCHEDULED_START_ISO) ? "soon" : now < Date.parse(COLOSSEUM_SCHEDULED_END_ISO) ? "live" : "home");
/** How long the closing ceremony waits for captains who were away when the last bell rang. */
export const COLOSSEUM_CEREMONY_MS = 5 * 24 * HOUR;

// ───────── the rules ─────────
export type CorridaStage = 1 | 2;
export type BlockId = 0 | 1 | 2 | 3;
export const BLOCKS = [
  { id: 0, name: "A", word: "CRIMSON", tone: "#ff4a5a", deep: "#4a0f1c" },
  { id: 1, name: "B", word: "COBALT", tone: "#4aa8ff", deep: "#0e2450" },
  { id: 2, name: "C", word: "JADE", tone: "#3fe0a0", deep: "#083c34" },
  { id: 3, name: "D", word: "AMBER", tone: "#ffb02e", deep: "#4c2806" },
] as const satisfies readonly { id: BlockId; name: string; word: string; tone: string; deep: string }[];
/** How many captains go through from each block. */
export const ADVANCE = 25, FINALISTS = ADVANCE * BLOCKS.length;
/** Losses a captain can take in each half before their points stop. */
export const STAGE_LIVES: Readonly<Record<CorridaStage, number>> = { 1: 5, 2: 3 };
/** What a win starts at. The longer the battle, the more it is worth. */
const MODE_POINTS: Readonly<Record<string, number>> = { roulette: 20, davyback: 30 };
export const modePoints = (mode: string | null | undefined): number => (mode && Object.hasOwn(MODE_POINTS, mode) ? MODE_POINTS[mode] : 10);
export const POINT_RULES = { /** For each rank the rival is above you, */ rank: 5, /** up to this. */ rankMax: 15, /** For every win in a row after the first, */ streak: 2, /** up to this. */ streakMax: 10, /** For beating a captain who leads a block or the finals. */ leader: 10, /** For a win on your last life. */ lastLife: 5, /** Wins over the same captain that pay in full, in each half. After that they pay like a bot. */ sameRival: 3, /** Bot wins that count in each half. */ bots: 10 } as const;
export type PointReason = "mode" | "rank" | "streak" | "leader" | "last" | "bot" | "again" | "spent";
export interface PointPart { why: PointReason; points: number }
export interface BoutFacts { mode: string | null | undefined; bot?: boolean; /** Wins over this same captain in this half, before this one. */ beatBefore?: number; /** Bot wins in this half, before this one. */ botsBefore?: number; /** How many ranks the rival is above you. */ ranksAbove: number; /** Wins in a row in this half, counting this one. */ streak: number; leader?: boolean; /** Lives you had left when you won. */ lives: number }
/** What one win pays, and why. */
export function scoreWin(f: BoutFacts): PointPart[] {
  const base = modePoints(f.mode);
  if (f.bot) return (f.botsBefore ?? 0) >= POINT_RULES.bots ? [{ why: "spent", points: 0 }] : [{ why: "bot", points: base / 2 }];
  if ((f.beatBefore ?? 0) >= POINT_RULES.sameRival) return [{ why: "again", points: base / 2 }];
  const L: PointPart[] = [{ why: "mode", points: base }], add = (why: PointReason, points: number) => { if (points > 0) L.push({ why, points }); };
  add("rank", Math.min(POINT_RULES.rankMax, Math.max(0, Math.floor(f.ranksAbove)) * POINT_RULES.rank));
  add("streak", Math.min(POINT_RULES.streakMax, Math.max(0, f.streak - 1) * POINT_RULES.streak));
  add("leader", f.leader ? POINT_RULES.leader : 0);
  add("last", f.lives === 1 ? POINT_RULES.lastLife : 0);
  return L;
}
export const sumPoints = (L: readonly PointPart[]) => L.reduce((n, p) => n + p.points, 0);
/** What one battle did for a captain, kept with the match so the result screen can show it. */
export interface CorridaBout { stage: CorridaStage; block: BlockId; won: boolean; points: number; parts: PointPart[]; total: number; streak: number; lives: number; /** They had already lost every life, so nothing counted. */ out?: boolean }

// ───────── the clock ─────────
/** The arena changes with the clock: a golden opening, night games, the cage that falls on the finals, and the last hour. */
export const COLOSSEUM_ACTS = [
  { id: "gold", name: "THE FOUR BLOCKS", at: 0, line: "Four blocks. Only 25 captains walk out of each." },
  { id: "night", name: "NIGHT GAMES", at: 6, line: "Torches lit. The best stories happen after dark." },
  { id: "cage", name: "THE FINAL 100", at: 24, line: "Everyone starts from zero. Three lives. No way out." },
  { id: "last", name: "FINAL HOUR", at: 47, line: "One hour left. Every win could be the one." },
] as const;
export const COLOSSEUM_HOURS = COLOSSEUM_DURATION_MS / HOUR;
export type ColosseumActId = (typeof COLOSSEUM_ACTS)[number]["id"];
/** Which act is on, 0 to 3, and how far into it the tournament is. */
export function colosseumAct(startsAtMs: number, nowMs: number): { act: 0 | 1 | 2 | 3; k: number; nextAtMs: number } {
  const h = Math.max(0, (nowMs - startsAtMs) / HOUR);
  let act = 0; for (let i = 0; i < COLOSSEUM_ACTS.length; i++) if (h >= COLOSSEUM_ACTS[i].at) act = i;
  const from = COLOSSEUM_ACTS[act].at, to = COLOSSEUM_ACTS[act + 1]?.at ?? COLOSSEUM_HOURS;
  return { act: act as 0 | 1 | 2 | 3, k: Math.min(1, (h - from) / (to - from)), nextAtMs: startsAtMs + to * HOUR };
}
/** Every rank can meet every other from the first bell to the last. */
export function isColosseumTournamentDay(nowMs: number = Date.now(), liveEventActive = false): boolean {
  return liveEventActive || (nowMs >= Date.parse(COLOSSEUM_SCHEDULED_START_ISO) && nowMs < Date.parse(COLOSSEUM_SCHEDULED_END_ISO));
}

// ───────── the prizes ─────────
export const COLOSSEUM_SKIN = "afro-luffy";
export const COLOSSEUM_FINISHER = "colosseum-boxing";
/** What the top 3 of the Grand Corrida win. December's Afro Luffy, K.O. and badge stay with the captains who earned them. */
export const CORRIDA_CAPTAIN = "celestial-lucy", CORRIDA_FRUIT = "flame" as const;
export const CORRIDA_BADGE = "corrida-champion";
export const CORRIDA_ACHIEVEMENT = { id: CORRIDA_BADGE, title: "King of the Corrida", description: "Finished in the top 3 of The Grand Corrida, the 48-hour Colosseum tournament.", detail: "Only the three champions of The Grand Corrida wear this." };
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

export interface ColosseumPlaceReward { tier: "top3" | "top10" | "top25" | "top50"; berries: number; chestRarity: "mythic" | "legendary" | "epic" | null; captain: typeof CORRIDA_CAPTAIN | null; badge: typeof CORRIDA_BADGE | null; fruit: typeof CORRIDA_FRUIT | null }
/** Prizes for the final standings. Places 51 to 100 made the finals, and that is theirs to keep. */
export function colosseumRewardForPlace(place: number): ColosseumPlaceReward | null {
  if (!Number.isInteger(place) || place < 1 || place > 50) return null;
  if (place <= 3) return { tier: "top3", berries: 5000, chestRarity: null, captain: CORRIDA_CAPTAIN, badge: CORRIDA_BADGE, fruit: CORRIDA_FRUIT };
  if (place <= 10) return { tier: "top10", berries: 2000, chestRarity: "mythic", captain: null, badge: null, fruit: null };
  if (place <= 25) return { tier: "top25", berries: 1000, chestRarity: "legendary", captain: null, badge: null, fruit: null };
  return { tier: "top50", berries: 500, chestRarity: "epic", captain: null, badge: null, fruit: null };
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
// ───────── what the page is told ─────────
export interface ColosseumEntry { place: number; username: string; points: number; wins: number; isYou: boolean; lives?: number; block?: BlockId; /** Who they sail as. */ characterId?: string }
/** One victory, as the crier calls it out. */
export interface ColosseumShout { id: string; username: string; characterId?: string; points: number; total: number; streak: number; block: BlockId; at: string }
export interface ColosseumBlock { id: BlockId; size: number; entries: ColosseumEntry[] }
/** Where you stand in the half that is on. */
export interface ColosseumYou { block: BlockId; /** The number on the ball you drew. */ ball: number; finalist: boolean; lives: number; points: number; wins: number; streak: number; /** In your block, or in the finals. Null until you have a point. */ place: number | null; /** What you ended the blocks with. */ blockPlace?: number | null; blockPoints?: number }
export interface ColosseumViewerResult { place: number; points: number; username: string; reward: ColosseumPlaceReward | null }
export interface ColosseumView {
  status: "unavailable" | "waiting" | "active" | "finished";
  /** 1 is the four blocks, 2 the finals. */
  stage?: CorridaStage;
  startsAt?: string | null;
  finalsAt?: string | null;
  endsAt: string | null;
  /** The top 25 of each block. */
  blocks?: ColosseumBlock[];
  /** The finals' board, and the final standings once it is over. */
  entries: ColosseumEntry[];
  creator: boolean;
  signedIn?: boolean;
  /** Who is asking, once they have drawn a block. */
  captain?: { username: string; characterId: string } | null;
  you?: ColosseumYou | null;
  yourResult?: ColosseumViewerResult | null;
  /** The captains right ahead of and right behind you. */
  rivals?: { ahead: ColosseumEntry | null; behind: ColosseumEntry | null } | null;
  feed?: ColosseumShout[];
  /** Everyone who has drawn a ball, and how many battles have been won. */
  gladiators?: number;
  battles?: number;
  /** The statues at the gate: the top 3 of the last tournament. */
  champions?: ColosseumEntry[];
}
