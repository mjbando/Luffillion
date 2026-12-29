/** One-of-one skins belong to one account each, and never drop from anything. `npx tsx scripts/test-one-of-one.ts` */
import assert from "node:assert/strict";
import { characterById, CREATOR_CHARACTERS, isCharacterId, ONE_OF_ONE, ownsCreatorCharacter } from "../src/data/playable-characters";
import { TREASURE_ROSTER } from "../src/data/roster";
import { MYSTERY_BOX_EXCLUDED_CHARACTER_IDS } from "../src/lib/mystery-box";
import { CHARACTER_POOLS } from "../src/lib/treasure";
import { portraitAuraFrames, portraitSprite, runnerSprite } from "../src/components/pixel/runners";
for (const id of CREATOR_CHARACTERS) {
  assert.ok(isCharacterId(id)); assert.equal(characterById(id).grade, "Creator"); assert.ok(MYSTERY_BOX_EXCLUDED_CHARACTER_IDS.has(id)); assert.ok(!TREASURE_ROSTER.some((c) => c.id === id)); assert.ok(!Object.values(CHARACTER_POOLS).some((p) => (p as readonly string[]).includes(id)));
  for (const who of ["", null, undefined, "somebody", "luffy2"]) assert.equal(ownsCreatorCharacter(id, who), false); if (ONE_OF_ONE[id]) assert.equal(ownsCreatorCharacter(id, ONE_OF_ONE[id]), true);
}
assert.equal(ownsCreatorCharacter("headband-captain", "luffy"), ONE_OF_ONE["headband-captain"] === "luffy");
const h = portraitSprite("headband-captain"); for (const f of portraitAuraFrames("headband-captain")) { assert.deepEqual([f.width, f.height], [h.width, h.height]); assert.ok(f.rows.length === f.height && f.rows.every((r) => r.length === f.width)); } // the glow and headband tails move, the frame never does
for (const t of [0, 110]) { const s = runnerSprite("headband-captain", true, t); assert.ok(s.rows.every((r) => r.length === s.width) && s.rows.length === s.height); }
console.log("One-of-one skins: one owner each, no drops, and every frame is the same size.");
