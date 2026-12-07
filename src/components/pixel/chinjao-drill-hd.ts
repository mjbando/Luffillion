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
  // 6. 4-FRAME MYTHIC AURA: SUPERSONIC HASSHOKEN DRILL CONE + HAOSHOKU LIGHTNING + GLACIER SPIRES
  // =========================================================================
  const body = p.cells.map(row => row.map(c => c !== "."));
  const before = p.cells.map(row => row.slice());
  const pad = shapeAura(p, body, "#ff2e55", frame);

  const isAuraSlot = (ax: number, ay: number) =>
    ax >= 0 && ay >= 0 && ax < p.width && ay < p.height && (before[ay - pad]?.[ax - pad] ?? ".") === ".";
  const putAura = (ax: number, ay: number, hex: string) => {
    if (isAuraSlot(ax, ay)) p.cells[ay][ax] = p.key(hex);
  };
  const auraLine = (x0: number, y0: number, x1: number, y1: number, hex: string) => {
    let x = Math.round(x0), y = Math.round(y0);
    const tx = Math.round(x1), ty = Math.round(y1);
    const dx = Math.abs(tx - x), dy = -Math.abs(ty - y);
    const sx = x < tx ? 1 : -1, sy = y < ty ? 1 : -1;
    let err = dx + dy;
    while (true) {
      putAura(x, y, hex);
      if (x === tx && y === ty) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  };
  const hakiBolt = (pts: readonly Pt[]) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      auraLine(x0 - 1, y0, x1 - 1, y1, "#ff1e4d");
      auraLine(x0 + 1, y0, x1 + 1, y1, "#ff1e4d");
      auraLine(x0, y0 - 1, x1, y1 - 1, "#ff6b8ba8");
    }
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      auraLine(x0, y0, x1, y1, "#120411");
    }
    putAura(pts[0][0], pts[0][1], "#ffffff");
    putAura(pts[pts.length - 1][0], pts[pts.length - 1][1], "#ff9bb0");
  };

  const f = ((frame % 4) + 4) % 4;
  const cx = 33 + pad;

  // (A) Supersonic Hasshoken Drill-Dragon Mach Rings spiraling up the needle Drill Skull!
  for (let ring = 0; ring < 3; ring++) {
    const ry = pad + 17 - ((ring * 5 + f * 2) % 15);
    const t = Math.max(0, (ry - (pad + 1)) / 18);
    const halfSpan = Math.round(2 + Math.pow(t, 1.2) * 8);
    const col = ring % 2 === 0 ? "#67e8f9" : "#fde047";
    auraLine(cx - halfSpan - 3, ry + 2, cx - halfSpan, ry - 1, col);
    auraLine(cx + 1 + halfSpan, ry - 1, cx + 1 + halfSpan + 3, ry + 2, col);
    putAura(cx - halfSpan - 3, ry + 2, "#ffffff");
    putAura(cx + 1 + halfSpan + 3, ry + 2, "#ffffff");
  }
  // Blazing star-burst at the razor needle point of the Drill!
  const tipY = pad;
  const burst = f % 2 === 0 ? 4 : 2;
  auraLine(cx - burst, tipY, cx + 1 + burst, tipY, "#fde047");
  auraLine(cx, tipY - 3, cx, tipY + 2, "#ffffff");
  auraLine(cx + 1, tipY - 2, cx + 1, tipY + 2, "#67e8f9");

  // (B) 4-Frame Branching Black-and-Crimson Conqueror's Haki ("Haoshoku") Lightning!
  const leftHeadBolts: readonly (readonly Pt[])[] = [
    [[cx - 2, pad + 4], [cx - 9, pad + 2], [cx - 15, pad + 6], [cx - 23, pad + 2]],
    [[cx - 3, pad + 7], [cx - 11, pad + 4], [cx - 17, pad + 8], [cx - 25, pad + 5]],
    [[cx - 2, pad + 3], [cx - 8, pad + 1], [cx - 16, pad + 4], [cx - 22, pad + 1]],
    [[cx - 4, pad + 9], [cx - 12, pad + 6], [cx - 19, pad + 3], [cx - 26, pad + 2]],
  ];
  const rightHeadBolts: readonly (readonly Pt[])[] = [
    [[cx + 3, pad + 5], [cx + 11, pad + 2], [cx + 17, pad + 6], [cx + 25, pad + 3]],
    [[cx + 3, pad + 3], [cx + 10, pad + 1], [cx + 16, pad + 5], [cx + 23, pad + 1]],
    [[cx + 4, pad + 8], [cx + 12, pad + 5], [cx + 19, pad + 8], [cx + 26, pad + 4]],
    [[cx + 3, pad + 4], [cx + 10, pad + 3], [cx + 16, pad + 1], [cx + 24, pad + 2]],
  ];
  hakiBolt(leftHeadBolts[f]);
  hakiBolt(rightHeadBolts[f]);

  // Golden-cyan Hasshoken shockwave arcs + Conqueror's Haki lightning off both low-slung fists!
  const wave = f % 2;
  auraLine(pad + 2 - wave, pad + 47, pad + 1 - wave, pad + 54, "#fde047");
  auraLine(pad + 65 + wave, pad + 47, pad + 66 + wave, pad + 54, "#fde047");
  putAura(pad + 1 - wave, pad + 50, "#ffffff");
  putAura(pad + 66 + wave, pad + 50, "#ffffff");
  if (f % 2 === 0) {
    hakiBolt([[pad + 4, pad + 52], [pad + 1, pad + 56], [pad + 4, pad + 60]]);
  } else {
    hakiBolt([[pad + 63, pad + 52], [pad + 66, pad + 56], [pad + 63, pad + 60]]);
  }

  // (C) Shattered Ice Continent Glacier Spires erupting beside both feet!
  const drawGlacierSpire = (bx: number, by: number, dir: -1 | 1, h: number) => {
    for (let i = 0; i < h; i++) {
      const sx = bx + dir * Math.floor(i / 2);
      const sy = by - i;
      putAura(sx, sy, i === h - 1 ? "#ffffff" : i >= h - 3 ? "#bae6fd" : "#38bdf8");
      putAura(sx - dir, sy, i > h / 2 ? "#e0f2fe" : "#0284c7");
      if (i < h - 3) putAura(sx - dir * 2, sy + 1, "#0369a1");
    }
  };
  drawGlacierSpire(pad + 9, pad + 69, -1, 9 + (f % 2));
  drawGlacierSpire(pad + 12, pad + 70, -1, 5 + ((f + 1) % 2));
  drawGlacierSpire(pad + 58, pad + 69, 1, 9 + ((f + 1) % 2));
  drawGlacierSpire(pad + 55, pad + 70, 1, 5 + (f % 2));

  // Drifting ice-crystal motes & Hasshoken gold sparks rising through the aura
  for (const [mx0, my0, ph, hex] of [
    [pad + 4, pad + 60, 0, "#7dd3fc"],
    [pad + 63, pad + 58, 2, "#7dd3fc"],
    [pad + 5, pad + 35, 1, "#fde047"],
    [pad + 62, pad + 34, 3, "#fde047"],
  ] as const) {
    const yy = my0 - ((f + ph) % 4) * 2;
    putAura(mx0, yy, "#ffffff");
    putAura(mx0, yy + 1, hex);
  }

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
