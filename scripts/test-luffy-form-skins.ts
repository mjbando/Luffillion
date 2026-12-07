import assert from "node:assert/strict";
import { CHEST_CHARACTERS, CHEST_POOLS, chestCharacterById } from "../src/data/chest-characters";
import { isCharacterId } from "../src/data/playable-characters";
import { TREASURE_POOLS, rosterEntry } from "../src/data/roster";
import { portraitAuraFrames, portraitSprite, runnerSprite } from "../src/components/pixel/runners";
import { spriteDataUrl } from "../src/components/pixel/sprite-image";
import { afroBoxingFrames } from "../src/components/pixel/luffy-forms";

for (const [id, rarity] of [["afro-luffy", "mythic"], ["mini-luffy", "legendary"]] as const) {
  assert.equal(chestCharacterById(id)?.rarity, rarity);
  assert.equal(rosterEntry(id)?.rarity, rarity);
  assert.ok(isCharacterId(id));
  assert.equal(CHEST_CHARACTERS.filter(c => c.id === id).length, 1);
  assert.equal(CHEST_POOLS[rarity].includes(id), id !== "afro-luffy");
  assert.equal(TREASURE_POOLS[rarity].includes(id), id !== "afro-luffy");
  for (const sprite of [portraitSprite(id), portraitSprite(id, true, 0), portraitSprite(id, true, 110), runnerSprite(id), runnerSprite(id, true, 0), runnerSprite(id, true, 110), ...portraitAuraFrames(id)]) {
    assert.equal(sprite.rows.length, sprite.height);
    assert.ok(sprite.rows.every(row => row.length === sprite.width));
    for (const row of sprite.rows) for (const pixel of row) assert.ok(pixel === "." || sprite.palette[pixel]);
    assert.ok(spriteDataUrl(sprite).startsWith("data:image/png;base64,"));
    if (sprite.layers) {
      assert.equal(sprite.scale, id === "mini-luffy" ? 5 : 2);
      assert.ok(sprite.layers.aura.some(row => /[^.]/.test(row)));
      for (let y = 0; y < sprite.height; y++) for (let x = 0; x < sprite.width; x++) {
        const body: string = sprite.layers.body[y][x], aura: string = sprite.layers.aura[y][x];
        assert.ok(body === "." || aura === ".");
        assert.equal(sprite.rows[y][x], body === "." ? aura : body);
      }
    }
  }
  assert.notDeepEqual(runnerSprite(id, true, 0).rows, runnerSprite(id, true, 110).rows);
  assert.notDeepEqual(portraitSprite(id, true, 0).rows, portraitSprite(id, true, 110).rows);
  assert.equal(portraitSprite(id), portraitSprite(id), "portrait frames are cached");
  assert.equal(runnerSprite(id), runnerSprite(id), "runner frames are cached");
}
assert.ok(runnerSprite("mini-luffy").height < runnerSprite("luffy").height, "Mini Luffy must be smaller even than starter Luffy in the world");
assert.ok(portraitSprite("mini-luffy").height / 5 < portraitSprite("afro-luffy").height / 2 / 2, "Mini Luffy must stay tiny in portraits");
// The red boxing glove silhouettes use equal mirrored regions, in every pose.
for (const sprite of [portraitSprite("afro-luffy"), portraitSprite("afro-luffy", true, 0), portraitSprite("afro-luffy", true, 110)]) {
  const gloveColors = new Set(["#b70f35", "#df2e50", "#ff7385"]);
  const counts = [0, 0];
  for (const row of sprite.layers!.body) for (let x = 0; x < sprite.width; x++) {
    if (gloveColors.has(sprite.palette[row[x]])) counts[x < sprite.width / 2 ? 0 : 1]++;
  }
  assert.ok(counts[0] > 0);
  assert.equal(counts[0], counts[1], "both boxing gloves must be the same size");
  // Row 50 lies below the gloves, at the narrowest part of his torso.
  const waist = [...sprite.layers!.body[50].slice(26, 51)].filter(pixel => pixel !== ".").length;
  assert.ok(waist <= 15, "Afro Luffy's waist should stay lean in every pose");
}
// Fight frames are side-on, independently drawn full-body poses. They leave the
// approved resting portrait alone and use the same two red gloves in every frame.
const fight = afroBoxingFrames();
for (const [name, frame] of Object.entries(fight)) {
  assert.equal(frame.width, 150, `${name}: the long canvas accommodates the extended arm`);
  assert.equal(frame.rows.length, frame.height);
  assert.ok(frame.rows.every(row => row.length === frame.width));
  for (const row of frame.rows) for (const pixel of row) assert.ok(pixel === "." || frame.palette[pixel]);
  const gloveColors = new Set(["#b70f35", "#df2e50", "#ff7385"]);
  let redPixels = 0;
  for (let y = 12; y < 55; y++) for (const c of frame.rows[y]) if (gloveColors.has(frame.palette[c])) redPixels++;
  assert.ok(redPixels > 90 && redPixels < 300, `${name}: two gloves, not a bonus fist`);
  // Side-turned profile frames must show only one profile eye (never a second eye near the ear).
  const whiteCols: number[] = [];
  for (let x = 22; x <= 56; x++) {
    let hasEyeWhite = false;
    for (let y = 19; y <= 28; y++) if (frame.palette[frame.rows[y]?.[x]] === "#fff2dd") hasEyeWhite = true;
    if (hasEyeWhite) whiteCols.push(x);
  }
  assert.ok(whiteCols.length >= 2 && whiteCols.length <= 6, `${name}: single profile eye width (${whiteCols.length})`);
  assert.equal(whiteCols[whiteCols.length - 1] - whiteCols[0] + 1, whiteCols.length, `${name}: single contiguous profile eye`);
}
assert.notDeepEqual(fight.slip.rows, fight.guard.rows, "slipping is a distinct full-body duck");
assert.notDeepEqual(fight.turn.rows, fight.guard.rows, "the turn leads into a side-on guard");
assert.notDeepEqual(fight.guard.rows, fight.jab.rows, "jab is a full-body drawing, not a translated portrait");
assert.notDeepEqual(fight["jab-prep"].rows, fight.jab.rows, "jab extends through an intermediate pose");
assert.notDeepEqual(fight.jab.rows, fight.cross.rows, "the opposite arm throws the cross");
assert.notDeepEqual(fight["body-shot"].rows, fight.jab.rows, "the third hit is a lower, crouched body shot");
assert.notDeepEqual(fight.hook.rows, fight.cross.rows, "the fourth hit has a different high-hook silhouette");
assert.notDeepEqual(fight.step.rows, fight.guard.rows, "approach has its own stride");
assert.notDeepEqual(fight["jab-retract"].rows, fight.jab.rows, "jab recoils through an intermediate pose");
assert.notDeepEqual(fight["upper-rise"].rows, fight.uppercut.rows, "uppercut rises out of the crouch");
assert.notDeepEqual(fight["upper-follow"].rows, fight.uppercut.rows, "uppercut has a follow-through");
assert.notDeepEqual(fight.windup.rows, fight.uppercut.rows, "the knockout has a distinct windup and strike");
const armSkins = new Set(["#e5a276", "#f8bf92", "#d18a65"]);
for (const strike of ["jab", "body-shot", "cross", "hook", "uppercut", "upper-follow"] as const) {
  const frame = fight[strike];
  const centers: number[] = [];
  for (let x = 68; x <= 92; x++) {
    const ys: number[] = [];
    for (let y = 16; y <= 50; y++) if (armSkins.has(frame.palette[frame.rows[y][x]])) ys.push(y);
    assert.ok(ys.length >= 3 && Math.max(...ys) - Math.min(...ys) <= 8, `${strike} col ${x}: clean arm thickness`);
    centers.push((Math.min(...ys) + Math.max(...ys)) / 2);
  }
  const startY = centers[0], endY = centers[centers.length - 1];
  for (let i = 0; i < centers.length; i++) {
    const lineY = startY + (endY - startY) * (i / (centers.length - 1));
    assert.ok(Math.abs(centers[i] - lineY) <= 1.2, `${strike}: straight, undeformed punch line without elbow bend`);
  }
}
assert.equal(portraitAuraFrames("afro-luffy").length, 3);
assert.equal(portraitAuraFrames("mini-luffy").length, 1);
console.log("Luffy form rarity pools, pixel layers, poses and tiny proportions pass.");
