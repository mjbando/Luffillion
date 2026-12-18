import { Pixels, type Pose, type RunnerSprite } from "./kit";
import {
  contourSilhouette,
  disc,
  downsampleHdToRunner,
  ellipse,
  finalizeHdSprite,
  line,
  outlinedPolygon,
  poseStep,
  setPx,
  span,
} from "./void-century-kit";

/**
 * Season Two · Level 23 Legendary: Emet, the Iron Giant of the Void Century (Refined v2).
 *
 * V2 Refinements after 64/88/150px visual inspection beside Maccus, Whitebeard, Jack, & Eustass Kid:
 * 1. Tightened portrait canvas (`62×64` + `bleed: 5`) so Emet towers at true Iron Giant height.
 * 2. Sculpted clear under-arm negative-space gaps so the narrow ringed accordion upper arms read
 *    distinctly from the barrel boiler hull even at 64px.
 * 3. Enlarged the signature flared bell-shaped iron gauntlets so they hang low past the lower hull
 *    with thick rolled rims and chunky riveted iron knuckles/fingers (matching `/tmp/arena-coding-uploads/emet.webp`).
 * 4. Upgraded helmet & U-collar contrast: bolder curved intact right horn, crisp jagged snapped left
 *    horn stump separated cleanly from the rear plate, curved riveted visor slot, brighter circular eyes,
 *    and high-contrast vertical mouthplate bars.
 * 5. Built three genuinely distinct compositions (`awakened-colossus` march, `scrapyard-slumber` 3/4
 *    kneeling rubble profile, and `knot-sentinel` chest-open two-hand Haki Knot guardian) plus the
 *    independently articulated 8-pose `emet-haki-knot` rig.
 */
const C = {
  ink: "#10141c",
  ironHi: "#d4dce4",
  ironLit: "#a4b0bc",
  ironMid: "#717d8c",
  ironDark: "#46515f",
  ironDeep: "#242b35",
  hornLit: "#d9d4c7",
  hornMid: "#9e988b",
  brassHi: "#ecc674",
  brassMid: "#b8873d",
  brassDark: "#704d1f",
  rustMid: "#a65535",
  rustDark: "#6b311b",
  mossLit: "#86ad6a",
  mossDark: "#49693a",
  eyeCore: "#fff7c2",
  eyeAmber: "#f59e0b",
  eyeCrimson: "#ef4444",
  knotWhite: "#f8fafc",
  knotShade: "#cbd5e1",
  hakiRed: "#f43f5e",
  hakiDark: "#22050c",
  auraBronze: "#e09f3e",
} as const;

export type EmetHandPose = "open" | "fist" | "reach" | "grip" | "pull";
export type EmetKnotState =
  | "none"
  | "in-chest"
  | "in-right-hand"
  | "two-hand-held"
  | "two-hand-taut"
  | "snapped-unleashed";

export interface EmetArmPose {
  shoulder: [number, number];
  elbow: [number, number];
  wrist: [number, number];
  hand: EmetHandPose;
  side: "left" | "right";
  bellLength?: number;
}

export interface EmetRigConfig {
  width?: number;
  height?: number;
  cx?: number;
  torsoTop?: number;
  headDx?: number;
  headDy?: number;
  eyeHeat?: 0 | 1 | 2;
  chestOpen?: 0 | 1 | 2 | 3;
  mossHeavy?: boolean;
  rearDrum?: boolean;
  stride?: number;
  bleed?: number;
  leftArm: EmetArmPose;
  rightArm: EmetArmPose;
  knot?: EmetKnotState;
}

function drawLegs(p: Pixels, cx: number, hullBottom: number, stride: number): void {
  const lx = cx - 7 + stride;
  const rx = cx + 4 - stride;
  const ly = hullBottom - 1;
  const ry = hullBottom - 1;

  // Dark undercarriage shadow arch beneath the heavy rounded boiler
  outlinedPolygon(
    p,
    [
      [cx - 11, hullBottom - 3],
      [cx + 11, hullBottom - 3],
      [cx + 8, hullBottom + 1],
      [cx - 8, hullBottom + 1],
    ],
    C.ironDeep,
    C.ink,
  );

  // Compact dark iron pillar legs + flared angular sabatons (signature manga contrast!)
  for (const [x, isLeft] of [
    [lx, true],
    [rx, false],
  ] as const) {
    p.r(x - 1, ly, 5, 9, C.ink);
    p.r(x, ly, 3, 8, C.ironDeep);
    p.r(isLeft ? x : x + 2, ly + 1, 1, 6, C.ironMid);
    outlinedPolygon(
      p,
      [
        [x - (isLeft ? 3 : 2), ly + 7],
        [x + (isLeft ? 4 : 5), ly + 7],
        [x + (isLeft ? 5 : 6), ly + 10],
        [x - (isLeft ? 4 : 3), ly + 10],
      ],
      C.ironDark,
      C.ink,
    );
    span(p, ly + 8, x - 1, x + 3, C.ironLit);
  }
}

function drawBarrelTorso(
  p: Pixels,
  cx: number,
  topY: number,
  chestOpen: 0 | 1 | 2 | 3,
  mossHeavy: boolean,
  rearDrum: boolean,
): number {
  // Tilted round rear exhaust plate behind Emet's left shoulder (positioned lower-right so snapped horn stays clear)
  if (rearDrum) {
    outlinedPolygon(
      p,
      [
        [cx + 10, topY - 4],
        [cx + 17, topY - 2],
        [cx + 18, topY + 2],
        [cx + 11, topY + 3],
      ],
      C.ironMid,
      C.ink,
    );
    line(p, cx + 11, topY - 3, cx + 16, topY - 1, C.ironHi, 1);
  }

  const hullBottom = topY + 29;
  // Slightly narrower upper waist (`cx ± 14..15`) so clear sky gap opens between torso and accordion arms!
  const hullPts: Array<[number, number]> = [
    [cx - 13, topY + 2],
    [cx - 10, topY - 1],
    [cx + 10, topY - 1],
    [cx + 13, topY + 2],
    [cx + 15, topY + 14],
    [cx + 14, topY + 23],
    [cx + 10, hullBottom],
    [cx - 10, hullBottom],
    [cx - 14, topY + 23],
    [cx - 15, topY + 14],
  ];

  outlinedPolygon(p, hullPts, C.ironMid, C.ink);

  // Cylindrical volume shading inside barrel hull
  for (let y = topY + 2; y < hullBottom - 2; y++) {
    span(p, y, cx - 12, cx - 7, C.ironLit);
    span(p, y, cx - 10, cx - 8, C.ironHi);
    span(p, y, cx + 7, cx + 12, C.ironDark);
    span(p, y, cx + 10, cx + 12, C.ironDeep);
  }
  for (let i = 0; i < hullPts.length; i++) {
    const [ax, ay] = hullPts[i]!;
    const [bx, by] = hullPts[(i + 1) % hullPts.length]!;
    line(p, ax, ay, bx, by, C.ink, 1);
  }

  // Dark shoulder socket pauldrons jutting outward at the top corners
  outlinedPolygon(
    p,
    [
      [cx - 16, topY + 2],
      [cx - 11, topY],
      [cx - 11, topY + 6],
      [cx - 16, topY + 7],
    ],
    C.ironDeep,
    C.ink,
  );
  outlinedPolygon(
    p,
    [
      [cx + 11, topY],
      [cx + 16, topY + 2],
      [cx + 16, topY + 7],
      [cx + 11, topY + 6],
    ],
    C.ironDeep,
    C.ink,
  );

  // Signature U-shaped heavy collar yoke framing the barred jaw
  outlinedPolygon(
    p,
    [
      [cx - 11, topY],
      [cx + 11, topY],
      [cx + 10, topY + 10],
      [cx - 10, topY + 10],
    ],
    C.ironLit,
    C.ink,
  );
  p.r(cx - 8, topY + 1, 16, 7, C.ironDeep);
  span(p, topY + 9, cx - 9, cx + 9, C.ironHi);

  // Row of 5 prominent ancient brass-iron rivets below the U-collar yoke
  for (const rx of [cx - 9, cx - 5, cx - 1, cx + 3, cx + 7]) {
    p.r(rx, topY + 11, 2, 2, C.ink);
    setPx(p, rx, topY + 11, C.brassHi);
    setPx(p, rx + 1, topY + 12, C.brassDark);
  }

  // Thick horizontal chest/waist band (y = topY + 14..17)
  outlinedPolygon(
    p,
    [
      [cx - 15, topY + 14],
      [cx + 15, topY + 14],
      [cx + 15, topY + 17],
      [cx - 15, topY + 17],
    ],
    C.ironLit,
    C.ink,
  );
  span(p, topY + 15, cx - 13, cx + 13, C.ironHi);
  span(p, topY + 16, cx - 13, cx + 13, C.ironDark);

  // Lower vertical boiler staves / slatted skirt ribs with crisp dark shadow recesses
  span(p, topY + 18, cx - 13, cx + 13, C.ink);
  span(p, topY + 19, cx - 12, cx + 12, C.ironDeep);
  for (const sx of [cx - 10, cx - 6, cx - 2, cx + 2, cx + 6, cx + 10]) {
    line(p, sx, topY + 18, sx, hullBottom - 3, C.ink, 1);
    line(p, sx + 1, topY + 19, sx + 1, hullBottom - 4, sx < cx ? C.ironHi : C.ironLit, 1);
  }
  span(p, hullBottom - 2, cx - 10, cx + 10, C.ink);
  span(p, hullBottom - 1, cx - 8, cx + 8, C.ironDark);

  // Weathering: rust streaks & ancient moss patches
  p.r(cx - 6, topY + 21, 3, 2, C.rustMid);
  setPx(p, cx - 5, topY + 22, C.rustDark);
  p.r(cx + 4, topY + 12, 3, 2, C.rustMid);
  if (mossHeavy) {
    p.r(cx - 14, topY + 2, 5, 3, C.mossDark);
    p.r(cx - 13, topY + 2, 3, 2, C.mossLit);
    p.r(cx + 5, topY + 20, 4, 3, C.mossDark);
    setPx(p, cx + 6, topY + 20, C.mossLit);
  } else {
    p.r(cx - 13, topY + 2, 3, 2, C.mossDark);
    setPx(p, cx - 13, topY + 2, C.mossLit);
  }

  // Independently animatable central chest hatch!
  if (chestOpen === 1) {
    p.r(cx - 5, topY + 13, 10, 5, C.ink);
    p.r(cx - 4, topY + 14, 8, 3, C.hakiDark);
    span(p, topY + 15, cx - 2, cx + 2, C.knotWhite);
    setPx(p, cx, topY + 14, C.hakiRed);
  } else if (chestOpen >= 2) {
    p.r(cx - 7, topY + 11, 14, 10, C.ink);
    p.r(cx - 6, topY + 12, 12, 8, C.hakiDark);
    outlinedPolygon(
      p,
      [
        [cx - 12, topY + 10],
        [cx - 7, topY + 11],
        [cx - 7, topY + 21],
        [cx - 12, topY + 20],
      ],
      C.brassMid,
      C.ink,
    );
    outlinedPolygon(
      p,
      [
        [cx + 7, topY + 11],
        [cx + 12, topY + 10],
        [cx + 12, topY + 20],
        [cx + 7, topY + 21],
      ],
      C.brassMid,
      C.ink,
    );
    span(p, topY + 13, cx - 5, cx + 5, C.ironDeep);
    span(p, topY + 18, cx - 5, cx + 5, C.ironDeep);
    if (chestOpen === 3) {
      ellipse(p, cx - 4, topY + 13, 8, 6, C.hakiRed);
      ellipse(p, cx - 2, topY + 15, 4, 2, C.eyeCore);
    }
  }

  return hullBottom;
}

function drawHead(
  p: Pixels,
  hx: number,
  hy: number,
  eyeHeat: 0 | 1 | 2,
  mossHeavy: boolean,
): void {
  // Viewer-left horn (Emet's right horn): tall, bold curved Viking horn sweeping out and sharply upward!
  outlinedPolygon(
    p,
    [
      [hx - 6, hy + 2],
      [hx - 13, hy + 1],
      [hx - 15, hy - 4],
      [hx - 13, hy - 12],
      [hx - 10, hy - 13],
      [hx - 10, hy - 5],
      [hx - 9, hy - 1],
      [hx - 6, hy - 1],
    ],
    C.hornMid,
    C.ink,
  );
  line(p, hx - 13, hy - 2, hx - 11, hy - 11, C.hornLit, 1);

  // Viewer-right horn (Emet's left horn): unmistakably snapped/broken short horn stump!
  outlinedPolygon(
    p,
    [
      [hx + 6, hy + 1],
      [hx + 11, hy],
      [hx + 12, hy - 4],
      [hx + 9, hy - 5],
      [hx + 6, hy - 2],
    ],
    C.hornMid,
    C.ink,
  );
  setPx(p, hx + 11, hy - 4, C.hornLit);
  setPx(p, hx + 10, hy - 5, C.ink);

  if (mossHeavy) {
    p.r(hx - 13, hy, 3, 2, C.mossLit);
  }

  // Domed iron helmet crown + central crest fin
  outlinedPolygon(
    p,
    [
      [hx - 7, hy + 1],
      [hx - 5, hy - 5],
      [hx + 5, hy - 5],
      [hx + 7, hy + 1],
    ],
    C.ironMid,
    C.ink,
  );
  span(p, hy - 4, hx - 4, hx - 1, C.ironHi);
  p.r(hx - 1, hy - 7, 3, 3, C.ink);
  p.r(hx, hy - 6, 1, 2, C.brassHi);

  // Heavy riveted horizontal brow band
  outlinedPolygon(
    p,
    [
      [hx - 8, hy],
      [hx + 8, hy],
      [hx + 8, hy + 3],
      [hx - 8, hy + 3],
    ],
    C.ironLit,
    C.ink,
  );
  span(p, hy + 1, hx - 6, hx + 6, C.ironHi);

  // Recessed dark crescent visor slot + larger glowing circular mechanical eyes
  p.r(hx - 7, hy + 3, 15, 4, C.ink);
  const outerEye = eyeHeat === 2 ? C.eyeCrimson : eyeHeat === 1 ? C.eyeAmber : C.brassDark;
  const innerEye = eyeHeat === 0 ? C.eyeAmber : C.eyeCore;
  p.r(hx - 5, hy + 4, 3, 2, outerEye);
  setPx(p, hx - 4, hy + 4, innerEye);
  p.r(hx + 3, hy + 4, 3, 2, outerEye);
  setPx(p, hx + 4, hy + 4, innerEye);

  // Tall vertical-barred iron jaw / mouthplate descending into the U-collar!
  outlinedPolygon(
    p,
    [
      [hx - 6, hy + 6],
      [hx + 6, hy + 6],
      [hx + 5, hy + 15],
      [hx - 5, hy + 15],
    ],
    C.ironLit,
    C.ink,
  );
  for (const bx of [hx - 4, hx - 2, hx, hx + 2, hx + 4]) {
    line(p, bx, hy + 7, bx, hy + 14, C.ink, 1);
    if (bx < hx + 4) {
      line(p, bx + 1, hy + 7, bx + 1, hy + 14, bx < hx ? C.ironHi : C.ironLit, 1);
    }
  }
}

function drawSegmentedArmAndBellGauntlet(p: Pixels, arm: EmetArmPose): [number, number] {
  const { shoulder: [sx, sy], elbow: [ex, ey], wrist: [wx, wy], hand, side } = arm;
  const bellLen = arm.bellLength ?? 12;

  // 1. Narrower ringed accordion upper arm (`r = 2.4` outer / `1.5` inner) so clear sky gap separates arm from torso!
  const ringCount = 5;
  for (let i = 0; i < ringCount; i++) {
    const t = i / ringCount;
    const u = 1 - t;
    const rx = Math.round(u * u * sx + 2 * u * t * ex + t * t * wx);
    const ry = Math.round(u * u * sy + 2 * u * t * ey + t * t * wy);
    disc(p, rx, ry, 2.5, C.ink);
    disc(p, rx, ry, 1.6, i % 2 === 0 ? C.ironLit : C.ironDark);
    setPx(p, rx + (side === "left" ? -1 : 1), ry - 1, C.ironHi);
  }

  // 2. Enormous flared bell-shaped iron gauntlet barrel!
  const dx = wx - ex;
  const dy = wy - ey;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;

  const topCx = wx - ux * 2;
  const topCy = wy - uy * 2;
  const botCx = wx + ux * (bellLen - 2);
  const botCy = wy + uy * (bellLen - 2);

  const bellPoly: Array<[number, number]> = [
    [topCx + px * 5.2, topCy + py * 5.2],
    [topCx - px * 5.2, topCy - py * 5.2],
    [botCx - px * 8.2, botCy - py * 8.2],
    [botCx + px * 8.2, botCy + py * 8.2],
  ];
  outlinedPolygon(p, bellPoly, C.ironMid, C.ink);

  const hiSign = side === "left" ? 1 : -1;
  line(
    p,
    topCx + px * 2.5 * hiSign,
    topCy + py * 2.5 * hiSign,
    botCx + px * 4.5 * hiSign,
    botCy + py * 4.5 * hiSign,
    C.ironHi,
    2,
  );
  line(
    p,
    topCx - px * 3 * hiSign,
    topCy - py * 3 * hiSign,
    botCx - px * 5 * hiSign,
    botCy - py * 5 * hiSign,
    C.ironDark,
    2,
  );
  for (let i = 0; i < bellPoly.length; i++) {
    const [ax, ay] = bellPoly[i]!;
    const [bx, by] = bellPoly[(i + 1) % bellPoly.length]!;
    line(p, ax, ay, bx, by, C.ink, 1);
  }
  // Rolled upper & lower bell rims (signature heavy boiler-cuff rims from manga)
  line(
    p,
    topCx + ux + px * 4.5,
    topCy + uy + py * 4.5,
    topCx + ux - px * 4.5,
    topCy + uy - py * 4.5,
    C.ironHi,
    1,
  );
  line(
    p,
    botCx - ux + px * 7.2,
    botCy - uy + py * 7.2,
    botCx - ux - px * 7.2,
    botCy - uy - py * 7.2,
    C.ironHi,
    1,
  );

  // 3. Chunky riveted mechanical iron hand emerging from dark bell mouth!
  const hx = Math.round(botCx + ux * 3);
  const hy = Math.round(botCy + uy * 3);
  disc(p, botCx + ux * 0.5, botCy + uy * 0.5, 4.5, C.ink);

  if (hand === "fist" || hand === "grip" || hand === "pull") {
    disc(p, hx, hy, 4.2, C.ink);
    disc(p, hx, hy, 3.2, C.ironLit);
    for (const k of [-2.4, 0, 2.4]) {
      const fx = Math.round(hx + px * k + ux * 2);
      const fy = Math.round(hy + py * k + uy * 2);
      p.r(fx - 1, fy - 1, 3, 3, C.ink);
      p.r(fx, fy, 2, 2, C.ironHi);
    }
    const tx = Math.round(hx + px * (side === "left" ? -3.2 : 3.2));
    const ty = Math.round(hy + py * (side === "left" ? -3.2 : 3.2));
    p.r(tx - 1, ty - 1, 3, 3, C.ink);
    p.r(tx, ty, 2, 2, C.brassHi);
  } else {
    // Chunky articulated iron fingers (thick 2×3 knuckle plates, never thin spikes!)
    disc(p, hx, hy, 4, C.ink);
    disc(p, hx, hy, 3, C.ironLit);
    const spread = hand === "reach" ? [-2.5, 0, 2.5] : [-3, 0, 3];
    for (const k of spread) {
      const fx = Math.round(hx + ux * 3.2 + px * k);
      const fy = Math.round(hy + uy * 3.2 + py * k);
      p.r(fx - 1, fy - 1, 3, 4, C.ink);
      p.r(fx, fy, 2, 2, C.ironHi);
    }
  }

  return [hx, hy];
}

function drawHakiKnot(
  p: Pixels,
  state: EmetKnotState,
  cx: number,
  torsoTop: number,
  leftHand: [number, number],
  rightHand: [number, number],
): void {
  if (state === "none") return;

  if (state === "in-chest") {
    const kx = cx;
    const ky = torsoTop + 16;
    p.r(kx - 5, ky - 2, 10, 5, C.ink);
    span(p, ky, kx - 4, kx + 4, C.knotWhite);
    p.r(kx - 2, ky - 1, 4, 3, C.knotWhite);
    setPx(p, kx, ky, C.hakiRed);
    return;
  }

  if (state === "in-right-hand") {
    const [hx, hy] = leftHand;
    line(p, hx - 5, hy + 3, hx + 6, hy - 2, C.ink, 4);
    line(p, hx - 5, hy + 3, hx + 6, hy - 2, C.knotWhite, 2);
    disc(p, hx + 1, hy, 2.6, C.ink);
    disc(p, hx + 1, hy, 1.8, C.knotWhite);
    setPx(p, hx + 1, hy, C.hakiRed);
    return;
  }

  const [lx, ly] = leftHand;
  const [rx, ry] = rightHand;
  const mx = Math.round((lx + rx) / 2);
  const my = Math.round((ly + ry) / 2);

  if (state === "two-hand-held" || state === "two-hand-taut") {
    line(p, lx, ly, rx, ry, C.ink, 4);
    line(p, lx, ly, rx, ry, C.knotWhite, 2);
    line(p, lx, ly, lx - 4, ly + 5, C.ink, 3);
    line(p, lx, ly, lx - 4, ly + 5, C.knotShade, 1);
    line(p, rx, ry, rx + 4, ry + 5, C.ink, 3);
    line(p, rx, ry, rx + 4, ry + 5, C.knotShade, 1);
    // Bold figure-eight knot in the center
    p.r(mx - 3, my - 3, 7, 6, C.ink);
    p.r(mx - 2, my - 2, 5, 4, C.knotWhite);
    setPx(p, mx, my - 1, state === "two-hand-taut" ? C.hakiRed : C.knotShade);

    if (state === "two-hand-taut") {
      line(p, mx, my, mx - 6, my - 7, C.hakiDark, 2);
      line(p, mx, my, mx - 6, my - 7, C.hakiRed, 1);
      line(p, mx, my, mx + 7, my - 6, C.hakiDark, 2);
      line(p, mx, my, mx + 7, my - 6, C.hakiRed, 1);
      line(p, mx, my, mx + 2, my + 7, C.hakiRed, 1);
    }
    return;
  }

  if (state === "snapped-unleashed") {
    line(p, lx, ly, lx + 6, ly - 1, C.ink, 4);
    line(p, lx, ly, lx + 6, ly - 1, C.knotWhite, 2);
    line(p, rx, ry, rx - 6, ry - 1, C.ink, 4);
    line(p, rx, ry, rx - 6, ry - 1, C.knotWhite, 2);

    const bolts: Array<[number, number]> = [
      [mx - 16, my - 18],
      [mx + 17, my - 16],
      [mx - 18, my + 4],
      [mx + 19, my + 5],
      [mx, my - 22],
    ];
    for (const [bx, by] of bolts) {
      const jx = Math.round((mx + bx) / 2) + (bx < mx ? 2 : -2);
      const jy = Math.round((my + by) / 2) - 2;
      line(p, mx, my, jx, jy, C.hakiDark, 3);
      line(p, jx, jy, bx, by, C.hakiDark, 2);
      line(p, mx, my, jx, jy, C.hakiRed, 1);
      line(p, jx, jy, bx, by, C.eyeCore, 1);
    }
    disc(p, mx, my, 4, C.hakiRed);
    disc(p, mx, my, 2, C.eyeCore);
  }
}

export function buildEmetRig(
  cfg: EmetRigConfig,
  frame: number,
  auraColor: string = C.auraBronze,
): RunnerSprite {
  const width = cfg.width ?? 64;
  const height = cfg.height ?? 64;
  const p = new Pixels(width, height);
  const cx = cfg.cx ?? Math.floor(width / 2);
  const torsoTop = cfg.torsoTop ?? 20;
  const stride = cfg.stride ?? 0;

  const hullBottom = torsoTop + 29;
  drawLegs(p, cx, hullBottom, stride);
  drawBarrelTorso(
    p,
    cx,
    torsoTop,
    cfg.chestOpen ?? 0,
    cfg.mossHeavy ?? false,
    cfg.rearDrum ?? true,
  );
  drawHead(
    p,
    cx + (cfg.headDx ?? 0),
    torsoTop - 7 + (cfg.headDy ?? 0),
    cfg.eyeHeat ?? 1,
    cfg.mossHeavy ?? false,
  );

  if (cfg.knot === "in-chest") {
    drawHakiKnot(p, "in-chest", cx, torsoTop, [0, 0], [0, 0]);
  }

  const leftHand = drawSegmentedArmAndBellGauntlet(p, cfg.leftArm);
  const rightHand = drawSegmentedArmAndBellGauntlet(p, cfg.rightArm);

  if (cfg.knot && cfg.knot !== "in-chest") {
    drawHakiKnot(p, cfg.knot, cx, torsoTop, leftHand, rightHand);
  }

  contourSilhouette(p, C.ink);
  return finalizeHdSprite(p, {
    tier: "legendary",
    accent: auraColor,
    frame,
    hatX: cx - 5,
    hatY: torsoTop - 13,
    bleed: cfg.bleed ?? 5,
  });
}

/**
 * Concept A (Selected & Refined v2): Awakened Egghead Colossus.
 * Faithful to `/tmp/arena-coding-uploads/emet.webp`: towering `64×64` + `bleed: 5` Iron Giant,
 * clear negative space between barrel boiler and ringed accordion upper arms, massive low-slung
 * flared bell gauntlets with chunky riveted hands, intact curved right horn + snapped left horn.
 */
function buildAwakenedColossus(pose: Pose, frame: number): RunnerSprite {
  const move = poseStep(pose);
  const cx = 32;
  const ty = 19 + (pose === -1 ? 0 : -1);
  return buildEmetRig(
    {
      width: 64,
      height: 64,
      cx,
      torsoTop: ty,
      eyeHeat: 1,
      chestOpen: 0,
      mossHeavy: false,
      rearDrum: true,
      stride: move,
      bleed: 5,
      leftArm: {
        side: "left",
        shoulder: [cx - 16, ty + 4],
        elbow: [cx - 22, ty + 13 - move],
        wrist: [cx - 22, ty + 23 - move],
        hand: "fist",
        bellLength: 13,
      },
      rightArm: {
        side: "right",
        shoulder: [cx + 16, ty + 4],
        elbow: [cx + 22, ty + 14 + move],
        wrist: [cx + 22, ty + 25 + move],
        hand: "open",
        bellLength: 13,
      },
      knot: "none",
    },
    frame,
    C.auraBronze,
  );
}

/**
 * Concept B (Genuinely Distinct Composition): Scrapyard Slumber Relic (3/4 Kneeling Profile).
 * Completely separate pixel sculpture: Emet slumped on one knee in Egghead's scrapyard,
 * curved boiler back hunched diagonally, moss vines hanging off his intact horn and shoulder,
 * one giant bell gauntlet planted flat on the ground in the foreground like a rusted anchor.
 */
function buildScrapyardSlumber(pose: Pose, frame: number): RunnerSprite {
  const move = poseStep(pose, 1);
  const p = new Pixels(62, 62);

  // Back leg bent kneeling into scrapyard ground
  outlinedPolygon(
    p,
    [
      [34, 46],
      [48, 48],
      [50, 56],
      [32, 56],
    ],
    C.ironDeep,
    C.ink,
  );
  // Hunched diagonal 3/4 boiler hull
  outlinedPolygon(
    p,
    [
      [17, 23],
      [34, 17],
      [48, 24],
      [50, 41],
      [42, 49],
      [21, 48],
      [15, 36],
    ],
    C.ironMid,
    C.ink,
  );
  // Diagonal boiler band + vertical staves
  line(p, 17, 35, 48, 37, C.ink, 3);
  line(p, 18, 35, 47, 37, C.ironHi, 1);
  for (const sx of [23, 28, 33, 38, 43]) {
    line(p, sx, 37, sx - 1, 47, C.ink, 1);
    line(p, sx + 1, 37, sx, 47, C.ironLit, 1);
  }
  // Heavy moss cloak draped across hunched back & shoulder
  outlinedPolygon(
    p,
    [
      [28, 17],
      [46, 22],
      [44, 30],
      [34, 27],
      [27, 23],
    ],
    C.mossDark,
    C.ink,
  );
  p.r(31, 19, 10, 4, C.mossLit);
  p.r(38, 24, 5, 4, C.mossLit);

  // Bowed helmet facing down-left in 3/4 profile + sweeping horn
  outlinedPolygon(
    p,
    [
      [13, 19],
      [25, 17],
      [26, 30],
      [14, 31],
    ],
    C.ironLit,
    C.ink,
  );
  // Intact horn sweeping up-right from bowed temple
  outlinedPolygon(
    p,
    [
      [22, 18],
      [27, 11],
      [26, 5],
      [23, 6],
      [23, 12],
      [19, 18],
    ],
    C.hornLit,
    C.ink,
  );
  // Dim single visible profile eye + barred jaw
  p.r(14, 22, 9, 3, C.ink);
  p.r(16, 23, 2, 2, C.eyeAmber);
  for (const bx of [15, 18, 21, 24]) {
    line(p, bx, 25, bx, 30, C.ink, 1);
  }

  // Foreground anchored bell gauntlet resting massive & flat on the ground!
  for (let i = 0; i < 4; i++) {
    disc(p, 35 - i * 2, 28 + i * 3, 2.5, C.ink);
    disc(p, 35 - i * 2, 28 + i * 3, 1.6, C.ironLit);
  }
  outlinedPolygon(
    p,
    [
      [22, 39 + move],
      [33, 38 + move],
      [37, 55],
      [17, 55],
    ],
    C.ironLit,
    C.ink,
  );
  span(p, 41 + move, 23, 32, C.ironHi);
  span(p, 53, 19, 35, C.brassMid);
  p.r(20, 54, 14, 4, C.ink);
  p.r(21, 55, 12, 2, C.ironHi);

  contourSilhouette(p, C.ink);
  return finalizeHdSprite(p, {
    tier: "legendary",
    accent: "#7ea365",
    frame,
    hatX: 20,
    hatY: 8,
    bleed: 4,
  });
}

/**
 * Concept C (Genuinely Distinct Action Composition): Joy Boy's Knot Guardian.
 * Wide overhead/chest-high power stance: hinged chest doors flung open with glowing furnace core,
 * both huge bell gauntlets raised symmetrically gripping the taut white braided Haki Knot across
 * his chest while crimson-black Conqueror's sparks crackle upward!
 */
function buildKnotSentinel(pose: Pose, frame: number): RunnerSprite {
  const move = poseStep(pose, 1);
  const cx = 32;
  const ty = 19;
  return buildEmetRig(
    {
      width: 64,
      height: 64,
      cx,
      torsoTop: ty,
      headDx: 0,
      headDy: -1,
      eyeHeat: 2,
      chestOpen: 3,
      mossHeavy: false,
      rearDrum: false,
      stride: move,
      bleed: 5,
      leftArm: {
        side: "left",
        shoulder: [cx - 16, ty + 4],
        elbow: [cx - 24, ty + 10],
        wrist: [cx - 14, ty + 16],
        hand: "pull",
        bellLength: 10,
      },
      rightArm: {
        side: "right",
        shoulder: [cx + 16, ty + 4],
        elbow: [cx + 24, ty + 10],
        wrist: [cx + 14, ty + 16],
        hand: "pull",
        bellLength: 10,
      },
      knot: "two-hand-taut",
    },
    frame,
    C.hakiRed,
  );
}

export const emetConcepts = {
  "awakened-colossus": buildAwakenedColossus,
  "scrapyard-slumber": buildScrapyardSlumber,
  "knot-sentinel": buildKnotSentinel,
} as const;

export type EmetConceptId = keyof typeof emetConcepts;

const hdCache = new Map<string, RunnerSprite>();
export function emetHd(frame = 0, pose: Pose = -1): RunnerSprite {
  const key = `${pose}:${frame}`;
  let sprite = hdCache.get(key);
  if (!sprite) {
    sprite = buildAwakenedColossus(pose, frame);
    hdCache.set(key, sprite);
  }
  return sprite;
}

const runnerCache = new Map<Pose, RunnerSprite>();
export function emetRunner(pose: Pose): RunnerSprite {
  let sprite = runnerCache.get(pose);
  if (!sprite) {
    sprite = downsampleHdToRunner(emetHd(0, pose));
    runnerCache.set(pose, sprite);
  }
  return sprite;
}

export const EMET_FINISHER_POSES = [
  "awakening",
  "chest-unlatch",
  "reach-chest",
  "retrieve-knot",
  "two-hand-grip",
  "pull-taut",
  "knot-unleash",
  "aftermath-stand",
] as const;

export type EmetFinisherPoseId = (typeof EMET_FINISHER_POSES)[number];

const finisherCache = new Map<string, RunnerSprite>();

export function emetFinisherSprite(poseId: EmetFinisherPoseId, frame = 0): RunnerSprite {
  const key = `${poseId}:${frame}`;
  const hit = finisherCache.get(key);
  if (hit) return hit;

  const cx = 34;
  const ty = 20;
  let sprite: RunnerSprite;

  switch (poseId) {
    case "awakening":
      sprite = buildEmetRig(
        {
          width: 68,
          height: 66,
          cx,
          torsoTop: ty,
          eyeHeat: 2,
          chestOpen: 0,
          stride: 2,
          bleed: 5,
          leftArm: { side: "left", shoulder: [cx - 16, ty + 4], elbow: [cx - 23, ty + 13], wrist: [cx - 23, ty + 23], hand: "fist", bellLength: 13 },
          rightArm: { side: "right", shoulder: [cx + 16, ty + 4], elbow: [cx + 23, ty + 14], wrist: [cx + 23, ty + 24], hand: "fist", bellLength: 13 },
        },
        frame,
        C.auraBronze,
      );
      break;
    case "chest-unlatch":
      sprite = buildEmetRig(
        {
          width: 68,
          height: 66,
          cx,
          torsoTop: ty,
          eyeHeat: 2,
          chestOpen: 2,
          bleed: 5,
          knot: "in-chest",
          leftArm: { side: "left", shoulder: [cx - 16, ty + 4], elbow: [cx - 24, ty + 12], wrist: [cx - 23, ty + 21], hand: "open", bellLength: 12 },
          rightArm: { side: "right", shoulder: [cx + 16, ty + 4], elbow: [cx + 24, ty + 12], wrist: [cx + 23, ty + 21], hand: "open", bellLength: 12 },
        },
        frame,
        C.auraBronze,
      );
      break;
    case "reach-chest":
      sprite = buildEmetRig(
        {
          width: 68,
          height: 66,
          cx,
          torsoTop: ty,
          headDy: 1,
          eyeHeat: 2,
          chestOpen: 2,
          bleed: 5,
          knot: "in-chest",
          leftArm: { side: "left", shoulder: [cx - 16, ty + 4], elbow: [cx - 22, ty + 14], wrist: [cx - 9, ty + 16], hand: "reach", bellLength: 10 },
          rightArm: { side: "right", shoulder: [cx + 16, ty + 4], elbow: [cx + 23, ty + 14], wrist: [cx + 23, ty + 23], hand: "open", bellLength: 12 },
        },
        frame,
        C.hakiRed,
      );
      break;
    case "retrieve-knot":
      sprite = buildEmetRig(
        {
          width: 68,
          height: 66,
          cx,
          torsoTop: ty,
          eyeHeat: 2,
          chestOpen: 2,
          bleed: 5,
          knot: "in-right-hand",
          leftArm: { side: "left", shoulder: [cx - 16, ty + 4], elbow: [cx - 24, ty + 12], wrist: [cx - 15, ty + 17], hand: "grip", bellLength: 9 },
          rightArm: { side: "right", shoulder: [cx + 16, ty + 4], elbow: [cx + 23, ty + 13], wrist: [cx + 18, ty + 19], hand: "reach", bellLength: 10 },
        },
        frame,
        C.hakiRed,
      );
      break;
    case "two-hand-grip":
      sprite = buildEmetRig(
        {
          width: 68,
          height: 66,
          cx,
          torsoTop: ty,
          eyeHeat: 2,
          chestOpen: 2,
          bleed: 5,
          knot: "two-hand-held",
          leftArm: { side: "left", shoulder: [cx - 16, ty + 4], elbow: [cx - 24, ty + 12], wrist: [cx - 14, ty + 17], hand: "grip", bellLength: 9 },
          rightArm: { side: "right", shoulder: [cx + 16, ty + 4], elbow: [cx + 24, ty + 12], wrist: [cx + 14, ty + 17], hand: "grip", bellLength: 9 },
        },
        frame,
        C.hakiRed,
      );
      break;
    case "pull-taut":
      sprite = buildEmetRig(
        {
          width: 68,
          height: 66,
          cx,
          torsoTop: ty - 1,
          headDy: -1,
          eyeHeat: 2,
          chestOpen: 3,
          bleed: 5,
          knot: "two-hand-taut",
          leftArm: { side: "left", shoulder: [cx - 16, ty + 4], elbow: [cx - 25, ty + 11], wrist: [cx - 16, ty + 17], hand: "pull", bellLength: 10 },
          rightArm: { side: "right", shoulder: [cx + 16, ty + 4], elbow: [cx + 25, ty + 11], wrist: [cx + 16, ty + 17], hand: "pull", bellLength: 10 },
        },
        frame,
        C.hakiRed,
      );
      break;
    case "knot-unleash":
      sprite = buildEmetRig(
        {
          width: 74,
          height: 68,
          cx: 37,
          torsoTop: ty - 1,
          headDy: -2,
          eyeHeat: 2,
          chestOpen: 3,
          stride: 2,
          bleed: 5,
          knot: "snapped-unleashed",
          leftArm: { side: "left", shoulder: [21, ty + 3], elbow: [11, ty + 9], wrist: [9, ty + 16], hand: "pull", bellLength: 10 },
          rightArm: { side: "right", shoulder: [53, ty + 3], elbow: [63, ty + 9], wrist: [65, ty + 16], hand: "pull", bellLength: 10 },
        },
        frame,
        C.hakiRed,
      );
      break;
    case "aftermath-stand":
    default:
      sprite = buildEmetRig(
        {
          width: 68,
          height: 66,
          cx,
          torsoTop: ty,
          headDy: 1,
          eyeHeat: 1,
          chestOpen: 1,
          bleed: 5,
          knot: "in-right-hand",
          leftArm: { side: "left", shoulder: [cx - 16, ty + 4], elbow: [cx - 22, ty + 14], wrist: [cx - 20, ty + 23], hand: "grip", bellLength: 12 },
          rightArm: { side: "right", shoulder: [cx + 16, ty + 4], elbow: [cx + 22, ty + 14], wrist: [cx + 22, ty + 24], hand: "open", bellLength: 12 },
        },
        frame,
        C.auraBronze,
      );
      break;
  }

  finisherCache.set(key, sprite);
  return sprite;
}

let emetFramesCache: Record<EmetFinisherPoseId, RunnerSprite> | null = null;
let emetAuraCache: Record<EmetFinisherPoseId, RunnerSprite> | null = null;

export function emetFinisherFrames(): Record<EmetFinisherPoseId, RunnerSprite> {
  if (!emetFramesCache) {
    const out = {} as Record<EmetFinisherPoseId, RunnerSprite>;
    const aura = {} as Record<EmetFinisherPoseId, RunnerSprite>;
    for (const pose of EMET_FINISHER_POSES) {
      const full = emetFinisherSprite(pose, 0);
      out[pose] = { ...full, rows: full.layers!.body, layers: undefined };
      aura[pose] = { ...full, rows: full.layers!.aura, layers: undefined };
    }
    emetFramesCache = out;
    emetAuraCache = aura;
  }
  return emetFramesCache;
}

export function emetFinisherAuraFrames(): Record<EmetFinisherPoseId, RunnerSprite> {
  if (!emetAuraCache) emetFinisherFrames();
  return emetAuraCache!;
}

