import { ORIGINAL_QUESTIONS, type Question } from "@/data/questions";
import { RANKED_POOL_QUESTIONS } from "@/data/bank/ranked-pool";
import { withEveryTier } from "@/data/bank/ranked-pool/build";
import { acceptEnglishFruitNames } from "@/lib/daily";
import { D } from "@/data/bank/curated/names";
import { applyRankedCorrection } from "@/data/bank/ranked-corrections";
import { applyAnswerAudit } from "@/data/bank/ranked-audit";

const TIERS = ["common", "uncommon", "rare", "epic", "luffillion"] as const;

/** A Ranked question needs at least 5 answers and at least one answer in every tier. */
export function isRankedReady(q: Question): boolean {
  return TIERS.every((t) => q.tiers[t]?.length > 0) && TIERS.reduce((n, t) => n + q.tiers[t].length, 0) >= 5;
}

const promptKey = (q: Question) => q.prompt.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Everything Ranked can ask: the original categories (short lists rebalanced so every tier has an
 * answer, lists under 5 answers left out, repeated prompts asked once) plus the Ranked-only pool.
 */
export const RANKED_QUESTIONS: Question[] = (() => {
  const seen = new Set<string>();
  const out: Question[] = [];
  const all = [...ORIGINAL_QUESTIONS.map(withEveryTier), ...RANKED_POOL_QUESTIONS];
  const normKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
  // Full "Display|alias" strings by display name, plus per-category alias tables.
  const known = new Map<string, string>();
  const knownByCat = new Map<string, string>();
  const remember = (full: string, cat?: string) => {
    const k = normKey(full.split("|")[0]);
    const prev = known.get(k);
    if (!prev || full.split("|").length > prev.split("|").length) known.set(k, full);
    if (cat) {
      const ck = `${cat}:${k}`;
      const cprev = knownByCat.get(ck);
      if (!cprev || full.split("|").length > cprev.split("|").length) knownByCat.set(ck, full);
    }
  };
  Object.values(D).forEach((v) => remember(v, "characters"));
  for (const q of all) {
    const cat = q.matchAs ?? q.id;
    for (const t of TIERS) q.tiers[t].forEach((v) => remember(v, cat));
  }
  for (const raw of all) {
    const fixed = applyRankedCorrection(raw, known);
    const q = fixed && applyAnswerAudit(fixed);
    if (!q || !isRankedReady(q) || seen.has(promptKey(q))) continue;
    const cat = q.matchAs ?? q.id;
    const taken = new Set<string>();
    for (const t of TIERS) {
      for (const entry of q.tiers[t]) {
        for (const p of entry.split("|")) if (normKey(p)) taken.add(normKey(p));
      }
    }
    const tiers = { ...q.tiers };
    for (const t of TIERS) {
      tiers[t] = q.tiers[t].map((entry) => {
        const parts = entry.split("|");
        const rich = knownByCat.get(`${cat}:${normKey(parts[0])}`);
        if (!rich) return entry;
        const extra = rich.split("|").slice(1).filter((p) => {
          const nk = normKey(p);
          if (!nk || taken.has(nk)) return false;
          taken.add(nk);
          return true;
        });
        return extra.length ? [entry, ...extra].join("|") : entry;
      });
    }
    seen.add(promptKey(q));
    out.push({ ...q, tiers });
  }
  acceptEnglishFruitNames(out);
  return out;
})();

const BY_ID = new Map(RANKED_QUESTIONS.map((q) => [q.id, q]));

/** Fallback lookup for questions retired from new Ranked rounds so an in-flight round never fails. */
const RETIRED_BY_ID: Map<string, Question> = (() => {
  const retired = [...ORIGINAL_QUESTIONS.map(withEveryTier), ...RANKED_POOL_QUESTIONS].filter((q) => !BY_ID.has(q.id));
  acceptEnglishFruitNames(retired);
  return new Map(retired.map((q) => [q.id, q]));
})();

/** A question as Ranked asks it (rebalanced tiers for the originals, plus the "rk-" pool). */
export function getRankedQuestion(id: string): Question | undefined {
  return BY_ID.get(id) ?? RETIRED_BY_ID.get(id);
}
