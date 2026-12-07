import assert from "node:assert/strict";
import { CHEST_CHARACTERS, CHEST_POOLS, chestCharacterById } from "../src/data/chest-characters";
import { isCharacterId } from "../src/data/playable-characters";
import { TREASURE_POOLS, rosterEntry } from "../src/data/roster";
import { CHARACTER_POOLS } from "../src/lib/treasure";
import { eligibleMysteryCharacterPool } from "../src/lib/mystery-box";
import { portraitAuraFrames, portraitSprite, runnerSprite } from "../src/components/pixel/runners";
import { spriteDataUrl } from "../src/components/pixel/sprite-image";

const id = "chinjao-drill";

// 1. Roster, Chest Pool & Mystery Box registration invariants
assert.equal(chestCharacterById(id)?.rarity, "mythic");
assert.equal(rosterEntry(id)?.rarity, "mythic");
assert.ok(isCharacterId(id));
assert.equal(CHEST_CHARACTERS.filter(c => c.id === id).length, 1);
assert.equal(CHEST_POOLS.mythic.includes(id), true, "Mythic Chinjao is pullable in Mythic chest pool");
assert.equal(TREASURE_POOLS.mythic.includes(id), true, "Mythic Chinjao is in Treasure Mythic pool");
assert.equal(CHARACTER_POOLS.mythic.includes(id), true, "Mythic Chinjao is in CHARACTER_POOLS.mythic");
assert.equal(eligibleMysteryCharacterPool("mythic").includes(id), true, "Mythic Chinjao is in Mystery Box Mythic pool");

// Base Rare Don Chinjao remains intact alongside Mythic Drill Chinjao
assert.equal(chestCharacterById("don-chinjao")?.rarity, "rare");

// 2. Sprite integrity, 2x HD scale, strict disjoint body/aura layers, and 4-frame animated Mythic aura
const extraFrames = portraitAuraFrames(id);
assert.equal(extraFrames.length, 3, "Mythic portrait provides 3 extra aura frames (4-frame cycle total)");

const allSprites = [
  portraitSprite(id),
  portraitSprite(id, true, 0),
  portraitSprite(id, true, 110),
  runnerSprite(id),
  runnerSprite(id, true, 0),
  runnerSprite(id, true, 110),
  ...extraFrames,
];

for (const sprite of allSprites) {
  assert.equal(sprite.rows.length, sprite.height);
  assert.ok(sprite.rows.every(row => row.length === sprite.width));
  for (const row of sprite.rows) {
    for (const pixel of row) {
      assert.ok(pixel === "." || sprite.palette[pixel], `Unmapped pixel '${pixel}'`);
    }
  }
  assert.ok(spriteDataUrl(sprite).startsWith("data:image/png;base64,"));
  if (sprite.layers) {
    assert.equal(sprite.scale, 2);
    assert.ok(sprite.layers.aura.some(row => /[^.]/.test(row)), "Aura layer must be non-empty");
    assert.ok(sprite.layers.body.some(row => /[^.]/.test(row)), "Body layer must be non-empty");
    for (let y = 0; y < sprite.height; y++) {
      for (let x = 0; x < sprite.width; x++) {
        const bodyPx: string = sprite.layers.body[y][x];
        const auraPx: string = sprite.layers.aura[y][x];
        assert.ok(bodyPx === "." || auraPx === ".", `Pixel (${x},${y}) overlaps body and aura`);
        assert.equal(sprite.rows[y][x], bodyPx === "." ? auraPx : bodyPx);
      }
    }
  }
}

// 3. All 4 aura frames have identical dimensions & body layer, with distinct animated aura pixels
const idle = portraitSprite(id);
for (const [idx, auraSprite] of extraFrames.entries()) {
  assert.equal(auraSprite.width, idle.width);
  assert.equal(auraSprite.height, idle.height);
  assert.deepEqual(auraSprite.layers!.body, idle.layers!.body, `Frame ${idx + 1} body must stay stationary`);
  assert.notDeepEqual(auraSprite.layers!.aura, idle.layers!.aura, `Frame ${idx + 1} aura must animate`);
}

// 4. Stride animation & caching invariants
assert.notDeepEqual(runnerSprite(id, true, 0).rows, runnerSprite(id, true, 110).rows);
assert.notDeepEqual(portraitSprite(id, true, 0).rows, portraitSprite(id, true, 110).rows);
assert.equal(portraitSprite(id), portraitSprite(id), "Idle portrait is cached");
assert.equal(runnerSprite(id), runnerSprite(id), "Idle runner is cached");

// 5. Anatomical landmarks: tall drill apex, "12" tattoo ink, green vest, yellow trousers
const body = idle.layers!.body;
const topBodyRow = body.findIndex(row => /[^.]/.test(row));
assert.ok(topBodyRow >= 4 && topBodyRow <= 7, `Drill apex reaches top of body canvas (row ${topBodyRow})`);
const usedColors = new Set<string>();
for (const row of body) for (const k of row) if (k !== ".") usedColors.add(idle.palette[k]);
assert.ok(usedColors.has("#252964"), "'12' Happo Navy tattoo color present");
assert.ok(usedColors.has("#1c633d"), "Green tangzhuang vest color present");
assert.ok(usedColors.has("#eab308"), "Golden-yellow kung-fu trousers color present");

console.log("PASS: Mythic Don Chinjao ('chinjao-drill') verified across roster, pools, layers, and animations.");
