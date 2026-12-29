import { acceptGuess } from "./daily";
import { arenaQuestions } from "./arena-questions";
import { RANKED_QUESTIONS } from "./ranked-questions";
import type { Question } from "@/data/questions";

/** What a captain really typed in a battle that ran on their own screen, worked out here from the answers themselves and never from a count they sent. */
export interface Proven { right: number; epic: number; gold: number; jack: boolean }
let bank: Map<string, Question> | null = null;
const find = (id: string) => (bank ??= new Map([...arenaQuestions(1, 9999), ...RANKED_QUESTIONS].map((q) => [q.id, q]))).get(id);
export function proveAnswers(said: unknown): Proven {
  const out: Proven = { right: 0, epic: 0, gold: 0, jack: false }, seen = new Set<string>(); if (!Array.isArray(said)) return out;
  for (const row of said.slice(0, 48)) {
    if (!Array.isArray(row) || typeof row[0] !== "string" || typeof row[1] !== "string" || row[1].length > 80) continue;
    const q = find(row[0]), e = q && acceptGuess(q, row[1]); if (!e || seen.has(`${row[0]}|${e.name}`)) continue; seen.add(`${row[0]}|${e.name}`);
    out.right++; if (e.tier === "epic" || e.tier === "luffillion") out.epic++; if (e.tier === "luffillion") out.gold++; if (e.name === "Jack") out.jack = true;
  }
  return out;
}
