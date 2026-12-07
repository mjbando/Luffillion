import { Pixels, type Pose, type RunnerSprite } from "./kit";
import { shapeAura } from "./mythic-hd";
import type { ColosseumBossPose } from "./colosseum-diamond-bosses-hd";

// Exact original Dressrosa Gladiator Lucy portrait & runner restored verbatim,
// with his finisher rig sharing the EXACT same `drawLucyCore` body at (16, 14)
// so Lucy never shifts or changes appearance and transforms ONLY his ONE right arm!
const C = {
  ink: "#211929", dark: "#171925", black: "#27222b", gold: "#d79c29", goldHi: "#ffe083", goldShade: "#92551d",
  red: "#ae1535", redHi: "#df3652", redDark: "#621024", skin: "#e9ab80", skinHi: "#ffd0a0", skinShade: "#bd7655",
  white: "#fff7e8", whiteShade: "#c9ced1", blue: "#2951a8", blueHi: "#4776d3", blueDark: "#1d316c",
  sash: "#f2c42c", sashHi: "#ffe97c", sashDark: "#b98216", pineapple: "#e99730", leaf: "#c3aa40", straw: "#dbb362", sole: "#80563d",
  // Busoshoku Koka + Thor Thunder palette for his single giant Gear-3 right arm
  hakiCore: "#090611", hakiMid: "#1e122b", hakiRim: "#e11d48",
  boltCore: "#ffffff", boltCyan: "#38bdf8",
} as const;

type Point = readonly [number, number];

function ellipse(p: Pixels, x: number, y: number, w: number, h: number, color: string) {
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++)
    if (((xx + 0.5 - w / 2) / (w / 2)) ** 2 + ((yy + 0.5 - h / 2) / (h / 2)) ** 2 <= 1) p.r(x + xx, y + yy, 1, 1, color);
}

function line(p: Pixels, x: number, y: number, x2: number, y2: number, color: string) {
  const dx = Math.abs(x2 - x), dy = -Math.abs(y2 - y), sx = x < x2 ? 1 : -1, sy = y < y2 ? 1 : -1;
  let err = dx + dy;
  while (true) {
    p.r(x, y, 1, 1, color);
    if (x === x2 && y === y2) break;
    const e = 2 * err;
    if (e >= dy) { err += dy; x += sx; }
    if (e <= dx) { err += dx; y += sy; }
  }
}

function polygon(p: Pixels, points: readonly Point[], color: string) {
  const minY = Math.min(...points.map((pt) => pt[1])), maxY = Math.max(...points.map((pt) => pt[1]));
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i], [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      p.r(Math.ceil(xs[i]), y, Math.floor(xs[i + 1]) - Math.ceil(xs[i]) + 1, 1, color);
    }
  }
}

function pineapple(p: Pixels, x: number, y: number) {
  p.r(x + 1, y, 2, 1, C.leaf)
    .r(x, y + 1, 4, 4, C.goldShade)
    .r(x + 1, y + 1, 2, 3, C.pineapple)
    .r(x + 1, y + 2, 1, 1, C.goldHi)
    .r(x + 2, y + 3, 1, 1, C.redDark);
}

/**
 * Exact original Gladiator Lucy sprite at offset `(ox, oy)`.
 * When `customRightArm` is true, Lucy's left arm & entire body/helmet/face/beard
 * stay 100% identical while his right arm is drawn by the Gear-3 finisher pose!
 */
function drawLucyCore(p: Pixels, ox: number, oy: number, step: number, customRightArm: boolean) {
  const s = (pts: readonly Point[]): Point[] => pts.map(([x, y]) => [x + ox, y + oy] as const);

  // Cape behind the figure, with a flowing hem and shaded fabric folds.
  polygon(p, s([[24, 28], [46, 28], [53, 37], [57, 59], [63, 70], [48, 69], [36, 66], [20, 70], [7, 68], [15, 60], [18, 38]]), C.ink);
  polygon(p, s([[24, 29], [46, 29], [51, 38], [55, 59], [61, 68], [48, 67], [36, 64], [20, 68], [10, 67], [17, 59], [20, 38]]), C.redDark);
  polygon(p, s([[24, 30], [45, 30], [50, 38], [53, 57], [58, 66], [47, 65], [37, 62], [22, 66], [13, 65], [19, 57], [21, 37]]), C.red);
  line(p, 20 + ox, 44 + oy, 16 + ox, 63 + oy, C.redHi);
  line(p, 25 + ox, 48 + oy, 22 + ox, 65 + oy, C.redDark);
  line(p, 49 + ox, 44 + oy, 55 + ox, 64 + oy, C.redDark);
  line(p, 42 + ox, 53 + oy, 47 + ox, 65 + oy, C.redHi);

  // Straw hat slung on his back, peeking over the shoulder.
  ellipse(p, 43 + ox, 15 + oy, 17, 21, C.ink);
  ellipse(p, 44 + ox, 16 + oy, 15, 19, C.goldShade);
  ellipse(p, 45 + ox, 17 + oy, 13, 16, C.straw);
  p.r(50 + ox, 18 + oy, 1, 10, C.goldShade)
    .r(54 + ox, 21 + oy, 1, 9, C.goldShade)
    .r(45 + ox, 29 + oy, 13, 2, C.redDark)
    .r(46 + ox, 29 + oy, 11, 1, C.redHi);

  // Slim legs and sandals, animated with two opposing strides.
  for (const x of [25 + step + ox, 38 - step + ox]) {
    p.r(x, 62 + oy, 7, 12, C.ink).r(x + 1, 62 + oy, 5, 10, C.skin).r(x + 1, 63 + oy, 2, 8, C.skinHi)
      .r(x - 1, 71 + oy, 10, 5, C.ink).r(x, 71 + oy, 8, 4, C.skinHi).r(x, 74 + oy, 8, 1, C.sole)
      .r(x + 1, 71 + oy, 6, 1, C.ink).r(x + 3, 71 + oy, 1, 3, C.ink);
  }

  // Blue shorts and soft white cuffs.
  polygon(p, s([[24, 50], [46, 50], [48, 63], [39, 65], [35, 59], [31, 65], [22, 63]]), C.ink);
  polygon(p, s([[25, 51], [45, 51], [47, 62], [40, 63], [35, 57], [30, 63], [23, 62]]), C.blue);
  line(p, 26 + ox, 53 + oy, 24 + ox, 60 + oy, C.blueHi);
  line(p, 43 + ox, 53 + oy, 46 + ox, 60 + oy, C.blueDark);
  for (const x of [23 + ox, 39 + ox]) {
    p.r(x, 61 + oy, 8, 3, C.whiteShade).r(x + 1, 61 + oy, 6, 2, C.white).r(x + 2, 63 + oy, 4, 1, C.skinShade);
  }

  // Left bare arm ALWAYS present; default right bare arm drawn when not in Gear-3 pose.
  polygon(p, s([[21, 34], [27, 35], [25, 48], [23, 55], [18, 54], [19, 45]]), C.ink);
  polygon(p, s([[22, 35], [25, 36], [24, 47], [22, 53], [19, 53], [20, 45]]), C.skin);
  if (!customRightArm) {
    polygon(p, s([[49, 34], [43, 35], [45, 48], [47, 55], [52, 54], [51, 45]]), C.ink);
    polygon(p, s([[48, 35], [45, 36], [46, 47], [48, 53], [51, 53], [50, 45]]), C.skin);
  }

  // The dark open shirt, tan chest scar, floral pineapple pattern.
  polygon(p, s([[23, 32], [47, 32], [49, 39], [46, 53], [24, 53], [21, 39]]), C.ink);
  polygon(p, s([[24, 33], [46, 33], [47, 40], [44, 52], [26, 52], [23, 40]]), C.dark);
  polygon(p, s([[30, 34], [40, 34], [39, 49], [31, 49]]), C.skin);
  p.r(31 + ox, 35 + oy, 2, 11, C.skinHi).r(38 + ox, 35 + oy, 1, 11, C.skinShade);
  line(p, 32 + ox, 39 + oy, 38 + ox, 45 + oy, C.skinShade);
  line(p, 38 + ox, 39 + oy, 32 + ox, 45 + oy, C.skinShade);
  pineapple(p, 23 + ox, 37 + oy);
  pineapple(p, 25 + ox, 43 + oy);
  pineapple(p, 43 + ox, 37 + oy);
  pineapple(p, 41 + ox, 43 + oy);

  // Bright yellow tied sash and hanging cloth end.
  p.r(26 + ox, 49 + oy, 18, 5, C.sashDark).r(27 + ox, 49 + oy, 16, 4, C.sash).r(28 + ox, 49 + oy, 14, 1, C.sashHi)
    .r(40 + ox, 51 + oy, 5, 12, C.ink).r(41 + ox, 51 + oy, 4, 11, C.sash).r(42 + ox, 52 + oy, 1, 9, C.sashHi).r(41 + ox, 61 + oy, 4, 1, C.sashDark);

  // Scarlet collar wraps around the helmet, like Lucy's cape.
  polygon(p, s([[21, 29], [28, 27], [35, 33], [42, 27], [49, 29], [48, 36], [42, 39], [35, 35], [28, 39], [22, 35]]), C.redDark);
  polygon(p, s([[22, 29], [28, 28], [35, 34], [42, 28], [48, 29], [47, 33], [42, 36], [35, 33], [28, 36], [23, 33]]), C.red);
  line(p, 23 + ox, 29 + oy, 28 + ox, 33 + oy, C.redHi);
  line(p, 42 + ox, 32 + oy, 47 + ox, 29 + oy, C.redHi);

  // Black-and-gold gladiator helmet. Both horns angle upward and outward.
  polygon(p, s([[25, 18], [11, 8], [18, 23], [25, 27]]), C.ink);
  polygon(p, s([[24, 18], [13, 10], [19, 21], [24, 24]]), C.gold);
  polygon(p, s([[23, 19], [16, 13], [20, 21], [23, 22]]), C.black);
  line(p, 13 + ox, 10 + oy, 21 + ox, 17 + oy, C.goldHi);
  polygon(p, s([[45, 18], [59, 8], [52, 23], [45, 27]]), C.ink);
  polygon(p, s([[46, 18], [57, 10], [51, 21], [46, 24]]), C.gold);
  polygon(p, s([[47, 19], [54, 13], [50, 21], [47, 22]]), C.black);
  line(p, 57 + ox, 10 + oy, 49 + ox, 17 + oy, C.goldHi);
  ellipse(p, 22 + ox, 11 + oy, 26, 25, C.ink);
  ellipse(p, 23 + ox, 12 + oy, 24, 23, C.goldShade);
  ellipse(p, 24 + ox, 12 + oy, 22, 22, C.gold);
  ellipse(p, 26 + ox, 13 + oy, 18, 19, C.black);
  p.r(27 + ox, 14 + oy, 3, 8, C.goldShade).r(40 + ox, 14 + oy, 3, 8, C.goldShade);
  p.r(34 + ox, 11 + oy, 3, 19, C.gold).r(34 + ox, 12 + oy, 1, 13, C.goldHi)
    .r(29 + ox, 14 + oy, 1, 5, C.goldHi).r(42 + ox, 14 + oy, 1, 5, C.goldHi);

  // Swept crimson crest on top of the helmet.
  polygon(p, s([[32, 13], [32, 6], [30, 3], [32, 0], [37, 1], [40, 5], [40, 12], [37, 16]]), C.ink);
  polygon(p, s([[33, 12], [33, 6], [31, 3], [33, 1], [36, 2], [39, 6], [39, 11], [36, 14]]), C.red);
  line(p, 33 + ox, 3 + oy, 35 + ox, 10 + oy, C.redHi);
  line(p, 38 + ox, 6 + oy, 38 + ox, 11 + oy, C.redDark);

  // Face visible through two helmet openings, with Luffy's big eyes and scar.
  ellipse(p, 28 + ox, 21 + oy, 14, 12, C.skinShade);
  ellipse(p, 29 + ox, 21 + oy, 12, 10, C.skinHi);
  ellipse(p, 29 + ox, 22 + oy, 5, 5, C.white);
  ellipse(p, 36 + ox, 22 + oy, 5, 5, C.white);
  p.r(31 + ox, 24 + oy, 1, 2, C.ink).r(38 + ox, 24 + oy, 1, 2, C.ink).r(34 + ox, 25 + oy, 2, 2, C.skinShade)
    .r(38 + ox, 27 + oy, 3, 1, C.skinShade).r(39 + ox, 27 + oy, 1, 2, C.skinShade);

  // False moustache and pointed white beard, unmistakable to colosseum fans.
  polygon(p, s([[34, 28], [30, 28], [27, 31], [28, 33], [34, 32], [35, 31], [36, 32], [42, 33], [43, 31], [40, 28], [36, 28], [35, 30]]), C.ink);
  polygon(p, s([[34, 28], [31, 29], [28, 31], [29, 32], [34, 31], [35, 30], [36, 31], [41, 32], [42, 31], [39, 29], [36, 28], [35, 30]]), C.white);
  polygon(p, s([[29, 32], [41, 32], [41, 36], [35, 41], [29, 36]]), C.ink);
  polygon(p, s([[30, 32], [40, 32], [40, 35], [35, 39], [30, 35]]), C.white);
  line(p, 32 + ox, 34 + oy, 34 + ox, 37 + oy, C.whiteShade);
  line(p, 37 + ox, 33 + oy, 36 + ox, 37 + oy, C.whiteShade);
  p.r(31 + ox, 32 + oy, 8, 1, C.white);
}

const portraits = new Map<string, RunnerSprite>();
export function lucyPortrait(frame = 0, pose: Pose = -1): RunnerSprite {
  const key = `${pose}:${frame}`;
  let sprite = portraits.get(key);
  if (!sprite) {
    const p = new Pixels(70, 82);
    const step = pose === -1 ? 0 : pose === 0 ? -2 : 2;
    drawLucyCore(p, 0, 0, step, false);
    const body = p.cells.map((row) => row.map((c) => c !== "."));
    const before = p.cells.map((row) => row.slice());
    const pad = shapeAura(p, body, "#f4b840", frame, 5);
    const bodyRows = p.cells.map((row, y) => row.map((c, x) => ((before[y - pad]?.[x - pad] ?? ".") === "." ? "." : c)).join(""));
    const auraRows = p.cells.map((row, y) => row.map((c, x) => ((before[y - pad]?.[x - pad] ?? ".") === "." ? c : ".")).join(""));
    sprite = { ...p.finish(27, 0), scale: 2, layers: { body: bodyRows, aura: auraRows } };
    portraits.set(key, sprite);
  }
  return sprite;
}

const runners = new Map<Pose, RunnerSprite>();
export function lucyRunner(pose: Pose): RunnerSprite {
  let sprite = runners.get(pose);
  if (!sprite) {
    const hd = lucyPortrait(0, pose), body = hd.layers!.body, scale = 3, rows: string[] = [];
    for (let y = 0; y < hd.height; y += scale) {
      let row = "";
      for (let x = 0; x < hd.width; x += scale) {
        const cells: string[] = [];
        for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
          const c = body[y + dy]?.[x + dx];
          if (c && c !== ".") cells.push(c);
        }
        row += cells.sort((a, b) => cells.filter((c) => c === b).length - cells.filter((c) => c === a).length)[0] ?? hd.rows[y]?.[x] ?? ".";
      }
      rows.push(row);
    }
    sprite = { width: rows[0].length, height: rows.length, rows, palette: hd.palette, goldHat: { x: Math.floor(hd.goldHat.x / scale), y: 0 } };
    runners.set(pose, sprite);
  }
  return sprite;
}

/**
 * Draws Lucy's SINGLE colossal Gear-3 right arm from his right shoulder `(sx, sy)` to `(fx, fy)`.
 */
function drawSingleThorRightArm(
  p: Pixels,
  sx: number,
  sy: number,
  fx: number,
  fy: number,
  fw: number,
  fh: number,
  altBolt: boolean,
  bareRubber = false,
) {
  const seg = (x1: number, y1: number, x2: number, y2: number, w0: number, w1: number, col: string) => {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
    polygon(
      p,
      [
        [Math.round(x1 + nx * w0), Math.round(y1 + ny * w0)],
        [Math.round(x2 + nx * w1), Math.round(y2 + ny * w1)],
        [Math.round(x2 - nx * w1), Math.round(y2 - ny * w1)],
        [Math.round(x1 - nx * w0), Math.round(y1 - ny * w0)],
      ],
      col,
    );
  };

  if (bareRubber) {
    seg(sx, sy, fx, fy, 3.2, 7.5, C.ink);
    seg(sx, sy, fx, fy, 2.2, 6.2, C.skin);
    seg(sx, sy - 1, fx, fy - 2, 1.0, 3.0, C.skinHi);
    ellipse(p, fx - Math.round(fw / 2), fy - Math.round(fh / 2), fw, fh, C.ink);
    ellipse(p, fx - Math.round(fw / 2) + 2, fy - Math.round(fh / 2) + 2, fw - 4, fh - 4, C.skinShade);
    ellipse(p, fx - Math.round(fw / 2) + 3, fy - Math.round(fh / 2) + 2, fw - 6, fh - 6, C.skin);
    ellipse(p, fx - Math.round(fw / 2) + 5, fy - Math.round(fh / 2) + 4, Math.round(fw * 0.42), Math.round(fh * 0.34), C.skinHi);
    return;
  }

  // Tapered Busoshoku Koka rubber arm widening smoothly into ONE colossal Elephant Fist!
  seg(sx, sy, fx, fy, 3.6, 10.5, C.hakiRim);
  seg(sx, sy, fx, fy, 2.6, 9.0, C.hakiCore);
  seg(sx, sy - 1, fx, fy - 3, 1.2, 3.6, C.hakiMid);
  line(p, sx + 2, sy - 1, fx - 6, fy - 5, C.boltCore);

  const x0 = Math.round(fx - fw / 2), y0 = Math.round(fy - fh / 2);
  ellipse(p, x0 - 2, y0 - 2, fw + 4, fh + 4, C.hakiRim);
  ellipse(p, x0, y0, fw, fh, C.hakiCore);
  ellipse(p, x0 + 3, y0 + 3, fw - 6, fh - 6, C.hakiMid);
  ellipse(p, x0 + 5, y0 + 5, fw - 12, fh - 11, C.hakiCore);

  // Glossy metallic Koka specular highlight + sculpted knuckles
  ellipse(p, x0 + Math.round(fw * 0.22), y0 + Math.round(fh * 0.16), Math.round(fw * 0.34), Math.round(fh * 0.22), C.hakiRim);
  ellipse(p, x0 + Math.round(fw * 0.26), y0 + Math.round(fh * 0.19), Math.round(fw * 0.20), Math.round(fh * 0.13), C.boltCore);
  for (let k = 0; k < 4; k++) {
    const ky = y0 + Math.round(fh * 0.20) + k * Math.round(fh * 0.17);
    const kx = x0 + fw - 10;
    ellipse(p, kx, ky, 8, 6, C.hakiMid);
    p.r(kx + 3, ky + 1, 2, 3, C.hakiRim);
  }

  // Crackling Thor Thunderbolts around his single giant fist!
  const b1: Point[] = altBolt
    ? [[fx - 12, fy - 20], [fx + 2, fy - 28], [fx + 16, fy - 18], [fx + 26, fy - 26]]
    : [[fx - 16, fy - 16], [fx - 2, fy - 26], [fx + 10, fy - 16], [fx + 24, fy - 24]];
  const b2: Point[] = altBolt
    ? [[fx - 8, fy + 16], [fx + 6, fy + 26], [fx + 20, fy + 16], [fx + 30, fy + 24]]
    : [[fx - 12, fy + 18], [fx + 2, fy + 26], [fx + 14, fy + 15], [fx + 26, fy + 22]];
  for (const chain of [b1, b2]) {
    for (let i = 0; i < chain.length - 1; i++) {
      line(p, chain[i][0], chain[i][1] + 1, chain[i + 1][0], chain[i + 1][1] + 1, C.boltCyan);
      line(p, chain[i][0], chain[i][1], chain[i + 1][0], chain[i + 1][1], C.boltCore);
    }
  }
}

function drawLucyFinisherPose(pose: ColosseumBossPose): Pixels {
  const p = new Pixels(148, 108);
  // Fixed (16, 14) anchor so Lucy's body aligns pixel-for-pixel with his standing portrait!
  const ox = 16, oy = 14;
  drawLucyCore(p, ox, oy, 0, true);

  const sx = 47 + ox, sy = 36 + oy;
  if (pose === "stance") {
    // Biting his right thumb cleanly at his mouth to blow Gear-3 air!
    polygon(p, [[47 + ox, 35 + oy], [55 + ox, 32 + oy], [46 + ox, 27 + oy], [42 + ox, 30 + oy]], C.ink);
    polygon(p, [[47 + ox, 36 + oy], [53 + ox, 32 + oy], [45 + ox, 28 + oy], [43 + ox, 30 + oy]], C.skin);
    ellipse(p, 41 + ox, 27 + oy, 6, 5, C.ink);
    ellipse(p, 42 + ox, 28 + oy, 4, 3, C.skinHi);
  } else if (pose === "windup") {
    // ONE inflated bare Gear-3 Bone-Balloon right fist raised cleanly up-right (never covering his face!)
    drawSingleThorRightArm(p, sx, sy, 74 + ox, 16 + oy, 26, 22, false, true);
  } else if (pose === "charge") {
    // That SAME single giant right fist turns glossy obsidian Busoshoku Koka!
    drawSingleThorRightArm(p, sx, sy, 76 + ox, 15 + oy, 30, 26, false, false);
  } else if (pose === "unleash1") {
    // Ascending into storm clouds with his SINGLE giant Haki fist raised overhead!
    drawSingleThorRightArm(p, sx, sy, 80 + ox, 8 + oy, 34, 28, true, false);
  } else if (pose === "unleash2") {
    // Diving down swinging his SINGLE lightning-wreathed Giant Elephant Fist!
    drawSingleThorRightArm(p, sx, sy, 96 + ox, 28 + oy, 40, 34, false, false);
  } else if (pose === "impact1") {
    // FULL EXTENDED THOR ELEPHANT GUN (Pattern A) — ONE colossal Haki-thunder fist!
    drawSingleThorRightArm(p, sx, sy, 104 + ox, 38 + oy, 46, 38, false, false);
  } else if (pose === "impact2") {
    // Identical body & identical single giant fist — crackling lightning Pattern B!
    drawSingleThorRightArm(p, sx, sy, 104 + ox, 38 + oy, 46, 38, true, false);
  } else {
    // Triumph: normal-proportioned right arm raised cleanly in victory!
    polygon(p, [[46 + ox, 35 + oy], [56 + ox, 23 + oy], [60 + ox, 26 + oy], [50 + ox, 39 + oy]], C.ink);
    polygon(p, [[47 + ox, 35 + oy], [56 + ox, 25 + oy], [58 + ox, 27 + oy], [49 + ox, 38 + oy]], C.skin);
    ellipse(p, 54 + ox, 19 + oy, 9, 8, C.ink);
    ellipse(p, 55 + ox, 20 + oy, 7, 6, C.skinHi);
  }

  return p;
}

let lucyRigBodies: Record<ColosseumBossPose, RunnerSprite> | undefined;
let lucyRigAuras: Record<ColosseumBossPose, RunnerSprite> | undefined;

export function lucyFinisherSprites(poses: readonly ColosseumBossPose[]) {
  if (!lucyRigBodies || !lucyRigAuras) {
    const bodies = {} as Record<ColosseumBossPose, RunnerSprite>;
    const auras = {} as Record<ColosseumBossPose, RunnerSprite>;
    for (const pose of poses) {
      const p = drawLucyFinisherPose(pose);
      const mask = p.cells.map((row) => row.map((c) => c !== "."));
      const before = p.cells.map((row) => row.slice());
      const auraCol = pose === "impact1" || pose === "impact2" || pose === "unleash2" ? "#38bdf8" : "#f4b840";
      const pad = shapeAura(p, mask, auraCol, pose === "impact2" ? 2 : 0, 5, true);
      const bodyRows = p.cells.map((row, y) => row.map((c, x) => ((before[y - pad]?.[x - pad] ?? ".") === "." ? "." : c)).join(""));
      const auraRows = p.cells.map((row, y) => row.map((c, x) => ((before[y - pad]?.[x - pad] ?? ".") === "." ? c : ".")).join(""));
      const full = p.finish(27 + oxShift() + pad, pad);
      bodies[pose] = { ...full, scale: 2, rows: bodyRows };
      auras[pose] = { ...full, scale: 2, rows: auraRows };
    }
    lucyRigBodies = bodies;
    lucyRigAuras = auras;
  }
  return { bodies: lucyRigBodies, auras: lucyRigAuras };
}

function oxShift() {
  return 16;
}
