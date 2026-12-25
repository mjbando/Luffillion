import { ARC_NAMES, ADVENTURE_LEVELS, ADVENTURE_QUESTIONS, type AdventureArc, type AdventureLevel } from "./levels";
import { EAST_LORE } from "./lore-east";
import { PARADISE_LORE } from "./lore-paradise";
import { NEW_WORLD_LORE } from "./lore-new-world";
import { ADVENTURE_LORE_EXPANSION } from "./lore-expansion";
import type { LoreSet } from "./lore-types";
import { EASY_ARC_QUESTIONS, EASY_NEW_FACTS, EASY_FACT_CORRECTIONS } from "./easy-questions";
import { ADVENTURE_MORE_ANSWERS } from "./more-answers";
import type { Question } from "../questions";
import { acceptGuess, suggestGuess } from "@/lib/daily";

// Server-side question bank. Client components import level metadata, never this module.
export interface AdventureFact { id:string; arc:AdventureArc; prompt:string; answers:string; depth:1|3|5 }
const lore: Record<string,LoreSet> = { ...EAST_LORE, ...PARADISE_LORE, ...NEW_WORLD_LORE };
for (const [arc, supplement] of Object.entries(ADVENTURE_LORE_EXPANSION)) {
  const existing = lore[arc];
  if (!existing) throw new Error(`Unknown adventure expansion arc: ${arc}`);
  lore[arc] = {
    core: [existing.core, supplement.core].filter(Boolean).join("\n"),
    lore: [existing.lore, supplement.lore].filter(Boolean).join("\n"),
    deep: [existing.deep, supplement.deep].filter(Boolean).join("\n"),
  };
}
export const ADVENTURE_FACTS: AdventureFact[] = Object.entries(lore).flatMap(([arc,set])=>
  (['core','lore','deep'] as const).flatMap((category,part)=>set[category].trim().split('\n').filter(Boolean).map((line,index)=>{
    const match = line.match(/^\s*(.*?)\s*::\s*(.*?)\s*$/);
    if (!match || !match[1] || !match[2]) {
      throw new Error(`Malformed adventure question: ${arc}/${category}/${index}: ${line}`);
    }
    const [, prompt, answers] = match;
    return {id:`adv-${arc}-${category}-${index}`,arc:arc as AdventureArc,prompt:prompt.trim(),answers:answers.trim(),depth:([1,3,5] as const)[part]};
  })),
);
for (const [arc, lines] of Object.entries(EASY_NEW_FACTS)) {
  lines.forEach((line, index) => {
    const [prompt, answers] = line.split(" :: ");
    if (!prompt || !answers) throw new Error(`Malformed easy question: ${arc}/${index}`);
    ADVENTURE_FACTS.push({id:`adv-${arc}-easy-${index}`,arc:arc as AdventureArc,prompt:prompt.trim(),answers:answers.trim(),depth:1});
  });
}
for (const fact of ADVENTURE_FACTS) {
  const correction = EASY_FACT_CORRECTIONS[fact.id];
  if (!correction) continue;
  if (correction.prompt) fact.prompt = correction.prompt;
  if (correction.aliases) fact.answers = [fact.answers, ...correction.aliases].join('|');
}

function pairAliases(first: readonly string[], second: readonly string[]) {
  return first.flatMap(a => second.flatMap(b => [`${a} and ${b}`, `${b} and ${a}`, `${a} ${b}`, `${b} ${a}`]));
}
function tripleAliases(first: readonly string[], second: readonly string[], third: readonly string[]) {
  const perms: [readonly string[], readonly string[], readonly string[]][] = [
    [first, second, third], [first, third, second],
    [second, first, third], [second, third, first],
    [third, first, second], [third, second, first],
  ];
  return perms.flatMap(([xs, ys, zs]) =>
    xs.flatMap(a => ys.flatMap(b => zs.flatMap(c => [`${a}, ${b}, and ${c}`, `${a} ${b} and ${c}`, `${a} ${b} ${c}`]))),
  );
}
const MULTI_NAME_ALIASES: Record<string, string[]> = {
  'adv-baratie-easy-5': pairAliases(['Johnny'], ['Yosaku']),
  'adv-alabasta-lore-7': pairAliases(['Mr. 4', 'Mr 4', 'Babe'], ['Miss Merry Christmas', 'Ms. Merry Christmas', 'Drophy']),
  'adv-long-ring-lore-2': pairAliases(['Zoro', 'Zolo', 'Roronoa Zoro', 'Roronoa Zolo'], ['Sanji', 'Vinsmoke Sanji']),
  'adv-enies-lobby-lore-5': pairAliases(['Mozu'], ['Kiwi']),
  'adv-enies-lobby-deep-1': pairAliases(['Oimo'], ['Kashii', 'Kashi']),
  'adv-post-enies-easy-3': pairAliases(['Koby', 'Coby'], ['Helmeppo']),
  'adv-thriller-bark-deep-33': pairAliases(['Robin', 'Nico Robin'], ['Franky', 'Cutty Flam']),
  'adv-punk-hazard-lore-0': pairAliases(['Akainu', 'Sakazuki'], ['Aokiji', 'Kuzan']),
  'adv-punk-hazard-deep-5': pairAliases(['Rock'], ['Scotch']),
  'adv-whole-cake-deep-17': tripleAliases(['Zeus'], ['Prometheus'], ['Napoleon']),
  'adv-wano-deep-21': tripleAliases(['King', 'Alber'], ['Queen'], ['Jack']),
  'adv-wano-easy-4': pairAliases(['Law', 'Trafalgar Law', 'Trafalgar D. Water Law'], ['Kid', 'Eustass Kid', 'Captain Kid']),
  'adv-egghead-easy-4': pairAliases(['Dorry'], ['Brogy', 'Brogie']),
};
for (const [id, aliases] of Object.entries(MULTI_NAME_ALIASES)) {
  const fact = ADVENTURE_FACTS.find(entry => entry.id === id);
  if (!fact) throw new Error(`Missing multi-name question ${id}`);
  fact.answers += `|${aliases.join('|')}`;
}

for (const [id, more] of Object.entries(ADVENTURE_MORE_ANSWERS)) {
  const fact = ADVENTURE_FACTS.find(entry => entry.id === id);
  if (!fact) throw new Error(`More answers for a missing question ${id}`);
  fact.answers = [fact.answers, ...more].join('|');
}

const factIndex = new Map(ADVENTURE_FACTS.map(f=>[f.id,f]));
export function adventureFact(id: string) {
  const found=factIndex.get(id);
  if (!found) throw new Error(`Unknown adventure question ${id}`);
  return found;
}

function normalizePrompt(prompt: string) {
  return prompt.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function buildLevelAssignments() {
  const assignments = new Map<number, AdventureFact[]>();
  const reserves = new Map<AdventureArc, AdventureFact[]>();
  const globalIds = new Set<string>();
  const globalPrompts = new Map<string, string>();

  for (const arc of Object.keys(ARC_NAMES) as AdventureArc[]) {
    const levels = ADVENTURE_LEVELS.filter(level => level.arc === arc && !level.boss).sort((a, b) => a.number - b.number);
    if (!levels.length) continue;
    const facts = (EASY_ARC_QUESTIONS[arc] ?? []).map(suffix =>
      adventureFact(suffix.startsWith('adv-') ? suffix : `adv-${arc}-${suffix}`),
    );
    const required = levels.length * ADVENTURE_QUESTIONS;
    if (new Set(facts.map(f => f.id)).size !== facts.length) {
      throw new Error(`Duplicate question ID in ${arc} pool.`);
    }
    if (facts.length < required) {
      throw new Error(`Adventure arc ${arc} has ${facts.length} questions, needs at least ${required} unique questions.`);
    }
    levels.forEach((level, index) => {
      const slice = facts.slice(index * ADVENTURE_QUESTIONS, (index + 1) * ADVENTURE_QUESTIONS);
      for (const fact of slice) {
        if (globalIds.has(fact.id)) throw new Error(`Repeated primary question ID ${fact.id}`);
        globalIds.add(fact.id);
        const norm = normalizePrompt(fact.prompt);
        const prev = globalPrompts.get(norm);
        if (prev) throw new Error(`Repeated primary question prompt between ${prev} and ${fact.id}`);
        globalPrompts.set(norm, fact.id);
      }
      assignments.set(level.number, slice);
    });
    reserves.set(arc, facts.slice(required));
  }
  return { assignments, reserves };
}

const { assignments: LEVEL_QUESTION_ASSIGNMENTS, reserves: ARC_RESERVE_QUESTIONS } = buildLevelAssignments();

export function arcReserveQuestions(arc: AdventureArc): AdventureFact[] {
  return [...(ARC_RESERVE_QUESTIONS.get(arc) ?? [])];
}

export function levelQuestions(
  level: AdventureLevel,
  _attemptId: string,
  seenIds?: ReadonlySet<string>,
  seenOrder?: readonly string[],
): AdventureFact[] {
  const assigned = LEVEL_QUESTION_ASSIGNMENTS.get(level.number);
  if (!assigned) throw new Error(`No regular question assignment for adventure level ${level.number}.`);
  if (!seenIds || seenIds.size === 0) return [...assigned];

  const reserve = ARC_RESERVE_QUESTIONS.get(level.arc) ?? [];
  const candidates = [...assigned, ...reserve];
  const fresh = candidates.filter(f => !seenIds.has(f.id));
  if (fresh.length >= ADVENTURE_QUESTIONS) return fresh.slice(0, ADVENTURE_QUESTIONS);

  const picked = [...fresh];
  const pickedSet = new Set(picked.map(f => f.id));
  const lastSeenAt = new Map<string, number>();
  (seenOrder ?? []).forEach((id, idx) => lastSeenAt.set(id, idx));
  const recycled = candidates
    .filter(f => !pickedSet.has(f.id))
    .sort((a, b) => (lastSeenAt.get(a.id) ?? -1) - (lastSeenAt.get(b.id) ?? -1));
  for (const fact of recycled) {
    if (picked.length >= ADVENTURE_QUESTIONS) break;
    picked.push(fact);
  }
  return picked;
}

function matchQuestion(fact: AdventureFact): Question {
  return { id:fact.id,prompt:fact.prompt,hint:ARC_NAMES[fact.arc],tiers:{common:[fact.answers],uncommon:[],rare:[],epic:[],luffillion:[]} };
}
export function answerAdventure(fact: AdventureFact, guess: string) { return acceptGuess(matchQuestion(fact),guess); }
export function suggestAdventure(fact: AdventureFact, guess: string) { return suggestGuess(matchQuestion(fact),guess); }
