import { ROULETTE_MIN_FRUITS } from "./ranked-vote";
import { CELESTIALS, FRUITS, IDS, PRIZES, WON, type FruitId } from "@/components/ranked/roulette/data";
import type { Rarity } from "@/data/davy-roster";

/** The fruits waiting on everybody's tree from the start, in the order they hang. The same spread as the Davy Back packs. */
export const STARTERS: readonly Rarity[] = ["common", "uncommon", "common", "rare", "epic", "uncommon", "common", "legendary"];
/** Sunlight each one needs, and where sunlight comes from. Only ranked Roulette counts, and leaving early earns none. */
export const COST: Record<string, number> = { common: 3, uncommon: 5, rare: 8, epic: 12, legendary: 14, mythic: 15, celestial: 30 };
export const SUN = { win: 2, loss: 1, bot: 1 } as const;
export const PICK = 3;
export const rarityOfFruit = (id: string): Rarity => { const r = FRUITS[id as FruitId]?.rank; return !r || r === "creator" ? "celestial" : r; };
/** Everything the tree can grow. Celestial and creator fruits are won somewhere else. */
export const GROWN: readonly FruitId[] = IDS.filter((i) => !WON.includes(i));
/** Everything in the fruit book: what the tree grows, then the ones that are won. A creator's own fruit stays out of it, so nobody else finds out about it. */
export const BOOK: readonly FruitId[] = [...GROWN, ...CELESTIALS, ...PRIZES];
/**
 * What the tree grows after the first eight, one at a time, until the book is full. Anybody can look ahead. Every rarity
 * is spread evenly over its own stretch: commons run out first, mythics start a third of the way in, and the celestial waits past the middle.
 */
const STRETCH: readonly (readonly [Rarity, number, number])[] = [["common", 0, 0.72], ["uncommon", 0.02, 0.82], ["rare", 0.05, 0.9], ["epic", 0.09, 0.95], ["legendary", 0.17, 0.97], ["mythic", 0.3, 0.99], ["celestial", 0.62, 0.62]];
export const TRACK: readonly Rarity[] = STRETCH.flatMap(([r, a, b]) => { const n = GROWN.filter((i) => rarityOfFruit(i) === r).length - STARTERS.filter((x) => x === r).length; return Array.from({ length: n }, (_, i) => [a + ((b - a) * (i + (n > 1 ? 0 : 1))) / Math.max(1, n - 1), r] as const); }).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

const mix = <T,>(L: readonly T[], R: () => number) => L.map((x) => [R(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
/** The fruits one can turn into: up to three this captain doesn't have yet. */
export const dealFruits = (rarity: Rarity, owned: ReadonlySet<string>, R: () => number = Math.random): FruitId[] => mix(GROWN.filter((i) => rarityOfFruit(i) === rarity && !owned.has(i)), R).slice(0, PICK);
/** Eight fruits for a captain who hasn't picked their own yet, and for bots: the same spread everybody starts with. */
export function loanBag(R: () => number = Math.random): FruitId[] { const have = new Set<string>(); for (const r of STARTERS) have.add(dealFruits(r, have, R)[0]); return [...have] as FruitId[]; }
export const isBag = (v: unknown): v is FruitId[] => Array.isArray(v) && v.length >= ROULETTE_MIN_FRUITS && v.every((i) => GROWN.includes(i)) && new Set(v).size === v.length;

export interface TreeState {
  /** The fruits this captain owns. `slot` is where one hung if it was a starting fruit. */
  book: { id: FruitId; slot: number | null; at: number }[];
  /** Which of the eight are still waiting. */
  waiting: number[];
  /** Woken up but not chosen from yet. `slot` is null for one the tree grew. */
  offer: { rarity: Rarity; slot: number | null; fruits: FruitId[] } | null;
  /** The next one growing, and the few after it. Empty once the book is full. */
  next: Rarity[]; /** How many the tree has grown so far. */ grown: number; sun: number; need: number; ripe: boolean;
  /** Fruits won somewhere else, such as Nika. They are in the book too, but never on the tree. */
  won?: FruitId[];
}
/** Everything a captain has in their book. */
export const ownedIn = (s: Pick<TreeState, "book" | "won">): ReadonlySet<FruitId> => { const have = new Set<FruitId>([...s.book.map((b) => b.id), ...(s.won ?? [])]); return new Set(BOOK.filter((i) => have.has(i))); };
/** What one match did for the tree. */
export interface SunView { gained: number; sun: number; need: number; ripe: boolean; next: Rarity | null; starting: boolean }
