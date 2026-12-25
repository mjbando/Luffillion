import { HEARTS } from "@/components/adventure/quest/data";
/** Everything a captain keeps from The Lost Voyage. `seen` remembers when each question was last asked, so tries don't repeat. */
export interface VoyageSave { voyage: number; stars: Record<string, number>; best: Record<string, number>; seen: Record<string, number>; turn: number }
export const FRESH_VOYAGE: VoyageSave = { voyage: 1, stars: {}, best: {}, seen: {}, turn: 0 };
export const clearedLevels = (s: Pick<VoyageSave, "stars">) => { let n = 0; while (s.stars[n + 1]) n++; return n; };
export const starsFor = (hearts: unknown) => Math.max(1, Math.min(HEARTS, Math.floor(Number(hearts) || 1)));
