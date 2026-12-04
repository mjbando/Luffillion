import type { Question } from "@/data/questions";

const FALLBACK_HINT = "Enter one answer that fits the question.";
const words = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Keep useful explanatory sentences, but never send a sentence containing an accepted answer. */
export function answerFreeHint(hint: string, entries: readonly string[]): string {
  const answers = entries.flatMap(entry => entry.split("|")).map(words).filter(Boolean);
  const sentences = hint.split(/(?<=[.!?])\s+/);
  const safe = sentences.filter(sentence => {
    const text = ` ${words(sentence)} `;
    return !answers.some(answer => text.includes(` ${answer} `));
  });
  const result = safe.join(" ").trim();
  // A multiword alias may span a sentence boundary (for example an initial followed by a name).
  const combined = ` ${words(result)} `;
  return result && !answers.some(answer => combined.includes(` ${answer} `)) ? result : FALLBACK_HINT;
}

const cache = new WeakMap<Question, string>();
export function questionHintWithoutAnswers(question: Question): string {
  const existing = cache.get(question);
  if (existing !== undefined) return existing;
  const hint = answerFreeHint(question.hint, Object.values(question.tiers).flat());
  cache.set(question, hint);
  return hint;
}
