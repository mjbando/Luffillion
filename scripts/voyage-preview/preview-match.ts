import { CHARACTERS_QUESTION } from "@/data/bank/characters";
import { TIER_CONFIG, TIER_ORDER, type Tier } from "@/data/tiers";

// This local-only practice accepts the names and aliases listed in the sample
// character question. It deliberately does not bundle future Daily questions.
const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/^the /, "").trim();

export function matchPracticeAnswer(guess: string): { name: string; tier: Tier; points: number } | null {
  const key = normalize(guess);
  if (!key) return null;
  const entries = TIER_ORDER.flatMap(tier => CHARACTERS_QUESTION.tiers[tier].map(raw => ({ tier, names: raw.split("|").map(name => name.trim()).filter(Boolean) })));
  // Prefer a canonical name over another character's alias, as the game does.
  const canonical = entries.find(entry => normalize(entry.names[0] ?? "") === key);
  const match = canonical ?? entries.find(entry => entry.names.some(name => normalize(name) === key || normalize(name.replace(/['’]/g, "")) === key));
  return match ? { name: match.names[0], tier: match.tier, points: TIER_CONFIG[match.tier].points } : null;
}
