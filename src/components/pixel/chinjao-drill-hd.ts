import { Pixels, type Pose, type RunnerSprite } from "./kit";
import { shapeAura } from "./mythic-hd";

// Prime / Awakened Mythic Don Chinjao ("Chinjao the Drill", 12th Leader of the Happo Navy):
// faithful to his awakened Drill Dragon form — steep needle-sharp conical Drill Skull rising from
// his cranium, "12" Happo Navy brow tattoo, colossal billowing white dragon-flame beard curling
// upward into 10 sharp tips, fierce glaring eyes & compact gritted snarl, massive round kung-fu
// grandmaster belly framed by his dark-green tangzhuang vest with cream lapels, rolled cuffs &
// wooden frog toggles, huge veined forearms & low-slung Hasshoken fists, wide yellow horse-stance
// trousers, plus a 4-frame supersonic Hasshoken drill-cone aura, branching black-crimson
// Conqueror's Haki lightning, and shattered Ice Continent glacier spires.
const C = {
  ink: "#140d18",
  // Warm sunlit martial-arts skin tones
  skinSpec: "#fff3e3",
  skinHi: "#fbe0c2",
  skinL: "#efc098",
  skin: "#df9f72",
  skinD: "#bc784f",
  skinDD: "#915334",
  // Happo Navy "12" temple tattoo
  tattoo: "#252964",
  tattooL: "#434996",
  // Lush cel-shaded snowy Dragon-Flame beard (matching anime ice-blue shadow tones)
  beardHi: "#ffffff",
  beard: "#f0f5fc",
  beardMid: "#c7d6eb",
  beardD: "#94abc9",
  beardDD: "#6982a3",
  // Happo Navy emerald tangzhuang vest + cream trim + wooden frog toggles
  vestHi: "#48ad76",
  vestL: "#2e8857",
  vest: "#1c633d",
  vestD: "#124228",
  vestDD: "#0b2918",
  trimHi: "#ffffff",
  trim: "#f5efe0",
  trimD: "#cfc5ae",
  toggleL: "#fbd576",
  toggle: "#c99235",
  toggleD: "#875b17",
  // Dark brown martial-arts sash
  sashL: "#735138",
  sash: "#4f3624",
  sashD: "#301f14",
  // Bright golden-yellow kung-fu trousers & dark-brown slippers
  pantsHi: "#fef08a",
  pantsL: "#facc15",
  pants: "#eab308",
  pantsD: "#b87e04",
  pantsDD: "#7c5205",
  sock: "#f8fafc",
  sockD: "#cbd5e1",
  shoeL: "#66452e",
  shoe: "#432c1d",
  shoeD: "#26170e",
  // Facial features
  white: "#ffffff",
  toothShade: "#cbd5e1",
  eyeSpark: "#ff2e55",
} as const;

type Pt = readonly [number, number];

function build(pose: Pose, frame: number): RunnerSprite {
  const W = 68, H = 72;
  const p = new Pixels(W, H);
  const set = (x: number, y: number, c: string) => {
    if (x >= 0 && y >= 0 && x < W && y < H) p.r(x, y, 1, 1, c);
  };
  const span = (y: number, x0: number, x1: number, c: string) => {
    if (y < 0 || y >= H) return;
    const a = Math.max(0, Math.round(x0)), b = Math.min(W - 1, Math.round(x1));
    if (b >= a) p.r(a, y, b - a + 1, 1, c);
  };
  const disc = (cx: number, cy: number, r: number, c: string) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) set(x, y, c);
  };
  const ellipse = (cx: number, cy: number, rx: number, ry: number, c: string) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) set(x, y, c);
  };
  const line = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    let x = Math.round(x0), y = Math.round(y0);
    const tx = Math.round(x1), ty = Math.round(y1);
    const dx = Math.abs(tx - x), dy = -Math.abs(ty - y);
    const sx = x < tx ? 1 : -1, sy = y < ty ? 1 : -1;
    let err = dx + dy;
    while (true) {
      set(x, y, c);
      if (x === tx && y === ty) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  };
  const polygon = (pts: readonly Pt[], c: string) => {
    const minY = Math.max(0, Math.floor(Math.min(...pts.map(pt => pt[1]))));
    const maxY = Math.min(H - 1, Math.ceil(Math.max(...pts.map(pt => pt[1]))));
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) span(y, Math.ceil(xs[i]), Math.floor(xs[i + 1]), c);
    }
  };
  const mx = (x: number) => W - 1 - x; // center = 33.5 (33 | 34)
  const move = pose === -1 ? 0 : pose === 0 ? -2 : 2;
  const liftL = pose === 0 ? 1 : 0;
  const liftR = pose === 1 ? 1 : 0;

  // =========================================================================
  // 1. WIDE KUNG-FU HORSE STANCE ("MABU"): BAGGY YELLOW PANTS, SOCKS, SLIPPERS
  // =========================================================================
  const drawLeg = (side: -1 | 1) => {
    const shift = side === -1 ? move : -move;
    const lift = side === -1 ? liftL : liftR;
    const tr = (x: number) => (side === -1 ? x + shift : mx(x) + shift);
    const polySide = (pts: readonly Pt[], c: string) =>
      polygon(pts.map(([x, y]) => [tr(x), y - lift] as const), c);

    // Plump, rounded baggy kung-fu horse-stance trousers (matching Ref 1 & Ref 2!)
    polySide([[31, 53], [19, 53], [14, 57], [14, 62], [16, 64], [21, 64], [24, 60], [27, 58], [32, 57]], C.ink);
    polySide([[30, 54], [20, 54], [15, 57], [15, 62], [17, 63], [20, 63], [23, 59], [27, 57], [31, 56]], C.pants);
    polySide([[26, 54], [20, 55], [16, 57], [16, 61], [19, 61], [22, 57]], side === -1 ? C.pantsL : C.pantsD);
    if (side === -1) {
      set(tr(17), 57 - lift, C.pantsHi); set(tr(18), 57 - lift, C.pantsHi);
      set(tr(16), 58 - lift, C.pantsHi); set(tr(17), 58 - lift, C.pantsHi);
      line(tr(21), 58 - lift, tr(20), 62 - lift, C.pantsD);
    } else {
      set(tr(18), 57 - lift, C.pantsL); set(tr(17), 58 - lift, C.pantsL);
      line(tr(16), 58 - lift, tr(17), 62 - lift, C.pantsDD);
    }
    // Gathered ankle cuff + white kung-fu sock + outward-angled dark-brown slipper
    const ax0 = Math.min(tr(16), tr(20)), ax1 = Math.max(tr(16), tr(20));
    span(64 - lift, ax0, ax1, C.pantsD);
    span(65 - lift, ax0, ax1, C.sock);
    span(66 - lift, ax0, ax1, C.sockD);
    const sx0 = Math.min(tr(12), tr(21)), sx1 = Math.max(tr(12), tr(21));
    span(67 - lift, sx0 + 1, sx1 - 1, C.ink);
    span(68 - lift, sx0, sx1, C.shoe);
    span(69 - lift, sx0, sx1, C.shoeD);
    span(70 - lift, sx0, sx1, C.ink);
    span(67 - lift, Math.min(tr(16), tr(19)), Math.max(tr(16), tr(19)), C.sock);
    span(68 - lift, Math.min(tr(13), tr(16)), Math.max(tr(13), tr(16)), C.shoeL);
  };
  drawLeg(-1);
  drawLeg(1);
  // Deep curved horse-stance seat between thighs
  polygon([[24, 53], [43, 53], [40, 58], [34, 59], [27, 58]], C.pants);
  span(57, 27, 40, C.pantsD);
  span(58, 28, 39, C.pantsDD);
  span(59, 28, 39, C.ink);

  // =========================================================================
  // 2. MASSIVE ROUND GRANDMASTER BELLY, GREEN TANGZHUANG VEST, LAPELS & SASH
  // =========================================================================
  // Outer barrel torso & green tangzhuang jacket silhouette (wide round belly like Ref 1 & Ref 2!)
  ellipse(33.5, 44, 17.5, 11.5, C.ink);
  ellipse(33.5, 44, 16.5, 10.5, C.vest);
  // Broad shoulders seamlessly joining the sleeves
  for (let y = 32; y <= 39; y++) span(y, 16, 51, C.vest);

  // Huge round smooth kung-fu belly in the open front of the vest (NO six-pack grid — true Chinjao!)
  ellipse(33.5, 44.5, 11.2, 9.5, C.skin);
  // Smooth spherical sunlit belly shading: warm upper-left sheen, soft curved lower-right shadow
  for (let y = 36; y <= 52; y++) {
    for (let x = 22; x <= 45; x++) {
      const nx = (x - 33.5) / 11.2, ny = (y - 44.5) / 9.5;
      if (nx * nx + ny * ny > 1) continue;
      const light = -nx * 0.65 - ny * 0.55;
      const col = light > 0.36 ? C.skinHi : light > 0.1 ? C.skinL : light > -0.28 ? C.skin : light > -0.55 ? C.skinD : C.skinDD;
      set(x, y, col);
    }
  }
  // Subtle navel mark just above the brown sash (Ref 1 & Ref 2)
  set(33, 49, C.skinDD); set(34, 49, C.skinD);

  // Curved green tangzhuang side panels hugging his round belly + cream-white lapels!
  for (let y = 33; y <= 52; y++) {
    const t = (y - 43) / 10;
    // Open front widens gracefully around his round belly, then tapers slightly at the sash
    const innerHalf = Math.round(10.5 - t * t * 2.2);
    const outerHalf = Math.round(16.5 - Math.max(0, y - 46) * 0.4);
    const lx0 = 33 - outerHalf, lx1 = 33 - innerHalf;
    const rx0 = 34 + innerHalf, rx1 = 34 + outerHalf;
    if (lx1 >= lx0) {
      span(y, lx0, lx1, C.vest);
      set(lx0, y, C.ink);
      if (lx0 + 1 <= lx1 - 2) set(lx0 + 1, y, C.vestHi);
      if (lx0 + 2 <= lx1 - 2) set(lx0 + 2, y, C.vestL);
      // Cream-white lapel trim along the curved inner edge
      set(lx1 - 1, y, C.trimHi);
      set(lx1, y, C.trimD);
    }
    if (rx1 >= rx0) {
      span(y, rx0, rx1, C.vest);
      set(rx1, y, C.ink);
      if (rx1 - 1 >= rx0 + 2) set(rx1 - 1, y, C.vestDD);
      if (rx1 - 2 >= rx0 + 2) set(rx1 - 2, y, C.vestD);
      // Cream-white lapel trim along the curved inner edge
      set(rx0, y, C.trimD);
      set(rx0 + 1, y, C.trim);
    }
  }
  // Wooden frog-toggle buttons ("pankou") along viewer's right green lapel (Ref 1 & Ref 2)
  for (const [ty, tx] of [[41, 46], [45, 46], [49, 45]] as const) {
    set(tx, ty, C.toggleL); set(tx + 1, ty, C.toggle); set(tx + 2, ty, C.toggleD);
  }

  // Curved dark-brown martial-arts waist sash hugging under his round belly + hip knot & tails!
  for (let x = 19; x <= 48; x++) {
    const sag = Math.round(1.8 - ((x - 33.5) / 14.5) ** 2 * 1.8);
    const sy = 51 + sag;
    set(x, sy - 1, C.ink);
    set(x, sy, C.sashL);
    set(x, sy + 1, C.sash);
    set(x, sy + 2, C.sashD);
    set(x, sy + 3, C.ink);
  }
  // Knotted sash tails on his left hip (viewer's right, x = 41..47, matching Ref 1 & Ref 2!)
  for (let y = 51; y <= 54; y++) span(y, 41, 45, y === 51 ? C.sashL : C.sash);
  polygon([[41, 54], [43, 54], [42, 60], [40, 59]], C.sash);
  polygon([[44, 54], [46, 54], [48, 59], [46, 60]], C.sashD);
  line(41, 55, 41, 59, C.sashL);

  // =========================================================================
  // 3. WIDE-ARCING MUSCULAR ARMS, ROLLED CUFFS, VEINED FOREARMS & LOW-SLUNG FISTS (Ref 2!)
  // =========================================================================
  const drawArm = (side: -1 | 1) => {
    const tr = (x: number) => (side === -1 ? x : mx(x));
    const polySide = (pts: readonly Pt[], c: string) =>
      polygon(pts.map(([x, y]) => [tr(x), y] as const), c);

    // Broad green short sleeve over deltoid
    polySide([[18, 32], [10, 34], [7, 39], [16, 41]], C.ink);
    polySide([[18, 33], [11, 35], [8, 38], [16, 40]], side === -1 ? C.vestL : C.vest);
    if (side === -1) line(tr(11), 35, tr(16), 33, C.vestHi);
    else line(tr(10), 37, tr(16), 39, C.vestD);

    // Thick rolled cream-white sleeve cuff angled across the bicep (Ref 1 & Ref 2!)
    polySide([[7, 38], [16, 40], [15, 42], [6, 40]], C.trim);
    line(tr(7), 38, tr(16), 40, C.trimHi);
    line(tr(6), 40, tr(15), 42, C.trimD);

    // Massive bulging forearm sweeping wide & downward beside the round belly (y = 40..50)
    polySide([[6, 40], [15, 42], [14, 50], [5, 50], [3, 45]], C.ink);
    polySide([[7, 41], [14, 42], [13, 49], [6, 49], [4, 45]], C.skin);
    // Sunlit outer forearm muscle + Y-shaped popping forearm veins (Ref 2!)
    for (let y = 42; y <= 48; y++) {
      set(tr(5), y, side === -1 ? C.skinHi : C.skinD);
      set(tr(6), y, side === -1 ? C.skinL : C.skin);
      set(tr(13), y, C.skinDD);
    }
    // Crisp anatomical forearm vein fork
    line(tr(9), 42, tr(8), 46, C.skinHi);
    line(tr(10), 42, tr(9), 46, C.skinDD);
    set(tr(7), 44, C.skinHi); set(tr(7), 45, C.skinDD);
    set(tr(10), 45, C.skinHi); set(tr(11), 46, C.skinDD);

    // Giant clenched martial-arts fist hanging low at hip level (y = 48..55, Ref 2!)
    polySide([[5, 48], [14, 48], [15, 54], [12, 55], [6, 55], [4, 52]], C.ink);
    polySide([[6, 49], [13, 49], [14, 53], [12, 54], [6, 54], [5, 52]], C.skin);
    // Knuckle highlights, curled finger creases & tucked thumb facing inward
    span(49, Math.min(tr(6), tr(12)), Math.max(tr(6), tr(12)), side === -1 ? C.skinHi : C.skinL);
    set(tr(7), 50, C.skinSpec); set(tr(10), 50, C.skinSpec);
    for (const kx of [7, 9, 11]) set(tr(kx), 53, C.skinDD);
    span(52, Math.min(tr(6), tr(12)), Math.max(tr(6), tr(12)), C.skinD);
    // Thumb locked firmly on inner side of fist
    set(tr(13), 50, C.skinL); set(tr(13), 51, C.skinL); set(tr(12), 51, C.skinDD);
  };
  drawArm(-1);
  drawArm(1);

  // =========================================================================
  // 4. COLOSSAL BILLOWING WHITE DRAGON-FLAME BEARD MANE (Ref 2!)
  // =========================================================================
  // First: lush, voluminous rounded flame-beard base across his upper chest (y = 28..42, x = 16..51)
  ellipse(33.5, 34.5, 16.5, 8.2, C.ink);
  ellipse(33.5, 34.5, 15.5, 7.2, C.beard);
  // Lower scalloped flame-lock shadow waves along the bottom of the beard (matching Ref 2!)
  for (let x = 19; x <= 48; x++) {
    const wave = Math.round(Math.sin((x - 19) * 0.55) * 1.1);
    set(x, 40 + wave, C.beardMid);
    set(x, 41 + wave, C.beardD);
    set(x, 42 + wave, C.ink);
  }

  // Helper for lush, S-curved upward-flaring dragon-flame beard locks with cel-shaded grooves
  const flameLock = (x0: number, y0: number, cx1: number, cy1: number, x1: number, y1: number, r0: number, r1: number) => {
    const steps = 30;
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx1 + t * t * x1;
      const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy1 + t * t * y1;
      const r = r0 + (r1 - r0) * Math.pow(t, 0.8);
      pts.push([x, y, r]);
    }
    for (const [x, y, r] of pts) disc(x, y, r + 0.75, C.ink);
    for (const [x, y, r] of pts) disc(x, y, Math.max(0.45, r), C.beard);
    for (let i = 2; i < pts.length; i++) {
      const [x, y, r] = pts[i];
      set(Math.round(x), Math.round(y - r * 0.45), C.beardHi);
      if (r >= 1.1 && i < steps - 3) set(Math.round(x), Math.round(y + r * 0.55), C.beardMid);
    }
    set(Math.round(x1), Math.round(y1), C.beardHi);
  };

  // Symmetrical 5 pairs of upward-curling Dragon-Mane Flame Locks (matching Ref 2's lush silhouette!)
  for (const s of [-1, 1] as const) {
    const tx = (x: number) => (s === -1 ? x : mx(x));
    // Outer lower-mid sweep
    flameLock(tx(21), 37, tx(12), 35, tx(10), 27, 2.5, 0.5);
    // Wide mid dragon-wing curl
    flameLock(tx(22), 36, tx(11), 31, tx(8), 20, 2.7, 0.45);
    // Tallest outer-shoulder flame horn rising past the temples!
    flameLock(tx(24), 35, tx(14), 27, tx(13), 13, 2.8, 0.45);
    // Inner cheek-framing upward flame lock!
    flameLock(tx(26), 35, tx(19), 28, tx(18), 16, 2.4, 0.45);
    // Lush vertical chest lock curving inward-then-up
    flameLock(tx(29), 39, tx(24), 35, tx(22), 25, 2.2, 0.6);
  }
  // Re-unify the lush snowy beard body across the chin so interior ink lines become soft cel-grooves!
  ellipse(33.5, 35.5, 13.2, 5.6, C.beard);
  ellipse(33.5, 34.5, 11.5, 4.4, C.beardHi);
  // Crisp vertical anime cel-shading lock grooves across the billowing white beard (Ref 2!)
  for (const [gx0, gy0, gx1, gy1] of [
    [22, 31, 24, 39], [26, 32, 27, 40], [31, 33, 31, 41],
    [36, 33, 36, 41], [41, 32, 40, 40], [45, 31, 43, 39],
  ] as const) {
    line(gx0, gy0, gx1, gy1, C.beardMid);
    set(gx1, gy1, C.beardD);
  }

  // =========================================================================
  // 5. STEEP NEEDLE-SHARP DRILL DRAGON SKULL, "12" TATTOO & FIERCE FACE (Ref 2!)
  // =========================================================================
  // Compact, powerful cranium & cheekbones nestled inside the giant beard mane (x = 25..42, y = 18..31)
  ellipse(33.5, 24.5, 9.0, 7.5, C.ink);
  ellipse(33.5, 24.5, 8.0, 6.5, C.skin);
  for (let y = 20; y <= 29; y++) {
    set(26, y, C.skinL);
    set(41, y, C.skinDD); set(40, y, C.skinD);
  }

  // THE ICONIC SPEAR-SHARP CONICAL DRILL SKULL (y = 1..20):
  // Curves concavely from his rounded skull dome (half-width 7.4 at y = 20) into a tall, slender,
  // lethal needle-pointed flesh-tan drill cone (width 1–2px at y = 1..3), DEAD-ON to Ref 2!
  for (let y = 1; y <= 20; y++) {
    const t = (y - 1) / 19; // 0 at needle tip (y=1), 1 at forehead dome (y=20)
    const half = 0.25 + Math.pow(t, 1.45) * 7.2;
    const x0 = Math.round(33.5 - half), x1 = Math.round(33.5 + half);
    span(y, x0 - 1, x1 + 1, C.ink);
    for (let x = x0; x <= x1; x++) {
      const u = x1 === x0 ? 0.2 : (x - x0) / (x1 - x0);
      const col = y <= 2 ? C.skinSpec
        : u < 0.22 ? C.skinSpec
        : u < 0.45 ? C.skinHi
        : u < 0.72 ? C.skin
        : u < 0.88 ? C.skinD : C.skinDD;
      set(x, y, col);
    }
    // Helical Hasshoken pressure-gleam ridge spiraling up the drill!
    if (y >= 5 && y <= 17 && x1 - x0 >= 3) {
      const sx = x0 + 1 + ((y * 2) % Math.max(2, x1 - x0 - 1));
      if (sx < x1) set(sx, y, C.skinSpec);
    }
  }
  // Razor ink tip cap at y = 0
  set(33, 0, C.ink); set(34, 0, C.ink);

  // Authentic "12" Happo Navy tattoo cleanly inside his left forehead skin (viewer's right, y = 18..21, x = 35..38)
  for (let y = 18; y <= 21; y++) set(35, y, C.tattoo);
  set(34, 19, C.tattooL);
  span(18, 37, 38, C.tattoo);
  set(38, 19, C.tattoo);
  span(20, 37, 38, C.tattooL);
  set(37, 20, C.tattoo);
  span(21, 37, 38, C.tattoo);

  // Deep furrowed brow creases above the bridge of the nose (Ref 2)
  set(32, 21, C.skinDD); set(35, 22, C.skinDD);
  set(33, 22, C.skinDD); set(34, 22, C.skinDD);

  // Long sweeping white dragon eyebrows flaring outward & upward past his temples!
  line(31, 22, 20, 17, C.ink); line(36, 22, 47, 17, C.ink);
  line(31, 21, 20, 16, C.beardHi); line(31, 22, 21, 18, C.beard);
  line(36, 21, 47, 16, C.beardHi); line(36, 22, 46, 18, C.beard);

  // Fierce glaring white eyes (y = 23..25): bright unmistakable sclera + sharp dark pinpoint pupil!
  span(23, 27, 31, C.ink); span(23, 36, 40, C.ink);
  for (let y = 24; y <= 25; y++) {
    set(26, y, C.ink); span(y, 27, 31, C.white); set(32, y, C.ink);
    set(35, y, C.ink); span(y, 36, 40, C.white); set(41, y, C.ink);
  }
  span(26, 27, 31, C.skinDD); span(26, 36, 40, C.skinDD);
  // Pinpoint glaring pupils centered cleanly inside the white sclera + subtle crimson Haki glint
  set(29, 24, C.ink); set(29, 25, C.ink); set(28, 24, C.eyeSpark);
  set(38, 24, C.ink); set(38, 25, C.ink); set(39, 24, C.eyeSpark);

  // Sculpted broad martial-arts nose (y = 25..27)
  set(33, 25, C.skinHi); set(34, 25, C.skinD);
  set(33, 26, C.skinHi); set(34, 26, C.skinD);
  span(27, 32, 35, C.skinL); set(31, 27, C.skinDD); set(36, 27, C.skinDD);

  // Sweeping white mustache wings arching outward from under the nose into the dragon beard!
  flameLock(32, 28, 25, 27, 18, 24, 1.25, 0.45);
  flameLock(35, 28, 42, 27, 49, 24, 1.25, 0.45);

  // Clean, ferocious clenched white-teeth snarl nestled in the beard (y = 28..31, x = 28..39 — Ref 2!)
  for (let y = 28; y <= 31; y++) span(y, 28, 39, C.ink);
  span(29, 29, 38, C.white);
  span(30, 29, 38, C.white);
  // Subtle cel-shaded bite line & tooth divisions so the clenched grin reads super crisp at every scale
  for (const tx of [31, 34, 36]) set(tx, 29, C.toothShade);
  span(30, 29, 38, C.toothShade);
  set(30, 30, C.white); set(32, 30, C.white); set(33, 30, C.white); set(35, 30, C.white); set(37, 30, C.white);

  // Final crisp silhouette outline pass
  const edge: Pt[] = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (!p.filled(x, y) && (p.filled(x + 1, y) || p.filled(x - 1, y) || p.filled(x, y + 1) || p.filled(x, y - 1))) {
      edge.push([x, y]);
    }
  }
  for (const [x, y] of edge) set(x, y, C.ink);

  // =========================================================================
  // 6. 4-FRAME MYTHIC AURA: STANDARD SILHOUETTE-HUGGING MYTHIC FLAME GLOW
  // =========================================================================
  const body = p.cells.map(row => row.map(c => c !== "."));
  const before = p.cells.map(row => row.slice());
  const pad = shapeAura(p, body, "#ff2e55", frame);

  const layers = {
    body: p.cells.map((row, y) => row.map((c, x) => (before[y - pad]?.[x - pad] ?? ".") === "." ? "." : c).join("")),
    aura: p.cells.map((row, y) => row.map((c, x) => (before[y - pad]?.[x - pad] ?? ".") === "." ? c : ".").join("")),
  };
  return { ...p.finish(26 + pad, pad), scale: 2, layers };
}

const cache = new Map<string, RunnerSprite>();
export function chinjaoDrillHd(frame = 0, pose: Pose = -1): RunnerSprite {
  const key = `${pose}:${frame}`;
  let sprite = cache.get(key);
  if (!sprite) {
    sprite = build(pose, frame);
    cache.set(key, sprite);
  }
  return sprite;
}

const runnerCache = new Map<Pose, RunnerSprite>();
export function chinjaoDrillRunner(pose: Pose): RunnerSprite {
  let sprite = runnerCache.get(pose);
  if (!sprite) {
    const hd = chinjaoDrillHd(0, pose);
    const body = hd.layers!.body;
    const rows: string[] = [];
    for (let y = 0; y < hd.height; y += 2) {
      let row = "";
      for (let x = 0; x < hd.width; x += 2) {
        const fg = [body[y]?.[x], body[y]?.[x + 1], body[y + 1]?.[x], body[y + 1]?.[x + 1]]
          .find(c => c && c !== ".");
        row += fg ?? hd.rows[y]?.[x] ?? ".";
      }
      rows.push(row);
    }
    sprite = {
      width: rows[0].length,
      height: rows[0] ? rows.length : 0,
      rows,
      palette: hd.palette,
      goldHat: { x: Math.floor(hd.goldHat.x / 2), y: Math.floor(hd.goldHat.y / 2) },
    };
    runnerCache.set(pose, sprite);
  }
  return sprite;
}

// ===========================================================================
// BESPOKE 2× HD MYTHIC VICTORY FINISHER RIG — "BLACK DRILL METEOR" (KIRI KUGI)
// ===========================================================================
export type ChinjaoFinisherPose =
  | "haki-spark"
  | "haki-clad"
  | "sky-launch"
  | "meteor-dive-a"
  | "meteor-dive-b"
  | "drill-pierce"
  | "victor-roar";

export const CHINJAO_FINISHER_POSES: readonly ChinjaoFinisherPose[] = [
  "haki-spark",
  "haki-clad",
  "sky-launch",
  "meteor-dive-a",
  "meteor-dive-b",
  "drill-pierce",
  "victor-roar",
];

const HAKI = {
  core: "#05030b",
  dark: "#120b22",
  mid: "#24153d",
  plum: "#4c1d4f",
  red: "#e11d48",
  bright: "#ff2e63",
  hot: "#fda4af",
  spec: "#ffffff",
} as const;

function drawChinjaoFinisherPose(pose: ChinjaoFinisherPose): Pixels {
  const W = 120, H = 88;
  const p = new Pixels(W, H);
  const set = (x: number, y: number, c: string) => {
    const rx = Math.round(x), ry = Math.round(y);
    if (rx >= 0 && ry >= 0 && rx < W && ry < H) p.r(rx, ry, 1, 1, c);
  };
  const span = (y: number, x0: number, x1: number, c: string) => {
    const ry = Math.round(y);
    if (ry < 0 || ry >= H) return;
    const a = Math.max(0, Math.round(Math.min(x0, x1)));
    const b = Math.min(W - 1, Math.round(Math.max(x0, x1)));
    if (b >= a) p.r(a, ry, b - a + 1, 1, c);
  };
  const disc = (cx: number, cy: number, r: number, c: string) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) set(x, y, c);
  };
  const ellipse = (cx: number, cy: number, rx: number, ry: number, c: string) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) set(x, y, c);
  };
  const line = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    let x = Math.round(x0), y = Math.round(y0);
    const tx = Math.round(x1), ty = Math.round(y1);
    const dx = Math.abs(tx - x), dy = -Math.abs(ty - y);
    const sx = x < tx ? 1 : -1, sy = y < ty ? 1 : -1;
    let err = dx + dy;
    while (true) {
      set(x, y, c);
      if (x === tx && y === ty) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  };
  const polygon = (pts: readonly Pt[], c: string) => {
    const minY = Math.max(0, Math.floor(Math.min(...pts.map(pt => pt[1]))));
    const maxY = Math.min(H - 1, Math.ceil(Math.max(...pts.map(pt => pt[1]))));
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) span(y, Math.ceil(xs[i]), Math.floor(xs[i + 1]), c);
    }
  };
  const seg = (x0: number, y0: number, x1: number, y1: number, r: number, c: string) => {
    const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, c);
    }
  };
  const flameLock = (x0: number, y0: number, cx1: number, cy1: number, x1: number, y1: number, r0: number, r1: number) => {
    const steps = 28;
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx1 + t * t * x1;
      const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy1 + t * t * y1;
      const r = r0 + (r1 - r0) * Math.pow(t, 0.8);
      pts.push([x, y, r]);
    }
    for (const [x, y, r] of pts) disc(x, y, r + 0.75, C.ink);
    for (const [x, y, r] of pts) disc(x, y, Math.max(0.45, r), C.beard);
    for (let i = 2; i < pts.length; i++) {
      const [x, y, r] = pts[i];
      set(x, y - r * 0.45, C.beardHi);
      if (r >= 1.1 && i < steps - 3) set(x, y + r * 0.55, C.beardMid);
    }
    set(x1, y1, C.beardHi);
  };

  const isDive = pose === "meteor-dive-a" || pose === "meteor-dive-b" || pose === "drill-pierce";

  if (!isDive) {
    // -----------------------------------------------------------------------
    // VERTICAL / STANDING FINISHER POSES:
    // Anchor: center x = 44.5 (offset +11 from 33.5), ground y = 78 (offset +8 from 70)
    // -----------------------------------------------------------------------
    const ox = 11;
    const crouch = pose === "haki-clad" ? 4 : pose === "haki-spark" ? 1 : pose === "sky-launch" ? -3 : 0;
    const oy = 8 + crouch;
    const mx = (x: number) => 67 - x; // local mirror around 33.5 before +ox
    const fullHaki = pose !== "haki-spark";
    const launch = pose === "sky-launch";
    const roar = pose === "victor-roar";

    // 1. Legs: either deep Mabu horse stance OR extended downward rocket-thrust legs!
    if (launch) {
      for (const s of [-1, 1] as const) {
        const lx = s === -1 ? 38 : 51;
        polygon([[lx - 5, 58], [lx + 5, 58], [lx + 4, 75], [lx - 3, 75]], C.ink);
        polygon([[lx - 4, 59], [lx + 4, 59], [lx + 3, 74], [lx - 2, 74]], s === -1 ? C.pantsL : C.pants);
        line(lx - 2, 60, lx - 1, 73, s === -1 ? C.pantsHi : C.pantsD);
        span(75, lx - 3, lx + 2, C.sock);
        polygon([[lx - 3, 76], [lx + 3, 76], [lx + 1, 83], [lx - 2, 83]], C.ink);
        polygon([[lx - 2, 77], [lx + 2, 77], [lx + 1, 82], [lx - 1, 82]], C.shoe);
      }
      polygon([[36, 56], [53, 56], [50, 62], [39, 62]], C.pants);
      // Downward supersonic jet-thrust shock rings under his boots!
      ellipse(44.5, 83, 13, 2.6, HAKI.red);
      ellipse(44.5, 83, 10, 1.5, HAKI.spec);
    } else {
      for (const side of [-1, 1] as const) {
        const tr = (x: number) => (side === -1 ? x : mx(x)) + ox;
        // Feet stay planted at y = 78 even when crouching!
        const hipY = 53 + oy;
        polygon([
          [tr(31), hipY], [tr(18), hipY], [tr(13), 65], [tr(14), 71],
          [tr(16), 72], [tr(21), 72], [tr(24), 67], [tr(28), hipY + 4], [tr(32), hipY + 3],
        ], C.ink);
        polygon([
          [tr(30), hipY + 1], [tr(19), hipY + 1], [tr(14), 65], [tr(15), 70],
          [tr(17), 71], [tr(20), 71], [tr(23), 66], [tr(27), hipY + 3], [tr(31), hipY + 2],
        ], C.pants);
        polygon([
          [tr(26), hipY + 1], [tr(19), hipY + 2], [tr(15), 65], [tr(16), 69], [tr(19), 69], [tr(22), 65],
        ], side === -1 ? C.pantsL : C.pantsD);
        const ax0 = Math.min(tr(16), tr(20)), ax1 = Math.max(tr(16), tr(20));
        span(72, ax0, ax1, C.pantsD);
        span(73, ax0, ax1, C.sock);
        span(74, ax0, ax1, C.sockD);
        const sx0 = Math.min(tr(12), tr(21)), sx1 = Math.max(tr(12), tr(21));
        span(75, sx0 + 1, sx1 - 1, C.ink);
        span(76, sx0, sx1, C.shoe);
        span(77, sx0, sx1, C.shoeD);
        span(78, sx0, sx1, C.ink);
      }
      polygon([[24 + ox, 53 + oy], [43 + ox, 53 + oy], [40 + ox, 58 + oy], [34 + ox, 59 + oy], [27 + ox, 58 + oy]], C.pants);
      span(58 + oy, 28 + ox, 39 + ox, C.pantsDD);
      span(59 + oy, 28 + ox, 39 + ox, C.ink);
    }

    // 2. Round Grandmaster Belly, Emerald Tangzhuang Vest, Cream Lapels & Sash
    ellipse(33.5 + ox, 44 + oy, 17.5, 11.5, C.ink);
    ellipse(33.5 + ox, 44 + oy, 16.5, 10.5, C.vest);
    for (let y = 32; y <= 39; y++) span(y + oy, 16 + ox, 51 + ox, C.vest);
    ellipse(33.5 + ox, 44.5 + oy, 11.2, 9.5, C.skin);
    for (let y = 36; y <= 52; y++) {
      for (let x = 22; x <= 45; x++) {
        const nx = (x - 33.5) / 11.2, ny = (y - 44.5) / 9.5;
        if (nx * nx + ny * ny > 1) continue;
        const light = -nx * 0.65 - ny * 0.55;
        const col = light > 0.36 ? C.skinHi : light > 0.1 ? C.skinL : light > -0.28 ? C.skin : light > -0.55 ? C.skinD : C.skinDD;
        set(x + ox, y + oy, col);
      }
    }
    set(33 + ox, 49 + oy, C.skinDD); set(34 + ox, 49 + oy, C.skinD);
    for (let y = 33; y <= 52; y++) {
      const t = (y - 43) / 10;
      const innerHalf = Math.round(10.5 - t * t * 2.2);
      const outerHalf = Math.round(16.5 - Math.max(0, y - 46) * 0.4);
      const lx0 = 33 - outerHalf + ox, lx1 = 33 - innerHalf + ox;
      const rx0 = 34 + innerHalf + ox, rx1 = 34 + outerHalf + ox;
      if (lx1 >= lx0) {
        span(y + oy, lx0, lx1, C.vest);
        set(lx0, y + oy, C.ink);
        if (lx0 + 1 <= lx1 - 2) set(lx0 + 1, y + oy, C.vestHi);
        set(lx1 - 1, y + oy, C.trimHi); set(lx1, y + oy, C.trimD);
      }
      if (rx1 >= rx0) {
        span(y + oy, rx0, rx1, C.vest);
        set(rx1, y + oy, C.ink);
        if (rx1 - 1 >= rx0 + 2) set(rx1 - 1, y + oy, C.vestDD);
        set(rx0, y + oy, C.trimD); set(rx0 + 1, y + oy, C.trim);
      }
    }
    for (const [ty, tx] of [[41, 46], [45, 46], [49, 45]] as const) {
      set(tx + ox, ty + oy, C.toggleL); set(tx + 1 + ox, ty + oy, C.toggle);
    }
    for (let x = 19; x <= 48; x++) {
      const sag = Math.round(1.8 - ((x - 33.5) / 14.5) ** 2 * 1.8);
      const sy = 51 + sag + oy;
      set(x + ox, sy - 1, C.ink);
      set(x + ox, sy, C.sashL);
      set(x + ox, sy + 1, C.sash);
      set(x + ox, sy + 2, C.sashD);
      set(x + ox, sy + 3, C.ink);
    }

    // 3. Muscular Arms & Glossy Armament Haki Fists!
    for (const side of [-1, 1] as const) {
      const tr = (x: number) => (side === -1 ? x : mx(x)) + ox;
      const raised = roar && side === 1;
      if (raised) {
        // Victorious raised right arm & black Haki fist!
        seg(tr(16), 35 + oy, tr(8), 24 + oy, 4.4, C.ink);
        seg(tr(16), 35 + oy, tr(8), 24 + oy, 3.2, C.vest);
        seg(tr(8), 24 + oy, tr(9), 13 + oy, 4.2, C.ink);
        seg(tr(8), 24 + oy, tr(9), 13 + oy, 3.0, C.skin);
        ellipse(tr(9), 10 + oy, 5.2, 4.8, C.ink);
        ellipse(tr(9), 10 + oy, 4.2, 3.8, HAKI.dark);
        ellipse(tr(8), 9 + oy, 2.2, 1.6, HAKI.red);
        set(tr(8), 8 + oy, HAKI.spec);
      } else {
        // Chambered martial-arts guard at ribs (or swept tight in launch)
        const fx = launch ? tr(12) : pose === "haki-clad" ? tr(11) : tr(9);
        const fy = launch ? 49 + oy : pose === "haki-clad" ? 44 + oy : 49 + oy;
        seg(tr(17), 35 + oy, tr(9), 41 + oy, 4.6, C.ink);
        seg(tr(17), 35 + oy, tr(9), 41 + oy, 3.4, side === -1 ? C.vestL : C.vest);
        seg(tr(8), 40 + oy, tr(14), 41 + oy, 1.6, C.trim);
        seg(tr(9), 42 + oy, fx, fy, 4.4, C.ink);
        seg(tr(9), 42 + oy, fx, fy, 3.2, fullHaki ? HAKI.dark : C.skin);
        ellipse(fx, fy + 2, 5.2, 4.4, C.ink);
        ellipse(fx, fy + 2, 4.2, 3.4, fullHaki ? HAKI.core : C.skin);
        if (fullHaki) {
          span(fy, fx - 3, fx + 2, HAKI.plum);
          span(fy + 1, fx - 2, fx + 1, HAKI.red);
          set(fx - 1, fy, HAKI.spec);
        } else {
          span(fy, fx - 3, fx + 2, C.skinHi);
        }
      }
    }

    // 4. Colossal Snowy Dragon-Flame Beard
    ellipse(33.5 + ox, 34.5 + oy, 16.5, 8.0, C.ink);
    ellipse(33.5 + ox, 34.5 + oy, 15.5, 7.0, C.beard);
    for (const s of [-1, 1] as const) {
      const tx = (x: number) => (s === -1 ? x : mx(x)) + ox;
      const windY = launch ? 10 : 0;
      flameLock(tx(21), 37 + oy, tx(12), 35 + oy + windY, tx(10), 27 + oy + windY * 1.4, 2.5, 0.5);
      flameLock(tx(22), 36 + oy, tx(11), 31 + oy + windY, tx(8), 20 + oy + windY * 1.4, 2.7, 0.45);
      flameLock(tx(24), 35 + oy, tx(14), 27 + oy + windY, tx(13), 13 + oy + windY * 1.4, 2.8, 0.45);
      flameLock(tx(26), 35 + oy, tx(19), 28 + oy + windY, tx(18), 16 + oy + windY * 1.2, 2.4, 0.45);
    }
    ellipse(33.5 + ox, 35.5 + oy, 13.0, 5.4, C.beard);
    ellipse(33.5 + ox, 34.5 + oy, 11.2, 4.2, C.beardHi);

    // 5. Cranium, Fierce Face & PITCH-BLACK ARMAMENT HAKI DRILL SKULL!
    ellipse(33.5 + ox, 24.5 + oy, 9.0, 7.5, C.ink);
    ellipse(33.5 + ox, 24.5 + oy, 8.0, 6.5, C.skin);
    const tipTop = fullHaki ? -4 : -2; // Towering Kiri Kugi obsidian-black drill cone!
    for (let y = tipTop; y <= 20; y++) {
      const t = (y - tipTop) / (20 - tipTop);
      const half = 0.25 + Math.pow(t, 1.32) * 7.8;
      const x0 = Math.round(33.5 + ox - half), x1 = Math.round(33.5 + ox + half);
      const isBlackHere = fullHaki || y <= 10;
      span(y + oy, x0 - 1, x1 + 1, C.ink);
      for (let x = x0; x <= x1; x++) {
        const u = x1 === x0 ? 0.25 : (x - x0) / (x1 - x0);
        if (isBlackHere) {
          // Glossy metallic Busoshoku Koka: pitch-black obsidian body + razor crimson-white left specular!
          const col = y <= tipTop + 1 ? HAKI.spec
            : u < 0.16 ? HAKI.hot
            : u < 0.30 ? HAKI.spec
            : u < 0.44 ? HAKI.red
            : u < 0.68 ? HAKI.dark
            : HAKI.core;
          set(x, y + oy, col);
        } else {
          const col = u < 0.25 ? C.skinHi : u < 0.68 ? C.skin : C.skinD;
          set(x, y + oy, col);
        }
      }
      // Helical crimson Busoshoku Haki spiral threads up the black drill!
      if (isBlackHere && y >= tipTop + 3 && y <= 18 && x1 - x0 >= 4 && y % 4 === 0) {
        span(y + oy, x0 + 1, x1 - 1, HAKI.bright);
        set(x0 + 2, y + oy, HAKI.spec);
      }
      // Crackling Haki hardening boundary on haki-spark
      if (!fullHaki && (y === 10 || y === 11)) {
        for (let x = x0; x <= x1; x += 2) set(x, y + oy, y === 10 ? HAKI.spec : HAKI.bright);
      }
    }

    // Crisp metallic Busoshoku Koka star-glint right at the needle apex!
    if (fullHaki && !launch) {
      const gx = 33 + ox, gy = Math.max(1, tipTop + oy);
      span(gy, gx - 3, gx + 4, HAKI.bright);
      span(gy, gx - 1, gx + 2, HAKI.spec);
      if (gy - 2 >= 0) set(gx, gy - 2, HAKI.bright);
      if (gy - 1 >= 0) set(gx, gy - 1, HAKI.spec);
      set(gx, gy + 1, HAKI.spec);
    }

    // Supersonic Mach nose-cone around the black drill during sky-launch!
    if (launch) {
      for (let i = 0; i <= 20; i++) {
        const yy = Math.max(0, tipTop + oy + i);
        const spread = 2 + Math.round(i * 0.92);
        set(33 + ox - spread, yy, i < 6 ? HAKI.spec : HAKI.bright);
        set(34 + ox + spread, yy, i < 6 ? HAKI.spec : HAKI.bright);
      }
    }

    // Glowing crimson "12" Happo Navy brow tattoo + blazing Conqueror's eyes + clenched roar!
    for (let y = 18; y <= 21; y++) set(35 + ox, y + oy, fullHaki ? HAKI.hot : C.tattoo);
    span(18 + oy, 37 + ox, 38 + ox, fullHaki ? HAKI.hot : C.tattoo);
    span(21 + oy, 37 + ox, 38 + ox, fullHaki ? HAKI.hot : C.tattoo);

    line(31 + ox, 21 + oy, 20 + ox, 16 + oy, C.beardHi);
    line(36 + ox, 21 + oy, 47 + ox, 16 + oy, C.beardHi);
    for (let y = 24; y <= 25; y++) {
      span(y + oy, 27 + ox, 31 + ox, HAKI.bright);
      span(y + oy, 36 + ox, 40 + ox, HAKI.bright);
    }
    set(29 + ox, 24 + oy, HAKI.spec);
    set(38 + ox, 24 + oy, HAKI.spec);
    // Crimson eye-trail flare!
    line(27 + ox, 24 + oy, 21 + ox, 22 + oy, HAKI.red);
    line(40 + ox, 24 + oy, 46 + ox, 22 + oy, HAKI.red);

    flameLock(32 + ox, 28 + oy, 25 + ox, 27 + oy, 18 + ox, 24 + oy, 1.25, 0.45);
    flameLock(35 + ox, 28 + oy, 42 + ox, 27 + oy, 49 + ox, 24 + oy, 1.25, 0.45);
    for (let y = 28; y <= 31; y++) span(y + oy, 28 + ox, 39 + ox, C.ink);
    span(29 + oy, 29 + ox, 38 + ox, C.white);
    span(30 + oy, 29 + ox, 38 + ox, roar ? HAKI.red : C.white);
  } else {
    // -----------------------------------------------------------------------
    // DIAGONAL HEADFIRST METEOR-DIVE & DRILL-PIERCE POSES (~27° DOWN-RIGHT):
    // Streamlined human torpedo with spinning pitch-black Busoshoku Haki Drill
    // projecting forward from (68, 44) to razor tip (115, 67)!
    // -----------------------------------------------------------------------
    const spinPhase = pose === "meteor-dive-b" ? 1 : 0;
    const piercing = pose === "drill-pierce";
    // Axis unit vector along dive (~26.6° downward-right): u = (0.894, 0.447), perp n = (-0.447, 0.894)
    const ux = 0.8944, uy = 0.4472;
    const nx = -0.4472, ny = 0.8944;
    const pt = (along: number, perp: number): Pt => [
      Math.round(16 + along * ux + perp * nx),
      Math.round(20 + along * uy + perp * ny),
    ];

    // 1. Trailing kung-fu legs & yellow trousers streaming back at upper-left
    for (const side of [-1, 1] as const) {
      const pOff = side * 6;
      const [hx, hy] = pt(18, pOff);
      const [fx, fy] = pt(2, pOff * 1.15);
      seg(hx, hy, fx, fy, 4.8, C.ink);
      seg(hx, hy, fx, fy, 3.6, side === -1 ? C.pantsL : C.pants);
      const [bx, by] = pt(-2, pOff * 1.2);
      seg(fx, fy, bx, by, 2.8, C.ink);
      seg(fx, fy, bx, by, 1.8, C.shoe);
    }

    // 2. Angled Barrel Torso, Emerald Tangzhuang Vest, Sash & Swept-Back Black Haki Fists
    // Pass 1: clean outer ink silhouette (never overwrites interior cel-shading!)
    for (let a = 18; a <= 44; a += 0.5) {
      const t = (a - 31) / 14;
      const rad = 13.5 * Math.sqrt(Math.max(0.15, 1 - t * t * 0.65));
      const [p0x, p0y] = pt(a, -rad);
      const [p1x, p1y] = pt(a, rad);
      seg(p0x, p0y, p1x, p1y, 1.5, C.ink);
    }
    // Pass 2: smooth cel-shaded emerald vest, sunlit belly, cream lapels & brown kung-fu sash!
    for (let a = 18.5; a <= 43.5; a += 0.45) {
      const t = (a - 31) / 14;
      const rad = 13.5 * Math.sqrt(Math.max(0.15, 1 - t * t * 0.65));
      const [q0x, q0y] = pt(a, -rad + 1.4);
      const [q1x, q1y] = pt(a, rad - 1.4);
      seg(q0x, q0y, q1x, q1y, 1.25, a <= 22 ? C.sash : C.vest);
      const [h0x, h0y] = pt(a, -rad + 2.2);
      const [h1x, h1y] = pt(a, -rad + 5.0);
      if (a > 22) seg(h0x, h0y, h1x, h1y, 0.9, C.vestL);
      if (a >= 22.5 && a <= 39.5) {
        const [b0x, b0y] = pt(a, -5.8);
        const [b1x, b1y] = pt(a, 5.8);
        seg(b0x, b0y, b1x, b1y, 1.15, a > 31 ? C.skinHi : C.skin);
        const [l0x, l0y] = pt(a, -6.9);
        const [l1x, l1y] = pt(a, 6.9);
        disc(l0x, l0y, 0.95, C.trimHi);
        disc(l1x, l1y, 0.95, C.trim);
      }
    }

    // Swept-back muscular arms & black Haki fists stabilized along his flanks!
    for (const side of [-1, 1] as const) {
      const [sx, sy] = pt(38, side * 11);
      const [wx, wy] = pt(23, side * 13.5);
      seg(sx, sy, wx, wy, 4.2, C.ink);
      seg(sx, sy, wx, wy, 3.0, side === -1 ? C.skinHi : C.skin);
      disc(wx, wy, 4.6, C.ink);
      disc(wx, wy, 3.5, HAKI.core);
      disc(wx - 1, wy - 1, 1.6, HAKI.red);
      set(wx - 1, wy - 1, HAKI.spec);
    }

    // 3. Snowy-White Dragon-Flame Beard Whipping Backward in the Supersonic Slipstream!
    const [bcx, bcy] = pt(46, 3);
    disc(bcx, bcy, 9.5, C.ink);
    disc(bcx, bcy, 8.2, C.beard);
    for (const [pStart, pCtrl, pEnd, lenBack] of [
      [-10, -18, -21, 22],
      [-7, -14, -15, 26],
      [-3, -9, -9, 20],
      [4, 12, 16, 25],
      [8, 16, 21, 21],
      [11, 19, 24, 16],
    ] as const) {
      const [x0, y0] = pt(47, pStart);
      const [cx1, cy1] = pt(47 - lenBack * 0.55, pCtrl + (spinPhase ? 1.5 : -1.5));
      const [x1, y1] = pt(47 - lenBack, pEnd + (spinPhase ? -1.5 : 1.5));
      flameLock(x0, y0, cx1, cy1, x1, y1, 2.5, 0.45);
    }

    // 4. Fierce Forward-Glaring Head + Crimson Conqueror's Eye Trail
    const [hcx, hcy] = pt(53, 0);
    disc(hcx, hcy, 8.2, C.ink);
    disc(hcx, hcy, 7.0, C.skin);
    const [ex, ey] = pt(55, -2.5);
    disc(ex, ey, 2.1, HAKI.bright);
    set(ex + 1, ey, HAKI.spec);
    const [etx, ety] = pt(44, -6);
    line(ex, ey, etx, ety, HAKI.red);
    const [ex2, ey2] = pt(55, 3.0);
    disc(ex2, ey2, 1.9, HAKI.bright);
    set(ex2 + 1, ey2, HAKI.spec);

    // 5. THE COLOSSAL SPINNING PITCH-BLACK ARMAMENT HAKI DRILL SKULL (along = 58 .. 109 -> tip ~(113, 68))!
    const drillStart = 58, drillEnd = 109;
    // Pass 1: crisp ink border along cone flanks
    for (let a = drillStart; a <= drillEnd; a += 0.45) {
      const t = (a - drillStart) / (drillEnd - drillStart);
      const half = (1 - Math.pow(t, 0.82)) * 8.4 + 0.35;
      for (const s of [-1, 1] as const) {
        const [ox0, oy0] = pt(a, s * (half + 0.8));
        set(ox0, oy0, C.ink);
      }
    }
    // Pass 2: glossy pitch-black Busoshoku obsidian interior + helical spinning threads!
    for (let a = drillStart; a <= drillEnd; a += 0.42) {
      const t = (a - drillStart) / (drillEnd - drillStart);
      const half = (1 - Math.pow(t, 0.82)) * 8.4 + 0.35;
      for (let r = -half; r <= half; r += 0.45) {
        const [px, py] = pt(a, r);
        const u = (r + half) / (2 * half);
        const helix = Math.sin(t * 24 - spinPhase * Math.PI + u * 3.4);
        const col = t > 0.91 ? HAKI.spec
          : helix > 0.78 ? (u < 0.5 ? HAKI.spec : HAKI.bright)
          : u < 0.14 ? HAKI.hot
          : u < 0.26 ? HAKI.spec
          : u < 0.40 ? HAKI.red
          : u < 0.68 ? HAKI.dark
          : HAKI.core;
        set(px, py, col);
      }
    }
    // Razor needle tip glint
    const [tipX, tipY] = pt(drillEnd + 1.5, 0);
    set(tipX, tipY, HAKI.spec);
    set(tipX - 1, tipY, HAKI.spec);

    // 6. Supersonic Spinning Hasshoken Drill Vortex Rings & Kokusen Sparks!
    for (const [ringAlong, ringRad] of [[68, 12], [84, 9.2], [98, 6.2]] as const) {
      const shift = spinPhase ? 3 : 0;
      const [r0x, r0y] = pt(ringAlong + shift, -ringRad);
      const [r1x, r1y] = pt(ringAlong + shift - 3, ringRad);
      line(r0x, r0y, r1x, r1y, ringAlong >= 95 ? HAKI.spec : HAKI.bright);
    }
    if (piercing) {
      // Intense grinding crimson-white drill-pierce sparks erupting at the nose!
      for (const [da, dp] of [[-12, -14], [-8, 15], [-16, 11], [-6, -16], [3, -9], [3, 9]] as const) {
        const [sx, sy] = pt(drillEnd + da * 0.4, dp);
        line(tipX, tipY, sx, sy, Math.abs(dp) > 12 ? HAKI.bright : HAKI.spec);
      }
    }
  }

  // Final crisp 1px ink silhouette pass around unoutlined skin/cloth pixels (leaving pure Haki sparks glowing)
  const sparks = new Set<string>([HAKI.bright, HAKI.spec, HAKI.red]);
  const palRev = new Map<string, string>();
  for (const [ch, hex] of Object.entries(p.palette)) palRev.set(ch, hex);
  const isSolidBody = (x: number, y: number) => {
    const ch = p.cells[y]?.[x];
    if (!ch || ch === ".") return false;
    const hex = palRev.get(ch);
    return Boolean(hex && !sparks.has(hex));
  };
  const edge: Pt[] = [];
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      if (!p.filled(x, y) && (isSolidBody(x + 1, y) || isSolidBody(x - 1, y) || isSolidBody(x, y + 1) || isSolidBody(x, y - 1))) {
        edge.push([x, y]);
      }
    }
  }
  for (const [x, y] of edge) set(x, y, C.ink);
  return p;
}

let chinjaoRigFrames: Record<ChinjaoFinisherPose, RunnerSprite> | undefined;
let chinjaoRigAuraFrames: Record<ChinjaoFinisherPose, RunnerSprite> | undefined;

function ensureChinjaoFinisherSprites() {
  if (chinjaoRigFrames && chinjaoRigAuraFrames) return;
  const bodies = {} as Record<ChinjaoFinisherPose, RunnerSprite>;
  const auras = {} as Record<ChinjaoFinisherPose, RunnerSprite>;
  for (const pose of CHINJAO_FINISHER_POSES) {
    const p = drawChinjaoFinisherPose(pose);
    const bodyMask = p.cells.map(row => row.map(c => c !== "."));
    const before = p.cells.map(row => row.slice());
    const pad = shapeAura(p, bodyMask, "#e11d48", 0, 6, false);
    const bodyRows = p.cells.map((row, y) => row.map((c, x) => (before[y - pad]?.[x - pad] ?? ".") === "." ? "." : c).join(""));
    const auraRows = p.cells.map((row, y) => row.map((c, x) => (before[y - pad]?.[x - pad] ?? ".") === "." ? c : ".").join(""));
    const full = p.finish(44 + pad, pad);
    bodies[pose] = { ...full, scale: 2, rows: bodyRows };
    auras[pose] = { ...full, scale: 2, rows: auraRows };
  }
  chinjaoRigFrames = bodies;
  chinjaoRigAuraFrames = auras;
}

export function chinjaoFinisherFrames(): Record<ChinjaoFinisherPose, RunnerSprite> {
  ensureChinjaoFinisherSprites();
  return chinjaoRigFrames!;
}

export function chinjaoFinisherAuraFrames(): Record<ChinjaoFinisherPose, RunnerSprite> {
  ensureChinjaoFinisherSprites();
  return chinjaoRigAuraFrames!;
}

