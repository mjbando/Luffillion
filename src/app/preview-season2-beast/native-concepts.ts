/** Isolated visual studies, not playable characters. Source cells use the same
 * integer-grid renderer and PNG encoder as the existing Luffillion roster. */
import { Pixels, type RunnerSprite } from "@/components/pixel/kit";

type Point = readonly [number, number];
type BeastVariant = "vanguard" | "predator" | "storm";
const C = {
  ink: "#101622", dark: "#303943", mid: "#4e5e68", light: "#879b9d", glint: "#bfd0c8",
  cloud: "#f2f2f5", cloudWhite: "#ffffff", cloudShade: "#c9cfe1", swirl: "#a7b3cb",
  sash: "#e3e4e4", sashShade: "#aab4bb", mouth: "#080d15", tongue: "#ac6678",
  tooth: "#fff5db", bolt: "#ffe981", boltLight: "#fff8d0", boltShade: "#d4a54f",
};

function ellipse(p: Pixels, x: number, y: number, w: number, h: number, c: string) {
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++)
    if (((xx + .5 - w / 2) / (w / 2)) ** 2 + ((yy + .5 - h / 2) / (h / 2)) ** 2 <= 1) p.r(x + xx, y + yy, 1, 1, c);
}
function polygon(p: Pixels, pts: readonly Point[], c: string) {
  const min = Math.floor(Math.min(...pts.map(v => v[1]))), max = Math.ceil(Math.max(...pts.map(v => v[1])));
  for (let y = min; y <= max; y++) {
    const cuts: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1,y1] = pts[i], [x2,y2] = pts[(i + 1) % pts.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) cuts.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
    }
    cuts.sort((a,b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) p.r(Math.ceil(cuts[i]), y, Math.floor(cuts[i + 1]) - Math.ceil(cuts[i]) + 1, 1, c);
  }
}
function line(p: Pixels, a: Point, b: Point, c: string, width = 1) {
  const steps = Math.max(Math.abs(b[0]-a[0]), Math.abs(b[1]-a[1]));
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(a[0] + (b[0]-a[0]) * i / (steps || 1));
    const y = Math.round(a[1] + (b[1]-a[1]) * i / (steps || 1));
    ellipse(p,x-Math.floor(width/2),y-Math.floor(width/2),width,width,c);
  }
}
function path(p: Pixels, pts: readonly Point[], c: string, width: number) { for (let i = 1; i < pts.length; i++) line(p,pts[i-1],pts[i],c,width); }
function limb(p: Pixels, pts: readonly Point[], width: number) {
  path(p,pts,C.ink,width+4); path(p,pts,C.dark,width);
  const [a,b] = pts; line(p,[a[0]-1,a[1]-1],[b[0]-1,b[1]-1],C.mid,Math.max(2,width-5));
}
function cloud(p: Pixels, x: number, y: number, r = 5) {
  ellipse(p,x-r-1,y-r-1,r*2+2,r*2+2,C.ink);
  ellipse(p,x-r,y-r,r*2,r*2,C.cloudShade);
  ellipse(p,x-r+1,y-r,r*2-2,r*2-2,C.cloud);
  p.r(x-r+2,y-r+1,Math.max(1,r-1),1,C.cloudWhite);
  // Curled inner line, not a random texture.
  path(p,[[x-2,y],[x-2,y-2],[x,y-3],[x+2,y-2],[x+2,y],[x+1,y+1],[x-1,y+1]],C.swirl,1);
}
function hand(p: Pixels, x: number, y: number, open: boolean) {
  ellipse(p,x-5,y-4,11,9,C.ink); ellipse(p,x-4,y-3,9,7,C.mid);
  if (open) {
    for (const [dx,dy] of [[-4,-3],[-1,-5],[2,-5],[5,-3]] as Point[]) {
      p.r(x+dx,y+dy,2,4,C.ink).r(x+dx,y+dy,1,3,C.light);
    }
  } else {
    for (let i = -3; i <= 3; i += 2) p.r(x+i,y-1,1,3,C.light);
  }
  p.r(x-3,y+2,5,1,C.dark);
  // A separated thumb on the inner edge, not a featureless glove.
  p.r(x-6,y,2,3,C.ink).r(x-5,y,2,2,C.light);
}
function foot(p: Pixels, x: number, y: number, flip = false) {
  ellipse(p,x-6,y-3,13,7,C.ink); ellipse(p,x-5,y-2,11,5,C.mid);
  p.r(x-5,y+1,11,1,C.dark);
  for (let i = -3; i <= 3; i += 3) p.r(x+i+(flip ? -1 : 0),y,2,1,C.cloudShade);
}
function shorts(p: Pixels, x: number, y: number, stance: "upright" | "crouch" | "air") {
  const shape: Point[] = stance === "upright" ? [[x-10,y],[x+10,y],[x+12,y+9],[x+3,y+11],[x,y+6],[x-4,y+11],[x-12,y+8]]
    : stance === "crouch" ? [[x-11,y],[x+9,y-1],[x+15,y+6],[x+7,y+9],[x+1,y+5],[x-7,y+10],[x-15,y+6]]
    : [[x-10,y],[x+10,y-2],[x+15,y+5],[x+8,y+10],[x+1,y+5],[x-7,y+10],[x-14,y+7]];
  polygon(p,shape,C.ink);
  const inner: Point[] = shape.map(([a,b])=>[a + (a < x ? 1 : -1), b + (b < y+4 ? 1 : -1)] as Point);
  polygon(p,inner,C.cloudShade);
  line(p,[x-8,y+1],[x-10,y+6],C.cloud,3); line(p,[x+4,y],[x+9,y+5],C.cloud,3);
  path(p,[[x-8,y+3],[x-6,y+7]],C.swirl,1); path(p,[[x+8,y+3],[x+10,y+6]],C.swirl,1);
  p.r(x-10,y-1,20,3,C.ink).r(x-9,y-1,18,2,C.sash).r(x-8,y-1,15,1,C.cloudWhite);
  p.r(x+6,y,4,3,C.cloud).r(x+8,y+2,3,4,C.sashShade).r(x+9,y+3,4,3,C.cloud);
}
function head(p: Pixels, x: number, y: number, expression: "fang" | "snarl" | "roar") {
  // Merge the puffs before outlining, as the existing Gear 5 sprite does:
  // shared boundaries stay clean instead of reading like a segmented helmet.
  const puffs: readonly (readonly [number, number, number])[] = expression === "snarl"
    ? [[-13,-3,5],[-11,-10,6],[-5,-14,6],[2,-14,6],[9,-11,6],[13,-5,6],[13,2,5]]
    : expression === "roar"
      ? [[-15,-5,5],[-12,-12,6],[-6,-15,6],[1,-14,6],[8,-12,6],[12,-6,6],[13,1,5]]
      : [[-11,-4,6],[-8,-11,6],[-2,-14,6],[5,-13,6],[11,-8,6],[13,-1,5],[-13,3,5]];
  const hair = new Map<string, number>();
  puffs.forEach(([dx,dy,r], i) => {
    for (let yy=-r; yy<=r; yy++) for (let xx=-r; xx<=r; xx++) {
      if (xx*xx+yy*yy <= r*r+r/2 && !hair.has(`${x+dx+xx},${y+dy+yy}`)) hair.set(`${x+dx+xx},${y+dy+yy}`,i);
    }
  });
  // Flame-like tips joined to the hair mass; each treatment has a different
  // swept contour instead of reusing a perfectly round Gear 5 silhouette.
  const tips = expression === "roar" ? [[-15,-15],[-9,-22],[-2,-21],[5,-19]]
    : expression === "snarl" ? [[-10,-20],[-4,-23],[3,-22],[10,-17]]
      : [[-10,-18],[-4,-23],[3,-23],[10,-18]];
  for (const [dx,dy] of tips) for (let row=0;row<5;row++) for (let col=-Math.floor(row/2);col<=Math.floor(row/2);col++)
    hair.set(`${x+dx+col},${y+dy+row}`,0);
  for (const key of hair.keys()) {
    const [px,py]=key.split(",").map(Number);
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if (!hair.has(`${px+dx},${py+dy}`)) p.under(px+dx,py+dy,1,1,C.ink);
  }
  for (const [key,i] of hair) {
    const [px,py]=key.split(",").map(Number), [dx,dy,r]=puffs[i];
    const shadow=py>y+dy+r*.48 || !hair.has(`${px},${py+1}`);
    p.r(px,py,1,1,shadow ? C.cloudShade : px<x+dx-r*.45 && py<y+dy ? C.cloudWhite : C.cloud);
  }
  for (const [dx,dy] of [[-10,-6],[-7,-13],[1,-16],[9,-11],[13,-3],[-13,1]] as Point[]) {
    path(p,[[x+dx-2,y+dy],[x+dx-2,y+dy-2],[x+dx,y+dy-3],[x+dx+2,y+dy-2],[x+dx+2,y+dy],[x+dx,y+dy+1],[x+dx-1,y+dy]],C.swirl,1);
  }
  // Dark face, ears, soft cheek highlight and one clean heavy jaw.
  ellipse(p,x-13,y-7,26,21,C.ink); ellipse(p,x-12,y-6,24,19,C.mid);
  ellipse(p,x-10,y-5,20,17,C.dark); ellipse(p,x-15,y-2,5,7,C.ink);ellipse(p,x-14,y-1,3,5,C.mid);
  ellipse(p,x+10,y-2,5,7,C.ink);ellipse(p,x+11,y-1,3,5,C.mid);
  p.r(x-10,y-2,2,7,C.mid).r(x+8,y-2,2,7,C.mid).r(x-5,y-5,10,2,C.light);
  // Angled brows with luminous eyes that survive small sizes.
  line(p,[x-8,y-4],[x-3,y-1],C.ink,2);line(p,[x+8,y-4],[x+3,y-1],C.ink,2);
  p.r(x-7,y,4,2,C.tooth).r(x+3,y,4,2,C.tooth).r(x-5,y,1,2,C.ink).r(x+4,y,1,2,C.ink);
  p.r(x-7,y+1,1,1,C.cloudWhite).r(x+6,y+1,1,1,C.cloudWhite);
  p.r(x-1,y+2,3,2,C.light).r(x,y+3,2,1,C.ink);
  if (expression === "roar") {
    ellipse(p,x-8,y+4,16,9,C.ink);ellipse(p,x-6,y+5,12,7,C.mouth);
    p.r(x-5,y+5,10,2,C.tooth).r(x-4,y+9,8,2,C.tongue);
    p.r(x-5,y+7,2,2,C.tooth).r(x+3,y+7,2,2,C.tooth);
  } else {
    polygon(p,[[x-9,y+4],[x-5,y+9],[x+4,y+9],[x+9,y+4],[x+5,y+5],[x-4,y+5]],C.ink);
    p.r(x-6,y+5,12,1,C.tooth);
    for (let tx=-5; tx<=4; tx+=3) p.r(x+tx,y+6,2,1,C.tooth).r(x+tx,y+7,1,1,C.tooth);
    p.r(x-7,y+4,2,3,C.tooth).r(x+5,y+4,2,3,C.tooth);
    if (expression === "snarl") p.r(x+6,y+4,2,2,C.tooth);
  }
  // Asymmetric hair curls and fringe, connecting the brow to the upper cloud.
  polygon(p,[[x-11,y-7],[x-10,y-11],[x-7,y-13],[x-3,y-12],[x-1,y-9],[x+1,y-13],[x+5,y-14],[x+9,y-11],[x+11,y-7],[x+8,y-5],[x+5,y-7],[x+2,y-5],[x-1,y-8],[x-4,y-5],[x-7,y-7],[x-9,y-5]],C.cloud);
  path(p,[[x-8,y-10],[x-7,y-12],[x-5,y-12],[x-4,y-10],[x-5,y-9]],C.swirl,1);
  path(p,[[x+3,y-11],[x+5,y-12],[x+7,y-10],[x+6,y-9]],C.swirl,1);
}
function torso(p: Pixels, x: number, y: number, lean: number) {
  polygon(p,[[x-11,y],[x+9,y-1],[x+12+lean,y+7],[x+8+lean,y+17],[x-8+lean,y+17],[x-13,y+7]],C.ink);
  polygon(p,[[x-9,y+1],[x+8,y],[x+10+lean,y+7],[x+7+lean,y+15],[x-7+lean,y+15],[x-11,y+7]],C.dark);
  path(p,[[x-8,y+3],[x-4,y+5],[x-1,y+4]],C.mid,2);path(p,[[x+7,y+2],[x+4,y+5],[x+1,y+4]],C.mid,2);
  line(p,[x-7,y+8],[x-4,y+14],C.mid,1); line(p,[x+7,y+8],[x+5,y+14],C.mid,1);
  line(p,[x-3,y+6],[x+3,y+12],C.sashShade,1);line(p,[x+3,y+6],[x-3,y+12],C.sashShade,1);
}
function vanguard(): Pixels {
  const p=new Pixels(78,82);
  // Curved tail behind the left side, with a light rim and a clearly open tip.
  limb(p,[[31,57],[17,59],[9,53],[9,44],[13,41]],6);
  path(p,[[27,57],[17,57],[11,52],[11,46],[13,44]],C.light,1);
  // A continuous curling cloud scarf, not isolated white discs.
  path(p,[[26,33],[21,35],[18,40],[17,45]],C.ink,8);
  path(p,[[26,33],[21,35],[18,40],[17,45]],C.cloudShade,6);
  path(p,[[25,33],[21,35],[19,40],[18,44]],C.cloud,3);
  path(p,[[52,33],[57,35],[60,39],[62,44]],C.ink,8);
  path(p,[[52,33],[57,35],[60,39],[62,44]],C.cloudShade,6);
  path(p,[[53,33],[57,35],[59,39],[61,43]],C.cloud,3);
  cloud(p,24,36,4);cloud(p,54,36,4);
  limb(p,[[33,58],[27,67],[23,73]],8); limb(p,[[46,58],[52,67],[55,73]],8);foot(p,22,74);foot(p,56,74,true);
  limb(p,[[30,40],[21,47],[17,52]],8);limb(p,[[48,40],[57,47],[61,52]],8);
  torso(p,39,37,0);shorts(p,39,56,"upright");hand(p,17,54,true);hand(p,61,54,true);
  cloud(p,20,48,3);cloud(p,58,48,3);head(p,39,24,"fang");
  return p;
}
function predator(): Pixels {
  const p=new Pixels(88,82);
  // Compact four-limbed crouch with a long tail arcing high behind his back.
  limb(p,[[33,61],[20,56],[13,46],[15,35],[22,32],[28,37]],6);line(p,[15,40],[17,35],C.light,1);
  cloud(p,31,48,5);cloud(p,56,43,5);cloud(p,63,48,4);
  limb(p,[[37,64],[25,68],[17,73]],8);limb(p,[[48,63],[61,68],[70,73]],8);foot(p,16,74);foot(p,71,74);
  limb(p,[[38,49],[30,58],[24,68]],8);limb(p,[[55,48],[65,56],[72,66]],8);
  torso(p,46,48,-3);shorts(p,41,61,"crouch");hand(p,23,69,true);hand(p,73,68,true);
  cloud(p,25,64,3);cloud(p,70,63,3);head(p,51,33,"snarl");
  return p;
}
function storm(): Pixels {
  const p=new Pixels(92,84);
  // Dynamic upstroke: the tip is held by a distinct hand, with the lightning
  // extending behind the grip and out of the figure's silhouette.
  polygon(p,[[74,8],[66,26],[71,25],[66,42],[81,21],[76,22],[83,7]],C.ink);
  polygon(p,[[75,10],[68,24],[73,23],[69,38],[79,21],[74,23],[81,9]],C.bolt);
  path(p,[[76,12],[72,22],[76,21]],C.boltLight,1);
  limb(p,[[39,61],[23,60],[14,55],[13,46],[18,42]],6);line(p,[14,49],[15,46],C.light,1);
  cloud(p,31,44,5);cloud(p,55,39,5);cloud(p,61,41,4);
  limb(p,[[42,61],[31,68],[26,75]],8);limb(p,[[52,60],[64,64],[72,69]],8);foot(p,25,76);foot(p,73,70);
  limb(p,[[35,44],[25,52],[22,60]],8);limb(p,[[55,42],[65,36],[72,30]],8);
  torso(p,46,43,-1);shorts(p,46,59,"air");hand(p,22,61,true);hand(p,72,30,false);
  cloud(p,24,57,3);cloud(p,69,34,3);head(p,44,28,"roar");
  return p;
}

const builders: Record<BeastVariant, () => Pixels> = { vanguard, predator, storm };
export const BEAST_VARIANTS = [
  { id: "vanguard", name: "Vanguard", description: "Front-facing, open hands and upright feral guard." },
  { id: "predator", name: "Predator", description: "Low, asymmetric animal crouch; no weapon." },
  { id: "storm", name: "Storm", description: "Airborne diagonal with a hand-held lightning weapon." },
] as const;
export function buildBeastStudy(id: BeastVariant): RunnerSprite {
  const p = builders[id]();
  // A compact, static edge treatment for fair Mythic comparisons; the body
  // must remain readable without relying on a large aura or animation.
  p.aura("#d6d6c4", "#6b7885", 2);
  return { ...p.finish(), scale: 2, bleed: 2 };
}
