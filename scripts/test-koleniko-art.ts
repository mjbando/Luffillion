import assert from "node:assert/strict";
import { portraitSprite, runnerSprite } from "../src/components/pixel/runners";
import { spriteDataUrl } from "../src/components/pixel/sprite-image";
import { BATTLE_PASS_LEVELS } from "../src/data/battle-pass";

const portrait = portraitSprite("koleniko");
assert.equal(portrait.scale, 2);
assert.ok(portrait.layers, "Epic portrait needs independently animated body and aura");
// Koleniko uses the same compact 2× proportions as existing humanoid Epics.
const epic = portraitSprite("shiryu");
assert.equal(portrait.scale, epic.scale);
assert.ok(Math.abs(portrait.height - epic.height) <= 4, "portrait should fit the Epic roster's height");
assert.ok(Math.abs(portrait.width - epic.width) <= 8, "portrait should fit the Epic roster's width");
for (const color of ["#eff1d2", "#a6bcb4", "#344b43"]) {
  const key = Object.keys(portrait.palette).find(k => portrait.palette[k] === color);
  assert.ok(key && portrait.layers!.body.some(row => row.includes(key)), `distinctive skin color ${color} should be painted`);
}
assert.equal(portrait, portraitSprite("koleniko"), "portrait must be cached");
assert.equal(BATTLE_PASS_LEVELS.find(level => level.level === 2)?.paid.itemId, "koleniko");

for (const sprite of [portrait, portraitSprite("koleniko", true, 0), portraitSprite("koleniko", true, 110), runnerSprite("koleniko"), runnerSprite("koleniko", true, 0), runnerSprite("koleniko", true, 110)]) {
  assert.equal(sprite.rows.length, sprite.height);
  for (const row of sprite.rows) {
    assert.equal(row.length, sprite.width);
    for (const pixel of row) assert.ok(pixel === "." || sprite.palette[pixel], `missing palette entry ${pixel}`);
  }
  assert.ok(spriteDataUrl(sprite).startsWith("data:image/png;base64,"));
  if (sprite.layers) {
    for (const layer of [sprite.layers.body, sprite.layers.aura]) {
      assert.equal(layer.length, sprite.height);
      assert.ok(layer.every(row => row.length === sprite.width));
      assert.ok(layer.some(row => /[^.]/.test(row)));
    }
    for (let y = 0; y < sprite.height; y++) for (let x = 0; x < sprite.width; x++) {
      const body: string = sprite.layers.body[y][x], aura: string = sprite.layers.aura[y][x];
      assert.ok(body === "." || aura === ".", "aura and character pixels must not overlap");
      assert.equal(body === "." ? aura : body, sprite.rows[y][x], "layers reconstruct the sprite");
    }
  }
}
assert.notDeepEqual(runnerSprite("koleniko", true, 0).rows, runnerSprite("koleniko", true, 110).rows, "runner strides must differ");
assert.notDeepEqual(portraitSprite("koleniko", true, 0).rows, portraitSprite("koleniko", true, 110).rows, "portrait strides must differ");
console.log("Koleniko HD portrait, epic aura, cached idle and animated runners passed.");
