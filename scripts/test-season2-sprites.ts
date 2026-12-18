import assert from "node:assert/strict";
import { portraitAuraFrames, portraitSprite, runnerSprite } from "../src/components/pixel/runners";
import { spriteDataUrl } from "../src/components/pixel/sprite-image";
import { characterById, isCharacterId } from "../src/data/playable-characters";
import { MYSTERY_BOX_EXCLUDED_CHARACTER_IDS, eligibleMysteryCharacterPool } from "../src/lib/mystery-box";
import { nikaConceptSprite, nikaFinisherFrames } from "../src/components/pixel/nika-hd";
import { emetConcepts, emetFinisherSprite } from "../src/components/pixel/emet-hd";
import { zuneshaConcepts } from "../src/components/pixel/zunesha-hd";
import { beastLuffyConcepts, beastLuffyFinisherSprite } from "../src/components/pixel/beast-luffy-hd";

const SEASON2_CHARACTERS = [
  { id: "zunesha" as const, grade: "Epic", extraAuraFrames: 0 },
  { id: "emet" as const, grade: "Legendary", extraAuraFrames: 1 },
  { id: "beast-luffy" as const, grade: "Mythic", extraAuraFrames: 3 },
  { id: "nika" as const, grade: "Mythic", extraAuraFrames: 3 },
];

function verifySpriteIntegrity(label: string, sprite: ReturnType<typeof portraitSprite>, requireLayers = false, strictAscii = true) {
  assert.equal(sprite.rows.length, sprite.height, `${label}: row count matches height`);
  for (const row of sprite.rows) {
    assert.equal(row.length, sprite.width, `${label}: row width matches width`);
    for (const ch of row) {
      assert.ok(ch === "." || sprite.palette[ch], `${label}: missing palette entry '${ch}'`);
      if (strictAscii) {
        const code = ch.charCodeAt(0);
        assert.ok(code >= 32 && code <= 126, `${label}: palette key must stay printable ASCII, got ${code}`);
      }
    }
  }
  assert.ok(spriteDataUrl(sprite).startsWith("data:image/png;base64,"), `${label}: valid PNG data URL`);
  if (requireLayers || sprite.layers) {
    assert.ok(sprite.layers, `${label}: expected body/aura layers`);
    for (const layer of [sprite.layers.body, sprite.layers.aura]) {
      assert.equal(layer.length, sprite.height, `${label}: layer height`);
      assert.ok(layer.every((r) => r.length === sprite.width), `${label}: layer width`);
      assert.ok(layer.some((r) => /[^.]/.test(r)), `${label}: non-empty layer`);
    }
    for (let y = 0; y < sprite.height; y++) {
      for (let x = 0; x < sprite.width; x++) {
        const b: string = sprite.layers.body[y]![x]!;
        const a: string = sprite.layers.aura[y]![x]!;
        assert.ok(b === "." || a === ".", `${label}: body & aura must not overlap at (${x},${y})`);
        assert.equal(b === "." ? a : b, sprite.rows[y]![x], `${label}: layers reconstruct composite row`);
      }
    }
  }
}

// 1. Preserve Season 1 + Creator IDs untouched
for (const preserved of ["koleniko", "maccus", "davy-jones", "gear-6"] as const) {
  assert.ok(isCharacterId(preserved), `${preserved} must remain registered`);
  verifySpriteIntegrity(`preserved:${preserved}`, portraitSprite(preserved), false, false);
}

// 2. Verify all 4 Season 2 characters + Mystery Box exclusions + stride animations + aura frames
for (const { id, grade, extraAuraFrames } of SEASON2_CHARACTERS) {
  assert.ok(isCharacterId(id), `${id} registered as CharacterId`);
  assert.equal(characterById(id).grade, grade, `${id} grade matches`);
  assert.ok(MYSTERY_BOX_EXCLUDED_CHARACTER_IDS.has(id), `${id} must be excluded from Mystery Boxes`);

  const idle = portraitSprite(id);
  assert.equal(idle.scale, 2, `${id}: 2x HD portrait scale`);
  assert.equal(idle, portraitSprite(id), `${id}: idle portrait cached`);
  verifySpriteIntegrity(`${id}:idle`, idle, true);

  const auraFrames = portraitAuraFrames(id);
  assert.equal(auraFrames.length, extraAuraFrames, `${id}: expected ${extraAuraFrames} extra aura frames`);
  auraFrames.forEach((f, idx) => {
    assert.equal(f.width, idle.width, `${id} aura[${idx}] width matches idle`);
    assert.equal(f.height, idle.height, `${id} aura[${idx}] height matches idle`);
    verifySpriteIntegrity(`${id}:aura[${idx}]`, f, true);
  });

  const p0 = portraitSprite(id, true, 0);
  const p1 = portraitSprite(id, true, 110);
  const rIdle = runnerSprite(id, false, 0);
  const r0 = runnerSprite(id, true, 0);
  const r1 = runnerSprite(id, true, 110);

  for (const [tag, s, layered] of [
    ["p0", p0, true],
    ["p1", p1, true],
    ["rIdle", rIdle, false],
    ["r0", r0, false],
    ["r1", r1, false],
  ] as const) {
    verifySpriteIntegrity(`${id}:${tag}`, s, layered);
  }
  assert.notDeepEqual(p0.rows, p1.rows, `${id}: portrait strides must differ`);
  assert.notDeepEqual(r0.rows, r1.rows, `${id}: runner strides must differ`);
}

for (const rarity of ["common", "uncommon", "rare", "epic", "legendary", "mythic"] as const) {
  const pool = eligibleMysteryCharacterPool(rarity);
  for (const { id } of SEASON2_CHARACTERS) {
    assert.ok(!pool.includes(id), `${id} must never appear in ${rarity} mystery pool`);
  }
}

// 3. Verify 3 distinct concepts exist per character (non-identical pixel rows)
function assertDistinctConcepts(name: string, sprites: ReturnType<typeof portraitSprite>[]) {
  assert.equal(sprites.length, 3, `${name}: expected 3 concepts`);
  sprites.forEach((s, i) => verifySpriteIntegrity(`${name}:concept[${i}]`, s, true));
  assert.notDeepEqual(sprites[0]!.rows, sprites[1]!.rows, `${name}: concept A vs B must differ`);
  assert.notDeepEqual(sprites[1]!.rows, sprites[2]!.rows, `${name}: concept B vs C must differ`);
  assert.notDeepEqual(sprites[0]!.rows, sprites[2]!.rows, `${name}: concept A vs C must differ`);
}

assertDistinctConcepts("nika", [
  nikaConceptSprite("sun-dancer"),
  nikaConceptSprite("dawn-sentinel"),
  nikaConceptSprite("drum-reveler"),
]);
assertDistinctConcepts("emet", [
  emetConcepts["awakened-colossus"](-1, 0),
  emetConcepts["scrapyard-slumber"](-1, 0),
  emetConcepts["knot-sentinel"](-1, 0),
]);
assertDistinctConcepts("zunesha", [
  zuneshaConcepts["millennial-wanderer"](-1, 0),
  zuneshaConcepts["trunk-judgment"](-1, 0),
  zuneshaConcepts["mist-titan"](-1, 0),
]);
assertDistinctConcepts("beast-luffy", [
  beastLuffyConcepts["storm-warrior"](-1, 0),
  beastLuffyConcepts["primal-vanguard"](-1, 0),
  beastLuffyConcepts["thunder-predator"](-1, 0),
]);

// 4. Verify dedicated multi-pose finisher rigs for Nika, Emet, and Beast Luffy
const nikaRig = nikaFinisherFrames();
for (const [pose, s] of Object.entries(nikaRig)) {
  verifySpriteIntegrity(`nikaRig:${pose}`, s, false);
}
for (const pose of [
  "awakening",
  "chest-unlatch",
  "reach-chest",
  "retrieve-knot",
  "two-hand-grip",
  "pull-taut",
  "knot-unleash",
  "aftermath-stand",
] as const) {
  verifySpriteIntegrity(`emetRig:${pose}`, emetFinisherSprite(pose, 0), true);
}
for (const pose of [
  "storm-crouch",
  "sky-launch",
  "bolt-catch",
  "bolt-windup",
  "bolt-release",
  "titan-spear-hoist",
  "titan-spear-hurl",
  "hero-landing",
] as const) {
  verifySpriteIntegrity(`beastRig:${pose}`, beastLuffyFinisherSprite(pose, 0), true);
}

console.log("All 4 Season Two native HD characters, 12 concepts, exclusions, strides, and 24 finisher rig poses passed!");
