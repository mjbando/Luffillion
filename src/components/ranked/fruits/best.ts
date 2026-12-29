import { FRUITS, IDS, RANKS, type FruitId } from "../roulette/data";
/** Rarest first, and always in the same order. */
export const best = (book: readonly { id: FruitId }[]) => book.map((b) => b.id).sort((a, b) => RANKS[FRUITS[b].rank].n - RANKS[FRUITS[a].rank].n || IDS.indexOf(a) - IDS.indexOf(b));
