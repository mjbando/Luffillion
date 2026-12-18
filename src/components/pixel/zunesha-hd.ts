import { Pixels, type Pose, type RunnerSprite } from "./kit";
import {
  contourSilhouette,
  disc,
  downsampleHdToRunner,
  finalizeHdSprite,
  line,
  outlinedPolygon,
  poseStep,
  quadTube,
  setPx,
  span,
} from "./void-century-kit";

/**
 * Season Two · Level 12 Epic: Zunesha, the Millennial Wandering Elephant (Refined v2).
 *
 * V2 Refinements after 64/88/150px visual inspection beside Koleniko, Gecko Moria, Magellan, & Bege:
 * 1. Uncovered Zunesha's domed elephant skull & brow in front and positioned Zou's jagged cliff
 *    plateau + Whale Tree specifically over the mid-back so the cloud bank never reads like a hat.
 * 2. Projected the head & ringed trunk clearly forward (left) ahead of the front leg with a crisp
 *    5px negative-space gap between trunk and foreleg so the elephant silhouette reads instantly at 64px.
 * 3. Sculpted smooth high-contrast curved ivory tusks (foreground tusk sweeping down-left across the
 *    trunk + far tusk tip ahead of the trunk).
 * 4. Upgraded the weary sunken 1,000-year-old eye socket, concentric eyelid wrinkles, and larger
 *    notched/torn ear.
 * 5. Replaced the rigid bottom bar with organic broken sea-foam splashes around each wading ankle,
 *    and balanced the hide palette toward authentic weathered elephant slate-grey with subtle moss.
 */
const C = {
  ink: "#101518",
  hideHi: "#9aa5a2",
  hideLit: "#7a8683",
  hideMid: "#5b6764",
  hideDark: "#3e4846",
  hideDeep: "#222a29",
  mossLit: "#6e8262",
  mossDark: "#495942",
  ivoryHi: "#fffbeb",
  ivoryMid: "#e6dac0",
  ivoryShade: "#b0a284",
  cloudHi: "#f8fafc",
  cloudMid: "#cbd5e1",
  zouRock: "#424b49",
  zouRockLit: "#64706d",
  zouTree: "#345940",
  zouTreeLit: "#578562",
  seaFoam: "#e6f6fc",
  seaMid: "#3888a8",
  seaDeep: "#1b4d6b",
  epicAccent: "#38bdf8",
} as const;

function drawAnkleSplash(p: Pixels, cx: number, y: number, halfW: number): void {
  span(p, y, cx - halfW, cx + halfW, C.seaFoam);
  span(p, y + 1, cx - halfW - 1, cx + halfW + 1, C.seaMid);
  span(p, y + 2, cx - halfW, cx + halfW, C.seaDeep);
  setPx(p, cx - halfW + 1, y - 1, C.cloudHi);
  setPx(p, cx + halfW - 1, y - 1, C.cloudHi);
  line(p, cx - halfW - 1, y + 2, cx + halfW + 1, y + 2, C.ink, 1);
}

/**
 * Concept A (Selected & Substantially Refined v2): Millennial Wanderer.
 * Single ancient towering elephant adapted from `/tmp/arena-coding-uploads/zunesha.webp`
 * to Luffillion's portrait frame with unmistakable elephant silhouette at 64/88/150px.
 */
function buildMillennialWandererRefined(pose: Pose, frame: number): RunnerSprite {
  const move = poseStep(pose, 2);
  const p = new Pixels(62, 62);

  // 1. Zou / Mokomo Dukedom plateau & Whale Tree perched specifically over Zunesha's MID-BACK (x = 26..50)
  // leaving the domed elephant skull (x = 7..22) completely bare and unmistakable!
  outlinedPolygon(
    p,
    [
      [27, 17],
      [29, 10],
      [35, 9],
      [41, 8],
      [47, 10],
      [49, 17],
    ],
    C.zouRock,
    C.ink,
  );
  span(p, 11, 30, 35, C.zouRockLit);
  p.r(31, 11, 14, 3, C.mossDark);
  // Iconic Whale-shaped Tree rising from Mokomo Dukedom!
  outlinedPolygon(
    p,
    [
      [37, 9],
      [35, 5],
      [40, 3],
      [45, 5],
      [43, 8],
    ],
    C.zouTree,
    C.ink,
  );
  span(p, 4, 38, 42, C.zouTreeLit);
  setPx(p, 45, 4, C.zouTreeLit); // whale tail fin tip

  // 2. Deep-shadow background sea-striding legs (front-right & hind-right)
  outlinedPolygon(
    p,
    [
      [25 - move, 35],
      [30 - move, 35],
      [29 - move, 56],
      [24 - move, 56],
    ],
    C.hideDeep,
    C.ink,
  );
  outlinedPolygon(
    p,
    [
      [39 + move, 36],
      [44 + move, 36],
      [43 + move, 56],
      [38 + move, 56],
    ],
    C.hideDeep,
    C.ink,
  );

  // 3. Massive ancient wrinkled body / torso with sagging hammock flank folds
  outlinedPolygon(
    p,
    [
      [18, 17],
      [29, 16],
      [51, 18],
      [54, 24],
      [52, 36],
      [40, 39],
      [25, 38],
      [18, 33],
    ],
    C.hideMid,
    C.ink,
  );
  // Subtle mossy weathering along the ancient upper spine
  span(p, 18, 26, 49, C.mossDark);
  span(p, 19, 28, 46, C.mossLit);
  // Curved hammock skin folds sweeping across Zunesha's flank (signature manga texture!)
  quadTube(p, 27, 27, 38, 33, 49, 26, 1.3, 1.1, C.hideLit, C.ink);
  quadTube(p, 28, 31, 38, 36, 48, 30, 1.2, 1.0, C.hideHi, C.ink);

  // Thin ancient tufted tail trailing off rear haunch
  line(p, 53, 25, 58, 36, C.ink, 2);
  line(p, 53, 25, 58, 36, C.hideDark, 1);
  p.r(57, 36, 3, 3, C.ink);
  setPx(p, 58, 37, C.hideMid);

  // 4. Lit foreground pillar legs (front-left at x=18..25, hind-left at x=45..53)
  // Notice x=18..25 leaves a wide 6px negative-space sea/sky gap behind the hanging trunk (x=7..11)!
  outlinedPolygon(
    p,
    [
      [18 + move, 31],
      [25 + move, 31],
      [24 + move, 57],
      [17 + move, 57],
    ],
    C.hideLit,
    C.ink,
  );
  for (const wy of [36, 41, 46, 51]) {
    span(p, wy, 19 + move, 23 + move, C.hideDark);
    span(p, wy + 1, 19 + move, 22 + move, C.hideHi);
  }

  outlinedPolygon(
    p,
    [
      [45 - move, 31],
      [52 - move, 31],
      [54 - move, 57],
      [46 - move, 57],
    ],
    C.hideLit,
    C.ink,
  );
  for (const wy of [37, 42, 47, 52]) {
    span(p, wy, 47 - move, 51 - move, C.hideDark);
    span(p, wy + 1, 47 - move, 50 - move, C.hideHi);
  }

  // 5. Large ragged torn elephant ear sweeping back from temple to shoulder with V-notches!
  outlinedPolygon(
    p,
    [
      [17, 15],
      [26, 17],
      [28, 27],
      [25, 31],
      [23, 28], // torn V-notch 1
      [21, 31],
      [19, 28], // torn V-notch 2
      [17, 29],
      [16, 22],
    ],
    C.hideDark,
    C.ink,
  );
  line(p, 19, 17, 25, 25, C.hideMid, 2);
  setPx(p, 21, 18, C.mossLit);

  // 6. Bare domed ancient elephant head projecting forward (x = 6..19, y = 13..29)!
  outlinedPolygon(
    p,
    [
      [6, 19],
      [8, 14],
      [14, 13],
      [19, 15],
      [19, 26],
      [14, 29],
      [7, 28],
    ],
    C.hideLit,
    C.ink,
  );
  // Brow dome highlight & subtle forehead moss
  span(p, 14, 9, 15, C.hideHi);
  span(p, 15, 10, 16, C.mossLit);

  // Deeply sunken dark 1,000-year-old eye socket + concentric weary eyelid wrinkles
  p.r(10, 19, 4, 4, C.ink);
  p.r(11, 20, 2, 2, C.hideDeep);
  setPx(p, 11, 20, C.hideLit); // subtle ancient eye gleam, not a bright white robot pixel!
  line(p, 9, 18, 14, 18, C.hideHi, 1);
  line(p, 9, 23, 14, 24, C.hideDark, 1);
  line(p, 10, 25, 14, 25, C.ink, 1);

  // Far ivory tusk tip curving out ahead of the trunk (viewer-left)
  outlinedPolygon(
    p,
    [
      [7, 27],
      [5, 34],
      [2, 39],
      [4, 40],
      [8, 33],
    ],
    C.ivoryMid,
    C.ink,
  );

  // 7. Long heavily-ringed trunk hanging cleanly into the sea spray (x = 7..12, y = 26..56)
  // with wide open negative space (x = 13..17) separating it from the front leg!
  outlinedPolygon(
    p,
    [
      [6, 25],
      [13, 26],
      [12, 41],
      [11, 56],
      [7, 56],
      [6, 41],
    ],
    C.hideLit,
    C.ink,
  );
  for (let ty = 28; ty <= 53; ty += 3) {
    span(p, ty, 7, 11, C.ink);
    span(p, ty + 1, 7, 10, C.hideHi);
  }

  // 8. Signature long curved foreground ivory tusk sweeping smoothly down-left across the trunk!
  outlinedPolygon(
    p,
    [
      [14, 26],
      [16, 27],
      [13, 37],
      [7, 46],
      [4, 48],
      [5, 45],
      [10, 36],
    ],
    C.ivoryHi,
    C.ink,
  );
  line(p, 14, 28, 7, 45, C.ivoryHi, 1);
  setPx(p, 15, 27, C.ivoryMid);

  // 9. Organic billowing cloud bank wrapping Zou's cliff base & mid-flank wisps (never a flat ruler!)
  for (const [bx, bw, bh] of [
    [25, 6, 2],
    [30, 8, 3],
    [37, 9, 2],
    [44, 7, 3],
  ] as const) {
    p.r(bx, 18 - bh, bw, bh, C.cloudHi);
  }
  span(p, 18, 26, 50, C.cloudMid);
  p.r(30, 25, 4, 2, C.cloudHi);
  p.r(33, 24, 4, 2, C.cloudHi);
  p.r(44, 23, 6, 2, C.cloudHi);

  // 10. Individual churning sea-foam splashes around each wading ankle + trunk tip!
  drawAnkleSplash(p, 9, 56, 3);
  drawAnkleSplash(p, 21 + move, 57, 4);
  drawAnkleSplash(p, 27 - move, 56, 3);
  drawAnkleSplash(p, 41 + move, 56, 3);
  drawAnkleSplash(p, 50 - move, 57, 4);

  contourSilhouette(p, C.ink);
  return finalizeHdSprite(p, {
    tier: "epic",
    accent: C.epicAccent,
    frame,
    hatX: 13,
    hatY: 11,
    bleed: 3,
  });
}

/**
 * Concept B (Genuinely Distinct Composition): Trunk of Judgment (Frontal Low-Angle Sweep).
 */
function buildTrunkJudgment(pose: Pose, frame: number): RunnerSprite {
  const move = poseStep(pose, 2);
  const p = new Pixels(62, 62);

  // Zou plateau + Whale Tree behind frontal skull
  outlinedPolygon(p, [[21, 15], [24, 9], [38, 9], [41, 15]], C.zouRock, C.ink);
  outlinedPolygon(p, [[29, 9], [28, 5], [34, 4], [36, 8]], C.zouTree, C.ink);
  p.r(19, 14, 24, 2, C.cloudHi);

  // Towering front pillar legs behind the swinging trunk
  outlinedPolygon(p, [[17, 32], [24, 32], [23, 56], [15, 56]], C.hideMid, C.ink);
  outlinedPolygon(p, [[38, 32], [45, 32], [47, 56], [39, 56]], C.hideMid, C.ink);
  outlinedPolygon(p, [[26, 35], [36, 35], [35, 55], [27, 55]], C.hideDeep, C.ink);

  // Wide ragged ears flared out left & right
  outlinedPolygon(
    p,
    [[7, 18], [20, 17], [20, 32], [14, 33], [11, 29], [7, 30]],
    C.hideDark,
    C.ink,
  );
  outlinedPolygon(
    p,
    [[42, 17], [55, 18], [55, 30], [51, 29], [48, 33], [42, 32]],
    C.hideDark,
    C.ink,
  );

  // Massive frontal skull & brow
  outlinedPolygon(p, [[19, 16], [43, 16], [44, 33], [18, 33]], C.hideLit, C.ink);
  p.r(22, 17, 18, 3, C.mossLit);
  p.r(21, 23, 4, 3, C.ink);
  setPx(p, 22, 24, C.hideHi);
  p.r(37, 23, 4, 3, C.ink);
  setPx(p, 39, 24, C.hideHi);

  // Twin sweeping ivory tusks
  quadTube(p, 22, 30, 17, 39, 12, 45, 1.4, 0.7, C.ivoryHi, C.ink);
  quadTube(p, 40, 30, 45, 39, 50, 45, 1.4, 0.7, C.ivoryHi, C.ink);

  // Dynamic S-curved trunk swinging across the sea in judgment
  quadTube(p, 31, 28, 25, 42, 45 + move, 48, 3.0, 2.0, C.hideLit, C.ink);
  for (const [rx, ry] of [[29, 32], [28, 36], [29, 40], [33, 44], [39, 47]]) {
    line(p, rx - 2, ry, rx + 2, ry + 1, C.ink, 1);
  }
  disc(p, 48 + move, 49, 3, C.seaFoam);

  drawAnkleSplash(p, 19, 56, 4);
  drawAnkleSplash(p, 31, 55, 4);
  drawAnkleSplash(p, 43, 56, 4);

  contourSilhouette(p, C.ink);
  return finalizeHdSprite(p, {
    tier: "epic",
    accent: C.epicAccent,
    frame,
    hatX: 31,
    hatY: 13,
    bleed: 3,
  });
}

/**
 * Concept C (Genuinely Distinct Composition): Abyssal Stilt-Legged Mist Titan.
 */
function buildMistTitan(pose: Pose, frame: number): RunnerSprite {
  const move = poseStep(pose, 1);
  const p = new Pixels(62, 62);

  outlinedPolygon(p, [[26, 14], [29, 8], [43, 8], [46, 14]], C.zouRock, C.ink);
  outlinedPolygon(p, [[34, 8], [33, 4], [39, 4], [40, 8]], C.zouTree, C.ink);
  p.r(24, 13, 24, 2, C.cloudHi);

  outlinedPolygon(p, [[17, 15], [49, 15], [51, 26], [19, 26]], C.hideMid, C.ink);
  span(p, 16, 22, 46, C.mossLit);

  for (const [lx, shadeCol] of [
    [25 - move, C.hideDeep],
    [39 + move, C.hideDeep],
    [19 + move, C.hideLit],
    [45 - move, C.hideLit],
  ] as const) {
    outlinedPolygon(p, [[lx, 25], [lx + 5, 25], [lx + 4, 57], [lx - 1, 57]], shadeCol, C.ink);
    if (shadeCol === C.hideLit) {
      for (let wy = 30; wy <= 53; wy += 5) span(p, wy, lx, lx + 3, C.hideDark);
    }
  }

  outlinedPolygon(p, [[8, 15], [18, 14], [18, 25], [8, 25]], C.hideLit, C.ink);
  p.r(10, 18, 3, 3, C.ink);
  outlinedPolygon(p, [[8, 24], [12, 24], [11, 55], [7, 55]], C.hideLit, C.ink);
  for (let ty = 28; ty <= 52; ty += 4) span(p, ty, 8, 11, C.ink);
  outlinedPolygon(p, [[13, 24], [15, 25], [10, 36], [5, 41], [6, 38]], C.ivoryHi, C.ink);

  p.r(16, 37, 36, 2, C.cloudHi);
  drawAnkleSplash(p, 9, 55, 2);
  drawAnkleSplash(p, 21 + move, 57, 3);
  drawAnkleSplash(p, 47 - move, 57, 3);

  contourSilhouette(p, C.ink);
  return finalizeHdSprite(p, {
    tier: "epic",
    accent: C.epicAccent,
    frame,
    hatX: 13,
    hatY: 12,
    bleed: 3,
  });
}

export const zuneshaConcepts = {
  "millennial-wanderer": buildMillennialWandererRefined,
  "trunk-judgment": buildTrunkJudgment,
  "mist-titan": buildMistTitan,
} as const;

export type ZuneshaConceptId = keyof typeof zuneshaConcepts;

const hdCache = new Map<string, RunnerSprite>();
export function zuneshaHd(frame = 0, pose: Pose = -1): RunnerSprite {
  const key = `${pose}:${frame}`;
  let sprite = hdCache.get(key);
  if (!sprite) {
    sprite = buildMillennialWandererRefined(pose, frame);
    hdCache.set(key, sprite);
  }
  return sprite;
}

const runnerCache = new Map<Pose, RunnerSprite>();
export function zuneshaRunner(pose: Pose): RunnerSprite {
  let sprite = runnerCache.get(pose);
  if (!sprite) {
    sprite = downsampleHdToRunner(zuneshaHd(0, pose));
    runnerCache.set(pose, sprite);
  }
  return sprite;
}
