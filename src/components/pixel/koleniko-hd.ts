import { Pixels, type Pose, type RunnerSprite } from "./kit";
import { epicAura } from "./epic-hd";

// Season 1's barnacle-covered Dutchman: a sea-worn hood, uneven pale shell spines,
// sunken eyes and a crooked, bared-teeth snarl. Hand drawn on the same 2x grid
// as the other pass-exclusive characters; no photo assets are needed at runtime.
const C = {
  ink: "#101b19", dark: "#1b2923", hood: "#303b2d", hoodLit: "#48543a", hoodHi: "#687157",
  coat: "#35453b", coatLight: "#53634e", coatDark: "#202e29", seam: "#777b5b",
  skinDark: "#3c5044", skinShade: "#596b59", skin: "#788670", skinLight: "#a6ad8e", skinHi: "#c0c4a4",
  socket: "#26362c", eye: "#c9cca4", pupil: "#1b2520", scar: "#667566",
  shellDark: "#667865", shell: "#b0b99a", shellLight: "#d8dbbb", mouth: "#151d18", gums: "#624841", tooth: "#e0dbb9",
  boot: "#192421", bootLight: "#3b483b", strap: "#6f604b", brass: "#aa9b70",
} as const;

function draw(pose: Pose): RunnerSprite {
  const p = new Pixels(56, 64);
  const step = pose === -1 ? 0 : pose === 0 ? -2 : 2;
  const arm = pose === -1 ? 0 : pose === 0 ? -1 : 1;
  const pixel = (x: number, y: number, color: string) => p.r(x, y, 1, 1, color);
  const span = (y: number, left: number, right: number, color: string) => p.r(left, y, right - left + 1, 1, color);
  const barnacle = (x: number, y: number) => {
    p.r(x, y + 1, 4, 3, C.skinDark).r(x + 1, y, 2, 3, C.shell).r(x + 1, y + 1, 2, 1, C.shellLight).r(x + 2, y + 2, 1, 1, C.skinDark);
  };

  // Feet, patched trousers and ragged coat tails, with distinct running strides.
  p.r(18 + step, 48, 8, 12, C.ink).r(19 + step, 49, 6, 10, C.coatDark);
  p.r(30 - step, 48, 8, 12, C.ink).r(31 - step, 49, 6, 10, C.coatDark);
  p.r(16 + step, 58, 10, 5, C.ink).r(17 + step, 58, 8, 3, C.boot).r(18 + step, 59, 3, 1, C.bootLight);
  p.r(30 - step, 58, 10, 5, C.ink).r(31 - step, 58, 8, 3, C.boot).r(34 - step, 59, 3, 1, C.bootLight);
  p.r(13, 31, 30, 20, C.ink).r(14, 32, 28, 18, C.coat);
  p.r(10, 35 + arm, 7, 13, C.ink).r(11, 36 + arm, 5, 10, C.coatDark).r(10, 45 + arm, 5, 3, C.skinShade);
  p.r(40, 35 - arm, 7, 13, C.ink).r(41, 36 - arm, 5, 10, C.coatDark).r(42, 45 - arm, 5, 3, C.skinShade);
  p.r(14, 43, 10, 10, C.coatDark).r(15, 43, 8, 7, C.coatLight).r(15, 50, 4, 3, C.coatDark);
  p.r(33, 43, 10, 10, C.coatDark).r(34, 43, 8, 7, C.coat).r(39, 50, 3, 3, C.ink);
  p.r(24, 34, 9, 13, C.dark).r(26, 35, 5, 10, C.skinShade);
  p.r(18, 33, 3, 15, C.coatLight).r(36, 33, 3, 15, C.coatDark);
  p.r(20, 45, 16, 3, C.strap).r(26, 45, 4, 3, C.brass).r(27, 46, 2, 1, C.dark);
  p.r(17, 37, 2, 1, C.seam).r(17, 40, 2, 1, C.seam).r(37, 38, 2, 1, C.seam);
  p.r(12, 39 + arm, 2, 2, C.skinShade).r(43, 40 - arm, 2, 2, C.skinShade);

  // The head is irregular and lopsided, not a rounded helmet or a tricorn.
  const outline: Array<[number, number]> = [
    [19, 34], [16, 37], [14, 39], [13, 40], [12, 41], [11, 42], [11, 43], [10, 43],
    [10, 44], [10, 44], [10, 44], [10, 44], [10, 44], [11, 44], [11, 44], [12, 44],
    [12, 43], [13, 43], [13, 42], [14, 42], [15, 41], [16, 41], [17, 40], [18, 39],
    [19, 38], [20, 37], [22, 35], [24, 33],
  ];
  outline.forEach(([a, b], i) => span(3 + i, a, b, C.ink));
  for (let y = 7; y <= 29; y++) {
    const left = y < 13 ? 13 : y < 19 ? 12 : y < 23 ? 13 : y < 27 ? 15 : 18;
    const right = y < 13 ? 41 : y < 20 ? 42 : y < 25 ? 41 : y < 28 ? 39 : 35;
    span(y, left, right, y < 12 ? C.skinDark : C.skinShade);
  }
  for (let y = 13; y <= 27; y++) {
    const left = y < 20 ? 18 : y < 24 ? 19 : 21;
    const right = y < 22 ? 39 : y < 26 ? 38 : 35;
    span(y, left, right, C.skin);
  }
  // Bony, asymmetrical ridges with dark pockmarks and wet, pale highlights.
  p.r(16, 14, 6, 5, C.skinShade).r(17, 16, 4, 2, C.skinLight);
  p.r(23, 12, 7, 3, C.skinLight).r(24, 12, 3, 1, C.skinHi);
  p.r(34, 12, 6, 3, C.skinLight).r(36, 13, 3, 1, C.skinHi);
  p.r(20, 19, 5, 5, C.skinLight).r(19, 21, 4, 2, C.skinHi);
  p.r(36, 19, 5, 5, C.skinShade).r(37, 20, 3, 2, C.skinLight);
  p.r(25, 19, 3, 5, C.skinShade).r(28, 18, 3, 5, C.skinLight).r(27, 21, 4, 2, C.skinHi);
  p.r(27, 23, 2, 1, C.socket).r(31, 22, 2, 1, C.socket);
  for (const [x, y] of [[15, 15], [17, 19], [21, 17], [23, 20], [35, 17], [39, 17], [36, 24], [21, 26], [33, 28]]) {
    pixel(x, y, C.skinDark); pixel(x + 1, y + 1, C.skinLight);
  }
  // Heavy sloping brows and narrow eyes, set into dark sockets.
  p.r(19, 15, 9, 3, C.socket).r(20, 15, 7, 1, C.dark).r(21, 17, 4, 1, C.eye).r(24, 17, 1, 1, C.pupil);
  p.r(32, 15, 8, 3, C.socket).r(33, 15, 6, 1, C.dark).r(34, 17, 3, 1, C.eye).r(35, 17, 1, 1, C.pupil);
  p.r(18, 14, 6, 2, C.skinDark).r(23, 15, 5, 1, C.skinDark);
  p.r(32, 14, 7, 2, C.skinDark).r(31, 15, 3, 1, C.skinDark);
  // Off-centre grimace: dark mouth, jagged separated teeth, and heavy lower jaw.
  p.r(23, 25, 15, 5, C.mouth).r(24, 24, 12, 2, C.skinDark).r(24, 29, 12, 1, C.gums);
  for (const x of [24, 27, 30, 33, 36]) p.r(x, 25, 2, 2, C.tooth);
  for (const x of [25, 28, 31, 34]) p.r(x, 28, 2, 1, C.shellLight);
  p.r(22, 30, 14, 2, C.skinShade).r(25, 31, 8, 1, C.skinLight);

  // Close-fitting seaweed-dark head wrap, crusted with a broad diagonal band.
  for (let y = 3; y <= 12; y++) {
    const left = y < 5 ? 19 : y < 7 ? 15 : 13;
    const right = y < 5 ? 34 : y < 8 ? 39 : 41;
    span(y, left, right, y < 6 ? C.hood : C.hoodLit);
  }
  p.r(17, 5, 18, 2, C.hood).r(14, 8, 26, 2, C.hood);
  p.r(14, 11, 27, 3, C.hood).r(15, 11, 26, 1, C.hoodHi);
  p.r(20, 10, 16, 1, C.skinDark).r(26, 9, 12, 1, C.hoodHi);
  for (const [x, y] of [[17, 6], [22, 4], [27, 5], [33, 5], [36, 8], [19, 9], [26, 8], [31, 9], [39, 10]]) {
    pixel(x, y, C.shell); pixel(x + 1, y + 1, C.shellDark);
  }
  barnacle(23, 7); barnacle(31, 7); barnacle(15, 10);
  // Reference's unmistakable long ivory cheek spines, with stepped jagged silhouettes.
  const spikes: Array<[number, number, number]> = [[9, 18, 7], [7, 21, 9], [8, 24, 8], [10, 27, 7], [12, 30, 6]];
  for (const [x, y, length] of spikes) {
    p.r(x + 1, y + 1, length, 2, C.shellDark).r(x, y, length, 1, C.shell);
    p.r(x + 1, y, Math.max(2, length - 3), 1, C.shellLight);
  }
  barnacle(13, 19); barnacle(14, 24); barnacle(17, 28);
  // Scattered shell ridges along the opposite temple and shoulder.
  p.r(41, 18, 3, 1, C.shell).r(42, 20, 3, 1, C.shellLight).r(41, 23, 4, 1, C.shell);
  barnacle(40, 31); barnacle(43, 34); p.r(44, 30, 1, 5, C.shell).r(46, 32, 1, 3, C.shellLight);

  const body = p.cells.map(row => row.map(c => c !== "."));
  const before = p.cells.map(row => row.slice());
  const pad = epicAura(p, body, "#a855f7", 0, 3);
  const layers = {
    body: p.cells.map((row, y) => row.map((c, x) => (before[y - pad]?.[x - pad] ?? ".") === "." ? "." : c).join("")),
    aura: p.cells.map((row, y) => row.map((c, x) => (before[y - pad]?.[x - pad] ?? ".") === "." ? c : ".").join("")),
  };
  return { ...p.finish(22 + pad, 5 + pad), scale: 2, layers };
}

const portraits = new Map<Pose, RunnerSprite>();
export function kolenikoHd(pose: Pose = -1): RunnerSprite {
  let sprite = portraits.get(pose);
  if (!sprite) { sprite = draw(pose); portraits.set(pose, sprite); }
  return sprite;
}

const runners = new Map<Pose, RunnerSprite>();
export function kolenikoRunner(pose: Pose): RunnerSprite {
  let sprite = runners.get(pose);
  if (!sprite) {
    const hd = kolenikoHd(pose);
    const rows: string[] = [];
    for (let y = 0; y < hd.height; y += 2) {
      let row = "";
      for (let x = 0; x < hd.width; x += 2) {
        const body = hd.layers!.body;
        row += [body[y]?.[x], body[y]?.[x + 1], body[y + 1]?.[x], body[y + 1]?.[x + 1]].find(c => c && c !== ".") ?? hd.rows[y]?.[x] ?? ".";
      }
      rows.push(row);
    }
    sprite = { width: rows[0].length, height: rows.length, rows, palette: hd.palette, goldHat: { x: Math.floor(hd.goldHat.x / 2), y: Math.floor(hd.goldHat.y / 2) } };
    runners.set(pose, sprite);
  }
  return sprite;
}
