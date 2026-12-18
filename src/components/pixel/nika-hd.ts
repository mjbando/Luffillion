import { Pixels, type Pose, type RunnerSprite } from "./kit";
import {
  contourSilhouette,
  disc,
  downsampleHdToRunner,
  ellipse,
  finalizeHdSprite,
  line,
  outlinedPolygon,
  polygon,
  poseStep,
  quadTube,
  setPx,
  span,
} from "./void-century-kit";

const C = {
  ink: "#160d18",
  hair: "#fffdf2",
  hairMid: "#fde69e",
  hairShade: "#dfaa47",
  hairTip: "#f59e0b",
  skin: "#df9163",
  skinLit: "#f6b385",
  skinHi: "#ffd8b5",
  skinShade: "#a95e3a",
  grin: "#ffffff",
  mouthIn: "#6e1d2a",
  kilt: "#f1e4c6",
  kiltLit: "#fff9e6",
  kiltShade: "#bfa475",
  sash: "#c83833",
  sashLit: "#f46858",
  gold: "#f5c449",
  goldHi: "#fff3ad",
  goldDark: "#96631c",
  wood: "#784522",
  woodLit: "#b06e3e",
  blade: "#dce7f0",
  bladeHi: "#ffffff",
  bladeDark: "#7b91a6",
  scarf: "#fffaf0",
  scarfShade: "#d9cde8",
} as const;

export type NikaConceptId = "sun-dancer" | "dawn-sentinel" | "drum-reveler";

function drawSunHair(p: Pixels, cx: number, cy: number, sway = 0) {
  // Outlined billowing Sun-God flame locks streaming asymmetrically right (per nika.webp),
  // kept compact vertically so the raised overhead sword has clear negative space above!
  const locks: [number, number, number, number, number][] = [
    [cx - 7, cy - 3, cx - 12, cy - 8, 2.5],
    [cx - 3, cy - 5, cx - 1, cy - 11 + sway, 3.1],
    [cx + 3, cy - 5, cx + 8, cy - 12 - sway, 3.3],
    [cx + 7, cy - 3, cx + 15, cy - 9 + sway, 3.0],
    [cx + 8, cy + 1, cx + 17, cy - 2, 2.6],
    [cx + 7, cy + 4, cx + 14, cy + 5, 2.0],
  ];
  for (const [x0, y0, x1, y1, r] of locks) {
    quadTube(p, x0, y0, (x0 + x1) / 2, y1 - 1, x1, y1, r, 0.9, C.hairMid, C.ink, 16);
  }
  ellipse(p, cx - 9, cy - 8, 19, 10, C.ink);
  ellipse(p, cx - 8, cy - 7, 17, 8, C.hair);
  for (const [x, y] of [
    [cx - 2, cy - 9],
    [cx + 5, cy - 10],
    [cx + 11, cy - 7],
    [cx + 13, cy - 2],
  ]) {
    disc(p, x, y, 1.8, C.hair);
    setPx(p, x + 2, y - 1, C.hairTip);
  }
  // Spiral sun-curl accents.
  for (const [sx, sy] of [
    [cx - 3, cy - 6],
    [cx + 5, cy - 6],
    [cx + 10, cy - 4],
  ]) {
    setPx(p, sx, sy, C.hairShade);
    setPx(p, sx + 1, sy, C.hairShade);
    setPx(p, sx + 1, sy + 1, C.hairShade);
  }
}

function drawNikaHead(p: Pixels, cx: number, cy: number, tilt = 0) {
  // Large, round Luffillion-proportioned head with crisp dark jaw contour.
  ellipse(p, cx - 9, cy - 4, 18, 15, C.ink);
  ellipse(p, cx - 8, cy - 3, 16, 13, C.skin);
  ellipse(p, cx - 7, cy - 2, 13, 10, C.skinLit);
  // Warm golden hairline fringe.
  span(p, cy - 3, cx - 6, cx + 6, C.hairShade);
  setPx(p, cx - 7, cy - 2, C.hair);
  setPx(p, cx + 7, cy - 2, C.hair);
  // Bold joyful arched crescent eyes that stay crisp at 64px!
  span(p, cy - 1 + tilt, cx - 6, cx - 3, C.ink);
  setPx(p, cx - 7, cy + tilt, C.ink);
  setPx(p, cx - 2, cy + tilt, C.ink);
  span(p, cy - 1 + tilt, cx + 3, cx + 6, C.ink);
  setPx(p, cx + 2, cy + tilt, C.ink);
  setPx(p, cx + 7, cy + tilt, C.ink);
  // Sunlit nose & warm cheek glow.
  setPx(p, cx, cy + 1, C.skinHi);
  setPx(p, cx - 6, cy + 2, C.skinShade);
  setPx(p, cx + 6, cy + 2, C.skinShade);
  // Unmistakable wide Warrior-of-Liberation laugh!
  polygon(
    p,
    [
      [cx - 6, cy + 3],
      [cx + 6, cy + 3],
      [cx + 5, cy + 8],
      [cx - 5, cy + 8],
    ],
    C.ink,
  );
  span(p, cy + 4, cx - 5, cx + 5, C.grin);
  span(p, cy + 5, cx - 4, cx + 4, C.grin);
  span(p, cy + 6, cx - 3, cx + 3, C.mouthIn);
  span(p, cy + 7, cx - 2, cx + 2, C.grin);
}

/** Refined Concept A (Selected Production Sprite): Sun Dancer Liberation Leap. */
function buildSunDancerRefined(pose: Pose, frame: number): RunnerSprite {
  const p = new Pixels(58, 66);
  const bounce = pose === -1 ? 0 : pose === 0 ? -2 : 1;
  const kick = poseStep(pose, 2);

  // 1. Swirling white sun-cloud hagoromo behind shoulders (outlined for crisp separation).
  quadTube(p, 16, 35 + bounce, 9, 25 + bounce, 18, 20 + bounce, 2.0, 1.5, C.scarf, C.ink, 14);
  quadTube(p, 38, 34 + bounce, 46, 25 + bounce, 39, 20 + bounce, 2.0, 1.5, C.scarf, C.ink, 14);
  setPx(p, 11, 25 + bounce, C.scarfShade);
  setPx(p, 44, 25 + bounce, C.scarfShade);

  // 2. Diagonal Sun-Spear held across body (upper-right butt -> lower-left flanged leaf spearhead).
  line(p, 53, 25 + bounce, 7, 57 + bounce, C.ink, 4);
  line(p, 53, 25 + bounce, 7, 57 + bounce, C.wood, 2);
  line(p, 52, 25 + bounce, 8, 56 + bounce, C.woodLit, 1);
  disc(p, 53, 25 + bounce, 1.8, C.ink);
  disc(p, 53, 25 + bounce, 1.1, C.gold);
  // Ceremonial cross-lug + broad leaf spearhead at bottom-left.
  line(p, 11, 51 + bounce, 15, 56 + bounce, C.ink, 3);
  line(p, 11, 51 + bounce, 15, 56 + bounce, C.gold, 1);
  outlinedPolygon(
    p,
    [
      [11, 52 + bounce],
      [14, 56 + bounce],
      [2, 62 + bounce],
      [7, 49 + bounce],
    ],
    C.blade,
    C.ink,
  );
  line(p, 10, 53 + bounce, 4, 60 + bounce, C.bladeHi);

  // 3. Expressive rubbery dancing legs (left knee bent forward-left, right knee kicked up-right!).
  quadTube(p, 24, 47 + bounce, 13, 46 + bounce, 15 + kick, 59 + bounce, 2.6, 2.1, C.skin, C.ink, 18);
  quadTube(p, 15, 47 + bounce, 14, 53 + bounce, 15 + kick, 58 + bounce, 1.1, 0.9, C.skinLit);
  // Left sandal/anklet & bare toes.
  ellipse(p, 10 + kick, 58 + bounce, 9, 5, C.ink);
  ellipse(p, 11 + kick, 58 + bounce, 7, 3, C.skinLit);
  span(p, 57 + bounce, 13 + kick, 17 + kick, C.gold);

  quadTube(p, 32, 47 + bounce, 36, 59 + bounce, 45 - kick, 50 + bounce, 2.6, 2.1, C.skin, C.ink, 18);
  quadTube(p, 33, 48 + bounce, 37, 57 + bounce, 44 - kick, 50 + bounce, 1.1, 0.9, C.skinLit);
  // Right kicked foot & golden anklet.
  ellipse(p, 43 - kick, 47 + bounce, 7, 8, C.ink);
  ellipse(p, 44 - kick, 48 + bounce, 5, 6, C.skinLit);
  line(p, 43 - kick, 49 + bounce, 43 - kick, 52 + bounce, C.gold);

  // 4. Supple arched torso with golden sun-collar.
  outlinedPolygon(
    p,
    [
      [21, 32 + bounce],
      [35, 32 + bounce],
      [34, 45 + bounce],
      [22, 45 + bounce],
    ],
    C.skin,
    C.ink,
  );
  polygon(
    p,
    [
      [23, 33 + bounce],
      [33, 33 + bounce],
      [32, 43 + bounce],
      [24, 43 + bounce],
    ],
    C.skinLit,
  );
  span(p, 33 + bounce, 23, 33, C.gold);
  span(p, 34 + bounce, 25, 31, C.goldHi);
  setPx(p, 28, 38 + bounce, C.skinShade);
  setPx(p, 29, 38 + bounce, C.skinShade);

  // 5. Jagged ceremonial sun-kilt with crimson sash & gold sun-buckle.
  outlinedPolygon(
    p,
    [
      [19, 43 + bounce],
      [37, 43 + bounce],
      [40, 50 + bounce],
      [35, 52 + bounce],
      [32, 48 + bounce],
      [28, 53 + bounce],
      [24, 48 + bounce],
      [20, 52 + bounce],
      [16, 49 + bounce],
    ],
    C.kilt,
    C.ink,
  );
  span(p, 45 + bounce, 20, 36, C.kiltLit);
  for (const x of [21, 28, 35]) setPx(p, x, 49 + bounce, C.kiltShade);
  span(p, 43 + bounce, 20, 36, C.sash);
  span(p, 44 + bounce, 20, 36, C.sashLit);
  disc(p, 28, 44 + bounce, 2.1, C.ink);
  disc(p, 28, 44 + bounce, 1.3, C.gold);
  setPx(p, 28, 44 + bounce, C.goldHi);

  // 6. Left rubbery arm curving out-right and down to grip the diagonal spear!
  quadTube(p, 35, 34 + bounce, 45, 34 + bounce, 40, 41 + bounce, 2.2, 2.0, C.skin, C.ink, 16);
  span(p, 39 + bounce, 39, 42, C.gold);
  disc(p, 39, 41 + bounce, 2.8, C.ink);
  disc(p, 39, 41 + bounce, 1.9, C.skinLit);

  // 7. Flame hair + round joyful head (placed around y=25 so y=2..10 overhead sword has clear sky gap!).
  drawSunHair(p, 28, 25 + bounce, pose === 0 ? -1 : pose === 1 ? 1 : 0);
  drawNikaHead(p, 28, 25 + bounce);

  // 8. Right rubbery arm arching high overhead + crisp horizontal ancient short-sword in open sky!
  quadTube(p, 21, 34 + bounce, 9, 22 + bounce, 20, 6 + bounce, 2.3, 2.0, C.skin, C.ink, 20);
  quadTube(p, 20, 33 + bounce, 10, 22 + bounce, 20, 7 + bounce, 1.0, 0.9, C.skinLit);
  span(p, 10 + bounce, 18, 22, C.gold);

  // Horizontal ancient short-sword held high at y=3..7 (clear gap above hair at y>=12!).
  p.r(14, 4 + bounce, 11, 3, C.ink);
  span(p, 5 + bounce, 15, 24, C.woodLit);
  // Golden crossguard.
  p.r(24, 2 + bounce, 4, 7, C.ink);
  p.r(25, 3 + bounce, 2, 5, C.gold);
  setPx(p, 25, 3 + bounce, C.goldHi);
  // Broad leaf-shaped short-sword blade pointing right.
  outlinedPolygon(
    p,
    [
      [27, 3 + bounce],
      [44, 3 + bounce],
      [49, 5 + bounce],
      [44, 7 + bounce],
      [27, 7 + bounce],
    ],
    C.blade,
    C.ink,
  );
  span(p, 4 + bounce, 28, 45, C.bladeHi);
  span(p, 6 + bounce, 28, 43, C.bladeDark);
  // Gripping hand wrapped over sword hilt.
  disc(p, 20, 5 + bounce, 3.0, C.ink);
  disc(p, 20, 5 + bounce, 2.1, C.skinLit);
  span(p, 6 + bounce, 19, 21, C.skinShade);

  return finalizeHdSprite(p, {
    tier: "mythic",
    accent: "#fbbf24",
    frame,
    hatX: 28,
    hatY: 14,
    bleed: 4,
  });
}

/** Concept B: Symmetrical grounded Dawn Sentinel with vertical planted spear & hip sword. */
function buildDawnSentinel(pose: Pose, frame: number): RunnerSprite {
  const p = new Pixels(58, 64);
  const step = poseStep(pose, 2);

  for (const [dx, dy, r] of [
    [-10, -4, 4],
    [-5, -9, 5],
    [0, -11, 5],
    [5, -9, 5],
    [10, -4, 4],
  ]) {
    disc(p, 29 + dx, 19 + dy, r + 1, C.ink);
    disc(p, 29 + dx, 19 + dy, r, C.hairMid);
    disc(p, 29 + dx, 20 + dy, r - 1, C.hair);
  }
  line(p, 9, 7, 9, 59, C.ink, 4);
  line(p, 9, 7, 9, 59, C.wood, 2);
  outlinedPolygon(p, [[9, 1], [13, 9], [9, 8], [5, 9]], C.blade, C.ink);
  outlinedPolygon(p, [[21, 45], [26, 45], [23 + step, 59], [17 + step, 59]], C.skin, C.ink);
  outlinedPolygon(p, [[32, 45], [37, 45], [41 - step, 59], [35 - step, 59]], C.skin, C.ink);
  outlinedPolygon(p, [[21, 28], [37, 28], [36, 42], [22, 42]], C.skinLit, C.ink);
  span(p, 29, 22, 36, C.gold);
  outlinedPolygon(p, [[19, 41], [39, 41], [41, 49], [33, 47], [29, 50], [25, 47], [17, 49]], C.kilt, C.ink);
  span(p, 41, 20, 38, C.sash);
  quadTube(p, 21, 30, 14, 32, 9, 34, 2.2, 2.0, C.skin, C.ink);
  quadTube(p, 37, 30, 44, 34, 45, 40, 2.2, 2.0, C.skin, C.ink);
  outlinedPolygon(p, [[45, 39], [55, 35], [56, 37], [46, 42]], C.blade, C.ink);
  drawNikaHead(p, 29, 20);
  return finalizeHdSprite(p, { tier: "mythic", accent: "#fbbf24", frame, hatX: 29, hatY: 10, bleed: 3 });
}

/** Concept C: High-knee ecstatic Drum Reveler with crossed weapons on back & wide flung arms. */
function buildDrumReveler(pose: Pose, frame: number): RunnerSprite {
  const p = new Pixels(60, 64);
  const step = poseStep(pose, 2);

  line(p, 11, 11, 49, 53, C.ink, 4);
  line(p, 11, 11, 49, 53, C.wood, 2);
  outlinedPolygon(p, [[8, 8], [14, 11], [10, 15]], C.blade, C.ink);
  line(p, 47, 13, 15, 47, C.bladeDark, 2);

  quadTube(p, 32, 44, 35, 52, 33 - step, 60, 2.5, 2.0, C.skin, C.ink);
  quadTube(p, 25, 43, 13, 36, 16 + step, 48, 2.5, 2.0, C.skin, C.ink);
  ellipse(p, 30 - step, 59, 8, 4, C.skinLit);
  ellipse(p, 12 + step, 47, 7, 4, C.skinLit);

  outlinedPolygon(p, [[23, 28], [36, 27], [35, 42], [23, 42]], C.skinLit, C.ink);
  outlinedPolygon(p, [[20, 41], [38, 41], [40, 48], [29, 49], [18, 47]], C.kilt, C.ink);
  span(p, 41, 21, 37, C.sash);
  quadTube(p, 23, 30, 12, 24, 8, 15, 2.2, 2.2, C.skin, C.ink);
  quadTube(p, 36, 29, 47, 23, 52, 14, 2.2, 2.2, C.skin, C.ink);
  disc(p, 8, 14, 2.6, C.skinLit);
  disc(p, 52, 13, 2.6, C.skinLit);

  drawSunHair(p, 30, 20, 1);
  drawNikaHead(p, 30, 20, -1);
  contourSilhouette(p, C.ink);
  return finalizeHdSprite(p, { tier: "mythic", accent: "#fbbf24", frame, hatX: 30, hatY: 11, bleed: 3 });
}

export function nikaConceptSprite(concept: NikaConceptId, pose: Pose = -1, frame = 0): RunnerSprite {
  if (concept === "dawn-sentinel") return buildDawnSentinel(pose, frame);
  if (concept === "drum-reveler") return buildDrumReveler(pose, frame);
  return buildSunDancerRefined(pose, frame);
}

const hdCache = new Map<string, RunnerSprite>();
export function nikaHd(frame = 0, pose: Pose = -1): RunnerSprite {
  const key = `${pose}:${frame}`;
  let sprite = hdCache.get(key);
  if (!sprite) {
    sprite = buildSunDancerRefined(pose, frame);
    hdCache.set(key, sprite);
  }
  return sprite;
}

const runnerCache = new Map<Pose, RunnerSprite>();
export function nikaRunner(pose: Pose): RunnerSprite {
  let sprite = runnerCache.get(pose);
  if (!sprite) {
    sprite = downsampleHdToRunner(nikaHd(0, pose));
    runnerCache.set(pose, sprite);
  }
  return sprite;
}

// ---------- Dedicated Multi-Pose Action Rig for "Drums of Liberation" Finisher ----------
export const NIKA_FINISHER_POSES = [
  "rush",
  "grab",
  "lift-spin",
  "toss-release",
  "dance-kick-l",
  "dance-arms-up",
  "dance-kick-r",
  "dance-hop",
] as const;
export type NikaFinisherPose = (typeof NIKA_FINISHER_POSES)[number];

function buildNikaFinisherPose(pose: NikaFinisherPose): RunnerSprite {
  const p = new Pixels(88, 72);
  const cx = 34;
  const bounce =
    pose === "dance-arms-up" || pose === "dance-hop"
      ? -5
      : pose === "rush"
        ? -2
        : pose === "lift-spin"
          ? -3
          : 0;

  quadTube(p, cx - 13, 34 + bounce, cx - 20, 23 + bounce, cx - 9, 18 + bounce, 2.0, 1.5, C.scarf, C.ink);
  quadTube(p, cx + 12, 34 + bounce, cx + 20, 23 + bounce, cx + 9, 18 + bounce, 2.0, 1.5, C.scarf, C.ink);

  if (pose === "rush") {
    quadTube(p, cx - 4, 47, cx - 16, 53, cx - 22, 61, 2.5, 2.0, C.skin, C.ink);
    quadTube(p, cx + 5, 47, cx + 16, 51, cx + 19, 62, 2.5, 2.0, C.skin, C.ink);
    ellipse(p, cx - 25, 60, 7, 4, C.skinLit);
    ellipse(p, cx + 16, 61, 8, 4, C.skinLit);
    outlinedPolygon(p, [[cx - 6, 31], [cx + 8, 30], [cx + 6, 45], [cx - 6, 45]], C.skinLit, C.ink);
    outlinedPolygon(p, [[cx - 9, 44], [cx + 9, 44], [cx + 11, 51], [cx, 52], [cx - 11, 50]], C.kilt, C.ink);
    span(p, 44, cx - 8, cx + 8, C.sash);
    quadTube(p, cx + 6, 33, cx + 24, 31, cx + 40, 34, 2.3, 2.5, C.skin, C.ink);
    quadTube(p, cx - 3, 35, cx + 16, 39, cx + 35, 40, 2.1, 2.3, C.skin, C.ink);
    disc(p, cx + 42, 34, 3.6, C.ink);
    disc(p, cx + 42, 34, 2.6, C.skinLit);
    disc(p, cx + 37, 40, 3.4, C.ink);
    disc(p, cx + 37, 40, 2.4, C.skinLit);
    drawSunHair(p, cx + 2, 23, -1);
    drawNikaHead(p, cx + 2, 23);
  } else if (pose === "grab") {
    quadTube(p, cx - 5, 47, cx - 12, 54, cx - 15, 63, 2.6, 2.1, C.skin, C.ink);
    quadTube(p, cx + 6, 47, cx + 14, 54, cx + 18, 63, 2.6, 2.1, C.skin, C.ink);
    ellipse(p, cx - 19, 62, 8, 4, C.skinLit);
    ellipse(p, cx + 15, 62, 8, 4, C.skinLit);
    outlinedPolygon(p, [[cx - 7, 31], [cx + 7, 31], [cx + 6, 45], [cx - 6, 45]], C.skinLit, C.ink);
    outlinedPolygon(p, [[cx - 10, 44], [cx + 10, 44], [cx + 12, 51], [cx, 52], [cx - 12, 51]], C.kilt, C.ink);
    span(p, 44, cx - 9, cx + 9, C.sash);
    quadTube(p, cx + 6, 33, cx + 28, 28, cx + 46, 34, 2.5, 2.7, C.skin, C.ink);
    quadTube(p, cx + 4, 37, cx + 27, 43, cx + 46, 39, 2.5, 2.7, C.skin, C.ink);
    disc(p, cx + 47, 34, 3.8, C.ink);
    disc(p, cx + 47, 34, 2.8, C.skinLit);
    disc(p, cx + 47, 39, 3.8, C.ink);
    disc(p, cx + 47, 39, 2.8, C.skinLit);
    drawSunHair(p, cx, 23, 0);
    drawNikaHead(p, cx, 23);
  } else if (pose === "lift-spin") {
    quadTube(p, cx - 5, 46, cx - 10, 55, cx - 11, 63, 2.5, 2.0, C.skin, C.ink);
    quadTube(p, cx + 5, 46, cx + 11, 55, cx + 13, 63, 2.5, 2.0, C.skin, C.ink);
    ellipse(p, cx - 15, 62, 8, 4, C.skinLit);
    ellipse(p, cx + 10, 62, 8, 4, C.skinLit);
    outlinedPolygon(p, [[cx - 7, 30], [cx + 7, 30], [cx + 6, 44], [cx - 6, 44]], C.skinLit, C.ink);
    outlinedPolygon(p, [[cx - 10, 43], [cx + 10, 43], [cx + 12, 50], [cx, 51], [cx - 12, 50]], C.kilt, C.ink);
    span(p, 43, cx - 9, cx + 9, C.sash);
    quadTube(p, cx - 6, 31, cx - 14, 16, cx - 6, 5, 2.4, 2.8, C.skin, C.ink);
    quadTube(p, cx + 6, 31, cx + 15, 16, cx + 8, 5, 2.4, 2.8, C.skin, C.ink);
    disc(p, cx - 6, 5, 3.6, C.ink);
    disc(p, cx - 6, 5, 2.6, C.skinLit);
    disc(p, cx + 8, 5, 3.6, C.ink);
    disc(p, cx + 8, 5, 2.6, C.skinLit);
    drawSunHair(p, cx, 22, 1);
    drawNikaHead(p, cx, 22, -1);
  } else if (pose === "toss-release") {
    quadTube(p, cx - 6, 46, cx - 15, 54, cx - 19, 63, 2.5, 2.0, C.skin, C.ink);
    quadTube(p, cx + 5, 45, cx + 14, 52, cx + 18, 62, 2.5, 2.0, C.skin, C.ink);
    ellipse(p, cx - 22, 62, 8, 4, C.skinLit);
    ellipse(p, cx + 15, 61, 8, 4, C.skinLit);
    outlinedPolygon(p, [[cx - 5, 30], [cx + 9, 29], [cx + 7, 44], [cx - 6, 44]], C.skinLit, C.ink);
    outlinedPolygon(p, [[cx - 9, 43], [cx + 10, 43], [cx + 12, 50], [cx, 51], [cx - 11, 50]], C.kilt, C.ink);
    span(p, 43, cx - 8, cx + 9, C.sash);
    quadTube(p, cx + 7, 30, cx + 25, 20, cx + 42, 13, 2.5, 2.8, C.skin, C.ink);
    quadTube(p, cx - 4, 32, cx + 15, 24, cx + 33, 18, 2.2, 2.5, C.skin, C.ink);
    disc(p, cx + 43, 13, 3.8, C.ink);
    disc(p, cx + 43, 13, 2.8, C.skinLit);
    drawSunHair(p, cx + 2, 22, 1);
    drawNikaHead(p, cx + 2, 22);
  } else {
    const leftHigh = pose === "dance-kick-l" || pose === "dance-hop";
    const rightHigh = pose === "dance-kick-r" || pose === "dance-hop";
    if (leftHigh) {
      quadTube(p, cx - 4, 45 + bounce, cx - 18, 36 + bounce, cx - 15, 50 + bounce, 2.6, 2.1, C.skin, C.ink);
      ellipse(p, cx - 19, 49 + bounce, 8, 4, C.skinLit);
    } else {
      quadTube(p, cx - 4, 46 + bounce, cx - 9, 55 + bounce, cx - 11, 63, 2.6, 2.1, C.skin, C.ink);
      ellipse(p, cx - 15, 62, 8, 4, C.skinLit);
    }
    if (rightHigh) {
      quadTube(p, cx + 5, 45 + bounce, cx + 19, 36 + bounce, cx + 16, 50 + bounce, 2.6, 2.1, C.skin, C.ink);
      ellipse(p, cx + 13, 49 + bounce, 8, 4, C.skinLit);
    } else {
      quadTube(p, cx + 5, 46 + bounce, cx + 10, 55 + bounce, cx + 12, 63, 2.6, 2.1, C.skin, C.ink);
      ellipse(p, cx + 9, 62, 8, 4, C.skinLit);
    }
    outlinedPolygon(p, [[cx - 7, 29 + bounce], [cx + 7, 29 + bounce], [cx + 6, 44 + bounce], [cx - 6, 44 + bounce]], C.skinLit, C.ink);
    span(p, 30 + bounce, cx - 6, cx + 6, C.gold);
    outlinedPolygon(
      p,
      [[cx - 10, 43 + bounce], [cx + 10, 43 + bounce], [cx + 13, 50 + bounce], [cx, 52 + bounce], [cx - 13, 50 + bounce]],
      C.kilt,
      C.ink,
    );
    span(p, 43 + bounce, cx - 9, cx + 9, C.sash);
    if (pose === "dance-arms-up") {
      quadTube(p, cx - 7, 31 + bounce, cx - 18, 20 + bounce, cx - 12, 8 + bounce, 2.3, 2.2, C.skin, C.ink);
      quadTube(p, cx + 7, 31 + bounce, cx + 18, 20 + bounce, cx + 12, 8 + bounce, 2.3, 2.2, C.skin, C.ink);
      disc(p, cx - 12, 7 + bounce, 2.8, C.skinLit);
      disc(p, cx + 12, 7 + bounce, 2.8, C.skinLit);
    } else if (pose === "dance-kick-l") {
      quadTube(p, cx - 7, 31 + bounce, cx - 19, 28 + bounce, cx - 15, 17 + bounce, 2.3, 2.2, C.skin, C.ink);
      quadTube(p, cx + 7, 31 + bounce, cx + 19, 34 + bounce, cx + 14, 43 + bounce, 2.3, 2.2, C.skin, C.ink);
      disc(p, cx - 15, 16 + bounce, 2.7, C.skinLit);
      disc(p, cx + 14, 44 + bounce, 2.7, C.skinLit);
    } else {
      quadTube(p, cx - 7, 31 + bounce, cx - 19, 34 + bounce, cx - 14, 43 + bounce, 2.3, 2.2, C.skin, C.ink);
      quadTube(p, cx + 7, 31 + bounce, cx + 19, 26 + bounce, cx + 15, 15 + bounce, 2.3, 2.2, C.skin, C.ink);
      disc(p, cx - 14, 44 + bounce, 2.7, C.skinLit);
      disc(p, cx + 15, 14 + bounce, 2.7, C.skinLit);
    }
    drawSunHair(p, cx, 21 + bounce, leftHigh ? -1 : 1);
    drawNikaHead(p, cx, 21 + bounce);
  }

  contourSilhouette(p, C.ink);
  return finalizeHdSprite(p, { tier: "mythic", accent: "#fbbf24", frame: 0, hatX: cx, hatY: 12 });
}

let danceCache: Record<NikaFinisherPose, RunnerSprite> | null = null;
let danceAuraCache: Record<NikaFinisherPose, RunnerSprite> | null = null;

export function nikaFinisherFrames(): Record<NikaFinisherPose, RunnerSprite> {
  if (!danceCache) {
    const out = {} as Record<NikaFinisherPose, RunnerSprite>;
    const aura = {} as Record<NikaFinisherPose, RunnerSprite>;
    for (const pose of NIKA_FINISHER_POSES) {
      const full = buildNikaFinisherPose(pose);
      out[pose] = { ...full, rows: full.layers!.body, layers: undefined };
      aura[pose] = { ...full, rows: full.layers!.aura, layers: undefined };
    }
    danceCache = out;
    danceAuraCache = aura;
  }
  return danceCache;
}

export function nikaFinisherAuraFrames(): Record<NikaFinisherPose, RunnerSprite> {
  if (!danceAuraCache) nikaFinisherFrames();
  return danceAuraCache!;
}
