import { Pixels, type Pose, type RunnerSprite } from "./kit";
import { shapeAura } from "./mythic-hd";

// Original, hand-drawn HD silhouettes, with the same layered rarity aura used by
// the rest of the chest roster. Mini is drawn at high resolution but displayed
// at a smaller world scale, so its portrait retains detail without growing it.
export type LuffyForm = "afro-luffy" | "mini-luffy";
const C = {
  ink: "#241a27", deep: "#12121a", hair: "#211e29", hairLight: "#39343f", hairGlint: "#504953",
  skin: "#e5a276", skinLight: "#f8bf92", skinHi: "#ffdbb0", skinDark: "#bc7351", skinShade: "#d18a65",
  red: "#b70f35", redLight: "#df2e50", redHi: "#ff7385", redDark: "#681126", redShade: "#8b1731",
  leather: "#b96843", leatherHi: "#e8a068", burgundy: "#702439", burgundyLight: "#a64550", burgundyDark: "#4d1b2b",
  white: "#fff2dd", whiteShade: "#c9b9b5", blue: "#268c99", blueLight: "#69c7c4", blueDark: "#205b68",
  gold: "#edc56f", goldHi: "#ffe6a0", goldShade: "#b47b3a", vest: "#b82f35", vestLight: "#e0514b", vestDark: "#7d252e",
  shorts: "#252b37", shortsLight: "#3c4551", sole: "#805039",
} as const;

type Point = readonly [number, number];
function ellipse(p: Pixels, x: number, y: number, w: number, h: number, color: string) {
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++)
    if (((xx + .5 - w / 2) / (w / 2)) ** 2 + ((yy + .5 - h / 2) / (h / 2)) ** 2 <= 1) p.r(x + xx, y + yy, 1, 1, color);
}
function line(p: Pixels, x: number, y: number, x2: number, y2: number, c: string) {
  const dx = Math.abs(x2 - x), dy = -Math.abs(y2 - y), sx = x < x2 ? 1 : -1, sy = y < y2 ? 1 : -1;
  let err = dx + dy;
  while (true) { p.r(x, y, 1, 1, c); if (x === x2 && y === y2) break; const e = 2 * err; if (e >= dy) { err += dy; x += sx; } if (e <= dx) { err += dx; y += sy; } }
}
function polygon(p: Pixels, points: readonly Point[], c: string) {
  const minY = Math.min(...points.map(pt => pt[1])), maxY = Math.max(...points.map(pt => pt[1]));
  for (let y = minY; y <= maxY; y++) {
    const crossings: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i], [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) crossings.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
    }
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) p.r(Math.ceil(crossings[i]), y, Math.floor(crossings[i + 1]) - Math.ceil(crossings[i]) + 1, 1, c);
  }
}

function drawAfro(pose: Pose) {
  const p = new Pixels(72, 78), step = pose === -1 ? 0 : pose === 0 ? -2 : 2;
  // Springy, wide fighting stance. Limbs are drawn behind the shorts and gloves.
  polygon(p, [[27,50],[34,52],[30+step,68],[23+step,70],[22+step,66]], C.ink);
  polygon(p, [[28,52],[32,53],[29+step,67],[24+step,68],[24+step,65]], C.skin);
  polygon(p, [[38,52],[45,50],[50-step,66],[49-step,70],[42-step,68]], C.ink);
  polygon(p, [[40,53],[44,52],[48-step,65],[48-step,68],[43-step,67]], C.skin);
  line(p,25+step,59,24+step,64,C.skinHi); line(p,44-step,58,47-step,64,C.skinDark);
  // Sandals: shaped toes, red straps and a dark sole.
  for (const x of [20+step, 41-step]) {
    ellipse(p,x,66,12,7,C.ink); ellipse(p,x+1,66,10,6,C.skinLight);
    p.r(x+1,70,10,2,C.sole).r(x+3,66,5,2,C.redShade).r(x+4,66,2,1,C.redLight);
    for (let j=0;j<3;j++) p.r(x+2+j*2,69,1,1,C.skinDark);
  }
  // Lean, tapered bare torso and slim arms, keeping the boxing guard wide.
  polygon(p, [[29,29],[43,29],[46,34],[43,48],[29,48],[26,34]], C.ink);
  polygon(p, [[30,30],[42,30],[44,35],[42,47],[30,47],[28,35]], C.skin);
  polygon(p, [[30,31],[34,30],[34,33],[29,34]], C.skinLight);
  polygon(p, [[38,30],[42,31],[43,34],[38,33]], C.skinLight);
  line(p,29,35,30,37,C.skinDark); line(p,43,35,42,37,C.skinDark);
  p.r(35,39,2,6,C.skinShade).r(31,40,2,1,C.skinDark).r(39,40,2,1,C.skinDark)
    .r(32,43,2,1,C.skinDark).r(38,43,2,1,C.skinDark);
  polygon(p, [[24,32],[28,34],[25,43],[21,44],[20,40]], C.ink);
  polygon(p, [[25,33],[27,35],[24,41],[22,42],[22,40]], C.skin);
  polygon(p, [[48,32],[44,34],[47,43],[51,44],[52,40]], C.ink);
  polygon(p, [[47,33],[45,35],[48,41],[50,42],[50,40]], C.skin);
  // Blue skull-and-crossbones drawn over his chest, as in the reference.
  line(p,30,32,42,38,C.blueDark); line(p,42,32,30,38,C.blueDark);
  p.r(30,31,2,2,C.blueLight).r(40,31,2,2,C.blueLight).r(30,37,2,2,C.blue).r(40,37,2,2,C.blue);
  ellipse(p,31,30,10,8,C.blueDark); ellipse(p,32,30,8,6,C.blue);
  p.r(33,31,6,1,C.blueLight).r(33,33,2,2,C.ink).r(38,33,2,2,C.ink)
    .r(34,36,5,2,C.blue).r(35,37,1,1,C.white).r(37,37,1,1,C.white);
  // Slimmer waist with loose burgundy boxing shorts and fluffy pale cuffs.
  polygon(p, [[29,47],[43,47],[46,57],[39,59],[36,54],[33,59],[26,57]], C.ink);
  polygon(p, [[30,48],[42,48],[45,56],[40,57],[36,52],[32,57],[27,56]], C.burgundy);
  p.r(30,48,12,2,C.burgundyDark).r(31,48,10,1,C.burgundyLight).r(35,48,2,2,C.leatherHi);
  line(p,30,51,28,55,C.burgundyLight); line(p,42,51,44,55,C.burgundyDark);
  for (const x of [26, 39]) {
    p.r(x,56,7,3,C.whiteShade).r(x+1,56,5,2,C.white).r(x+1,59,5,1,C.skinDark);
    for (let j=0;j<2;j++) p.r(x+1+j*3,57,1,1,C.whiteShade);
  }
  // Oversized rounded afro behind the face. Shaded curl texture without a helmet-like rectangle.
  ellipse(p,20,0,32,32,C.ink); ellipse(p,21,1,30,30,C.deep); ellipse(p,23,2,26,26,C.hair);
  for (const [x,y] of [[27,4],[32,3],[38,4],[44,6],[24,9],[29,10],[35,8],[41,11],[47,12],[25,16],[45,17]] as Point[]) {
    p.r(x,y,3,1,C.hairLight).r(x-1,y+1,1,2,C.hairLight).r(x+1,y+2,2,1,C.hairLight).r(x+2,y+1,1,1,C.hairGlint);
  }
  // Round, youthful Luffy face: retain the afro silhouette, but keep the eyes
  // wide, the pupils tiny and the chin clean instead of a heavy dark jaw.
  ellipse(p,25,17,22,16,C.ink); ellipse(p,26,17,20,14,C.skin);
  p.r(45,29,1,1,C.ink); // Jaw outline against the narrower shoulder.
  p.r(26,20,2,5,C.skinDark).r(44,20,2,5,C.skinLight)
    .r(28,18,16,3,C.skinLight)
    .r(28,18,3,2,C.hair).r(41,18,3,2,C.hair)
    .r(31,18,2,1,C.hair).r(39,18,2,1,C.hair);
  // Big white eyes with small pupils and gently angled fighting brows.
  ellipse(p,29,20,5,5,C.white); ellipse(p,38,20,5,5,C.white);
  p.r(31,22,1,1,C.ink).r(40,22,1,1,C.ink);
  line(p,29,19,33,21,C.ink); line(p,42,19,38,21,C.ink);
  // Remove the isolated white eye pixels above the brows, matching the forehead.
  p.r(32,20,1,1,C.skinLight).r(39,20,1,1,C.skinLight);
  // Luffy's stitched scar sits under his left eye (on the viewer's right).
  p.r(39,25,4,1,C.skinDark).r(40,24,1,2,C.skinDark).r(42,24,1,2,C.skinDark)
    .r(35,23,1,1,C.skinHi).r(36,24,1,1,C.skinDark)
    .r(29,26,1,1,C.skinDark).r(43,26,1,1,C.skinDark);
  // A compact clenched mouth, not a wide black grin.
  p.r(33,27,6,1,C.ink).r(33,28,1,1,C.ink).r(38,28,1,1,C.ink)
    .r(34,28,4,1,C.white).r(33,29,6,1,C.skinDark).r(34,30,4,1,C.skinLight);
  // Equal-sized mirrored boxing gloves, each with curved leather, seams and cuffs.
  drawAfroGlove(p, -1); drawAfroGlove(p, 1);
  return p;
}

function drawAfroGlove(p: Pixels, side: -1 | 1, x0 = side === -1 ? 8 : 48, y0 = 27) {
  ellipse(p,x0,y0,16,17,C.ink); ellipse(p,x0+1,y0+1,14,15,C.redDark); ellipse(p,x0+2,y0+2,12,12,C.red);
  // Mirror every highlight and seam so neither glove appears larger.
  const dot = (x:number,y:number,w:number,h:number,c:string) => p.r(x0 + (side === -1 ? x : 16-x-w), y0+y, w,h,c);
  dot(3,3,7,3,C.redLight); dot(4,3,4,1,C.redHi); dot(3,6,2,3,C.redLight);
  dot(3,12,9,1,C.redShade); dot(5,13,7,1,C.redShade);
  dot(10,10,4,4,C.redDark); dot(11,10,3,3,C.redLight);
  dot(10,13,4,3,C.ink); dot(10,13,4,2,C.leather); dot(10,13,4,1,C.leatherHi);
}

/** Hand-drawn action frames, used only in the Colosseum finisher. The normal
 *  portrait is untouched: these are full side-view poses, not warped copies. */
export type AfroFightPose = "turn" | "step" | "guard" | "slip" | "jab-prep" | "jab" | "jab-retract" | "body-shot" | "cross-prep" | "cross" | "hook" | "windup" | "upper-rise" | "uppercut" | "upper-follow";
function drawAfroFightPose(pose: AfroFightPose): Pixels {
  const p = new Pixels(150, 78);
  const isJab = pose === "jab" || pose === "jab-prep" || pose === "jab-retract" || pose === "body-shot";
  const isCross = pose === "cross" || pose === "cross-prep" || pose === "hook";
  const upper = pose === "upper-rise" || pose === "uppercut" || pose === "upper-follow";
  const windup = pose === "windup", stepping = pose === "step";
  const prep = pose === "jab-prep" || pose === "cross-prep";
  const shift = pose === "body-shot" ? 5 : pose === "hook" ? 7 : isJab ? 3 : isCross ? 6 : upper ? 7 : windup ? -6 : pose === "slip" ? -4 : stepping ? 2 : 0;
  const dip = windup ? 5 : pose === "slip" ? 5 : pose === "body-shot" ? 6 : pose === "upper-rise" ? 2 : isCross && pose !== "hook" ? 1 : 0;
  // Grounded, athletic boxing stance: solid legs without thin jagged stretches.
  const backFoot = windup ? 15 : pose === "hook" ? 20 : isCross ? 19 : upper ? 19 : stepping ? 15 : pose === "turn" ? 22 : 19;
  const frontFoot = upper ? 53 : isCross ? 48 : isJab ? 51 : stepping ? 54 : pose === "turn" ? 44 : 48;
  const frontLift = stepping ? 3 : 0;
  polygon(p, [[30+shift,49+dip],[38+shift,53+dip],[backFoot+10,68],[backFoot+2,69],[backFoot+1,64]], C.ink);
  polygon(p, [[31+shift,51+dip],[36+shift,54+dip],[backFoot+9,66],[backFoot+3,67],[backFoot+3,64]], C.skin);
  polygon(p, [[38+shift,51+dip],[44+shift,50+dip],[frontFoot+6,66-frontLift],[frontFoot+5,70-frontLift],[frontFoot-2,68-frontLift],[frontFoot-5,60]], C.ink);
  polygon(p, [[39+shift,53+dip],[43+shift,52+dip],[frontFoot+4,65-frontLift],[frontFoot+4,68-frontLift],[frontFoot-1,67-frontLift],[frontFoot-3,60]], C.skin);
  for (const [x, lift] of [[backFoot, 0], [frontFoot-3, frontLift]]) {
    ellipse(p,x,66-lift,13,7,C.ink); ellipse(p,x+1,66-lift,11,6,C.skinLight);
    p.r(x+1,70-lift,11,2,C.sole).r(x+3,66-lift,6,2,C.redShade).r(x+4,66-lift,3,1,C.redLight);
  }
  const segment = (x1: number, y1: number, x2: number, y2: number, width: number, color: string) => {
    const length = Math.hypot(x2-x1, y2-y1) || 1, nx = -(y2-y1)/length*width, ny = (x2-x1)/length*width;
    polygon(p, [[Math.round(x1+nx),Math.round(y1+ny)],[Math.round(x2+nx),Math.round(y2+ny)],[Math.round(x2-nx),Math.round(y2-ny)],[Math.round(x1-nx),Math.round(y1-ny)]], color);
  };
  // Compact bent arm is used ONLY when a glove is tucked in guard at the body/chin.
  const guardArm = (sx: number, sy: number, ex: number, ey: number, wx: number, wy: number) => {
    segment(sx,sy,ex,ey,3.8,C.ink); segment(ex,ey,wx,wy,3.8,C.ink);
    ellipse(p,ex-4,ey-4,8,8,C.ink);
    segment(sx,sy,ex,ey,2.6,C.skin); segment(ex,ey,wx,wy,2.6,C.skin);
    ellipse(p,ex-3,ey-3,6,6,C.skin);
  };
  // Every punch extends along one clean, straight, undeformed line from shoulder to glove.
  const straightArm = (sx: number, sy: number, wx: number, wy: number) => {
    ellipse(p,sx-4,sy-4,9,9,C.ink);
    segment(sx,sy,wx,wy,3.9,C.ink);
    ellipse(p,sx-3,sy-3,7,7,C.skin);
    segment(sx,sy,wx,wy,2.7,C.skin);
    segment(sx,sy-1,wx,wy-1,1.0,C.skinLight);
    segment(sx,sy+2,wx,wy+2,0.8,C.skinShade);
  };
  // Rear arm: either tucked in guard or firing a clean straight right cross / high straight.
  const rearX = isCross ? (prep ? 64 : pose === "hook" ? 96 : 95) : pose === "turn" ? 23 + shift : 25 + shift;
  const rearY = pose === "hook" ? 21 : isCross ? 25 : pose === "turn" ? 31 + dip : 28 + dip;
  if (isCross) {
    const rearSy = pose === "hook" ? 31 + dip : 33 + dip;
    straightArm(39 + shift, rearSy, rearX + 6, rearY + 8);
  } else {
    guardArm(31 + shift, 35 + dip, 27 + shift, 41 + dip, rearX + 6, rearY + 8);
  }
  // Side-on torso, narrow waist, blue chest marking and burgundy boxing shorts.
  polygon(p, [[30+shift,30+dip],[43+shift,30+dip],[47+shift,36+dip],[42+shift,49+dip],[31+shift,49+dip],[27+shift,35+dip]], C.ink);
  polygon(p, [[31+shift,31+dip],[42+shift,31+dip],[45+shift,36+dip],[41+shift,47+dip],[32+shift,47+dip],[29+shift,35+dip]], C.skin);
  p.r(31+shift,32+dip,3,7,C.skinLight).r(40+shift,38+dip,2,7,C.skinShade);
  line(p,31+shift,32+dip,41+shift,38+dip,C.blueDark); line(p,41+shift,32+dip,31+shift,38+dip,C.blueDark);
  ellipse(p,33+shift,31+dip,8,7,C.blueDark); ellipse(p,34+shift,31+dip,6,5,C.blue);
  p.r(35+shift,33+dip,2,2,C.ink).r(38+shift,33+dip,1,2,C.ink).r(35+shift,31+dip,4,1,C.blueLight);
  polygon(p, [[30+shift,47+dip],[42+shift,47+dip],[45+shift,57+dip],[39+shift,59+dip],[36+shift,55+dip],[31+shift,59+dip],[26+shift,56+dip]], C.ink);
  polygon(p, [[31+shift,48+dip],[41+shift,48+dip],[43+shift,56+dip],[39+shift,57+dip],[36+shift,53+dip],[31+shift,57+dip],[28+shift,55+dip]], C.burgundy);
  p.r(31+shift,48+dip,10,2,C.burgundyDark).r(32+shift,48+dip,8,1,C.burgundyLight).r(35+shift,48+dip,2,2,C.leatherHi);
  p.r(27+shift,56+dip,6,3,C.whiteShade).r(28+shift,56+dip,4,2,C.white).r(39+shift,56+dip,6,3,C.whiteShade).r(40+shift,56+dip,4,2,C.white);
  // Same afro and scar, newly drawn in profile looking at the opponent.
  const hx = shift + (pose === "slip" || windup ? -2 : isCross || upper ? 2 : 0), hy = dip;
  ellipse(p,20+hx,0+hy,32,32,C.ink); ellipse(p,21+hx,1+hy,30,30,C.deep); ellipse(p,23+hx,2+hy,26,26,C.hair);
  for (const [x,y] of [[27,4],[32,3],[38,4],[44,6],[24,9],[29,10],[35,8],[41,11],[47,12],[25,16]] as Point[]) {
    p.r(x+hx,y+hy,3,1,C.hairLight).r(x-1+hx,y+1+hy,1,2,C.hairLight).r(x+1+hx,y+2+hy,2,1,C.hairLight);
  }
  polygon(p, [[31+hx,17+hy],[44+hx,17+hy],[48+hx,20+hy],[49+hx,23+hy],[52+hx,24+hy],[49+hx,27+hy],[48+hx,30+hy],[43+hx,32+hy],[32+hx,30+hy],[29+hx,25+hy]], C.ink);
  polygon(p, [[32+hx,18+hy],[44+hx,18+hy],[47+hx,21+hy],[47+hx,24+hy],[50+hx,24+hy],[47+hx,27+hy],[46+hx,29+hy],[42+hx,30+hy],[33+hx,29+hy],[31+hx,25+hy]], C.skin);
  p.r(33+hx,18+hy,11,2,C.skinLight).r(31+hx,19+hy,3,5,C.hair).r(32+hx,18+hy,3,2,C.hair);
  ellipse(p,29+hx,21+hy,5,6,C.ink); ellipse(p,30+hx,22+hy,3,4,C.skinLight);
  ellipse(p,40+hx,20+hy,6,5,C.white); p.r(44+hx,22+hy,1,1,C.ink);
  line(p,40+hx,19+hy,45+hx,21+hy,C.ink);
  p.r(40+hx,25+hy,4,1,C.skinDark).r(41+hx,24+hy,1,2,C.skinDark).r(43+hx,24+hy,1,2,C.skinDark);
  p.r(43+hx,28+hy,4,1,C.ink).r(44+hx,29+hy,3,1,C.white);
  drawAfroGlove(p, -1, rearX, rearY);
  // Lead arm: straight jab, straight low body punch, straight knockout punch, or compact guard.
  const leadPunching = isJab || upper;
  const leadX = isJab ? (prep ? 62 : pose === "jab-retract" ? 75 : 95)
    : pose === "upper-rise" ? 72 : pose === "uppercut" ? 98 : pose === "upper-follow" ? 102
    : windup ? 34 + shift : isCross ? 43 + shift : pose === "turn" ? 44 + shift : 47 + shift;
  const leadY = pose === "body-shot" ? 31 : isJab ? 25
    : pose === "upper-rise" ? 25 : pose === "uppercut" ? 22 : pose === "upper-follow" ? 20
    : windup ? 36 : isCross ? 28 + dip : pose === "turn" ? 29 + dip : 25 + dip;
  if (leadPunching) {
    const leadSy = pose === "body-shot" ? 39 : upper ? 32 + dip : 33 + dip;
    straightArm(42 + shift, leadSy, leadX + 6, leadY + 8);
  } else {
    const elbowX = windup ? 31 + shift : 44 + shift;
    const elbowY = windup ? 47 : 39 + dip;
    guardArm(41 + shift, 35 + dip, elbowX, elbowY, leadX + 6, leadY + 8);
  }
  drawAfroGlove(p, 1, leadX, leadY);
  return p;
}
let fightFrames: Record<AfroFightPose, RunnerSprite> | undefined;
let fightAuraFrames: Record<AfroFightPose, RunnerSprite> | undefined;
const AFRO_FIGHT_POSES: readonly AfroFightPose[] = [
  "turn", "step", "guard", "slip", "jab-prep", "jab", "jab-retract", "body-shot",
  "cross-prep", "cross", "hook", "windup", "upper-rise", "uppercut", "upper-follow",
];
function ensureAfroBoxingSprites() {
  if (fightFrames && fightAuraFrames) return;
  const bodies = {} as Record<AfroFightPose, RunnerSprite>;
  const auras = {} as Record<AfroFightPose, RunnerSprite>;
  for (const pose of AFRO_FIGHT_POSES) {
    const p = drawAfroFightPose(pose);
    bodies[pose] = p.finish();
    const bodyMask = p.cells.map(row => row.map(c => c !== "."));
    const before = p.cells.map(row => row.slice());
    const pad = shapeAura(p, bodyMask, "#ef385a", 0, 5, false);
    const auraRows = p.cells.map((row, y) => row.map((c, x) => (before[y - pad]?.[x - pad] ?? ".") === "." ? c : ".").join(""));
    const full = p.finish(29, pad);
    auras[pose] = { ...full, rows: auraRows };
  }
  fightFrames = bodies;
  fightAuraFrames = auras;
}
export function afroBoxingFrames(): Record<AfroFightPose, RunnerSprite> {
  ensureAfroBoxingSprites();
  return fightFrames!;
}
export function afroBoxingAuraFrames(): Record<AfroFightPose, RunnerSprite> {
  ensureAfroBoxingSprites();
  return fightAuraFrames!;
}

function drawMini(pose: Pose) {
  const p = new Pixels(52, 56), step = pose === -1 ? 0 : pose === 0 ? -2 : 2;
  // Stubby legs and little sandals, placed behind the oversized head and vest.
  for (const x of [19+step, 28-step]) {
    p.r(x,47,6,6,C.ink).r(x+1,48,4,4,C.skin).r(x-1,52,8,3,C.ink).r(x,52,7,2,C.skinLight)
      .r(x,54,7,1,C.sole).r(x+2,52,3,1,C.redDark);
  }
  // Short black trousers and soft white turned-up hems.
  p.r(18,43,16,7,C.ink).r(19,44,14,5,C.shorts).r(20,44,12,1,C.shortsLight)
    .r(25,46,2,4,C.ink).r(19,48,6,2,C.white).r(27,48,6,2,C.white).r(20,49,4,1,C.whiteShade).r(28,49,4,1,C.whiteShade);
  // Sleeveless red buttoned vest and small hands.
  p.r(18,33,16,11,C.ink).r(19,34,14,9,C.vest).r(20,35,3,7,C.vestLight).r(25,34,1,9,C.vestDark)
    .r(26,36,1,1,C.goldHi).r(26,39,1,1,C.goldHi).r(26,42,1,1,C.goldHi);
  p.r(15,35,4,8,C.ink).r(16,35,3,7,C.skin).r(16,40,4,3,C.skinLight)
    .r(33,35,4,8,C.ink).r(33,35,3,7,C.skin).r(32,40,4,3,C.skinLight);
  // A huge round little face, wide eyes and a worried mouth like the reference.
  ellipse(p,13,15,26,21,C.ink); ellipse(p,14,15,24,19,C.skin); ellipse(p,15,16,22,17,C.skinLight);
  p.r(15,16,22,3,C.hair).r(14,18,3,5,C.hair).r(35,18,3,5,C.hair)
    .r(18,19,3,3,C.hair).r(31,19,3,3,C.hair)
    .r(17,22,7,5,C.ink).r(18,22,6,4,C.white).r(21,23,2,2,C.ink)
    .r(28,22,7,5,C.ink).r(28,22,6,4,C.white).r(30,23,2,2,C.ink)
    .r(18,21,6,1,C.hair).r(28,21,6,1,C.hair)
    .r(25,26,2,2,C.skinDark).r(29,28,4,1,C.skinDark).r(30,27,1,3,C.skinDark)
    .r(22,30,8,2,C.ink).r(23,29,6,1,C.ink).r(23,31,6,1,C.skinLight).r(24,32,4,1,C.skinDark);
  // Straw hat: tall rounded crown, red band, broad curved brim, woven accents.
  ellipse(p,15,0,22,19,C.ink); ellipse(p,16,1,20,17,C.goldShade); ellipse(p,17,2,18,15,C.gold);
  p.r(20,3,3,1,C.goldHi).r(19,4,1,6,C.goldShade).r(32,5,1,5,C.goldShade)
    .r(17,11,18,3,C.redDark).r(18,11,16,2,C.red).r(19,11,14,1,C.redLight);
  polygon(p, [[6,17],[15,13],[37,13],[46,17],[43,20],[9,20]], C.ink);
  polygon(p, [[8,17],[16,14],[36,14],[44,17],[42,19],[10,19]], C.goldShade);
  polygon(p, [[9,17],[16,14],[36,14],[43,17],[40,18],[12,18]], C.gold);
  p.r(14,16,24,1,C.goldHi).r(17,14,18,1,C.redDark);
  return p;
}

const portraits = new Map<string, RunnerSprite>();
export function luffyFormPortrait(id: LuffyForm, pose: Pose = -1, auraFrame = 0): RunnerSprite {
  const key = `${id}:${pose}:${auraFrame}`;
  let sprite = portraits.get(key);
  if (!sprite) {
    const isAfro = id === "afro-luffy", p = isAfro ? drawAfro(pose) : drawMini(pose);
    const body = p.cells.map(row => row.map(c => c !== "."));
    const before = p.cells.map(row => row.slice());
    const pad = shapeAura(p, body, isAfro ? "#ef385a" : "#edba51", auraFrame, isAfro ? 5 : 4, !isAfro);
    const bodyRows = p.cells.map((row,y) => row.map((c,x) => (before[y-pad]?.[x-pad] ?? ".") === "." ? "." : c).join(""));
    const auraRows = p.cells.map((row,y) => row.map((c,x) => (before[y-pad]?.[x-pad] ?? ".") === "." ? c : ".").join(""));
    sprite = { ...p.finish(isAfro ? 29 : 18, pad), scale: isAfro ? 2 : 5, layers: { body: bodyRows, aura: auraRows } };
    portraits.set(key, sprite);
  }
  return sprite;
}

const runners = new Map<string, RunnerSprite>();
export function luffyFormRunner(id: LuffyForm, pose: Pose): RunnerSprite {
  const key = `${id}:${pose}`;
  let sprite = runners.get(key);
  if (!sprite) {
    // The richer boxer portrait is larger than the usual HD canvas; reduce it to
    // the same world height as other Mythics rather than making him a giant.
    const hd = luffyFormPortrait(id, pose), body = hd.layers!.body, scale = id === "afro-luffy" ? 3 : 5;
    const rows: string[] = [];
    for (let y = 0; y < hd.height; y += scale) {
      let row = "";
      for (let x = 0; x < hd.width; x += scale) {
        const choices: string[] = [];
        for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
          const c = body[y + dy]?.[x + dx]; if (c && c !== ".") choices.push(c);
        }
        const pixel = choices.sort((a,b) => choices.filter(c => c === b).length - choices.filter(c => c === a).length)[0];
        row += pixel ?? hd.rows[y]?.[x] ?? ".";
      }
      rows.push(row);
    }
    // Preserve the tiny eye pupils and compact clenched mouth in the world sprite.
    if (id === "afro-luffy") {
      const ink = Object.keys(hd.palette).find(k => hd.palette[k] === C.ink)!;
      const white = Object.keys(hd.palette).find(k => hd.palette[k] === C.white)!;
      const eyes = rows[9].split("");
      eyes[11] = white; eyes[12] = ink; eyes[14] = ink; eyes[15] = white;
      rows[9] = eyes.join("");
      const mouth = rows[11].split("");
      mouth[13] = white; mouth[14] = white;
      rows[11] = mouth.join("");
    }
    // Keep both pupils visible at the tiny world resolution; majority sampling
    // alone otherwise loses them inside the large white eyes.
    if (id === "mini-luffy") {
      const dark = Object.keys(hd.palette).find(k => hd.palette[k] === C.ink)!;
      const light = Object.keys(hd.palette).find(k => hd.palette[k] === C.white)!;
      const eyeRow = rows[5].split("");
      eyeRow[4] = light; eyeRow[5] = dark; eyeRow[6] = light; eyeRow[7] = dark;
      rows[5] = eyeRow.join("");
    }
    sprite = { width: rows[0].length, height: rows.length, rows, palette: hd.palette,
      goldHat: { x: Math.floor(hd.goldHat.x / scale), y: Math.floor(hd.goldHat.y / scale) } };
    runners.set(key, sprite);
  }
  return sprite;
}
