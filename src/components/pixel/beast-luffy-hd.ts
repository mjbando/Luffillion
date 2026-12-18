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
  quadTube,
  setPx,
  span,
} from "./void-century-kit";

/**
 * Season Two · Level 30 Premium Mythic: Beast Luffy (Storm Warrior, Chapters 1198–1199, Refined v2).
 *
 * V2 Refinements after 64/88/150px visual inspection beside Davy Jones, Afro Luffy, Gear 5, & Joy Boy:
 * 1. Replaced stiff triangular hair spikes with organic S-curved roaring white-flame locks sculpted
 *    with pale storm-lavender inner clusters (`#cfd9f6`) and the central forehead spiral curl.
 * 2. Reshaped the cloud hagoromo so it flows outward from behind the shoulders into swirling wing-like
 *    lower curls instead of round earmuffs, opening clean space around the simian ears.
 * 3. Upgraded to V-tapered muscular ape anatomy (broad shoulders, pectoral/ab fur shading, separated
 *    athletic legs under rolled-cuff shorts, wide bare monkey feet, and larger expressive monkey face
 *    with bigger blazing gold eyes, furrowed white brows, broad snout, under-eye scar, and sharp fangs).
 * 4. Separated the double-barbed Lightning Lance cleanly to upper-left sky and positioned the curling
 *    monkey tail cleanly above the flaming Cloud-Fire Shield on viewer-right so every silhouette cue
 *    reads effortlessly at 64px, 88px, and 150px.
 */
const C = {
  ink: "#0e1017",
  furHi: "#555f78",
  furLit: "#3d4559",
  furMid: "#262b3a",
  furDark: "#171a24",
  skinHi: "#f5c49b",
  skinMid: "#dc9d6e",
  skinShade: "#a66b42",
  scar: "#c98254",
  hairPure: "#ffffff",
  hairIce: "#cfd9f6",
  hairBlue: "#93c5fd",
  shortsHi: "#f8fafc",
  shortsMid: "#dde4ee",
  shortsShade: "#9ba8ba",
  sashHi: "#b46bf9",
  sashMid: "#7e22ce",
  sashDark: "#4c1d95",
  boltCore: "#ffffff",
  boltHi: "#fef08a",
  boltGold: "#facc15",
  boltAmber: "#d97706",
  mouthDark: "#4c131d",
  tongue: "#dc4b5a",
  auraStorm: "#fbbf24",
} as const;

/**
 * Organic roaring S-curved white-flame mane with storm-lavender inner lock shading & forehead spiral curl.
 */
function drawRoaringFlameMane(p: Pixels, cx: number, hy: number, windDx = 0): void {
  // Wide roaring flame crown flaring wider than the ears (`cx - 16 .. cx + 16`) with deep sky V-notches
  // between 5 organic curved flame locks (never a solid chef-toque oval!).
  const flamePoly: Array<[number, number]> = [
    [cx - 10, hy + 4],
    [cx - 16, hy + 1], // lower-left flared lock tip
    [cx - 12, hy - 1], // sky notch
    [cx - 16 + windDx, hy - 7], // mid-left wide flame tip
    [cx - 10 + windDx, hy - 5], // deep sky V-notch
    [cx - 11 + windDx, hy - 13], // upper-left flame tip
    [cx - 5 + windDx, hy - 8], // deep sky V-notch
    [cx - 2 + windDx, hy - 16], // tallest central-left apex flame!
    [cx + 3 + windDx, hy - 9], // deep sky V-notch
    [cx + 9 + windDx, hy - 14], // upper-right flame tip
    [cx + 9 + windDx, hy - 6], // deep sky V-notch
    [cx + 16 + windDx, hy - 7], // mid-right wide flame tip
    [cx + 12, hy - 1], // sky notch
    [cx + 16, hy + 1], // lower-right flared lock tip
    [cx + 10, hy + 4],
  ];
  outlinedPolygon(p, flamePoly, C.hairPure, C.ink);

  // Subtle storm-lavender inner lock shading following the flame flow
  line(p, cx - 12, hy, cx - 13 + windDx, hy - 5, C.hairIce, 1);
  line(p, cx - 6, hy - 1, cx - 8 + windDx, hy - 9, C.hairIce, 1);
  line(p, cx - 1, hy - 2, cx - 1 + windDx, hy - 11, C.hairIce, 1);
  line(p, cx + 5, hy - 1, cx + 7 + windDx, hy - 9, C.hairIce, 1);
  line(p, cx + 11, hy, cx + 13 + windDx, hy - 5, C.hairIce, 1);
  span(p, hy + 1, cx - 9, cx + 9, C.hairIce);

  // Iconic forehead spiral curl resting right above the dark monkey widow's peak!
  p.r(cx - 2, hy - 3, 5, 4, C.hairPure);
  setPx(p, cx - 2, hy - 2, C.ink);
  setPx(p, cx - 1, hy - 3, C.ink);
  setPx(p, cx + 1, hy - 2, C.hairIce);
  setPx(p, cx, hy - 1, C.ink);
}

/**
 * Swirling shoulder-level cloud hagoromo curling outward at waist/elbow height (like `warrior-refined.png`).
 */
function drawFlowingHagoromo(p: Pixels, cx: number, shoulderY: number): void {
  // Left flowing cloud streamer + spiral end curl
  quadTube(p, cx - 9, shoulderY - 2, cx - 15, shoulderY + 3, cx - 16, shoulderY + 11, 2.2, 2.0, C.hairPure, C.ink);
  disc(p, cx - 17, shoulderY + 11, 2.6, C.ink);
  disc(p, cx - 17, shoulderY + 11, 1.8, C.hairPure);
  setPx(p, cx - 17, shoulderY + 11, C.hairIce);

  // Right flowing cloud streamer + spiral end curl
  quadTube(p, cx + 9, shoulderY - 2, cx + 15, shoulderY + 3, cx + 16, shoulderY + 11, 2.2, 2.0, C.hairPure, C.ink);
  disc(p, cx + 17, shoulderY + 11, 2.6, C.ink);
  disc(p, cx + 17, shoulderY + 11, 1.8, C.hairPure);
  setPx(p, cx + 17, shoulderY + 11, C.hairIce);
}

/**
 * Expressive Chapter 1198–1199 Fierce Monkey Head (`20×15` Luffillion proportions).
 */
function drawFierceMonkeyHead(
  p: Pixels,
  cx: number,
  hy: number,
  roaring = false,
  windDx = 0,
): void {
  drawRoaringFlameMane(p, cx, hy, windDx);

  // Prominent round tan monkey ears flanking dark shaggy fur sideburns!
  for (const dir of [-1, 1] as const) {
    outlinedPolygon(
      p,
      [
        [cx + dir * 9, hy + 4],
        [cx + dir * 13, hy + 5],
        [cx + dir * 13, hy + 10],
        [cx + dir * 9, hy + 10],
      ],
      C.skinMid,
      C.ink,
    );
    setPx(p, cx + dir * 11, hy + 7, C.skinShade);
    setPx(p, cx + dir * 11, hy + 6, C.skinHi);
  }

  // Dark charcoal fur cranium, widow's peak, and jagged simian cheek ruffs!
  outlinedPolygon(
    p,
    [
      [cx - 9, hy + 2],
      [cx + 9, hy + 2],
      [cx + 10, hy + 9],
      [cx + 8, hy + 15],
      [cx - 8, hy + 15],
      [cx - 10, hy + 9],
    ],
    C.furMid,
    C.ink,
  );
  // Dark widow's peak V dipping between the eyes
  p.r(cx - 6, hy + 2, 13, 3, C.furDark);
  p.r(cx - 2, hy + 4, 5, 2, C.furDark);
  setPx(p, cx, hy + 6, C.furDark);
  // Shaggy fur cheek tufts
  setPx(p, cx - 10, hy + 11, C.ink);
  setPx(p, cx + 10, hy + 11, C.ink);

  // Tan simian eye-mask & broad muzzle
  p.r(cx - 7, hy + 5, 6, 4, C.skinMid);
  p.r(cx + 2, hy + 5, 6, 4, C.skinMid);
  p.r(cx - 7, hy + 8, 15, 7, C.skinMid);
  span(p, hy + 8, cx - 5, cx + 5, C.skinHi);

  // Thick V-slanted angry white-flame eyebrows!
  line(p, cx - 8, hy + 4, cx - 2, hy + 6, C.hairPure, 2);
  line(p, cx + 8, hy + 4, cx + 2, hy + 6, C.hairPure, 2);
  line(p, cx - 7, hy + 5, cx - 2, hy + 7, C.ink, 1);
  line(p, cx + 7, hy + 5, cx + 2, hy + 7, C.ink, 1);

  // Big intense blazing gold-white eyes!
  p.r(cx - 7, hy + 6, 4, 3, C.ink);
  p.r(cx - 6, hy + 6, 3, 2, C.hairPure);
  setPx(p, cx - 5, hy + 7, C.boltGold);
  setPx(p, cx - 4, hy + 7, C.ink);

  p.r(cx + 4, hy + 6, 4, 3, C.ink);
  p.r(cx + 4, hy + 6, 3, 2, C.hairPure);
  setPx(p, cx + 5, hy + 7, C.boltGold);
  setPx(p, cx + 4, hy + 7, C.ink);

  // Luffy's iconic stitched scar under his left eye (viewer-right)
  line(p, cx + 4, hy + 9, cx + 7, hy + 9, C.scar, 1);
  setPx(p, cx + 6, hy + 9, C.ink);

  // Broad simian ape nose with distinct nostrils
  p.r(cx - 2, hy + 7, 5, 3, C.skinShade);
  span(p, hy + 7, cx - 1, cx + 1, C.skinHi);
  setPx(p, cx - 1, hy + 9, C.ink);
  setPx(p, cx + 1, hy + 9, C.ink);

  // Wide ferocious fanged mouth!
  const mh = roaring ? 5 : 4;
  p.r(cx - 6, hy + 10, 13, mh, C.ink);
  p.r(cx - 5, hy + 11, 11, mh - 2, C.mouthDark);
  if (roaring) {
    span(p, hy + 13, cx - 2, cx + 2, C.tongue);
  }
  // Sharp upper & lower fangs + prominent corner canines!
  span(p, hy + 11, cx - 5, cx + 5, C.hairPure);
  span(p, hy + 10 + mh - 2, cx - 4, cx + 4, C.hairPure);
  // Dark tooth gaps + long canine fangs
  for (const gx of [cx - 3, cx, cx + 3]) {
    setPx(p, gx, hy + 11, C.mouthDark);
  }
  setPx(p, cx - 5, hy + 12, C.hairPure);
  setPx(p, cx + 5, hy + 12, C.hairPure);
}

/**
 * Double-barbed Chapter 1199 Lightning Lance (matching `c.png` reference!).
 */
function drawDoubleLightningLance(
  p: Pixels,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colossal = false,
): void {
  const mx = Math.round((x0 + x1) / 2);
  const my = Math.round((y0 + y1) / 2);
  const thick = colossal ? 4 : 2;

  // Zigzagging lightning shaft
  const j1x = mx - 1;
  const j1y = my + 2;
  const j2x = mx + 2;
  const j2y = my - 2;

  line(p, x0, y0, j1x, j1y, C.ink, thick + 2);
  line(p, j1x, j1y, j2x, j2y, C.ink, thick + 2);
  line(p, j2x, j2y, x1, y1, C.ink, thick + 2);

  line(p, x0, y0, j1x, j1y, C.boltGold, thick);
  line(p, j1x, j1y, j2x, j2y, C.boltGold, thick);
  line(p, j2x, j2y, x1, y1, C.boltGold, thick);

  line(p, x0, y0, j1x, j1y, C.boltCore, 1);
  line(p, j2x, j2y, x1, y1, C.boltCore, 1);

  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const b = colossal ? 7.5 : 4.5;

  // Upper/front barbed thunder-spearhead at (x1, y1)
  outlinedPolygon(
    p,
    [
      [x1 + ux * 3, y1 + uy * 3],
      [x1 - ux * b + px * (b * 0.65), y1 - uy * b + py * (b * 0.65)],
      [x1 - ux * (b * 0.35), y1 - uy * (b * 0.35)],
      [x1 - ux * b - px * (b * 0.65), y1 - uy * b - py * (b * 0.65)],
    ],
    C.boltHi,
    C.ink,
  );
  // Lower/rear barbed thunder-tip at (x0, y0) (signature double-ended bolt from `c.png`!)
  const b0 = b * 0.75;
  outlinedPolygon(
    p,
    [
      [x0 - ux * 2.5, y0 - uy * 2.5],
      [x0 + ux * b0 + px * (b0 * 0.6), y0 + uy * b0 + py * (b0 * 0.6)],
      [x0 + ux * (b0 * 0.3), y0 + uy * (b0 * 0.3)],
      [x0 + ux * b0 - px * (b0 * 0.6), y0 + uy * b0 - py * (b0 * 0.6)],
    ],
    C.boltGold,
    C.ink,
  );

  if (colossal) {
    // Crackling secondary thunder forks on the colossal final weapon!
    line(p, mx, my, mx - 9, my - 7, C.boltHi, 1);
    line(p, mx, my, mx + 10, my - 6, C.boltHi, 1);
    line(p, mx + 6, my, mx + 12, my + 5, C.boltCore, 1);
  }
}

function drawCloudFireShield(p: Pixels, cx: number, cy: number): void {
  // Flaming ice-blue & pure-white Cloud-Fire Shield (`c.png` / Chapter 1199)!
  for (const [fx, fy] of [
    [cx - 4, cy - 9],
    [cx, cy - 11],
    [cx + 4, cy - 9],
    [cx + 6, cy - 4],
    [cx - 6, cy - 4],
  ] as const) {
    outlinedPolygon(p, [[cx - 2, cy - 1], [fx, fy], [cx + 2, cy - 1]], C.hairBlue, C.ink);
    line(p, cx, cy - 2, fx, fy + 2, C.hairIce, 1);
  }
  disc(p, cx, cy, 5.2, C.ink);
  disc(p, cx, cy, 4.2, C.hairIce);
  disc(p, cx, cy, 3.0, C.hairPure);
}

function drawMuscularTorsoAndLegs(
  p: Pixels,
  cx: number,
  torsoY: number,
  move: number,
): void {
  // Separated dark-fur monkey shins + wide bare tan monkey feet with toes!
  for (const [lx, isLeft] of [
    [cx - 9 + move, true],
    [cx + 5 - move, false],
  ] as const) {
    p.r(lx - 1, torsoY + 20, 6, 9, C.ink);
    p.r(lx, torsoY + 20, 4, 8, C.furMid);
    p.r(isLeft ? lx : lx + 3, torsoY + 21, 1, 6, C.furHi);

    const fx0 = isLeft ? lx - 4 : lx - 1;
    outlinedPolygon(
      p,
      [
        [fx0, torsoY + 27],
        [fx0 + 9, torsoY + 27],
        [fx0 + 10, torsoY + 30],
        [fx0 - 1, torsoY + 30],
      ],
      C.skinMid,
      C.ink,
    );
    span(p, torsoY + 28, fx0 + 1, fx0 + 7, C.skinHi);
    setPx(p, isLeft ? fx0 + 1 : fx0 + 7, torsoY + 29, C.ink);
    setPx(p, isLeft ? fx0 + 3 : fx0 + 5, torsoY + 29, C.ink);
  }

  // Rolled-cuff white pirate shorts with clear dark center leg gap!
  outlinedPolygon(
    p,
    [
      [cx - 9, torsoY + 13],
      [cx + 9, torsoY + 13],
      [cx + 12 - move, torsoY + 21],
      [cx + 4 - move, torsoY + 21],
      [cx, torsoY + 17],
      [cx - 4 + move, torsoY + 21],
      [cx - 12 + move, torsoY + 21],
    ],
    C.shortsMid,
    C.ink,
  );
  // Rolled bottom cuffs
  p.r(cx - 12 + move, torsoY + 19, 9, 3, C.ink);
  p.r(cx - 11 + move, torsoY + 20, 7, 2, C.shortsHi);
  p.r(cx + 4 - move, torsoY + 19, 9, 3, C.ink);
  p.r(cx + 5 - move, torsoY + 20, 7, 2, C.shortsHi);

  // V-tapered broad simian torso (wide shoulders `cx ± 12`, tapered waist `cx ± 8`)
  outlinedPolygon(
    p,
    [
      [cx - 12, torsoY],
      [cx + 12, torsoY],
      [cx + 9, torsoY + 13],
      [cx - 9, torsoY + 13],
    ],
    C.furMid,
    C.ink,
  );
  // Sculpted pectoral & abdominal fur highlights!
  p.r(cx - 9, torsoY + 2, 6, 4, C.furLit);
  p.r(cx + 4, torsoY + 2, 6, 4, C.furLit);
  span(p, torsoY + 2, cx - 8, cx - 5, C.furHi);
  span(p, torsoY + 2, cx + 5, cx + 8, C.furHi);

  // Bold tan X-chest scar across dark fur!
  line(p, cx - 5, torsoY + 3, cx + 5, torsoY + 10, C.scar, 2);
  line(p, cx + 5, torsoY + 3, cx - 5, torsoY + 10, C.scar, 2);
  line(p, cx - 4, torsoY + 3, cx + 4, torsoY + 10, C.skinHi, 1);
  line(p, cx + 4, torsoY + 3, cx - 4, torsoY + 10, C.skinHi, 1);

  // Purple waist sash + fluttering side tails
  outlinedPolygon(
    p,
    [
      [cx - 9, torsoY + 11],
      [cx + 9, torsoY + 11],
      [cx + 9, torsoY + 14],
      [cx - 9, torsoY + 14],
    ],
    C.sashMid,
    C.ink,
  );
  span(p, torsoY + 12, cx - 7, cx + 7, C.sashHi);
  outlinedPolygon(
    p,
    [
      [cx + 3, torsoY + 12],
      [cx + 7, torsoY + 12],
      [cx + 8, torsoY + 20],
      [cx + 4, torsoY + 20],
    ],
    C.sashHi,
    C.ink,
  );
}

/**
 * Concept A (Selected & Substantially Refined v2): Storm Warrior (Chapters 1198–1199).
 */
function buildStormWarriorRefined(pose: Pose, frame: number): RunnerSprite {
  const move = poseStep(pose, 2);
  const p = new Pixels(66, 68);
  const cx = 33;
  const hy = 18;
  const torsoY = 32;

  // 1. Long curling monkey tail arching HIGH & CLEAR above the right hip (y = 17..32, x = 47..60)!
  quadTube(p, cx + 8, torsoY + 11, cx + 24, torsoY + 2, cx + 23, torsoY - 10, 2.0, 1.5, C.furLit, C.ink);
  quadTube(p, cx + 23, torsoY - 10, cx + 21, torsoY - 16, cx + 16, torsoY - 13, 1.5, 1.2, C.furHi, C.ink);

  // 2. Swirling shoulder-to-waist cloud hagoromo
  drawFlowingHagoromo(p, cx, torsoY + 1);

  // 3. V-tapered muscular torso, X-scar, purple sash, rolled shorts, separated shins & bare feet
  drawMuscularTorsoAndLegs(p, cx, torsoY, move);

  // 4. Viewer-right arm bearing the flaming Cloud-Fire Shield low-forward at (cx + 21, 45)
  quadTube(p, cx + 11, torsoY + 2, cx + 17, torsoY + 7, cx + 20, torsoY + 12, 3.0, 2.5, C.furMid, C.ink);
  drawCloudFireShield(p, cx + 21, torsoY + 13);

  // 5. Expressive fierce Chapter 1198–1199 Monkey Head!
  drawFierceMonkeyHead(p, cx + 2, hy, true, 0);

  // 6. Raised viewer-left arm + Double-Barbed Lightning Lance drawn AFTER hair so both barbed
  // thunder tips gleam intact in the foreground!
  quadTube(p, cx - 9, torsoY + 2, cx - 19, torsoY - 5, 11, 14, 3.0, 2.5, C.furMid, C.ink);
  ellipse(p, 8, 17, 7, 3, C.hairPure);
  drawDoubleLightningLance(p, 3, 27, 20, 3, false);
  disc(p, 11, 14, 3.5, C.ink);
  disc(p, 11, 14, 2.5, C.skinMid);
  for (const fx of [9, 11, 13]) {
    setPx(p, fx, 13, C.skinHi);
    setPx(p, fx, 15, C.ink);
  }

  contourSilhouette(p, C.ink);
  return finalizeHdSprite(p, {
    tier: "mythic",
    accent: C.auraStorm,
    frame,
    hatX: cx,
    hatY: hy - 11,
    bleed: 5,
  });
}

/**
 * Concept B (Genuinely Distinct Unarmed Simian Brawler): Primal Vanguard (`warrior-refined` + `a.png`).
 * Wide gorilla-shouldered brawler with extra-long knuckle-dragging simian arms, clawed hands,
 * wrist flame-clouds, and closed-tooth feral grin.
 */
function buildPrimalVanguard(pose: Pose, frame: number): RunnerSprite {
  const move = poseStep(pose, 2);
  const p = new Pixels(64, 66);
  const cx = 30;
  const hy = 18;
  const torsoY = 32;

  quadTube(p, cx + 8, torsoY + 12, cx + 25, torsoY + 10, cx + 24, torsoY - 6, 2.0, 1.5, C.furLit, C.ink);
  quadTube(p, cx + 24, torsoY - 6, cx + 20, torsoY - 12, cx + 16, torsoY - 8, 1.5, 1.2, C.furHi, C.ink);

  drawFlowingHagoromo(p, cx, torsoY + 1);
  drawMuscularTorsoAndLegs(p, cx, torsoY, move);

  // Extra-long knuckle-hanging simian arms with wrist clouds & splayed clawed fingers (`a.png`)!
  quadTube(p, cx - 12, torsoY + 2, cx - 19, torsoY + 11, cx - 19, torsoY + 21 - move, 3.2, 2.6, C.furMid, C.ink);
  quadTube(p, cx + 12, torsoY + 2, cx + 19, torsoY + 11, cx + 19, torsoY + 21 + move, 3.2, 2.6, C.furMid, C.ink);
  ellipse(p, cx - 23, torsoY + 16 - move, 8, 4, C.hairPure);
  ellipse(p, cx + 15, torsoY + 16 + move, 8, 4, C.hairPure);

  for (const [hx, hyHand] of [
    [cx - 19, torsoY + 23 - move],
    [cx + 19, torsoY + 23 + move],
  ] as const) {
    disc(p, hx, hyHand, 3.6, C.ink);
    disc(p, hx, hyHand, 2.6, C.skinMid);
    for (const dx of [-3, 0, 3]) {
      line(p, hx + dx * 0.4, hyHand + 1, hx + dx, hyHand + 5, C.ink, 2);
      setPx(p, hx + dx, hyHand + 4, C.skinHi);
    }
  }

  drawFierceMonkeyHead(p, cx, hy, false, 0);
  contourSilhouette(p, C.ink);
  return finalizeHdSprite(p, {
    tier: "mythic",
    accent: "#c084fc",
    frame,
    hatX: cx,
    hatY: hy - 11,
    bleed: 5,
  });
}

/**
 * Concept C (Genuinely Distinct Low Predatory Crouch): Thunder Predator (`b.png`).
 * Low four-limbed simian crouch with scorpion-arched tail overhead and giant foreshortened claw reach!
 */
function buildThunderPredator(pose: Pose, frame: number): RunnerSprite {
  const move = poseStep(pose, 1);
  const p = new Pixels(66, 66);
  const cx = 35;
  const hy = 23;

  // Giant overarching monkey tail curving high over the entire flame mane (`b.png`)!
  quadTube(p, cx + 10, 44, cx + 25, 22, cx + 3, 5, 2.0, 1.6, C.furLit, C.ink);
  quadTube(p, cx + 3, 5, cx - 16, 4, cx - 24, 17, 1.6, 1.3, C.furHi, C.ink);

  // Wide crouched legs + rolled shorts
  outlinedPolygon(p, [[cx - 14, 47], [cx + 12, 47], [cx + 14, 55], [cx - 16, 55]], C.shortsMid, C.ink);
  p.r(cx - 17, 54, 7, 7, C.ink);
  p.r(cx - 16, 54, 5, 6, C.furMid);
  p.r(cx - 20, 59, 9, 3, C.skinMid);

  // Hunched predatory torso + X scar + purple sash
  outlinedPolygon(p, [[cx - 11, 35], [cx + 11, 35], [cx + 9, 47], [cx - 9, 47]], C.furMid, C.ink);
  line(p, cx - 4, 38, cx + 4, 44, C.scar, 2);
  line(p, cx + 4, 38, cx - 4, 44, C.scar, 2);
  p.r(cx - 9, 45, 18, 3, C.sashHi);

  // Back knuckles-planted simian arm
  quadTube(p, cx + 10, 37, cx + 18, 46, cx + 18, 57, 3.0, 2.6, C.furMid, C.ink);
  ellipse(p, cx + 14, 50, 8, 4, C.hairPure);
  p.r(cx + 14, 57, 9, 4, C.skinMid);

  // Giant foreshortened foreground grasping hand lunging toward viewer-left!
  quadTube(p, cx - 10, 37, cx - 16, 38, cx - 21, 39 + move, 3.2, 3.8, C.furMid, C.ink);
  disc(p, cx - 23, 40 + move, 6, C.ink);
  disc(p, cx - 23, 40 + move, 5, C.skinMid);
  for (const [fx, fy] of [
    [cx - 29, 35 + move],
    [cx - 27, 32 + move],
    [cx - 22, 32 + move],
    [cx - 18, 35 + move],
    [cx - 17, 43 + move],
  ] as const) {
    disc(p, fx, fy, 2.2, C.ink);
    disc(p, fx, fy, 1.4, C.skinHi);
  }

  drawFierceMonkeyHead(p, cx, hy, true, 0);
  contourSilhouette(p, C.ink);
  return finalizeHdSprite(p, {
    tier: "mythic",
    accent: "#38bdf8",
    frame,
    hatX: cx,
    hatY: hy - 11,
    bleed: 5,
  });
}

export const beastLuffyConcepts = {
  "storm-warrior": buildStormWarriorRefined,
  "primal-vanguard": buildPrimalVanguard,
  "thunder-predator": buildThunderPredator,
} as const;

export type BeastLuffyConceptId = keyof typeof beastLuffyConcepts;

const hdCache = new Map<string, RunnerSprite>();
export function beastLuffyHd(frame = 0, pose: Pose = -1): RunnerSprite {
  const key = `${pose}:${frame}`;
  let sprite = hdCache.get(key);
  if (!sprite) {
    sprite = buildStormWarriorRefined(pose, frame);
    hdCache.set(key, sprite);
  }
  return sprite;
}

const runnerCache = new Map<Pose, RunnerSprite>();
export function beastLuffyRunner(pose: Pose): RunnerSprite {
  let sprite = runnerCache.get(pose);
  if (!sprite) {
    sprite = downsampleHdToRunner(beastLuffyHd(0, pose));
    runnerCache.set(pose, sprite);
  }
  return sprite;
}

export const BEAST_FINISHER_POSES = [
  "storm-crouch",
  "sky-launch",
  "bolt-catch",
  "bolt-windup",
  "bolt-release",
  "titan-spear-hoist",
  "titan-spear-hurl",
  "hero-landing",
] as const;

export type BeastFinisherPoseId = (typeof BEAST_FINISHER_POSES)[number];

const finisherCache = new Map<string, RunnerSprite>();

export function beastLuffyFinisherSprite(poseId: BeastFinisherPoseId, frame = 0): RunnerSprite {
  const key = `${poseId}:${frame}`;
  const hit = finisherCache.get(key);
  if (hit) return hit;

  const p = new Pixels(70, 70);
  const cx = 34;

  switch (poseId) {
    case "storm-crouch": {
      quadTube(p, cx + 8, 48, cx + 24, 32, cx + 15, 14, 2.0, 1.5, C.furLit, C.ink);
      drawMuscularTorsoAndLegs(p, cx, 35, 0);
      quadTube(p, cx - 11, 37, cx - 19, 47, cx - 18, 59, 3.0, 2.6, C.furMid, C.ink);
      quadTube(p, cx + 11, 37, cx + 19, 47, cx + 18, 59, 3.0, 2.6, C.furMid, C.ink);
      p.r(cx - 22, 58, 8, 3, C.skinMid);
      p.r(cx + 15, 58, 8, 3, C.skinMid);
      drawFierceMonkeyHead(p, cx, 23, true, -2);
      break;
    }
    case "sky-launch": {
      quadTube(p, cx - 6, 49, cx - 18, 57, cx - 22, 65, 2.0, 1.4, C.furLit, C.ink);
      drawMuscularTorsoAndLegs(p, cx, 30, 3);
      quadTube(p, cx + 10, 31, cx + 17, 19, cx + 16, 8, 3.0, 2.5, C.furMid, C.ink);
      disc(p, cx + 16, 7, 3.2, C.skinMid);
      for (const dx of [-3, 0, 3]) line(p, cx + 16, 6, cx + 16 + dx, 2, C.skinHi, 1);
      quadTube(p, cx - 10, 32, cx - 17, 38, cx - 19, 44, 2.8, 2.4, C.furMid, C.ink);
      drawFierceMonkeyHead(p, cx, 17, true, -1);
      break;
    }
    case "bolt-catch": {
      quadTube(p, cx - 8, 46, cx - 22, 48, cx - 24, 36, 2.0, 1.4, C.furLit, C.ink);
      drawMuscularTorsoAndLegs(p, cx, 30, 2);
      quadTube(p, cx + 10, 31, cx + 20, 20, cx + 20, 10, 3.0, 2.5, C.furMid, C.ink);
      drawDoubleLightningLance(p, cx + 15, 25, cx + 25, 2, false);
      disc(p, cx + 20, 11, 3.5, C.ink);
      disc(p, cx + 20, 11, 2.5, C.skinHi);
      quadTube(p, cx - 10, 32, cx - 17, 37, cx - 20, 41, 2.8, 2.4, C.furMid, C.ink);
      drawCloudFireShield(p, cx - 21, 42);
      drawFierceMonkeyHead(p, cx, 17, true, -1);
      break;
    }
    case "bolt-windup": {
      quadTube(p, cx - 10, 44, cx - 24, 42, cx - 25, 28, 2.0, 1.4, C.furLit, C.ink);
      drawMuscularTorsoAndLegs(p, cx, 30, -2);
      quadTube(p, cx - 11, 31, cx - 22, 22, cx - 20, 11, 3.0, 2.5, C.furMid, C.ink);
      drawDoubleLightningLance(p, 2, 16, 26, 7, false);
      disc(p, 14, 11, 3.5, C.ink);
      disc(p, 14, 11, 2.5, C.skinHi);
      quadTube(p, cx + 10, 32, cx + 20, 31, cx + 27, 29, 2.8, 2.4, C.furMid, C.ink);
      disc(p, cx + 28, 29, 3, C.skinMid);
      drawFierceMonkeyHead(p, cx, 17, true, -2);
      break;
    }
    case "bolt-release": {
      quadTube(p, cx - 10, 44, cx - 24, 47, cx - 28, 35, 2.0, 1.4, C.furLit, C.ink);
      drawMuscularTorsoAndLegs(p, cx + 1, 30, 3);
      quadTube(p, cx + 11, 31, cx + 22, 27, cx + 29, 25, 3.0, 2.5, C.furMid, C.ink);
      disc(p, cx + 30, 25, 3.2, C.skinHi);
      for (const dy of [-3, 0, 3]) line(p, cx + 30, 25, cx + 34, 25 + dy, C.boltHi, 1);
      quadTube(p, cx - 9, 32, cx - 17, 38, cx - 21, 43, 2.8, 2.4, C.furMid, C.ink);
      drawFierceMonkeyHead(p, cx + 2, 17, true, 2);
      break;
    }
    case "titan-spear-hoist": {
      quadTube(p, cx + 8, 48, cx + 24, 45, cx + 25, 32, 2.0, 1.4, C.furLit, C.ink);
      drawMuscularTorsoAndLegs(p, cx, 33, 0);
      quadTube(p, cx - 11, 34, cx - 19, 22, cx - 13, 10, 3.0, 2.5, C.furMid, C.ink);
      quadTube(p, cx + 11, 34, cx + 19, 22, cx + 13, 10, 3.0, 2.5, C.furMid, C.ink);
      drawFierceMonkeyHead(p, cx, 20, true, 0);
      drawDoubleLightningLance(p, 4, 13, 65, 5, true);
      disc(p, cx - 13, 10, 3.2, C.skinHi);
      disc(p, cx + 13, 8, 3.2, C.skinHi);
      break;
    }
    case "titan-spear-hurl": {
      quadTube(p, cx - 10, 44, cx - 25, 39, cx - 27, 25, 2.0, 1.4, C.furLit, C.ink);
      drawMuscularTorsoAndLegs(p, cx + 1, 31, 3);
      quadTube(p, cx + 11, 32, cx + 22, 32, cx + 29, 35, 3.0, 2.6, C.furMid, C.ink);
      disc(p, cx + 30, 35, 3.5, C.boltHi);
      quadTube(p, cx - 9, 33, cx - 18, 27, cx - 23, 21, 2.8, 2.4, C.furMid, C.ink);
      drawFierceMonkeyHead(p, cx + 3, 18, true, 3);
      break;
    }
    case "hero-landing":
    default: {
      quadTube(p, cx + 9, 49, cx + 24, 42, cx + 22, 28, 2.0, 1.5, C.furLit, C.ink);
      drawMuscularTorsoAndLegs(p, cx, 35, 0);
      quadTube(p, cx - 11, 37, cx - 15, 48, cx - 9, 59, 3.0, 2.6, C.furMid, C.ink);
      disc(p, cx - 9, 60, 3.5, C.skinHi);
      line(p, cx - 9, 60, cx - 19, 55, C.boltHi, 1);
      line(p, cx - 9, 60, cx + 2, 56, C.boltHi, 1);
      quadTube(p, cx + 11, 37, cx + 19, 42, cx + 22, 47, 2.8, 2.4, C.furMid, C.ink);
      drawFierceMonkeyHead(p, cx, 23, false, 0);
      break;
    }
  }

  contourSilhouette(p, C.ink);
  const sprite = finalizeHdSprite(p, {
    tier: "mythic",
    accent: C.auraStorm,
    frame,
    hatX: cx,
    hatY: 9,
    bleed: 5,
  });
  finisherCache.set(key, sprite);
  return sprite;
}

let beastFramesCache: Record<BeastFinisherPoseId, RunnerSprite> | null = null;
let beastAuraCache: Record<BeastFinisherPoseId, RunnerSprite> | null = null;

export function beastLuffyFinisherFrames(): Record<BeastFinisherPoseId, RunnerSprite> {
  if (!beastFramesCache) {
    const out = {} as Record<BeastFinisherPoseId, RunnerSprite>;
    const aura = {} as Record<BeastFinisherPoseId, RunnerSprite>;
    for (const pose of BEAST_FINISHER_POSES) {
      const full = beastLuffyFinisherSprite(pose, 0);
      out[pose] = { ...full, rows: full.layers!.body, layers: undefined };
      aura[pose] = { ...full, rows: full.layers!.aura, layers: undefined };
    }
    beastFramesCache = out;
    beastAuraCache = aura;
  }
  return beastFramesCache;
}

export function beastLuffyFinisherAuraFrames(): Record<BeastFinisherPoseId, RunnerSprite> {
  if (!beastAuraCache) beastLuffyFinisherFrames();
  return beastAuraCache!;
}

