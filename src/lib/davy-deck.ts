import { JOBS, PIRATES, RARITIES, type Pirate, type Rarity, type Role } from "@/data/davy-roster";

/** A deck is five pirates, one for every job. */
export const DECK_SIZE = JOBS.length, DECK_SLOTS = 3;
/** The packs every captain opens once, in this order. Eight pirates, so losing one never empties a deck. */
export const STARTER_PACKS: readonly Rarity[] = ["common", "common", "common", "uncommon", "uncommon", "rare", "epic", "legendary"];
/** Nobody below this comes out of a pack: mythics and celestials are earned another way. */
export const isPackRarity = (r: Rarity) => RARITIES.indexOf(r) <= RARITIES.indexOf("legendary");
export const PACK_CARDS = 3;

const of = (rarity: Rarity, job: Role) => [...PIRATES.values()].filter((p) => p.rarity === rarity && p.job === job);
const shuffled = <T,>(L: readonly T[], R: () => number) => L.map((x) => [R(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

/**
 * The three cards in a pack: three different jobs whenever it can be, with the jobs this captain still needs first.
 * `after` is how many packs come after this one. Once there are only just enough left, every card is a job still needed,
 * so nobody can finish their packs without one of each.
 */
export function dealPack(rarity: Rarity, owned: ReadonlySet<string>, after: number, R: () => number = Math.random): string[] {
  const have = new Set([...owned].map((id) => PIRATES.get(id)?.job)), need = shuffled(JOBS.filter((j) => !have.has(j)), R), rest = shuffled(JOBS.filter((j) => have.has(j)), R);
  const jobs = need.length > after ? need : [...need, ...rest], out: string[] = [];
  // Somebody new if there is anybody new to find.
  const draw = (j: Role) => { const L = of(rarity, j).filter((p) => !out.includes(p.id)), fresh = L.filter((p) => !owned.has(p.id)); return shuffled(fresh.length ? fresh : L, R)[0]; };
  for (let i = 0; out.length < PACK_CARDS && i < 30; i++) { const p = draw(jobs[i % jobs.length]); if (p) out.push(p.id); }
  return shuffled(out, R);
}

export const isDeck = (v: unknown): v is string[] => Array.isArray(v) && v.length === DECK_SIZE && v.every((id) => typeof id === "string" && PIRATES.has(id)) && new Set(v.map((id) => PIRATES.get(id)!.job)).size === DECK_SIZE;
const worth = (p: Pirate) => RARITIES.indexOf(p.rarity);
/** The strongest deck a crew can put out, or null if a job has nobody. */
export function bestDeck(owned: Iterable<string>): string[] | null {
  const L = [...owned].map((id) => PIRATES.get(id)).filter((p): p is Pirate => !!p), out = JOBS.map((j) => L.filter((p) => p.job === j).sort((a, b) => worth(b) - worth(a))[0]);
  return out.every(Boolean) ? out.map((p) => p.id) : null;
}
/** A deck with anybody the captain no longer has swapped for the best they do have. Null if nobody can take the spot. */
export function repairDeck(deck: readonly string[], owned: ReadonlySet<string>): string[] | null {
  const best = bestDeck(owned); if (!best) return null;
  return JOBS.map((j, i) => deck.find((id) => PIRATES.get(id)?.job === j && owned.has(id)) ?? best[i]);
}
/** A crew for somebody without a deck, or for a bot: one of every job, one of every pack rarity. Nobody in it can be stolen. */
export function loanDeck(R: () => number = Math.random): string[] {
  const kinds = shuffled(["common", "uncommon", "rare", "epic", "legendary"] as Rarity[], R);
  return JOBS.map((j, i) => shuffled(of(kinds[i], j), R)[0].id);
}

export interface CrewCard { id: string; /** How many of them. */ n: number; /** The captain they were taken from. */ from: string | null; at: number }
export interface SavedDeck { slot: number; name: string; pirates: string[] }
/** A crew that was beaten and is waiting to give up one of its own. */
export interface Plunder { match: string; from: string; cards: string[]; hidden: string | null; at: number }
export interface DeckState {
  crew: CrewCard[]; decks: SavedDeck[]; equipped: number | null;
  /** The packs still waiting, next one first, and what is inside the one that was torn open but not chosen from. */
  packs: Rarity[]; offer: { rarity: Rarity; cards: string[]; /** Sent because a job had nobody left. */ rescue: Role | null } | null;
  /** True until the starting packs are done. */
  starting: boolean;
  plunder: Plunder[];
  /** What happened lately: who was taken, by whom. */
  news: { pirate: string; by: string; gained: boolean; at: number }[];
}
/** How long the beaten captain has to hide one of their five. After that their rarest is hidden for them. */
export const HIDE_MS = 20_000;
export const rarest = (ids: readonly string[]) => [...ids].sort((a, b) => worth(PIRATES.get(b)!) - worth(PIRATES.get(a)!))[0] ?? null;
/** How a finished Davy Back Fight left the two crews. */
export interface PlunderView { won: boolean; rival: string; /** The crew to choose from, the hidden one included. */ cards: string[]; /** The one who can't be taken. Null while the beaten captain is still choosing. */ hidden: string | null; /** Milliseconds they have left to choose. */ left: number; taken: string | null }
