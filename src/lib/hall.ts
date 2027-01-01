import type { BlockId } from "./colosseum";

/** One tournament on the walls of the Hall of Champions. */
export interface HallEntry { place: number; username: string; characterId?: string; /** Points in the Grand Corrida, wins in December's. */ score: number; wins: number; block?: BlockId }
export interface HallRoom { id: "corrida" | "dressrosa"; number: string; name: string; format: string; /** When it was held, or opens. */ from: string; to: string; status: "waiting" | "active" | "finished"; unit: "points" | "wins"; /** How many captains took part, when that was kept. */ field: number | null; top: HallEntry[] }
