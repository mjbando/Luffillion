import { acceptGuess, isUpcomingQuestion, parseEntries } from "@/lib/daily";
import { RANKED_QUESTIONS } from "@/lib/ranked-questions";
import type { Question } from "@/data/questions";

/** Only these turn the lock. Common and uncommon answers are true, and still not enough. */
const KEYS = new Set(["rare", "epic", "luffillion"]);
let pool: Question[] | null = null;
/** Questions with something obvious to say and at least six answers that aren't. */
const asks = () => (pool ??= RANKED_QUESTIONS.filter((q) => { const E = parseEntries(q), n = E.filter((e) => KEYS.has(e.tier)).length; return n >= 6 && E.length <= 45; }));
export const lockerPool = () => asks().length;
export const lockerQuestion = (id?: string): Question | null => (id ? asks().find((q) => q.id === id) ?? null : (() => { const L = asks(); for (let i = 0; i < 40; i++) { const q = L[Math.floor(Math.random() * L.length)]; if (!isUpcomingQuestion(q.id)) return q; } return L[0]; })());
export function lockerJudge(id: string, text: string): "opens" | "easy" | "wrong" { const q = lockerQuestion(id), e = q && acceptGuess(q, text); return !e ? "wrong" : KEYS.has(e.tier) ? "opens" : "easy"; }
/** A few that would have opened it, the best known first. */
export const lockerAnswers = (id: string) => { const q = lockerQuestion(id); return q ? parseEntries(q).filter((e) => e.tier === "rare" || e.tier === "epic").slice(0, 3).map((e) => e.name) : []; };
