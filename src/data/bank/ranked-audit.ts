import type { Question } from "@/data/questions";
import data from "./ranked-audit.json";

/**
 * Results of the full answer check: every name on the master lists was weighed against every
 * question. Kept apart from the older corrections so the check can be redone in one go.
 *  u / r / e  names added as uncommon, rare or epic (numbers point into `names`)
 *  s          extra spellings for an answer that was already there
 *  x          answers taken off because they are wrong for the question
 */
type Fix = { u?: number[]; r?: number[]; e?: number[]; s?: Record<string, string[]>; x?: string[] };
const NAMES = data.names as string[];
const FIX = data.fix as unknown as Record<string, Fix>;
const DAILY = data.daily as unknown as Record<string, Fix>;
const TIERS = ["common", "uncommon", "rare", "epic", "luffillion"] as const;
type Tier = (typeof TIERS)[number];
const key = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const head = (e: string) => key(e.split("|")[0]);

/** Ranked, and every mode that borrows its questions. */
export function applyAnswerAudit(q: Question): Question {
  return apply(q, FIX[q.id]);
}

/** The daily voyage. Days already played only ever gain answers, so nobody's result can get worse. */
export function applyDailyAudit(q: Question, played: boolean): Question {
  const shared = FIX[q.id];
  return apply(apply(q, shared && played ? { ...shared, x: [] } : shared), DAILY[q.id]);
}

function apply(q: Question, fix: Fix | undefined): Question {
  if (!fix) return q;
  const gone = new Set((fix.x ?? []).map(key));
  const spell = new Map(Object.entries(fix.s ?? {}).map(([k, v]) => [key(k), v]));
  const tiers = {} as Record<Tier, string[]>;
  const taken = new Set<string>();
  for (const t of TIERS) {
    tiers[t] = q.tiers[t]
      .filter((e) => !gone.has(head(e)))
      .map((e) => {
        const more = spell.get(head(e));
        return more ? [e, ...more].join("|") : e;
      });
    for (const e of tiers[t]) for (const p of e.split("|")) if (key(p)) taken.add(key(p));
  }
  const add = (t: Tier, list: number[] = []) => {
    for (const i of list) {
      const parts = NAMES[i].split("|");
      if (taken.has(key(parts[0]))) continue;
      const keep = parts.filter((p, n) => n === 0 || !taken.has(key(p)));
      for (const p of keep) if (key(p)) taken.add(key(p));
      tiers[t].push(keep.join("|"));
    }
  };
  add("uncommon", fix.u);
  add("rare", fix.r);
  add("epic", fix.e);
  // Spellings for names the check itself has just added.
  for (const t of TIERS)
    tiers[t] = tiers[t].map((e) => {
      const more = (spell.get(head(e)) ?? []).filter((p) => !taken.has(key(p)));
      for (const p of more) taken.add(key(p));
      return more.length ? [e, ...more].join("|") : e;
    });
  // Taking an answer off must never leave a rarity with nothing in it.
  TIERS.forEach((t, i) => {
    if (tiers[t].length) return;
    const from = [i + 1, i - 1, i + 2, i - 2].map((n) => TIERS[n]).find((n) => n && tiers[n].length > 1);
    if (from) tiers[t].push(TIERS.indexOf(from) > i ? tiers[from].shift()! : tiers[from].pop()!);
  });
  return { ...q, tiers };
}
