import assert from "node:assert/strict";
import { portraitSprite, runnerSprite } from "../src/components/pixel/runners";
import { spriteDataUrl } from "../src/components/pixel/sprite-image";
import { BATTLE_PASS_LEVELS } from "../src/data/battle-pass";

const portrait = portraitSprite("koleniko");
assert.equal(portrait.scale, 2);
assert.ok(portrait.layers, "Epic portrait needs independently animated body and aura");
assert.ok(portrait.width >= 56 && portrait.height >= 64);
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
  }
}
assert.notDeepEqual(runnerSprite("koleniko", true, 0).rows, runnerSprite("koleniko", true, 110).rows, "runner strides must differ");
assert.notDeepEqual(portraitSprite("koleniko", true, 0).rows, portraitSprite("koleniko", true, 110).rows, "portrait strides must differ");
console.log("Koleniko HD portrait, epic aura, cached idle and animated runners passed.");
