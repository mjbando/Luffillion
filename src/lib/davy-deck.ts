import { EDGE, JOBS, PIRATES, RARITIES, type Pirate, type Rarity, type Role } from "@/data/davy-roster";

/** A deck is five pirates, one for every job. */
export const DECK_SIZE = JOBS.length, DECK_SLOTS = 3;
/** The packs every captain opens once, in this order. Eight pirates, so losing one never empties a deck. */
export const STARTER_PACKS: readonly Rarity[] = ["common", "common", "common", "uncommon", "uncommon", "rare", "epic", "legendary"];
/** Mythics and celestials never come out of a pack or the Locker: they can only be forged. */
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
  packs: Rarity[]; offer: { rarity: Rarity; cards: string[]; /** Sent because a job had nobody left. */ rescue: Role | null; /** Bought in the pack shop. */ shop?: boolean } | null;
  /** True until the starting packs are done. */
  starting: boolean;
  plunder: Plunder[];
  locker: LockerView | null; shop: ShopView;
  /** Only in the answer to a forging: who came out of the fire. */
  made?: string;
  /** What happened lately: who was taken, by whom. */
  news: { pirate: string; by: string; gained: boolean; at: number }[];
}
/**
 * Davy Jones' Locker rises once a day for every captain. It asks one question and only opens for a rare answer or
 * better. What is inside changes every day at midnight in New York, starting with Rare.
 */
export const LOCKER_MS = 15_000, LOCKER_DAYS: readonly Rarity[] = ["rare", "epic", "legendary"], LOCKER_FIRST = "2026-12-29";
export const lockerRarity = (day: string): Rarity => { const n = Math.round((Date.parse(`${day}T12:00:00Z`) - Date.parse(`${LOCKER_FIRST}T12:00:00Z`)) / 86_400_000); return LOCKER_DAYS[((n % 3) + 3) % 3]; };
export interface LockerView { rarity: Rarity; /** What tomorrow's holds. */ next: Rarity; stage: "sealed" | "asked" | "open" | "sunk" | "done"; question: string | null; /** Milliseconds left to answer. */ left: number; cards: string[]; /** What the last answer was. */ said: "easy" | "wrong" | null; /** A few answers that would have worked, once it has sunk. */ could: string[]; /** Who was freed. */ freed: string | null }
/** Three different jobs, somebody new whenever there is anybody new. */
export const dealLocker = (rarity: Rarity, owned: ReadonlySet<string>, R: () => number = Math.random): string[] => dealPack(rarity, owned, JOBS.length, R);

/** The pack shop: one of each a day. */
export const PACK_PRICES = { common: 50, uncommon: 150, rare: 500, epic: 1000, legendary: 2000 } as const;
export type ShopPack = keyof typeof PACK_PRICES;
export const SHOP_PACKS = Object.keys(PACK_PRICES) as ShopPack[];
export const isShopPack = (v: unknown): v is ShopPack => typeof v === "string" && v in PACK_PRICES;
export interface ShopView { berries: number; /** Bought already today. */ bought: ShopPack[]; /** When every shelf fills up again. */ resets: number }

/** The Forge: this many of one rarity melt into one pirate of the next. The only way to a Mythic or a Celestial. */
export const FORGE: Partial<Record<Rarity, { n: number; to: Rarity }>> = { common: { n: 3, to: "uncommon" }, uncommon: { n: 3, to: "rare" }, rare: { n: 3, to: "epic" }, epic: { n: 3, to: "legendary" }, legendary: { n: 4, to: "mythic" }, mythic: { n: 5, to: "celestial" } };
/** Who comes out of the fire: somebody new if there is anybody new. */
export function forged(to: Rarity, owned: ReadonlySet<string>, R: () => number = Math.random): string { const L = [...PIRATES.values()].filter((p) => p.rarity === to), fresh = L.filter((p) => !owned.has(p.id)); return shuffled(fresh.length ? fresh : L, R)[0].id; }
/** Why these can't be melted down, or null if they can. `crew` is how many of each the captain has. */
export function forgeProblem(ids: unknown, crew: ReadonlyMap<string, number>): string | null {
  if (!Array.isArray(ids) || !ids.length || !ids.every((id) => typeof id === "string" && PIRATES.has(id))) return "Pick the pirates to melt down.";
  const r = PIRATES.get(ids[0])!.rarity, way = FORGE[r]; if (!way) return "Nothing is above a Celestial."; if (ids.length !== way.n || ids.some((id) => PIRATES.get(id)!.rarity !== r)) return `This takes ${way.n} ${r} pirates.`;
  const left = new Map(crew); for (const id of ids) { const n = (left.get(id) ?? 0) - 1; if (n < 0) return "You don't have all of those pirates any more."; if (n) left.set(id, n); else left.delete(id); }
  if (!bestDeck(crew.keys())) return "Fill your empty job first. A free pack is waiting for you.";
  // Whoever comes out could be any job, so the deck has to stand without them.
  if (!bestDeck(left.keys())) { const j = JOBS.find((x) => ![...left.keys()].some((id) => PIRATES.get(id)!.job === x)); return j ? `That would leave you with no ${j} at all.` : "That would leave you without a deck to fight with."; } return null;
}
/** How long the beaten captain has to hide one of their five. After that their rarest is hidden for them. */
export const HIDE_MS = 20_000;
export const rarest = (ids: readonly string[]) => [...ids].sort((a, b) => worth(PIRATES.get(b)!) - worth(PIRATES.get(a)!))[0] ?? null;
/** How a finished Davy Back Fight left the two crews. */
export interface PlunderView { won: boolean; rival: string; /** The crew to choose from, the hidden one included. */ cards: string[]; /** The one who can't be taken. Null while the beaten captain is still choosing. */ hidden: string | null; /** Milliseconds they have left to choose. */ left: number; taken: string | null }
