import assert from "node:assert/strict";
import { CHEST_POOLS } from "../src/data/chest-characters";
import { isCharacterId, isBattleCharacterId, characterById } from "../src/data/playable-characters";
import { CELESTIAL_POOL, SEASON2_CHARACTERS } from "../src/data/season2-characters";
import { unreleasedLoki, unreleasedLokiSprite, unreleasedLokiPng } from "../src/server/unreleased/loki";

const { id } = unreleasedLoki;
assert.equal(unreleasedLoki.release, "unreleased");
assert.equal(unreleasedLoki.unlock, null);
assert.equal(characterById("loki").id, "loki");
assert.ok(CHEST_POOLS.mythic.includes("loki"));
assert.ok(!Object.values(CHEST_POOLS).flat().some(key => (key as string) === id));
assert.equal(isCharacterId(id), false);
assert.equal(isBattleCharacterId(id), false);
assert.notEqual(characterById(id).id, id);
assert.ok(!(CELESTIAL_POOL as readonly string[]).includes(id));
assert.ok(!SEASON2_CHARACTERS.some(character => (character.id as string) === id));

for (const frame of ["portrait", 0, 1, 2] as const) {
  const sprite = unreleasedLokiSprite(frame);
  assert.equal(sprite.rows.length, sprite.height);
  assert.ok(sprite.rows.every(row => row.length === sprite.width));
  assert.equal(unreleasedLokiPng(frame).subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
}
assert.equal(new Set([0, 1, 2].map(frame => unreleasedLokiPng(frame as 0 | 1 | 2).toString("base64"))).size, 3);
console.log("Unreleased Celestial: all frames render; public registries reject character.");
