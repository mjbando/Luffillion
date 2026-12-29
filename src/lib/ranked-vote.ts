/** The vote both captains hold once they are matched, and the battles they can pick from. */
export const RANKED_MODES = [
  { id: "classic", name: "Classic", line: "Answer in 10 seconds. Three lives. Rare answers buy time.", tone: "#ffbd58" },
  { id: "showdown", name: "Execution Grounds", line: "Answer in time to cool the bomb and pass it on.", tone: "#7dc4ff" },
  { id: "davyback", name: "Davy Back Fight", line: "Bring your deck, win events and steal their crew.", tone: "#ff7a5a" },
  { id: "roulette", name: "Devil Fruit Roulette", line: "Spin the fruits you own, fight with their power.", tone: "#d98cff" },
] as const;
export type VoteMode = (typeof RANKED_MODES)[number]["id"];
export const modeInfo = (id: VoteMode) => RANKED_MODES.find((m) => m.id === id)!;
export const isVoteMode = (v: unknown): v is VoteMode => RANKED_MODES.some((m) => m.id === v);

/** Everyone sees who they face first, then has ten seconds to choose. */
export const VOTE_INTRO_MS = 2600, VOTE_MS = 10_000;
/** How the result is shown: the rival's vote lands, the picks come forward, the coin is thrown (only if they differ), the winner is crowned. */
export const REVEAL_MS = 1100, GATHER_MS = 950, SPIN_MS = 4700, CROWN_MS = 2600;
/** Three, two, one before the first question. */
export const VOTE_COUNT_MS = 3000;
export const DRAW_MS = REVEAL_MS + GATHER_MS + SPIN_MS + CROWN_MS, AGREED_MS = REVEAL_MS + GATHER_MS + CROWN_MS;

export interface RankedVote {
  startsAt: number;
  endsAt: number;
  p1?: VoteMode;
  p2?: VoteMode;
  /** Bots choose a little after the vote opens. Never sent to clients. */
  bot?: { mode: VoteMode; at: number };
  result?: VoteMode;
  /** What was in the draw, when the captains didn't agree. */
  drawn?: VoteMode[];
  /** Battles each captain can't play yet: Davy Back Fight without a deck of their own, Roulette with fewer than seven tree fruits. Neither can come up. */
  locked?: { p1: VoteMode[]; p2: VoteMode[] };
  /** When the result came in, and when the battle itself opens. */
  settledAt?: number;
  opensAt?: number;
}
export interface RankedVoteView { startsAt: number; endsAt: number; yours: VoteMode | null; /** Kept secret until the vote is over. */ theirs: VoteMode | null; theyVoted: boolean; result: VoteMode | null; drawn: VoteMode[]; settledAt: number | null; opensAt: number | null; /** Battles you, or the captain you face, can't play yet. */ locked?: { you: VoteMode[]; foe: VoteMode[] } }
/** What a finished battle outside Classic reports back. */
export interface ArenaReport { won: boolean; /** Nobody won. */ draw?: boolean; lives: number; stolen: number; lost: number; /** One in a Luffillion answers they gave. */ gold?: number; /** Answers they typed that were Epic or better, and whether one was Jack. Only a creator's road looks at these. */ epic?: number; jack?: boolean; /** What they typed, on its way to being checked. The counts above are only ever made from it by the server. */ said?: [string, string][] }

export const ROULETTE_MIN_FRUITS = 7;
export function voteLockReason(mode: VoteMode, own: boolean, opponent: boolean): string {
  if (!own && !opponent) return "";
  if (mode === "roulette") return own
    ? `Unlock ${ROULETTE_MIN_FRUITS} fruits to play`
    : `Your opponent has fewer than ${ROULETTE_MIN_FRUITS} fruits`;
  return own ? "Equip a complete deck to play" : "Your opponent needs a complete deck equipped";
}

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
export const canVote = (v: RankedVote, m: VoteMode) => !v.locked?.p1.includes(m) && !v.locked?.p2.includes(m);
export function openVote(now: number, bot: boolean, locked: { p1: VoteMode[]; p2: VoteMode[] }): RankedVote {
  const startsAt = now + VOTE_INTRO_MS;
  const v: RankedVote = { startsAt, endsAt: startsAt + VOTE_MS, locked };
  return { ...v, ...(bot ? { bot: { mode: pick(RANKED_MODES.filter((m) => canVote(v, m.id))).id, at: startsAt + 1400 + Math.random() * 3600 } } : {}) };
}
export const voteNeedsAdvance = (v: RankedVote | undefined, now: number) => !!v && !v.result && ((!!v.p1 && !!v.p2) || now >= v.endsAt || (!!v.bot && !v.p2 && now >= v.bot.at));
/** Moves the vote on. Returns true once the battle is chosen. */
export function advanceVote(v: RankedVote, now: number): boolean {
  if (v.result) return true;
  if (v.bot && !v.p2 && now >= v.bot.at) v.p2 = v.bot.mode;
  if (!(v.p1 && v.p2) && now < v.endsAt) return false;
  const votes = [v.p1, v.p2].filter((x): x is VoteMode => !!x && canVote(v, x)), pool = votes.length ? [...new Set(votes)] : RANKED_MODES.map((m) => m.id).filter((m) => canVote(v, m));
  v.result = pick(pool); if (pool.length > 1) v.drawn = pool;
  v.settledAt = now; v.opensAt = now + (pool.length > 1 ? DRAW_MS : AGREED_MS);
  return true;
}
export const voteView = (v: RankedVote, role: "p1" | "p2"): RankedVoteView => ({ startsAt: v.startsAt, endsAt: v.endsAt, yours: v[role] ?? null, theirs: v.result ? v[role === "p1" ? "p2" : "p1"] ?? null : null, theyVoted: !!v[role === "p1" ? "p2" : "p1"], result: v.result ?? null, drawn: v.drawn ?? [], settledAt: v.settledAt ?? null, opensAt: v.opensAt ?? null, ...(v.locked ? { locked: { you: v.locked[role], foe: v.locked[role === "p1" ? "p2" : "p1"] } } : {}) });
