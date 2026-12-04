import assert from "node:assert/strict";
import { ORIGINAL_QUESTIONS } from "../src/data/questions";
import { RANKED_QUESTIONS } from "../src/lib/ranked-questions";
import { answerFreeHint, questionHintWithoutAnswers } from "../src/lib/question-hint";

assert.equal(answerFreeHint("Big Mom and her children.", ["Charlotte Linlin|Big Mom"]), "Enter one answer that fits the question.");
assert.equal(answerFreeHint("Name a ship. Any named vessel.", ["Going Merry|Merry"]), "Name a ship. Any named vessel.");
assert.equal(answerFreeHint("Examples: Zoro, Sanji. Any crewmate.", ["Zoro", "Sanji"]), "Any crewmate.");
const words = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
for (const q of [...ORIGINAL_QUESTIONS, ...RANKED_QUESTIONS]) {
  const hint = ` ${words(questionHintWithoutAnswers(q))} `;
  for (const entry of Object.values(q.tiers).flat()) for (const alias of entry.split("|")) {
    const answer = words(alias);
    assert.ok(!answer || !hint.includes(` ${answer} `), `${q.id}: ${alias}`);
  }
}
console.log("Question hints contain no literal answer or alias");
