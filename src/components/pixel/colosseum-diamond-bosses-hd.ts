import { type Pose, type RunnerSprite } from "./kit";
import { SculptCanvas, createMythicSpriteSet, type Pt } from "./hd-sculpt";
import { shapeAura } from "./mythic-hd";
import {
  COLOSSEUM_BARRIER_FINISHER,
  COLOSSEUM_HADOU_FINISHER,
  COLOSSEUM_HAKUBA_FINISHER,
  COLOSSEUM_KING_PUNCH_FINISHER,
  type NewColosseumBossFinisherId,
} from "@/data/colosseum-gladiators";

export const COLOSSEUM_BOSS_POSES = [
  "stance",
  "windup",
  "charge",
  "unleash1",
  "unleash2",
  "impact1",
  "impact2",
  "triumph",
] as const;

export type ColosseumBossPose = (typeof COLOSSEUM_BOSS_POSES)[number];

/* ============================================================================
 * 1. DIAMOND BOSS — KING ELIZABELLO II ("colosseum-elizabello")
 *    Natural human boxer proportions across all 8 poses; BOTH arms & BOTH
 *    golden boxing gloves always present at exact (ox, oy) alignment!
 * ============================================================================ */
const ELIZ = {
  ink: "#120c18",
  skinHi: "#ffe2c4", skinL: "#f5c299", skin: "#e09f73", skinSh: "#ba784e", skinDk: "#8c5232",
  goldHi: "#fffbeb", goldL: "#fde047", gold: "#eab308", goldSh: "#b45309", goldDk: "#78350f",
  hairL: "#fef08a", hair: "#eab308",
  furHi: "#ffffff", fur: "#eef2f8", furSh: "#cbd5e1",
  capeRed: "#dc2626", capeNavy: "#1e1b4b", capeIn: "#4c0519",
  pantsHi: "#f1f5f9", pants: "#cbd5e1", pantsSh: "#94a3b8",
  boot: "#292524",
  fireCore: "#ffffff", fireGold: "#fde047", fireRed: "#e11d48",
  aura: "#f59e0b",
} as const;

function drawElizabelloCore(c: SculptCanvas, ox: number, oy: number, step: number, mode: "portrait" | ColosseumBossPose) {
  const cx = 36 + ox;
  const heated = mode === "charge" || mode === "unleash1" || mode === "unleash2" || mode === "impact1" || mode === "impact2";
  const skHi = heated ? "#fed7d7" : ELIZ.skinHi;
  const skL = heated ? "#fca5a5" : ELIZ.skinL;
  const sk = heated ? "#df7a6c" : ELIZ.skin;
  const skSh = heated ? "#a8383b" : ELIZ.skinSh;

  // 1. Wide Royal Harlequin Diamond-Checkered Cape (consistent width — zero jump!)
  c.poly(
    [
      [15 + ox, 22 + oy], [57 + ox, 22 + oy],
      [65 + ox, 46 + oy], [63 + ox, 68 + oy],
      [9 + ox, 68 + oy], [7 + ox, 46 + oy],
    ],
    ELIZ.capeIn,
  );
  for (let y = 22; y <= 67; y++) {
    for (let x = 7; x <= 65; x++) {
      const inLeft = x <= 21 && x >= 9 - Math.floor((y - 22) * 0.08);
      const inRight = x >= 51 && x <= 63 + Math.floor((y - 22) * 0.08);
      if (!inLeft && !inRight) continue;
      const d = Math.floor((x + y) / 4) + Math.floor((x - y + 100) / 4);
      c.set(x + ox, y + oy, d % 2 === 0 ? ELIZ.capeRed : ELIZ.capeNavy);
    }
  }

  // 2. Pale Ice-Grey Breeches & Famously Slender Royal Legs
  const lStep = mode === "portrait" ? step : 0;
  c.poly([[24 + ox, 50 + oy], [48 + ox, 50 + oy], [46 + ox, 60 + oy], [36 + ox, 61 + oy], [26 + ox, 60 + oy]], ELIZ.pants);
  c.poly([[25 + ox, 51 + oy], [35 + ox, 51 + oy], [34 + ox, 59 + oy], [26 + ox, 59 + oy]], ELIZ.pantsHi);
  c.span(50 + oy, 24 + ox, 48 + ox, ELIZ.pantsSh).set(cx, 52 + oy, ELIZ.pantsSh);
  c.poly([[27 + ox, 59 + oy], [31 + ox, 59 + oy], [26 + ox + lStep, 71 + oy], [23 + ox + lStep, 71 + oy]], ELIZ.pants);
  c.poly([[41 + ox, 59 + oy], [45 + ox, 59 + oy], [49 + ox - lStep, 71 + oy], [46 + ox - lStep, 71 + oy]], ELIZ.pantsSh);
  c.rect(21 + ox + lStep, 70 + oy, 6, 4, ELIZ.boot).rect(45 + ox - lStep, 70 + oy, 6, 4, ELIZ.boot);

  // 3. Massive Barrel-Chested Muscular Upper Torso
  c.shadedEllipse(cx, 37 + oy, 16.5, 14.5, [skHi, skL, sk, skSh]);
  c.line(25 + ox, 35 + oy, 34 + ox, 36 + oy, skSh).line(38 + ox, 36 + oy, 47 + ox, 35 + oy, skSh);
  c.line(cx, 32 + oy, cx, 48 + oy, skSh);
  for (const ay of [39, 43, 47]) c.span(ay + oy, 31 + ox, 35 + ox, skSh).span(ay + oy, 37 + ox, 41 + ox, skSh);
  c.ellipse(30 + ox, 32 + oy, 4.5, 2.5, skHi).ellipse(42 + ox, 32 + oy, 4.5, 2.5, skL);

  // 4. Fluffy White Ermine Fur Collar + Hanging White Ribbon Bow
  for (const fx of [19, 23, 27, 31, 41, 45, 49, 53]) {
    const fy = fx < 26 || fx > 46 ? 23 : 26;
    c.disc(fx + ox, fy + oy, 3.0, ELIZ.furSh).disc(fx + ox - 0.4, fy + oy - 0.5, 2.2, ELIZ.furHi);
  }
  c.disc(cx, 27 + oy, 2.0, ELIZ.furHi);
  c.poly([[35 + ox, 28 + oy], [33 + ox, 36 + oy], [35 + ox, 36 + oy]], ELIZ.furHi);
  c.poly([[37 + ox, 28 + oy], [39 + ox, 36 + oy], [37 + ox, 36 + oy]], ELIZ.fur);

  // 5. Scowling Royal Face & Tall Standing 5-Cross Golden Crown
  c.shadedEllipse(cx, 18 + oy, 7.2, 7.6, [skHi, skL, sk, skSh]);
  c.poly([[28 + ox, 12 + oy], [44 + ox, 12 + oy], [45 + ox, 16 + oy], [27 + ox, 16 + oy]], ELIZ.hair);
  c.span(16 + oy, 31 + ox, 34 + ox, ELIZ.furHi).span(16 + oy, 38 + ox, 41 + ox, ELIZ.furHi);
  c.set(33 + ox, 16 + oy, ELIZ.ink).set(39 + ox, 16 + oy, ELIZ.ink);
  c.line(30 + ox, 14 + oy, 35 + ox, 16 + oy, ELIZ.ink).line(42 + ox, 14 + oy, 37 + ox, 16 + oy, ELIZ.ink);
  c.rect(31 + ox, 20 + oy, 10, 3, ELIZ.ink).rect(32 + ox, 20 + oy, 8, 2, ELIZ.furHi);
  c.set(34 + ox, 20 + oy, ELIZ.pantsSh).set(36 + ox, 20 + oy, ELIZ.pantsSh).set(38 + ox, 20 + oy, ELIZ.pantsSh);
  for (const sx of [33, 35, 37, 39]) c.line(sx + ox, 23 + oy, sx + ox, 25 + oy, ELIZ.skinDk);
  c.rect(28 + ox, 10 + oy, 16, 3, ELIZ.gold).span(10 + oy, 29 + ox, 43 + ox, ELIZ.goldL).span(12 + oy, 28 + ox, 44 + ox, ELIZ.goldSh);
  for (const kx of [29, 32, 36, 40, 43]) {
    const top = kx === 36 ? 2 : kx === 32 || kx === 40 ? 3 : 4;
    c.rect(kx + ox, top + oy, 2, 10 - top, ELIZ.gold).set(kx + ox, top + oy, ELIZ.goldHi);
    c.span(top + 2 + oy, kx - 1 + ox, kx + 2 + ox, kx <= 36 ? ELIZ.goldL : ELIZ.gold);
    c.set(kx + ox, 11 + oy, ELIZ.capeRed);
  }

  // 6. BOTH Muscular Arms + Twin Golden Boxing Gloves at Natural Human Boxer Reach!
  const drawGoldGlove = (gx: number, gy: number, r = 5.8, blazing = false) => {
    if (blazing) c.disc(gx, gy, r + 2.2, ELIZ.fireRed).disc(gx, gy, r + 1.1, ELIZ.fireGold);
    c.shadedEllipse(gx, gy, r, r * 0.94, [ELIZ.goldHi, ELIZ.goldL, ELIZ.gold, ELIZ.goldSh]);
    c.rect(Math.round(gx - 3), Math.round(gy + r - 2), 6, 3, ELIZ.goldDk);
    c.span(Math.round(gy - r * 0.4), Math.round(gx - 2), Math.round(gx + 2), ELIZ.goldHi);
  };

  if (mode === "portrait" || mode === "stance") {
    c.curve(20 + ox, 31 + oy, 20 + ox, 41 + oy, 27 + ox, 33 + oy, 4.2, 3.6, sk, skHi, skSh);
    c.curve(52 + ox, 31 + oy, 52 + ox, 41 + oy, 45 + ox, 33 + oy, 4.2, 3.6, sk, skL, skSh);
    drawGoldGlove(27 + ox, 30 + oy, 5.8);
    drawGoldGlove(45 + ox, 30 + oy, 5.8);
  } else if (mode === "windup" || mode === "charge") {
    // Left glove up in front guard; Right glove cocked naturally at his back shoulder!
    c.curve(50 + ox, 31 + oy, 55 + ox, 35 + oy, 57 + ox, 29 + oy, 4.0, 3.6, sk, skL, skSh);
    drawGoldGlove(58 + ox, 28 + oy, 5.6);
    c.curve(22 + ox, 31 + oy, 14 + ox, 36 + oy, 15 + ox, 29 + oy, 4.2, 3.8, sk, skHi, skSh);
    drawGoldGlove(15 + ox, 28 + oy, 6.2, mode === "charge");
  } else if (mode === "unleash1") {
    // Mid-cross punch: left glove tucked by ribs, right golden glove driving forward naturally!
    c.curve(21 + ox, 32 + oy, 18 + ox, 39 + oy, 24 + ox, 35 + oy, 3.8, 3.4, sk, skHi, skSh);
    drawGoldGlove(25 + ox, 34 + oy, 5.4);
    c.curve(49 + ox, 30 + oy, 55 + ox, 30 + oy, 59 + ox, 29 + oy, 4.4, 4.0, sk, skHi, skSh);
    drawGoldGlove(62 + ox, 29 + oy, 6.4, true);
  } else if (mode === "unleash2" || mode === "impact1" || mode === "impact2") {
    // Full natural boxer cross (x = 65 + ox — NO rubber stretching!) + sovereign muzzle shockwave!
    c.curve(21 + ox, 32 + oy, 17 + ox, 39 + oy, 23 + ox, 35 + oy, 3.8, 3.4, sk, skHi, skSh);
    drawGoldGlove(24 + ox, 34 + oy, 5.4);
    c.curve(49 + ox, 30 + oy, 56 + ox, 29 + oy, 62 + ox, 29 + oy, 4.4, 4.0, sk, skHi, skSh);
    drawGoldGlove(65 + ox, 29 + oy, 6.8, true);
    if (mode !== "unleash2") {
      const alt = mode === "impact2" ? 2 : 0;
      c.ellipse(76 + ox, 29 + oy, 4.0, 14 + alt, ELIZ.fireGold);
      c.ellipse(76 + ox, 29 + oy, 2.2, 10 + alt, ELIZ.fireCore);
      c.line(74 + ox, 22 + oy - alt, 88 + ox, 16 + oy + alt, ELIZ.fireRed);
      c.line(74 + ox, 36 + oy + alt, 88 + ox, 42 + oy - alt, ELIZ.fireGold);
    }
  } else {
    // Triumph: Left glove at chest, steaming right golden glove raised cleanly overhead!
    c.curve(21 + ox, 32 + oy, 18 + ox, 40 + oy, 25 + ox, 35 + oy, 4.0, 3.5, sk, skHi, skSh);
    drawGoldGlove(26 + ox, 34 + oy, 5.5);
    c.curve(50 + ox, 30 + oy, 56 + ox, 21 + oy, 55 + ox, 11 + oy, 4.2, 3.8, sk, skHi, skSh);
    drawGoldGlove(55 + ox, 9 + oy, 6.2, true);
  }
}

export const elizabelloSprites = createMythicSpriteSet((pose, frame) => {
  const c = new SculptCanvas(72, 78);
  const step = pose === -1 ? 0 : pose === 0 ? -2 : 2;
  drawElizabelloCore(c, 0, 1, step, "portrait");
  c.outline(ELIZ.ink);
  return c.finishMythic(ELIZ.aura, frame, 30, 2);
});

/* ============================================================================
 * 2. DIAMOND BOSS — BARTOLOMEO ("colosseum-bartolomeo")
 *    Natural human proportions across all 8 poses; BOTH coat sleeves & cuffs
 *    always present (NO stretched sleeve plank!).
 * ============================================================================ */
const BARTO = {
  ink: "#110d18",
  skinHi: "#ffe4c8", skinL: "#f6c8a0", skin: "#dfa57b", skinSh: "#b57b54",
  hairHi: "#d9f99d", hairL: "#a3e635", hair: "#65a30d",
  coatL: "#6d1d36", coat: "#4a1224", coatDk: "#2b0914",
  furL: "#e11d48", fur: "#9f1239",
  tat: "#171426",
  pantRed: "#dc2626", pantYel: "#eab308", pantGoldHi: "#fef08a",
  frillHi: "#ffffff", frill: "#cbd5e1",
  boot: "#18181b",
  dagger: "#ec4899",
  bariCore: "#ffffff", bariHi: "#a7f3d0", bari: "#34d399", bariCyan: "#22d3ee",
  aura: "#34d399",
} as const;

function drawBartolomeoCore(c: SculptCanvas, ox: number, oy: number, step: number, mode: "portrait" | ColosseumBossPose) {
  const cx = 34 + ox;
  const lStep = mode === "portrait" ? step : 0;

  // 1. Flaring Dark-Maroon Long Coat Tails
  c.poly(
    [[19 + ox, 32 + oy], [49 + ox, 32 + oy], [57 + ox, 62 + oy], [47 + ox, 65 + oy], [34 + ox, 54 + oy], [21 + ox, 65 + oy], [11 + ox, 62 + oy]],
    BARTO.coatDk,
  );
  c.poly([[19 + ox, 32 + oy], [26 + ox, 32 + oy], [22 + ox, 63 + oy], [12 + ox, 61 + oy]], BARTO.coat);
  c.poly([[42 + ox, 32 + oy], [49 + ox, 32 + oy], [56 + ox, 61 + oy], [46 + ox, 63 + oy]], BARTO.coat);

  // 2. Red-and-Yellow Harlequin Diamond-Checkered Pants + White Frilly Cuffs + Boots
  const drawCheckeredLeg = (xTop: number, xBot: number) => {
    const pts: Pt[] = [[xTop, 47 + oy], [xTop + 7, 47 + oy], [xBot + 7, 64 + oy], [xBot, 64 + oy]];
    c.poly(pts, BARTO.pantRed);
    for (let y = 47; y <= 63; y++) {
      const t = (y - 47) / 16;
      const lx = Math.round(xTop + (xBot - xTop) * t);
      for (let x = lx; x <= lx + 6; x++) {
        const d = Math.floor((x + y) / 3) + Math.floor((x - y + 60) / 3);
        c.set(x, y + oy, d % 2 === 0 ? BARTO.pantYel : BARTO.pantRed);
      }
    }
    c.rect(xBot - 1, 64 + oy, 9, 3, BARTO.frill).span(64 + oy, xBot, xBot + 7, BARTO.frillHi);
    c.rect(xBot, 67 + oy, 8, 6, BARTO.boot);
  };
  drawCheckeredLeg(25 + ox, 22 + ox + lStep);
  drawCheckeredLeg(36 + ox, 39 + ox - lStep);

  // 3. Bare Chest & Abs + Black Bat-Wing Chest Tattoo + Belt + Pink Dagger + Gold Chain
  c.poly([[24 + ox, 26 + oy], [44 + ox, 26 + oy], [42 + ox, 46 + oy], [26 + ox, 46 + oy]], BARTO.coat);
  for (const by of [31, 36, 41]) c.set(26 + ox, by + oy, BARTO.pantGoldHi);
  c.poly([[28 + ox, 26 + oy], [40 + ox, 26 + oy], [39 + ox, 46 + oy], [29 + ox, 46 + oy]], BARTO.skin);
  c.poly([[29 + ox, 27 + oy], [34 + ox, 27 + oy], [33 + ox, 40 + oy], [29 + ox, 39 + oy]], BARTO.skinL);
  c.poly([[29 + ox, 29 + oy], [32 + ox, 33 + oy], [36 + ox, 33 + oy], [39 + ox, 29 + oy], [39 + ox, 34 + oy], [34 + ox, 36 + oy], [29 + ox, 34 + oy]], BARTO.tat);
  c.line(30 + ox, 35 + oy, 30 + ox, 38 + oy, BARTO.tat).line(38 + ox, 35 + oy, 38 + ox, 38 + oy, BARTO.tat);
  c.line(cx, 37 + oy, cx, 44 + oy, BARTO.skinSh);
  c.line(35 + ox, 42 + oy, 37 + ox, 39 + oy, BARTO.dagger).set(37 + ox, 39 + oy, BARTO.pantGoldHi);
  c.rect(26 + ox, 45 + oy, 16, 3, BARTO.ink).set(30 + ox, 46 + oy, BARTO.frillHi).set(cx, 46 + oy, BARTO.frillHi).set(38 + ox, 46 + oy, BARTO.frillHi);
  c.line(38 + ox, 46 + oy, 43 + ox, 53 + oy, BARTO.pantGoldHi);

  // 4. Huge Crimson-Magenta Feather-Fur Shoulder Collar
  for (const [fx, fy, r] of [[20, 25, 3.8], [24, 23, 4.2], [28, 25, 3.2], [40, 25, 3.2], [44, 23, 4.2], [48, 25, 3.8]] as const) {
    c.disc(fx + ox, fy + oy, r, BARTO.fur).disc(fx + ox - 0.6, fy + oy - 0.8, r * 0.6, BARTO.furL);
  }
  c.poly([[14 + ox, 24 + oy], [21 + ox, 22 + oy], [20 + ox, 28 + oy]], BARTO.furL);
  c.poly([[54 + ox, 24 + oy], [47 + ox, 22 + oy], [48 + ox, 28 + oy]], BARTO.fur);

  // 5. Punk Face, Fangs, Nose Ring & Wild Lime-Green Rooster Crest Hair
  c.shadedEllipse(cx, 18 + oy, 6.6, 7.0, [BARTO.skinHi, BARTO.skinL, BARTO.skin, BARTO.skinSh]);
  c.line(28 + ox, 16 + oy, 27 + ox, 26 + oy, BARTO.hair).line(40 + ox, 16 + oy, 41 + ox, 26 + oy, BARTO.hair);
  c.poly(
    [
      [26 + ox, 15 + oy], [24 + ox, 9 + oy], [28 + ox, 10 + oy], [29 + ox, 4 + oy],
      [33 + ox, 8 + oy], [35 + ox, 1 + oy], [38 + ox, 7 + oy], [42 + ox, 3 + oy],
      [41 + ox, 10 + oy], [45 + ox, 9 + oy], [42 + ox, 15 + oy],
    ],
    BARTO.hair,
  );
  c.poly([[29 + ox, 5 + oy], [35 + ox, 2 + oy], [37 + ox, 9 + oy], [29 + ox, 12 + oy]], BARTO.hairL);
  c.set(35 + ox, 2 + oy, BARTO.hairHi);
  c.span(17 + oy, 30 + ox, 32 + ox, BARTO.frillHi).span(17 + oy, 36 + ox, 38 + ox, BARTO.frillHi);
  c.set(31 + ox, 17 + oy, BARTO.ink).set(37 + ox, 17 + oy, BARTO.ink);
  c.span(18 + oy, 36 + ox, 39 + ox, BARTO.tat).set(cx, 19 + oy, BARTO.pantGoldHi);
  c.rect(30 + ox, 21 + oy, 9, 2, BARTO.ink).span(21 + oy, 31 + ox, 37 + ox, BARTO.frillHi);
  c.set(31 + ox, 22 + oy, BARTO.frillHi).set(37 + ox, 22 + oy, BARTO.frillHi);

  // 6. BOTH Coat Sleeves at Natural Human Arm Length + Bari Bari Fist & Hex Pane!
  if (mode === "portrait" || mode === "stance" || mode === "triumph") {
    c.curve(22 + ox, 28 + oy, 18 + ox, 36 + oy, 29 + ox, 35 + oy, 3.2, 2.8, BARTO.coatL, BARTO.frillHi);
    c.curve(46 + ox, 28 + oy, 50 + ox, 36 + oy, 39 + ox, 35 + oy, 3.2, 2.8, BARTO.coat);
    c.disc(28 + ox, 35 + oy, 2.4, BARTO.furL).disc(40 + ox, 35 + oy, 2.4, BARTO.furL);
    c.rect(31 + ox, 33 + oy, 6, 4, BARTO.skinL);
    c.disc(cx, 31 + oy, 2.5, BARTO.bari).set(cx, 31 + oy, BARTO.bariCore)
      .line(cx - 4, 31 + oy, cx + 4, 31 + oy, BARTO.bariHi)
      .line(cx, 27 + oy, cx, 35 + oy, BARTO.bariHi);
  } else if (mode === "windup") {
    // Left arm crossed at chest; Right arm extended naturally conjuring emerald hex pane!
    c.curve(22 + ox, 28 + oy, 18 + ox, 36 + oy, 27 + ox, 35 + oy, 3.2, 2.8, BARTO.coatL, BARTO.frillHi);
    c.disc(27 + ox, 35 + oy, 2.3, BARTO.furL);
    c.curve(46 + ox, 28 + oy, 51 + ox, 30 + oy, 55 + ox, 29 + oy, 3.2, 2.8, BARTO.coat);
    c.disc(54 + ox, 29 + oy, 2.3, BARTO.furL).disc(57 + ox, 29 + oy, 2.8, BARTO.bariHi);
    c.poly([[63 + ox, 14 + oy], [69 + ox, 10 + oy], [71 + ox, 54 + oy], [63 + ox, 58 + oy]], BARTO.bari);
    c.line(69 + ox, 10 + oy, 71 + ox, 54 + oy, BARTO.bariCore);
  } else if (mode === "charge") {
    // Left hand crossed forward; Right fist cocked naturally at shoulder encased in Bari Bari orb!
    c.curve(46 + ox, 28 + oy, 52 + ox, 33 + oy, 55 + ox, 29 + oy, 3.2, 2.8, BARTO.coat);
    c.disc(54 + ox, 29 + oy, 2.3, BARTO.furL);
    c.curve(22 + ox, 28 + oy, 15 + ox, 33 + oy, 14 + ox, 29 + oy, 3.2, 2.8, BARTO.coatL, BARTO.frillHi);
    c.disc(13 + ox, 29 + oy, 6.2, BARTO.bariCyan).disc(13 + ox, 29 + oy, 4.6, BARTO.bari).disc(13 + ox, 29 + oy, 2.6, BARTO.skinHi);
  } else {
    // unleash1 / unleash2 / impact1 / impact2: Natural human punch (x = 56..59 + ox) with Bari Bari no Pistol orb!
    const reach = mode === "unleash1" ? 55 : 58;
    c.curve(22 + ox, 28 + oy, 17 + ox, 36 + oy, 24 + ox, 35 + oy, 3.2, 2.8, BARTO.coatL, BARTO.frillHi);
    c.disc(24 + ox, 35 + oy, 2.3, BARTO.furL);
    c.curve(46 + ox, 28 + oy, 51 + ox, 29 + oy, reach + ox, 29 + oy, 3.4, 3.0, BARTO.coat);
    c.disc((reach - 2) + ox, 29 + oy, 2.3, BARTO.furL);
    c.disc((reach + 4) + ox, 29 + oy, 6.8, BARTO.bariCyan)
      .disc((reach + 4) + ox, 29 + oy, 5.0, BARTO.bari)
      .disc((reach + 4) + ox, 29 + oy, 2.8, BARTO.bariCore);
    if (mode === "impact1" || mode === "impact2") {
      const alt = mode === "impact2" ? 2 : 0;
      c.poly([[70 + ox, 10 + oy], [78 + ox, 6 + oy], [80 + ox, 62 + oy], [70 + ox, 66 + oy]], BARTO.bariCyan);
      c.poly([[72 + ox, 13 + oy], [77 + ox, 10 + oy], [78 + ox, 59 + oy], [72 + ox, 62 + oy]], BARTO.bari);
      c.line(78 + ox, 6 + oy, 80 + ox, 62 + oy, BARTO.bariCore);
      c.line(79 + ox, 22 + oy - alt, 92 + ox, 15 + oy + alt, BARTO.bariCore);
      c.line(79 + ox, 40 + oy + alt, 92 + ox, 47 + oy - alt, BARTO.bariHi);
    }
  }
}

export const bartolomeoSprites = createMythicSpriteSet((pose, frame) => {
  const c = new SculptCanvas(68, 76);
  const step = pose === -1 ? 0 : pose === 0 ? -2 : 2;
  drawBartolomeoCore(c, 0, 1, step, "portrait");
  c.outline(BARTO.ink);
  return c.finishMythic(BARTO.aura, frame, 28, 2);
});

/* ============================================================================
 * 3. DIAMOND BOSS — CAVENDISH / HAKUBA ("colosseum-cavendish")
 *    Natural cavalier swordsmanship proportions across all 8 poses; BOTH arms
 *    present and zero body shift!
 * ============================================================================ */
const CAV = {
  ink: "#110d1b",
  skinHi: "#fff1e0", skinL: "#fde0c4", skin: "#ecc09d", skinSh: "#c29270",
  hairHi: "#fef9c3", hairL: "#fde047", hair: "#eab308",
  hat: "#171526",
  plumeHi: "#e0f2fe", plume: "#38bdf8", plumeSh: "#0284c7",
  coatHi: "#ffffff", coat: "#e2e8f0", coatSh: "#94a3b8",
  purpHi: "#c084fc", purp: "#7e22ce",
  pants: "#17203f",
  boot: "#54271b",
  roseHi: "#fb7185", rose: "#e11d48", stem: "#16a34a",
  goldHi: "#fef08a", gold: "#eab308",
  bladeHi: "#ffffff", blade: "#cbd5e1",
  windCore: "#ffffff", windCyan: "#67e8f9", crimsonEye: "#ff1e4d",
  aura: "#38bdf8",
} as const;

function drawCavendishCore(c: SculptCanvas, ox: number, oy: number, step: number, mode: "portrait" | ColosseumBossPose) {
  const cx = 35 + ox;
  const hakuba = mode === "charge" || mode === "unleash1" || mode === "unleash2";
  const lStep = mode === "portrait" ? step : 0;

  // 1. Long White Aristocrat Coat Draped Over Shoulders + Royal-Purple Lining
  c.poly(
    [[18 + ox, 24 + oy], [52 + ox, 24 + oy], [61 + ox, 64 + oy], [48 + ox, 66 + oy], [35 + ox, 54 + oy], [22 + ox, 66 + oy], [9 + ox, 64 + oy]],
    CAV.purp,
  );
  c.poly([[18 + ox, 24 + oy], [26 + ox, 24 + oy], [21 + ox, 64 + oy], [10 + ox, 63 + oy]], CAV.coatHi);
  c.poly([[44 + ox, 24 + oy], [52 + ox, 24 + oy], [60 + ox, 63 + oy], [49 + ox, 64 + oy]], CAV.coat);
  for (let by = 29; by <= 57; by += 5) {
    c.set(22 + ox - Math.floor((by - 28) * 0.1), by + oy, CAV.ink);
    c.set(48 + ox + Math.floor((by - 28) * 0.1), by + oy, CAV.ink);
  }

  // 2. Slim Midnight-Navy Trousers with Gold Knee Stars + Cavalier Boots
  for (const [xTop, xBot] of [[28 + ox, 25 + ox + lStep], [37 + ox, 40 + ox - lStep]] as const) {
    c.poly([[xTop, 46 + oy], [xTop + 5, 46 + oy], [xBot + 5, 64 + oy], [xBot, 64 + oy]], CAV.pants);
    const kx = Math.round((xTop + xBot) / 2) + 2, ky = 55 + oy;
    c.disc(kx, ky, 1.8, CAV.gold).set(kx, ky, CAV.goldHi);
    c.poly([[xBot - 1, 63 + oy], [xBot + 6, 63 + oy], [xBot + 6, 72 + oy], [xBot - 1, 72 + oy]], CAV.boot);
    c.span(67 + oy, xBot, xBot + 5, CAV.blade).set(xBot + 2, 67 + oy, CAV.goldHi);
  }

  // 3. Open White Frilly V-Neck Pirate Shirt + Purple Ruffled High Collar
  for (const fx of [23, 27, 43, 47]) c.disc(fx + ox, 23 + oy, 3.0, CAV.purp).disc(fx + ox, 22 + oy, 1.8, CAV.purpHi);
  c.poly([[26 + ox, 25 + oy], [44 + ox, 25 + oy], [42 + ox, 46 + oy], [28 + ox, 46 + oy]], CAV.coatHi);
  c.poly([[32 + ox, 25 + oy], [38 + ox, 25 + oy], [36 + ox, 40 + oy], [34 + ox, 40 + oy]], CAV.skin);
  c.line(31 + ox, 26 + oy, 34 + ox, 40 + oy, CAV.coatSh).line(39 + ox, 26 + oy, 36 + ox, 40 + oy, CAV.coatSh);

  // 4. Golden Ringlets, Cavalier Hat & Fluffy Sky-Blue Plume
  for (const [hx, hy] of [[27, 17], [26, 21], [27, 25], [43, 17], [44, 21], [43, 25]]) {
    c.disc(hx + ox, hy + oy, 2.4, CAV.hair).set(hx + ox - 1, hy + oy - 1, CAV.hairHi);
  }
  for (const [px, py, r] of [[44, 9, 4.2], [49, 11, 4.6], [52, 16, 4.2], [50, 21, 3.4]] as const) {
    c.disc(px + ox, py + oy, r, CAV.plume).disc(px + ox - 0.8, py + oy - 0.8, r * 0.65, CAV.plumeHi);
  }
  c.shadedEllipse(cx, 17 + oy, 6.2, 6.6, [CAV.skinHi, CAV.skinL, CAV.skin, CAV.skinSh]);
  c.poly([[28 + ox, 12 + oy], [42 + ox, 12 + oy], [42 + ox, 16 + oy], [28 + ox, 16 + oy]], CAV.hairL);
  if (mode === "windup") {
    c.rect(29 + ox, 14 + oy, 12, 4, CAV.ink).set(38 + ox, 16 + oy, CAV.crimsonEye);
  } else if (hakuba) {
    c.rect(30 + ox, 15 + oy, 3, 2, CAV.crimsonEye).rect(37 + ox, 15 + oy, 3, 2, CAV.windCyan);
    c.line(30 + ox, 20 + oy, 40 + ox, 20 + oy, CAV.ink).span(20 + oy, 32 + ox, 38 + ox, CAV.coatHi);
  } else {
    c.span(16 + oy, 31 + ox, 33 + ox, CAV.coatHi).span(16 + oy, 37 + ox, 39 + ox, CAV.coatHi);
    c.set(32 + ox, 16 + oy, CAV.plumeSh).set(38 + ox, 16 + oy, CAV.plumeSh);
    c.span(20 + oy, 33 + ox, 37 + ox, CAV.ink).set(36 + ox, 20 + oy, CAV.coatHi);
  }
  c.poly([[22 + ox, 12 + oy], [48 + ox, 10 + oy], [46 + ox, 14 + oy], [24 + ox, 14 + oy]], CAV.hat);
  c.poly([[28 + ox, 5 + oy], [41 + ox, 4 + oy], [43 + ox, 12 + oy], [27 + ox, 12 + oy]], CAV.hat);
  c.line(34 + ox, 5 + oy, 35 + ox, 12 + oy, CAV.gold);

  // 5. BOTH Arms at Natural Fencer Reach + Rose & Meito Durandal!
  const drawDurandal = (hx: number, hy: number, tx: number, ty: number) => {
    c.line(hx, hy + 1, tx, ty + 1, CAV.windCyan);
    c.line(hx, hy, tx, ty, CAV.bladeHi);
    c.disc(hx, hy, 2.6, CAV.gold).disc(hx - 1, hy - 1, 1.4, CAV.goldHi);
  };

  if (mode === "portrait" || mode === "stance" || mode === "triumph") {
    c.curve(25 + ox, 28 + oy, 18 + ox, 26 + oy, 14 + ox, 19 + oy, 2.4, 2.0, CAV.coatHi);
    c.line(13 + ox, 13 + oy, 14 + ox, 23 + oy, CAV.stem).set(12 + ox, 17 + oy, CAV.stem).set(15 + ox, 16 + oy, CAV.stem);
    c.disc(13 + ox, 11 + oy, 3.0, CAV.rose).disc(12.5 + ox, 10.5 + oy, 1.6, CAV.roseHi);
    c.curve(44 + ox, 28 + oy, 39 + ox, 36 + oy, 31 + ox, 41 + oy, 2.4, 2.0, CAV.coatHi);
    drawDurandal(29 + ox, 42 + oy, 59 + ox, 69 + oy);
  } else if (mode === "windup") {
    c.curve(25 + ox, 28 + oy, 20 + ox, 36 + oy, 27 + ox, 41 + oy, 2.4, 2.0, CAV.coatHi);
    c.curve(44 + ox, 28 + oy, 40 + ox, 36 + oy, 31 + ox, 41 + oy, 2.4, 2.0, CAV.coat);
    drawDurandal(29 + ox, 42 + oy, 56 + ox, 66 + oy);
  } else if (mode === "charge") {
    c.curve(25 + ox, 28 + oy, 18 + ox, 34 + oy, 15 + ox, 39 + oy, 2.4, 2.0, CAV.coatHi);
    c.curve(44 + ox, 27 + oy, 50 + ox, 24 + oy, 54 + ox, 20 + oy, 2.5, 2.1, CAV.coatHi);
    drawDurandal(55 + ox, 20 + oy, 86 + ox, 2 + oy);
  } else if (mode === "unleash1") {
    c.curve(25 + ox, 28 + oy, 17 + ox, 33 + oy, 14 + ox, 38 + oy, 2.4, 2.0, CAV.coatHi);
    c.curve(44 + ox, 27 + oy, 51 + ox, 26 + oy, 56 + ox, 24 + oy, 2.6, 2.1, CAV.coatHi);
    drawDurandal(57 + ox, 24 + oy, 92 + ox, 44 + oy);
    c.curve(52 + ox, 8 + oy, 86 + ox, 22 + oy, 64 + ox, 60 + oy, 2.0, 1.0, CAV.windCyan, CAV.windCore);
  } else if (mode === "unleash2") {
    c.curve(25 + ox, 28 + oy, 17 + ox, 33 + oy, 14 + ox, 38 + oy, 2.4, 2.0, CAV.coatHi);
    c.curve(44 + ox, 27 + oy, 51 + ox, 30 + oy, 56 + ox, 32 + oy, 2.6, 2.1, CAV.coatHi);
    drawDurandal(57 + ox, 32 + oy, 92 + ox, 10 + oy);
    c.curve(62 + ox, 60 + oy, 88 + ox, 32 + oy, 54 + ox, 6 + oy, 2.0, 1.0, CAV.roseHi, CAV.windCore);
  } else {
    // impact1 / impact2: Calm Durandal sheathe at hip + pulsing star glint!
    c.curve(25 + ox, 28 + oy, 21 + ox, 35 + oy, 28 + ox, 40 + oy, 2.4, 2.0, CAV.coatHi);
    c.curve(44 + ox, 28 + oy, 48 + ox, 36 + oy, 46 + ox, 43 + oy, 2.4, 2.0, CAV.coat);
    drawDurandal(30 + ox, 41 + oy, 52 + ox, 60 + oy);
    const r = mode === "impact2" ? 8 : 5;
    c.line(30 - r + ox, 41 + oy, 30 + r + ox, 41 + oy, CAV.windCore);
    c.line(30 + ox, 41 - r + oy, 30 + ox, 41 + r + oy, CAV.windCyan);
    c.disc(30 + ox, 41 + oy, 2.2, CAV.windCore);
  }
}

export const cavendishSprites = createMythicSpriteSet((pose, frame) => {
  const c = new SculptCanvas(70, 76);
  const step = pose === -1 ? 0 : pose === 0 ? -2 : 2;
  drawCavendishCore(c, 0, 1, step, "portrait");
  c.outline(CAV.ink);
  return c.finishMythic(CAV.aura, frame, 29, 2);
});

/* ============================================================================
 * 4. DIAMOND BOSS — JESUS BURGESS ("colosseum-burgess")
 *    Natural heavyweight wrestler proportions across all 8 poses; BOTH arms
 *    always present and Hadou Elbow is a real bent elbow strike (NO pipe!).
 * ============================================================================ */
const BURG = {
  ink: "#120c18",
  skinHi: "#f8cfa8", skinL: "#e3ae84", skin: "#c68b61", skinSh: "#9a633f",
  hairL: "#8e7ca8", hair: "#685782",
  shirtHi: "#6e3828", shirtL: "#4f261b", shirt: "#361810", shirtDk: "#1f0c07",
  goldHi: "#fffbeb", goldL: "#fde047", gold: "#eab308", goldSh: "#a16207",
  maskBlk: "#181524",
  steelHi: "#e2e8f0", steel: "#64748b",
  pants: "#2e1065", boot: "#1c1917",
  hakiCore: "#090514", hakiPurp: "#9333ea", hakiHi: "#e879f9", hakiRed: "#f43f5e",
  aura: "#a855f7",
} as const;

function drawBurgessCore(c: SculptCanvas, ox: number, oy: number, step: number, mode: "portrait" | ColosseumBossPose) {
  const cx = 37 + ox;
  const lStep = mode === "portrait" ? step : 0;

  // 1. Billowing Wild Purple-Grey Hair Mane
  for (const [mx, my, r] of [[21, 16, 5.5], [16, 21, 5.0], [28, 12, 5.2], [46, 12, 5.2], [53, 16, 5.5], [58, 21, 5.0]] as const) {
    c.disc(mx + ox, my + oy, r, BURG.hair).disc(mx + ox - 0.8, my + oy - 0.8, r * 0.6, BURG.hairL);
  }

  // 2. Wrestler Trunks, Powerful Legs & Boots
  c.poly([[25 + ox, 51 + oy], [49 + ox, 51 + oy], [47 + ox, 60 + oy], [37 + ox, 58 + oy], [27 + ox, 60 + oy]], BURG.pants);
  for (const [lx, sh] of [[24 + ox + lStep, 1], [43 + ox - lStep, -1]] as const) {
    c.rect(lx, 59 + oy, 7, 8, sh === 1 ? BURG.skin : BURG.skinSh);
    c.rect(lx - 1, 66 + oy, 9, 7, BURG.boot).span(66 + oy, lx, lx + 7, BURG.gold);
  }

  // 3. Colossal Dark-Brown Tight Wrestler Chest Shirt & Giant Gold Champion Belt
  c.shadedEllipse(cx, 35 + oy, 18.0, 14.5, [BURG.shirtHi, BURG.shirtL, BURG.shirt, BURG.shirtDk]);
  c.curve(22 + ox, 34 + oy, 29 + ox, 39 + oy, 36 + ox, 35 + oy, 1.1, 1.0, BURG.shirtDk);
  c.curve(38 + ox, 35 + oy, 45 + ox, 39 + oy, 52 + ox, 34 + oy, 1.1, 1.0, BURG.shirtDk);
  c.ellipse(29 + ox, 31 + oy, 5.0, 2.5, BURG.shirtHi).ellipse(45 + ox, 31 + oy, 5.0, 2.5, BURG.shirtL);
  for (const ay of [40, 44]) c.span(ay + oy, 33 + ox, 41 + ox, BURG.shirtDk);
  c.rect(24 + ox, 47 + oy, 26, 5, BURG.goldSh).span(47 + oy, 25 + ox, 49 + ox, BURG.goldL);
  c.disc(cx, 49 + oy, 5.2, BURG.gold).disc(cx, 49 + oy, 3.6, BURG.goldHi).disc(cx, 49 + oy, 2.0, "#15803d");

  // 4. Split Gold/Black Spiked Luchador Mask + Huge Grin + Flowing Purple-Grey Beard
  c.poly([[29 + ox, 21 + oy], [45 + ox, 21 + oy], [43 + ox, 31 + oy], [37 + ox, 34 + oy], [31 + ox, 31 + oy]], BURG.hair);
  c.poly([[31 + ox, 22 + oy], [38 + ox, 22 + oy], [37 + ox, 32 + oy], [32 + ox, 29 + oy]], BURG.hairL);
  c.ellipse(cx, 15 + oy, 6.8, 7.2, BURG.maskBlk);
  c.poly([[30 + ox, 8 + oy], [37 + ox, 8 + oy], [37 + ox, 22 + oy], [30 + ox, 22 + oy]], BURG.gold);
  c.poly([[30 + ox, 14 + oy], [25 + ox, 16 + oy], [30 + ox, 17 + oy]], BURG.goldL);
  c.line(cx, 7 + oy, cx, 16 + oy, BURG.goldHi);
  c.disc(33.5 + ox, 13.5 + oy, 1.6, BURG.ink).set(33 + ox, 13 + oy, BURG.goldHi);
  c.disc(40.5 + ox, 13.5 + oy, 1.6, BURG.steelHi).set(41 + ox, 13 + oy, BURG.hakiRed);
  c.rect(32 + ox, 16 + oy, 10, 5, BURG.ink).rect(33 + ox, 17 + oy, 8, 3, BURG.goldHi);
  c.span(18 + oy, 33 + ox, 40 + ox, BURG.steel);

  // 5. BOTH Massive Muscular Arms at Natural Heavyweight Proportions!
  if (mode === "portrait" || mode === "stance") {
    c.curve(19 + ox, 29 + oy, 12 + ox, 37 + oy, 16 + ox, 46 + oy, 5.0, 4.4, BURG.skin, BURG.skinHi, BURG.skinSh);
    c.curve(55 + ox, 29 + oy, 62 + ox, 37 + oy, 58 + ox, 46 + oy, 5.0, 4.4, BURG.skin, BURG.skinL, BURG.skinSh);
    c.rect(13 + ox, 37 + oy, 6, 5, BURG.steel).rect(55 + ox, 37 + oy, 6, 5, BURG.steel);
    c.disc(16 + ox, 47 + oy, 4.2, BURG.skinL).disc(58 + ox, 47 + oy, 4.2, BURG.skin);
  } else if (mode === "triumph") {
    // Double-Bicep Champion Flex!
    c.curve(19 + ox, 28 + oy, 9 + ox, 26 + oy, 11 + ox, 14 + oy, 5.2, 4.4, BURG.skin, BURG.skinHi, BURG.skinSh);
    c.curve(55 + ox, 28 + oy, 65 + ox, 26 + oy, 63 + ox, 14 + oy, 5.2, 4.4, BURG.skin, BURG.skinL, BURG.skinSh);
    c.disc(11 + ox, 13 + oy, 4.6, BURG.skinHi).disc(63 + ox, 13 + oy, 4.6, BURG.skinL);
  } else if (mode === "windup" || mode === "charge") {
    // Left arm forward guard; Right Surge Elbow coiled back naturally!
    c.curve(54 + ox, 29 + oy, 62 + ox, 34 + oy, 60 + ox, 42 + oy, 4.8, 4.2, BURG.skin, BURG.skinL, BURG.skinSh);
    c.disc(60 + ox, 43 + oy, 4.0, BURG.skin);
    const haki = mode === "charge";
    c.curve(20 + ox, 29 + oy, 10 + ox, 30 + oy, 16 + ox, 24 + oy, 5.0, 4.4, haki ? BURG.hakiCore : BURG.skin, haki ? BURG.hakiPurp : BURG.skinHi, BURG.skinSh);
    c.disc(11 + ox, 29 + oy, 5.8, haki ? BURG.hakiPurp : BURG.steel)
      .disc(11 + ox, 29 + oy, 3.8, haki ? BURG.hakiCore : BURG.steelHi);
    if (haki) c.set(11 + ox, 29 + oy, BURG.goldHi);
  } else {
    // unleash1 / unleash2 / impact1 / impact2: REAL BENT ELBOW STRIKE (BOTH arms visible, natural reach!)
    const ex = mode === "unleash1" ? 63 : 66;
    // Left arm torqued back at his side for rotational power!
    c.curve(19 + ox, 30 + oy, 12 + ox, 37 + oy, 15 + ox, 45 + oy, 4.8, 4.2, BURG.skin, BURG.skinHi, BURG.skinSh);
    c.disc(15 + ox, 46 + oy, 4.0, BURG.skinL);
    // Right shoulder -> forward Haki-clad Surge Elbow point (ex + ox, 29 + oy) -> forearm folded back to chest!
    c.curve(52 + ox, 28 + oy, 58 + ox, 27 + oy, ex + ox, 29 + oy, 5.2, 5.0, BURG.hakiCore, BURG.hakiPurp, BURG.hakiRed);
    c.curve(ex + ox, 29 + oy, 56 + ox, 34 + oy, 48 + ox, 35 + oy, 4.2, 3.8, BURG.hakiCore, BURG.hakiPurp);
    c.disc(ex + ox, 29 + oy, 6.0, BURG.hakiPurp).disc(ex + ox, 29 + oy, 4.0, BURG.hakiCore).disc(ex + ox, 29 + oy, 1.8, BURG.hakiHi);
    if (mode !== "unleash1") {
      const alt = mode === "impact2" ? 2 : 0;
      for (const [dx, ry] of [[10, 11], [20, 16]] as const) {
        c.ellipse(ex + dx + ox, 29 + oy, 3.5, ry + alt, BURG.hakiHi);
        c.ellipse(ex + dx + ox, 29 + oy, 2.0, ry - 2, BURG.hakiCore);
      }
      c.line(ex + 4 + ox, 29 + oy, ex + 28 + ox, 29 + oy, BURG.goldHi);
    }
  }
}

export const burgessSprites = createMythicSpriteSet((pose, frame) => {
  const c = new SculptCanvas(74, 78);
  const step = pose === -1 ? 0 : pose === 0 ? -2 : 2;
  drawBurgessCore(c, 0, 1, step, "portrait");
  c.outline(BURG.ink);
  return c.finishMythic(BURG.aura, frame, 31, 2);
});

/* ============================================================================
 * 8-Pose 148x108 Finisher Rig Builder — Fixed (ox=16, oy=15) Zero-Jump Anchor!
 * ============================================================================ */
type DiamondBossFinisher = Exclude<NewColosseumBossFinisherId, "colosseum-thor-elephant">;

const DIAMOND_RIG_CONFIG: Record<
  DiamondBossFinisher,
  { aura: string; ink: string; hatX: number; draw: (c: SculptCanvas, ox: number, oy: number, step: number, mode: ColosseumBossPose) => void }
> = {
  [COLOSSEUM_KING_PUNCH_FINISHER]: { aura: ELIZ.aura, ink: ELIZ.ink, hatX: 30, draw: drawElizabelloCore },
  [COLOSSEUM_BARRIER_FINISHER]: { aura: BARTO.aura, ink: BARTO.ink, hatX: 28, draw: drawBartolomeoCore },
  [COLOSSEUM_HAKUBA_FINISHER]: { aura: CAV.aura, ink: CAV.ink, hatX: 29, draw: drawCavendishCore },
  [COLOSSEUM_HADOU_FINISHER]: { aura: BURG.aura, ink: BURG.ink, hatX: 31, draw: drawBurgessCore },
};

const diamondRigCache = new Map<DiamondBossFinisher, { bodies: Record<ColosseumBossPose, RunnerSprite>; auras: Record<ColosseumBossPose, RunnerSprite> }>();

export function diamondBossFinisherSprites(finisher: DiamondBossFinisher) {
  let cached = diamondRigCache.get(finisher);
  if (!cached) {
    const cfg = DIAMOND_RIG_CONFIG[finisher];
    const bodies = {} as Record<ColosseumBossPose, RunnerSprite>;
    const auras = {} as Record<ColosseumBossPose, RunnerSprite>;
    for (const pose of COLOSSEUM_BOSS_POSES) {
      const c = new SculptCanvas(148, 108);
      // Exact (16, 15) = (0, 1) portrait + (16, 14) rig anchor -> 0.000px jump!
      cfg.draw(c, 16, 15, 0, pose);
      c.outline(cfg.ink);
      const mask = c.p.cells.map((row) => row.map((px) => px !== "."));
      const before = c.p.cells.map((row) => row.slice());
      const pad = shapeAura(c.p, mask, cfg.aura, pose === "impact2" ? 2 : 0, 5, true);
      const bodyRows = c.p.cells.map((row, y) => row.map((px, x) => ((before[y - pad]?.[x - pad] ?? ".") === "." ? "." : px)).join(""));
      const auraRows = c.p.cells.map((row, y) => row.map((px, x) => ((before[y - pad]?.[x - pad] ?? ".") === "." ? px : ".")).join(""));
      const full = c.p.finish(cfg.hatX + 16 + pad, pad);
      bodies[pose] = { ...full, scale: 2, rows: bodyRows };
      auras[pose] = { ...full, scale: 2, rows: auraRows };
    }
    cached = { bodies, auras };
    diamondRigCache.set(finisher, cached);
  }
  return cached;
}
