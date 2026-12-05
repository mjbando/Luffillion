import { ARC_NAMES, ADVENTURE_LEVELS, ADVENTURE_QUESTIONS, type AdventureArc, type AdventureLevel } from "./levels";
import { EAST_LORE } from "./lore-east";
import { PARADISE_LORE } from "./lore-paradise";
import { NEW_WORLD_LORE } from "./lore-new-world";
import { ADVENTURE_LORE_EXPANSION } from "./lore-expansion";
import type { LoreSet } from "./lore-types";
import { EASY_ARC_QUESTIONS, EASY_NEW_FACTS, EASY_FACT_CORRECTIONS } from "./easy-questions";
import type { Question } from "../questions";
import { checkGuess, suggestGuess } from "@/lib/daily";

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
    ADVENTURE_FACTS.push({id:`adv-${arc}-easy-${index}`,arc:arc as AdventureArc,prompt,answers,depth:1});
  });
}
for (const fact of ADVENTURE_FACTS) {
  const correction = EASY_FACT_CORRECTIONS[fact.id];
  if (!correction) continue;
  if (correction.prompt) fact.prompt = correction.prompt;
  if (correction.aliases) fact.answers = [fact.answers, ...correction.aliases].join('|');
}
// Both orders and familiar name combinations are accepted for pair questions.
function pairAliases(first:string[], second:string[]):string[] {
  return first.flatMap(a => second.flatMap(b => [`${a} and ${b}`, `${b} and ${a}`, `${a} ${b}`, `${b} ${a}`]));
}
for (const [id, aliases] of Object.entries({
  'adv-long-ring-lore-2': pairAliases(['Zoro','Zolo','Roronoa Zoro','Roronoa Zolo'],['Sanji','Vinsmoke Sanji']),
  'adv-punk-hazard-lore-0': pairAliases(['Akainu','Sakazuki'],['Aokiji','Kuzan']),
})) {
  const fact = ADVENTURE_FACTS.find(item => item.id === id);
  if (!fact) throw new Error(`Unknown adventure answer correction ${id}`);
  fact.answers += `|${aliases.join('|')}`;
}
const factIndex = new Map(ADVENTURE_FACTS.map(f=>[f.id,f]));
export function adventureFact(id: string) {
  const found=factIndex.get(id);
  if (!found) throw new Error(`Unknown adventure question ${id}`);
  return found;
}
function buildLevelAssignments(): Map<number, AdventureFact[]> {
  const assignments = new Map<number, AdventureFact[]>();
  for (const arc of Object.keys(ARC_NAMES) as AdventureArc[]) {
    const levels = ADVENTURE_LEVELS.filter(level => level.arc === arc && !level.boss);
    if (!levels.length) continue;
    const facts = (EASY_ARC_QUESTIONS[arc] ?? []).map(suffix => adventureFact(`adv-${arc}-${suffix}`));
    if (facts.length < ADVENTURE_QUESTIONS || new Set(facts.map(f => f.id)).size !== facts.length) {
      throw new Error(`Adventure arc ${arc} needs at least seven different easy questions.`);
    }
    // Cycle through the curated pool between levels, never within a level.
    levels.forEach((level, index) => assignments.set(level.number,
      Array.from({length: ADVENTURE_QUESTIONS}, (_, i) => facts[(index * ADVENTURE_QUESTIONS + i) % facts.length])));
  }
  return assignments;
}

const LEVEL_QUESTION_ASSIGNMENTS = buildLevelAssignments();
export function levelQuestions(level: AdventureLevel, _attemptId: string): AdventureFact[] {
  const assigned = LEVEL_QUESTION_ASSIGNMENTS.get(level.number);
  if (!assigned) throw new Error(`No regular question assignment for adventure level ${level.number}.`);
  return [...assigned];
}
function matchQuestion(fact: AdventureFact): Question {
  return { id:fact.id,prompt:fact.prompt,hint:ARC_NAMES[fact.arc],tiers:{common:[fact.answers],uncommon:[],rare:[],epic:[],luffillion:[]} };
}
export function answerAdventure(fact: AdventureFact, guess: string) { return checkGuess(matchQuestion(fact),guess); }
export function suggestAdventure(fact: AdventureFact, guess: string) { return suggestGuess(matchQuestion(fact),guess); }
