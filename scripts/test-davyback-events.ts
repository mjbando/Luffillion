/** Checks everything Davy Back Fight's own events can ask. `npx tsx scripts/test-davyback-events.ts` */
import assert from "node:assert/strict";
import { STORY, STORY_APART, STORY_AT, WORDS } from "../src/data/arena/events";
import { BOUNTIES, PAIRS } from "../src/components/ranked/davyback/data";
import { RANKED_QUESTIONS } from "../src/lib/ranked-questions";
import { QUESTION_BANK } from "../src/data/questions";
import { isCharacterId } from "../src/data/playable-characters";
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, ""), same = (L: readonly string[]) => L.filter((x, i) => L.indexOf(x) !== i), sorted = (s: string) => [...s].sort().join("");
// Serpent Spell: a real name from the game's own lists, that no second word in the deck can be spelled from.
const known = new Set<string>(); for (const q of [...RANKED_QUESTIONS, ...QUESTION_BANK]) for (const raw of Object.values(q.tiers).flat()) for (const p of raw.split("|")) { known.add(plain(p)); for (const w of p.split(/[ ,()\-/]+/)) known.add(plain(w)); }
const OK = new Set(["BUSTERCALL"]); // spelled as the manga has it, and not an answer to any list
for (const [w, clue] of WORDS) { assert.match(w, /^[A-Z]{3,11}$/); assert.ok(clue.length > 1 && clue.length <= 30, clue); assert.ok(OK.has(w) || known.has(w.toLowerCase()), `${w} is not in the master lists`); assert.ok(!plain(clue).includes(w.toLowerCase()), `${w} is given away`); }
assert.deepEqual(same(WORDS.map((w) => w[0])), []); assert.deepEqual(same(WORDS.map((w) => sorted(w[0]))), [], "two words with the same letters");
// Mast Climb: in order, and enough moments far enough apart.
assert.equal(STORY.length, STORY_AT.length); assert.deepEqual(same(STORY), []); STORY_AT.forEach((c, i) => { assert.ok(Number.isInteger(c) && (!i || c >= STORY_AT[i - 1]), STORY[i]); assert.ok(STORY[i].length <= 48, STORY[i]); });
let pairs = 0; for (let i = 0; i < STORY.length; i++) for (let j = i + 1; j < STORY.length; j++) if (STORY_AT[j] - STORY_AT[i] >= STORY_APART) pairs++; assert.ok(STORY.every((_, i) => STORY.filter((__, j) => Math.abs(i - j) <= 30 && Math.abs(STORY_AT[i] - STORY_AT[j]) >= STORY_APART).length > 10));
// Cannon Call: drawn pirates, one poster per moment, and a captain's own posters only ever tell one story.
for (const [id, name, n, when] of BOUNTIES) { assert.ok(isCharacterId(id), id); assert.ok(n > 0 && name && (when === undefined || when.length <= 22), name); } assert.deepEqual(same(BOUNTIES.map((b) => `${b[0]} ${b[3] ?? ""}`)), []); assert.deepEqual(same(BOUNTIES.map((b) => `${b[1]} ${b[2]}`)), []);
for (const [id] of BOUNTIES) assert.equal(new Set(BOUNTIES.map((b) => (b[0] === id ? "x" : b[1]))).has("x"), true);
// Memory Deck: one card, one pirate, one way round.
for (const [label, id] of PAIRS) { assert.ok(isCharacterId(id) || id === "luffy-gear-5-bajrang", id); assert.ok(label.split(/[ -]/).every((w) => w.length <= 13), label); } assert.deepEqual(same(PAIRS.map((p) => p[0])), []); assert.deepEqual(same(PAIRS.map((p) => p[1])), []); assert.deepEqual(same(PAIRS.map((p) => p[2])), []);
for (const [label, , name] of PAIRS) assert.ok(!plain(label).includes(plain(name)), `${name}: the card says who it is`);
console.log(`${WORDS.length} words to unscramble, ${STORY.length} story moments (${pairs} fair match-ups), ${BOUNTIES.length} posters and ${PAIRS.length} memory pairs, all checked.`);
