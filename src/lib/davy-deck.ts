import { EDGE, JOBS, PIRATES, RARITIES, type Pirate, type Rarity, type Role } from "@/data/davy-roster";
import type { BossView } from "@/lib/davy-boss";

/** A deck is five pirates, one for every job. */
export const DECK_SIZE = JOBS.length, DECK_SLOTS = 3;
/** The packs every captain opens once, in this order. Eight pirates, so losing one never empties a deck. */
export const STARTER_PACKS: readonly Rarity[] = ["common", "common", "common", "uncommon", "uncommon", "rare", "epic", "legendary"];
/** Mythics and celestials never come out of a pack: Davy Jones' Locker and the weekly boss crew give them. */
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

/** One pirate for every job, however strong. */
export const isCrew = (v: unknown): v is string[] => Array.isArray(v) && v.length === DECK_SIZE && v.every((id) => typeof id === "string" && PIRATES.has(id)) && new Set(v.map((id) => PIRATES.get(id)!.job)).size === DECK_SIZE;
/** A deck may bring one Mythic and one Celestial, so the best crews stay close to everybody else's. */
export const TOP: readonly Rarity[] = ["mythic", "celestial"];
export const topHeavy = (ids: readonly string[]): Rarity | null => TOP.find((r) => ids.filter((id) => PIRATES.get(id)?.rarity === r).length > 1) ?? null;
export const isDeck = (v: unknown): v is string[] => isCrew(v) && !topHeavy(v);
const worth = (p: Pirate) => RARITIES.indexOf(p.rarity);
/** The strongest deck a crew can put out, or null if a job has nobody. */
export function bestDeck(owned: Iterable<string>): string[] | null {
  const L = [...owned].map((id) => PIRATES.get(id)).filter((p): p is Pirate => !!p).sort((a, b) => worth(b) - worth(a)), at = (j: Role, r: Rarity) => L.find((p) => p.job === j && p.rarity === r), low = JOBS.map((j) => L.find((p) => p.job === j && !TOP.includes(p.rarity)));
  // Every way of placing one Mythic and one Celestial, or neither, over the best of the rest.
  let best: Pirate[] | null = null, most = -1; const places = [-1, ...JOBS.keys()];
  for (const m of places) for (const c of places) { if (m === c && m >= 0) continue; const five = JOBS.map((j, i) => (i === m ? at(j, "mythic") : i === c ? at(j, "celestial") : low[i])); if (!five.every((p) => !!p)) continue; const n = five.reduce((x, p) => x + EDGE[p!.rarity], 0); if (n > most) { most = n; best = five as Pirate[]; } }
  return best && best.map((p) => p.id);
}
/** A deck with anybody the captain no longer has swapped for the best they do have. Null if nobody can take the spot. */
export function repairDeck(deck: readonly string[], owned: ReadonlySet<string>): string[] | null {
  // Whoever is still here keeps their place, as long as somebody can stand in for the rest.
  const kept = deck.filter((id) => owned.has(id)), held = new Set(kept.map((id) => PIRATES.get(id)?.job)); return bestDeck([...kept, ...[...owned].filter((id) => !held.has(PIRATES.get(id)?.job))]) ?? bestDeck(owned);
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
  locker: LockerView | null; boss: BossView;
  /** Only in the answer that starts a boss fight. */
  run?: { id: string; crews: { you: string[]; foe: string[] }; borrowed: boolean };
  /** What happened lately: who was taken, by whom. */
  news: { pirate: string; by: string; gained: boolean; at: number }[];
}
/**
 * Davy Jones' Locker. It rises for a captain who wins all three events and the final against another captain in Ranked,
 * asks one question, and only opens for a rare answer or better.
 */
export const LOCKER_MS = 15_000, LOCKER_CARDS = 3, LOCKER_CELESTIAL = 0.08;
export interface LockerView { match: string; from: string; stage: "sealed" | "asked" | "open" | "sunk"; question: string | null; /** Milliseconds left to answer. */ left: number; cards: string[]; /** What the last answer was. */ said: "easy" | "wrong" | null; /** A few answers that would have worked, once it has sunk. */ could: string[] }
/** Three different jobs, somebody new whenever there is anybody new. Now and then one of them is a Celestial. */
export function dealLocker(owned: ReadonlySet<string>, R: () => number = Math.random): string[] {
  const from = (r: Rarity, not: readonly string[] = []) => { const L = [...PIRATES.values()].filter((p) => p.rarity === r && !not.includes(p.id)), fresh = L.filter((p) => !owned.has(p.id)); return shuffled(fresh.length ? fresh : L, R); };
  const out: string[] = [], jobs = new Set<Role>(); for (const strict of [true, false]) for (const p of from("mythic", out)) if (out.length < LOCKER_CARDS && !(strict && jobs.has(p.job))) { out.push(p.id); jobs.add(p.job); }
  for (const p of from("mythic", out)) if (out.length < LOCKER_CARDS) out.push(p.id);
  if (R() < LOCKER_CELESTIAL) out[Math.floor(R() * out.length)] = from("celestial")[0].id; return out;
}
/** How long the beaten captain has to hide one of their five. After that their rarest is hidden for them. */
export const HIDE_MS = 20_000;
export const rarest = (ids: readonly string[]) => [...ids].sort((a, b) => worth(PIRATES.get(b)!) - worth(PIRATES.get(a)!))[0] ?? null;
/** How a finished Davy Back Fight left the two crews. */
export interface PlunderView { won: boolean; rival: string; /** The crew to choose from, the hidden one included. */ cards: string[]; /** The one who can't be taken. Null while the beaten captain is still choosing. */ hidden: string | null; /** Milliseconds they have left to choose. */ left: number; taken: string | null }
