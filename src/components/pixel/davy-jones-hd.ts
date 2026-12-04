import { Pixels, type Pose, type RunnerSprite } from "./kit";
import { shapeAura } from "./mythic-hd";

// The Season 1 exclusive: the Flying Dutchman's cursed captain on the same two-pixel grid as the
// other high-detail recruits. Barnacle-crusted tricorn with a coral sprig, glowing abyssal eyes, a
// writhing octopus beard with suckers, a giant crab claw, a crab leg, a raised cutlass, and a
// Mythic sea-glow with bubbles rising from the deep.
const C = {
  ink: "#081117",
  hat: "#1d2c31", hatL: "#33494c", hatHi: "#4d6865", hatD: "#111b20",
  trim: "#c9a65b", trimL: "#f3d98f", trimD: "#7a5e30",
  coat: "#1e3a3b", coatL: "#2f5450", coatHi: "#4b7466", coatD: "#132629", coatDD: "#0d1c1f",
  vest: "#16282c", shirt: "#7e8f83",
  skin: "#7f9a88", skinL: "#a8c0a6", skinD: "#5a7262", skinDD: "#3c5045",
  tent: "#8fa893", tentL: "#c2d4ba", tentD: "#5f7a69", sucker: "#dcbcaa",
  eye: "#4cf2cb", eyeCore: "#f0fff8",
  shell: "#8e3a2d", shellL: "#c25f3e", shellHi: "#eba574", shellD: "#54221d",
  barn: "#b9b59b", barnL: "#ece5c6", barnD: "#77755f",
  steel: "#9fb3b8", steelL: "#f0f8f4", steelD: "#5f7176",
  sash: "#6c2230", sashL: "#a8444b",
  boot: "#18211f", bootL: "#2f3b38", bootHi: "#4c5a55",
  coral: "#e0566b", coralL: "#ff9aa2",
  weed: "#2c7a5c", weedL: "#4fb985",
};

function build(pose: Pose, frame: number): RunnerSprite {
  const W = 56, H = 62;
  const p = new Pixels(W, H);
  const set = (x: number, y: number, c: string) => { p.r(x, y, 1, 1, c); };
  const span = (y: number, x0: number, x1: number, c: string) => { if (x1 >= x0) p.r(x0, y, x1 - x0 + 1, 1, c); };
  const disc = (cx: number, cy: number, r: number, c: string) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) set(x, y, c);
  };
  const barnacle = (x: number, y: number) => { set(x, y, C.barn); set(x + 1, y, C.barnL); set(x, y + 1, C.barnD); set(x + 1, y + 1, C.barn); };
  const move = pose === -1 ? 0 : pose === 0 ? -2 : 2;

  // ---- Legs: a spiked crab leg (his right) and a heavy sea boot (his left) ----
  {
    const x = 20 + move;
    for (let y = 47; y <= 52; y++) span(y, x - 1, x + 5, C.shell);
    span(47, x, x + 4, C.shellL); for (let y = 48; y <= 52; y++) set(x - 1, y, C.shellL);
    span(53, x, x + 4, C.shellD);
    const shin: [number, number][] = [[0, 4], [1, 4], [1, 3], [1, 3], [2, 3], [2, 3], [2, 2], [2, 2]];
    shin.forEach(([a, b], i) => { span(54 + i, x + a, x + b, C.shell); set(x + a, 54 + i, C.shellL); });
    set(x + 2, 61, C.shellHi);
    set(x + 6, 49, C.shellL); set(x - 2, 51, C.shellL); set(x + 5, 56, C.shellL); set(x - 1, 57, C.shellL); // spines
    set(x + 3, 49, C.shellHi); set(x + 1, 51, C.shellD); set(x + 3, 55, C.shellD);
  }
  {
    const x = 31 - move;
    for (let y = 47; y <= 53; y++) span(y, x, x + 6, C.coatDD);
    for (let y = 48; y <= 53; y++) set(x + 1, y, C.coatD);
    span(54, x - 1, x + 7, C.bootHi); span(55, x - 1, x + 7, C.bootL);
    for (let y = 56; y <= 60; y++) span(y, x, x + 6 + (y >= 59 ? 2 : 0), C.boot);
    for (let y = 56; y <= 59; y++) set(x + 1, y, C.bootL);
    span(61, x, x + 8, C.ink); set(x + 7, 59, C.bootHi);
  }

  // ---- Captain's coat: open front, ragged tails, barnacles and seaweed ----
  const coatSpan: Record<number, [number, number]> = {};
  for (let y = 26; y <= 44; y++) {
    const half = y === 26 ? 11 : y === 27 ? 13 : y < 36 ? 14 : y < 41 ? 15 : 16;
    coatSpan[y] = [28 - half, 27 + half];
    span(y, 28 - half, 27 + half, C.coat);
  }
  // Tails below the belt, with a jagged, rotted hem.
  const hemL = [52, 50, 53, 51, 49, 52, 50, 48, 47];
  const hemR = [47, 49, 51, 48, 52, 50, 53, 49, 51, 52];
  hemL.forEach((bot, i) => { for (let y = 45; y <= bot; y++) set(11 + i, y, C.coat); });
  hemR.forEach((bot, i) => { for (let y = 45; y <= bot; y++) set(35 + i, y, C.coat); });
  for (let y = 27; y <= 52; y++) { set(13, y, C.coatL); set(14, y, C.coatL); set(15, y, y % 5 === 0 ? C.coatHi : C.coatL); }
  for (let y = 28; y <= 52; y++) { set(42, y, C.coatD); set(43, y, C.coatD); }
  for (let y = 45; y <= 53; y++) { set(19, y, C.coatD); set(35, y, C.coatD); }
  // Waistcoat and shirt behind the beard.
  for (let y = 27; y <= 41; y++) span(y, 21, 34, C.vest);
  span(27, 25, 30, C.shirt);
  // Gold-trimmed lapels running down the open front.
  for (let y = 27; y <= 44; y++) {
    const off = Math.floor((y - 27) / 6);
    set(21 - off, y, C.trim); set(34 + off, y, C.trim);
    if (y % 4 === 1) { set(19 - off, y, C.trimL); set(36 + off, y, C.trimL); } // buttons
  }
  for (let y = 45; y <= 51; y++) { set(20, y, C.trimD); set(34, y, C.trimD); }
  // Crimson sash and the gold buckle.
  for (let y = 41; y <= 43; y++) span(y, 13, 42, C.sash);
  span(41, 13, 42, C.sashL);
  for (let y = 40; y <= 44; y++) span(y, 26, 29, C.trim);
  span(41, 27, 28, C.ink); span(42, 27, 28, C.ink); set(26, 40, C.trimL);
  // Sash tail hanging on the left hip.
  for (let y = 44; y <= 49; y++) span(y, 15 - (y > 46 ? 1 : 0), 17 - (y > 46 ? 1 : 0), y % 2 ? C.sash : C.sashL);
  // Barnacle crust and seaweed.
  for (const [bx, by] of [[15, 31], [17, 33], [14, 36], [39, 46], [41, 49], [12, 48], [40, 31], [16, 50]] as const) barnacle(bx, by);
  for (const [wx, wy, len] of [[12, 50, 4], [17, 51, 3], [38, 52, 4], [44, 50, 3]] as const) {
    for (let i = 0; i < len; i++) set(wx + (i % 2 === 0 ? 0 : 1), wy + i + 1, i === len - 1 ? C.weedL : C.weed);
  }

  // ---- Epaulettes ----
  for (const ex of [11, 37]) {
    span(25, ex + 1, ex + 6, C.trimL); span(26, ex, ex + 7, C.trim); span(27, ex, ex + 7, C.trimD);
    for (let i = 0; i < 8; i += 2) { set(ex + i, 28, C.trim); set(ex + i, 29, C.trimD); }
  }

  // ---- Cutlass arm (his right), the blade raised ----
  for (let y = 28; y <= 38; y++) span(y, 9 + (y > 33 ? 0 : 1), 14, C.coat);
  for (let y = 28; y <= 38; y++) set(9 + (y > 33 ? 0 : 1), y, C.coatL);
  span(37, 10, 14, C.trimD); // cuff
  for (let y = 38; y <= 41; y++) span(y, 7, 11, C.skin); // fist around the grip
  span(37, 7, 9, C.ink);
  span(38, 7, 11, C.skinL); for (let y = 39; y <= 41; y++) set(11, y, C.skinD);
  span(39, 7, 10, C.skinDD); span(41, 7, 10, C.skinDD); set(7, 40, C.skinL); // curled fingers
  // Blade: a curved cutlass climbing past the hat, with a polished edge.
  for (let y = 9; y <= 35; y++) {
    const t = (35 - y) / 26;
    const x = 9 - Math.round(t * t * 5);
    set(x, y, C.steel); set(x + 1, y, y < 12 ? C.steel : C.steelD); set(x - 1, y, C.steelL);
  }
  set(3, 8, C.steelL); set(4, 8, C.steel); set(3, 7, C.steelL);
  // Brass basket hilt wrapped over the fist, with pierced holes, then the pommel.
  const basket: Record<number, [number, number]> = { 35: [7, 11], 36: [5, 12], 37: [5, 12], 38: [5, 12], 39: [5, 12], 40: [6, 12], 41: [7, 11] };
  for (const [yy, [a, b]] of Object.entries(basket)) span(Number(yy), a, b, C.trim);
  span(35, 7, 9, C.trimL); for (let y = 36; y <= 39; y++) set(5, y, C.trimL);
  for (let y = 37; y <= 40; y++) set(12, y, C.trimD); span(41, 9, 11, C.trimD);
  for (const [hx, hy] of [[7, 37], [10, 37], [8, 39], [11, 39], [7, 40]] as const) set(hx, hy, C.ink); // piercings
  set(9, 38, C.skinD); set(10, 40, C.skinD); // knuckles glimpsed inside
  span(42, 8, 10, "#4a3426"); span(43, 8, 10, "#4a3426"); span(44, 8, 10, C.trim); set(9, 45, C.trimL);

  // ---- Crab-claw arm (his left) ----
  for (let y = 27; y <= 35; y++) span(y, 41, 45 + Math.floor((y - 27) / 3), C.coat);
  for (let y = 27; y <= 35; y++) set(45 + Math.floor((y - 27) / 3), y, C.coatD);
  barnacle(41, 30);
  // A giant crab claw: a heavy armoured palm and two hooked, serrated pincers held open.
  const blob = (pts: [number, number, number][], fill: string) => {
    for (const [x, y, r] of pts) disc(x, y, r + 0.8, C.ink);
    for (const [x, y, r] of pts) disc(x, y, r, fill);
  };
  const arc = (x0: number, y0: number, x1: number, y1: number, bend: number, r0: number, r1: number) => {
    const out: [number, number, number][] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2;
      out.push([(1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1, r0 + (r1 - r0) * t]);
    }
    return out;
  };
  const fixed = arc(44, 38, 45, 27, -3.5, 2.1, 0.5);
  const dactyl = arc(51, 39, 52, 28, 3.2, 2.1, 0.5);
  blob(fixed, C.shell); blob(dactyl, C.shell);
  blob([[47.5, 42, 4.6], [47.5, 44.5, 4.9]], C.shell);
  for (let y = 36; y <= 50; y++) for (let x = 40; x <= 55; x++) {
    if (((x - 47.5) / 5.2) ** 2 + ((y - 43.3) / 6.4) ** 2 > 1 || !p.filled(x, y)) continue;
    if (x + y < 86) set(x, y, C.shellL);
    if (x + y > 97) set(x, y, C.shellD);
  }
  set(44, 40, C.shellHi); set(45, 39, C.shellHi); set(44, 41, C.shellHi); set(43, 42, C.shellL);
  for (const [sx, sy] of [[48, 46], [50, 42]] as const) set(sx, sy, C.shellD); // pits
  for (let y = 39; y <= 47; y++) set(46, y, y % 3 ? C.shellL : C.shellHi); // armour ridge
  // Highlights and teeth along the pincers' inner edges.
  fixed.forEach(([x, y, r], i) => { if (i % 2 === 0) set(Math.round(x - r + 0.3), Math.round(y), C.shellL); if (i % 3 === 1 && i < 14) set(Math.round(x + r + 0.6), Math.round(y), C.barnL); });
  dactyl.forEach(([x, y, r], i) => { if (i % 2 === 0) set(Math.round(x - r + 0.3), Math.round(y), C.shellL); if (i % 3 === 1 && i < 14) set(Math.round(x - r - 0.6), Math.round(y), C.barnL); });
  set(45, 27, C.shellHi); set(52, 28, C.shellHi);

  // ---- Head ----
  const face: Record<number, [number, number]> = { 15: [20, 35], 25: [20, 35], 26: [21, 34], 27: [22, 33] };
  for (let y = 15; y <= 27; y++) { const [a, b] = face[y] ?? [19, 36]; span(y, a, b, C.skin); }
  for (let y = 16; y <= 25; y++) { set(19, y, C.skinD); set(20, y, C.skinL); set(36, y, C.skinDD); set(35, y, C.skinD); }
  for (const [mx, my] of [[22, 16], [33, 17], [21, 23], [34, 24], [26, 16], [31, 15]] as const) set(mx, my, C.skinD); // mottling
  // Heavy, furrowed brow; deep sockets; glowing eyes.
  span(17, 21, 25, C.skinDD); span(18, 23, 26, C.skinDD); span(17, 30, 34, C.skinDD); span(18, 29, 32, C.skinDD);
  span(19, 22, 25, C.ink); span(20, 22, 25, C.ink); span(19, 30, 33, C.ink); span(20, 30, 33, C.ink);
  set(23, 19, C.eye); set(24, 19, C.eyeCore); set(23, 20, C.eye); set(24, 20, C.eye);
  set(31, 19, C.eyeCore); set(32, 19, C.eye); set(31, 20, C.eye); set(32, 20, C.eye);
  span(21, 22, 25, C.skinD); span(21, 30, 33, C.skinD); // bags under the eyes
  // Nose ridge and siphon on his cheek.
  for (let y = 19; y <= 23; y++) { set(27, y, C.skinL); set(28, y, C.skinD); }
  span(23, 26, 29, C.skinD);
  for (const [sx, sy] of [[35, 21], [36, 21], [37, 22], [38, 23], [38, 24]] as const) { set(sx, sy, C.skinD); set(sx, sy - 1, C.skinL); }
  set(39, 24, C.ink); set(38, 25, C.skinDD);

  // ---- The octopus beard ----
  type T = { x0: number; ex: number; ey: number; curl: 1 | -1; c: string };
  const beard: T[] = [
    { x0: 20.5, ex: 15, ey: 32, curl: -1, c: C.tentD },
    { x0: 35.5, ex: 41, ey: 32, curl: 1, c: C.tentD },
    { x0: 23, ex: 19, ey: 38, curl: 1, c: C.tent },
    { x0: 33, ex: 37, ey: 38, curl: -1, c: C.tent },
    { x0: 25.5, ex: 23, ey: 43, curl: -1, c: C.tentD },
    { x0: 30.5, ex: 33, ey: 42, curl: 1, c: C.tentD },
    { x0: 28, ex: 28, ey: 46, curl: 1, c: C.tentL },
  ];
  beard.forEach(({ x0, ex, ey, curl, c }, idx) => {
    const sy = 23, pts: [number, number, number][] = [];
    // Trunk: hangs and sways, tapering, then the tip rolls up into a curl.
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      pts.push([x0 + (ex - x0) * Math.pow(t, 1.4) + Math.sin(t * Math.PI * 1.4 + idx * 1.7) * 0.9 * t, sy + (ey - sy) * t, 1.05 - t * 0.35]);
    }
    const R = 2.1, [lx, ly] = pts[pts.length - 1], cx = lx + curl * R;
    for (let i = 1; i <= 14; i++) {
      const th = curl === 1 ? Math.PI - (i / 14) * Math.PI * 1.45 : (i / 14) * Math.PI * 1.45;
      pts.push([cx + R * Math.cos(th) * (1 - i / 40), ly + R * Math.sin(th) * (1 - i / 40), 1 - (i / 14) * 0.55]);
    }
    for (const [x, y, r] of pts) disc(x, y, r + 0.7, C.ink);
    for (const [x, y, r] of pts) disc(x, y, Math.max(0.45, r), c);
    pts.forEach(([x, y, r], i) => {
      if (i % 2 === 0 && i < 30) set(Math.round(x - r + 0.35), Math.round(y), c === C.tentL ? C.barnL : C.tentL);
      if (i % 3 === 0 && i > 30) set(Math.round(x), Math.round(y), C.sucker); // suckers on the curl
      if (i % 7 === 4 && i > 10 && i < 30) set(Math.round(x + r - 0.2), Math.round(y), C.sucker);
    });
  });
  // Upper lip where the beard sprouts.
  span(23, 22, 33, C.skinDD); span(24, 21, 34, C.tentD);

  // ---- Tricorn ----
  const hatTop: Record<number, [number, number]> = { 3: [23, 32], 4: [21, 34], 5: [20, 35] };
  for (let y = 3; y <= 11; y++) { const [a, b] = hatTop[y] ?? [19, 36]; span(y, a, b, C.hat); }
  for (let y = 4; y <= 10; y++) { set(20, y, C.hatL); set(21, y, C.hatL); set(35, y, C.hatD); set(34, y, C.hatD); }
  span(3, 24, 30, C.hatL); span(4, 23, 26, C.hatHi);
  // Tricorn brim: the front point dips over the eyes and both sides sweep up into tall cocked wings.
  for (let x = 7; x <= 48; x++) {
    const d = Math.abs(x - 27.5) / 20.5;
    const top = Math.round(11 - Math.pow(d, 2.2) * 8), bot = Math.round(17 - Math.pow(d, 1.25) * 7);
    for (let y = top; y <= bot; y++) set(x, y, y === top ? C.hatHi : y === bot ? C.trim : y === bot - 1 ? C.trimD : y <= top + 1 ? C.hatL : C.hat);
  }
  // Frayed notches in the brim and a gold trim glint.
  for (const [nx, ny] of [[12, 9], [12, 10], [43, 10], [33, 15]] as const) set(nx, ny, C.hatD);
  for (const wx of [8, 9, 46, 47]) for (let y = 3; y <= 9; y++) if (p.filled(wx, y) && y > 4) set(wx, y, C.hatD); // shadowed wing faces
  set(25, 17, C.trimL); set(30, 17, C.trimL); set(16, 15, C.trimL);
  // Barnacles and a coral sprig growing from the crown.
  barnacle(23, 6); barnacle(31, 8); barnacle(10, 10); set(24, 6, C.barnL); set(44, 11, C.barn); set(45, 11, C.barnL);
  for (const [cx, cy] of [[34, 5], [35, 4], [35, 3], [36, 2], [36, 5], [37, 4], [38, 3], [34, 6]] as const) set(cx, cy, C.coral);
  set(36, 1, C.coralL); set(38, 2, C.coralL); set(33, 4, C.coralL);

  // ---- Outline the whole silhouette ----
  const edge: [number, number][] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    if (!p.filled(x, y) && (p.filled(x + 1, y) || p.filled(x - 1, y) || p.filled(x, y + 1) || p.filled(x, y - 1))) edge.push([x, y]);
  for (const [x, y] of edge) set(x, y, C.ink);

  const body = p.cells.map(row => row.map(c => c !== "."));
  const before = p.cells.map(row => row.slice());
  const pad = shapeAura(p, body, "#2dd4bf", frame);
  // Bubbles drift up through the glow, one step per aura frame.
  const bubble = p.key("#c9fff4"), bubbleSoft = p.key("#7ff0dacc");
  for (const [bx, by, phase] of [[3, 52, 0], [62, 46, 2], [5, 30, 1], [60, 24, 3], [2, 14, 2], [63, 10, 0]] as const) {
    const y = by - ((frame + phase) % 4) * 3, x = bx + ((frame + phase) % 2);
    for (const [dx, dy, k] of [[0, 0, bubble], [1, 0, bubbleSoft], [0, 1, bubbleSoft]] as const) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < p.width && yy < p.height && (before[yy - pad]?.[xx - pad] ?? ".") === ".") p.cells[yy][xx] = k;
    }
  }
  const layers = {
    body: p.cells.map((row, y) => row.map((c, x) => (before[y - pad]?.[x - pad] ?? ".") === "." ? "." : c).join("")),
    aura: p.cells.map((row, y) => row.map((c, x) => (before[y - pad]?.[x - pad] ?? ".") === "." ? c : ".").join("")),
  };
  return { ...p.finish(20 + pad, 1 + pad), scale: 2, layers };
}

const cache = new Map<string, RunnerSprite>();
export function davyJonesHd(frame = 0, pose: Pose = -1): RunnerSprite {
  const key = `${pose}:${frame}`;
  let sprite = cache.get(key);
  if (!sprite) { sprite = build(pose, frame); cache.set(key, sprite); }
  return sprite;
}

// Daily Voyage's canvas uses one pixel per world unit rather than the HD portrait grid.
// Sample the same artwork at half resolution, keeping its footprint consistent with other runners.
const runnerCache = new Map<Pose, RunnerSprite>();
export function davyJonesRunner(pose: Pose): RunnerSprite {
  let sprite = runnerCache.get(pose);
  if (!sprite) {
    const hd = davyJonesHd(0, pose);
    const rows: string[] = [];
    for (let y = 0; y < hd.height; y += 2) {
      let row = "";
      for (let x = 0; x < hd.width; x += 2) {
        // Prefer the foreground when a 2×2 block straddles the aura and body.
        const body = hd.layers!.body;
        row += [body[y]?.[x], body[y]?.[x + 1], body[y + 1]?.[x], body[y + 1]?.[x + 1]].find(c => c && c !== ".")
          ?? hd.rows[y]?.[x] ?? ".";
      }
      rows.push(row);
    }
    sprite = { width: rows[0].length, height: rows.length, rows, palette: hd.palette,
      goldHat: { x: Math.floor(hd.goldHat.x / 2), y: Math.floor(hd.goldHat.y / 2) } };
    runnerCache.set(pose, sprite);
  }
  return sprite;
}
