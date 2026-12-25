import { normalize, shortestAccepted } from "./daily";
import { RANKED_QUESTIONS, getRankedQuestion } from "./ranked-questions";

/**
 * What counts as cheating, in one place. Every rule describes something an honest player does not do; meeting
 * the same captain again and again is not one of them, because so few captains are online at once.
 *
 * Answers are timed by the server and the question is only sent once its clock has started, so a slow
 * connection can make an answer look slower than it was, never faster.
 */
export interface Answered {
  matchId: string; round: number; at: number; ms: number; questionId: string; answer: string; attempts: number;
  /** A Hint Token filled this answer in with one tap, so its speed means nothing. */
  hint: boolean;
  /** What the game page noticed while the answer was typed. Null from before it kept track, or if the answer never came from the page. */
  trace: Trace | null;
}
/** [first key ms, times the box changed, most letters added at once, ms spent away from the page] */
export type Trace = [number, number, number, number];
/** "strong" can only come from a script or a deal between two accounts. "some" is unusual, and could still be innocent. */
export interface Sign { kind: string; strength: "strong" | "some"; text: string; proof?: string[] }

/** From here on every answer typed on the page carries a trace; the days before let old open tabs reload. */
export const TRACED_FROM = Date.parse("2026-12-29T05:00:00Z");
export function readTrace(v: unknown): Trace | undefined {
  if (!Array.isArray(v) || v.length !== 4 || !v.every((n) => typeof n === "number" && Number.isFinite(n))) return undefined;
  return v.map((n: number) => Math.max(0, Math.min(99_999, Math.round(n)))) as Trace;
}

let common: Map<string, number> | null = null;
/** How many of the game's questions an answer fits. "Luffy" can be typed blind; "Tom's Workers" cannot. */
function fits(answer: string): number {
  if (!common) { common = new Map(); for (const q of RANKED_QUESTIONS) for (const k of new Set(Object.values(q.tiers).flat().map((e) => normalize(e.split("|")[0])))) common.set(k, (common.get(k) ?? 0) + 1); }
  return common.get(normalize(answer)) ?? 1;
}
const GUESSABLE = () => Math.max(8, RANKED_QUESTIONS.length * 0.03), letters = new Map<string, number>();
/** The fewest letters that could have been typed for this answer, short names and forgiven typos included. */
function fewestLetters(a: Answered): number {
  const key = `${a.questionId}|${a.answer}`; let n = letters.get(key);
  if (n === undefined) { const q = getRankedQuestion(a.questionId); n = (q && shortestAccepted(q, a.answer)) || Math.min(3, a.answer.length); if (n > 5) n -= 1; if (letters.size > 20_000) letters.clear(); letters.set(key, n); }
  // After a miss, "did you mean" can finish the word.
  return a.attempts > 1 ? Math.ceil(n * 0.6) : n;
}
/** Nobody sees a question and types this faster: 0.3 s to react, then 22 letters a second. */
const cannot = (a: Answered) => a.ms < 300 + 45 * fewestLetters(a);
/** Expert speed: read, think and type 13 letters a second. Honest players get here now and then, not all the time. */
const expert = (a: Answered) => a.ms < 650 + 75 * fewestLetters(a);
const judged = (a: Answered) => !a.hint && a.ms < 6000 && fits(a.answer) < GUESSABLE();

const DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" });
/** If a big share of everybody looks impossibly fast on one day, the game's clock was wrong that day, not the players. */
export function brokenDays(all: Iterable<Answered[]>): Set<string> {
  const days = new Map<string, { players: number; fast: number }>();
  for (const list of all) {
    const mine = new Map<string, { n: number; fast: boolean }>();
    for (const a of list) { const d = DAY.format(a.at), v = mine.get(d) ?? { n: 0, fast: false }; v.n++; if (!v.fast && judged(a) && cannot(a)) v.fast = true; mine.set(d, v); }
    for (const [d, v] of mine) if (v.n >= 8) { const t = days.get(d) ?? { players: 0, fast: 0 }; t.players++; if (v.fast) t.fast++; days.set(d, t); }
  }
  return new Set([...days].filter(([, v]) => v.players >= 8 && v.fast / v.players > 0.2).map(([d]) => d));
}

const s = (ms: number) => `${(ms / 1000).toFixed(2)}s`, count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const matches = (L: Answered[]) => new Set(L.map((a) => a.matchId)).size, share = (a: number, b: number) => (b ? a / b : 0);
const show = (L: Answered[]) => [...L].sort((a, b) => a.ms - b.ms).slice(0, 4).map((a) => `“${getRankedQuestion(a.questionId)?.prompt ?? a.questionId}” → ${a.answer} in ${s(a.ms)}`);

/** Signs in how one player answers. */
export function answerSigns(all: Answered[], broken: ReadonlySet<string> = new Set()): Sign[] {
  const out: Sign[] = [], own = all.filter((a) => !a.hint && !broken.has(DAY.format(a.at))), n = own.length, j = own.filter(judged);
  const no = j.filter(cannot), quick = j.filter(expert);
  if (no.length >= 3 && matches(no) >= 2) out.push({ kind: "impossible", strength: "strong", text: `Gave ${no.length} answers faster than anyone can read the question and type, in ${matches(no)} different matches`, proof: show(no) });
  else if (no.length >= 2) out.push({ kind: "impossible", strength: "some", text: `Gave ${no.length} answers faster than anyone can read the question and type`, proof: show(no) });
  if (quick.length >= 20 && share(quick.length, n) >= 0.6 && matches(quick) >= 4) out.push({ kind: "quick", strength: "strong", text: `Answers at top speed nearly every time: ${quick.length} of ${n}, in ${matches(quick)} matches`, proof: show(quick) });
  else if (quick.length >= 10 && share(quick.length, n) >= 0.3 && matches(quick) >= 3) out.push({ kind: "quick", strength: "some", text: `Very fast very often: ${quick.length} of ${n} answers at expert speed`, proof: show(quick) });
  // People speed up and slow down with every question. Scripts keep the beat.
  if (n >= 30 && matches(own) >= 4) {
    const L = own.map((a) => a.ms).sort((a, b) => a - b), mid = L[n >> 1], spread = (L[Math.floor(n * 0.9)] - L[Math.floor(n * 0.1)]) / Math.max(1, mid);
    if (spread < 0.3) out.push({ kind: "steady", strength: spread < 0.18 ? "strong" : "some", text: `Takes almost exactly the same time for every answer (about ${s(mid)}, ${n} answers). People speed up and slow down` });
  }
  const traced = own.filter((a) => a.trace), away = traced.filter((a) => a.trace![3] >= 800);
  if (away.length >= 8 && share(away.length, traced.length) >= 0.25 && matches(away) >= 4) out.push({ kind: "away", strength: "some", text: `Left the game page during ${away.length} of ${traced.length} questions, then came back with a right answer` });
  const later = own.filter((a) => a.at >= TRACED_FROM), blank = later.filter((a) => !a.trace || a.trace[1] === 0);
  if (blank.length >= 20 && matches(blank) >= 4 && share(blank.length, later.length) >= 0.8) out.push({ kind: "untyped", strength: "some", text: `${blank.length} of ${later.length} answers were never typed into the answer box` });
  return out;
}

/** One finished ranked match between two people. */
export interface Meeting { id: string; p1: string; p2: string; winner: string | null; at: number; ended: number; forfeit: boolean; rounds: { p1: boolean; p2: boolean }[]; classic: boolean; bothClaimed: boolean }
/** The loser never played: quit at the very start, or sat through whole rounds without a single try. */
const given = (m: Meeting) => {
  if (!m.winner) return false;
  const loser = m.winner === m.p1 ? "p2" : "p1";
  if (m.classic && m.rounds.length >= 2 && !m.forfeit) return m.rounds.every((r) => !r[loser]);
  return m.forfeit && (m.classic ? m.rounds.length <= 1 && !m.rounds.some((r) => r[loser]) : m.ended - m.at < 60_000);
};

/**
 * Signs of two accounts trading wins. How often two people meet, or how one-sided it is, says nothing here.
 * What counts is one captain handing the other free wins, over and over, and not doing it with anyone else.
 */
export function tradeSigns(list: Meeting[], name: (id: string) => string): Map<string, Sign[]> {
  const out = new Map<string, Sign[]>(), add = (id: string, sign: Sign) => { const L = out.get(id); if (L) L.push(sign); else out.set(id, [sign]); };
  const got = new Map<string, number>(), gave = new Map<string, number>(), lost = new Map<string, number>(), played = new Map<string, number>(), pair = new Map<string, { to: string; from: string; given: number; won: number }>(), met = new Map<string, number>();
  const up = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1), both = (a: string, b: string) => (a < b ? `${a} ${b}` : `${b} ${a}`);
  const claims = new Map<string, { n: number; rivals: Set<string>; of: number }>();
  for (const m of list) {
    up(played, m.p1); up(played, m.p2); up(met, both(m.p1, m.p2));
    if (!m.classic) for (const [me, opp] of [[m.p1, m.p2], [m.p2, m.p1]]) { const c = claims.get(me) ?? { n: 0, rivals: new Set<string>(), of: 0 }; c.of++; if (m.bothClaimed) { c.n++; c.rivals.add(opp); } claims.set(me, c); }
    if (!m.winner) continue;
    const to = m.winner, from = to === m.p1 ? m.p2 : m.p1, k = `${to} ${from}`, v = pair.get(k) ?? { to, from, given: 0, won: 0 };
    up(lost, from); v.won++; if (given(m)) { v.given++; up(got, to); up(gave, from); } pair.set(k, v);
  }
  for (const v of pair.values()) {
    if (v.given < 5 || v.given / v.won < 0.5) continue;
    // Someone who quits on everybody is just leaving, and someone everybody quits on is just feared.
    const elsewhere = (lost.get(v.from) ?? 0) - v.won, quitsElsewhere = (gave.get(v.from) ?? 0) - v.given;
    if (elsewhere >= 3 && quitsElsewhere / elsewhere >= 0.25) continue;
    if (v.given / (got.get(v.to) ?? 1) < 0.7) continue;
    const back = pair.get(`${v.from} ${v.to}`)?.given ?? 0, only = share(met.get(both(v.to, v.from)) ?? 0, played.get(v.from) ?? 0);
    const strong = v.given >= 6 && (back >= 4 || (only >= 0.8 && v.given >= 8));
    const why = back >= 4 ? `, and got ${back} back the same way` : only >= 0.8 ? `. ${name(v.from)} hardly plays anyone else` : "";
    add(v.to, { kind: "trade", strength: strong ? "strong" : "some", text: `${name(v.from)} gave them ${v.given} free wins by quitting at the start or never answering${why}` });
    add(v.from, { kind: "trade", strength: strong ? "strong" : "some", text: `Gave ${name(v.to)} ${v.given} free wins by quitting at the start or never answering${elsewhere >= 3 ? ", but doesn’t do that against others" : ""}` });
  }
  for (const [id, c] of claims) if (c.n >= 5 && c.rivals.size >= 4 && c.n / c.of >= 0.4) add(id, { kind: "claims", strength: "some", text: `Claimed the win in ${c.n} of ${c.of} battles that the other player’s game says went the other way (${c.rivals.size} different opponents)` });
  return out;
}

export interface Judgement { level: "high" | "watch"; score: number; signs: Sign[] }
/** One strong sign is enough. Weaker ones never add up to "cheating", only to a closer look. */
export function judge(signs: Sign[]): Judgement | null {
  if (!signs.length) return null;
  const strong = signs.filter((x) => x.strength === "strong").length, sorted = [...signs].sort((a, b) => Number(b.strength === "strong") - Number(a.strength === "strong"));
  return { level: strong ? "high" : "watch", score: strong * 100 + signs.length, signs: sorted };
}
/** The round a Hint Token was used in (from 1), or 0 when an old entry doesn't say. */
export function hintRound(clue: string): number {
  try { const v: unknown = JSON.parse(clue); if (v && typeof v === "object" && "round" in v && typeof v.round === "number") return v.round; } catch { /* old format */ }
  return Number(/^R(\d+) · /.exec(clue)?.[1] ?? 0);
}
