import { Pixels, type Pose, type RunnerSprite } from "./kit";
import { shapeAura } from "./mythic-hd";

// Season 1 Level 23 Legendary: Maccus, hammerhead first mate of the Flying Dutchman.
// Built on the same 2× HD grid and calm two-ring Legendary aura as the other Legendaries.
function build(pose: Pose, frame: number): RunnerSprite {
  const p = new Pixels(56, 62);
  const dark = "#0e1824";
  const shark = "#4c6478";
  const sharkLit = "#7390a6";
  const sharkShade = "#324658";
  const belly = "#b9c6cc";
  const coat = "#1c2f42";
  const coatLit = "#314d66";
  const coatShade = "#132130";
  const sash = "#7a2e34";
  const brass = "#cfa455";
  const barnacle = "#b7b296";
  const coral = "#b85d4b";
  const move = pose === -1 ? 0 : pose === 0 ? -2 : 2;

  // Heavy sea-logged boots & officer trousers.
  p.r(19 + move, 47, 8, 13, dark).r(20 + move, 48, 6, 7, "#273847");
  p.r(18 + move, 55, 9, 6, dark).r(19 + move, 56, 7, 4, "#3b322b").r(20 + move, 56, 3, 1, brass);
  p.r(30 - move, 47, 8, 13, dark).r(31 - move, 48, 6, 7, "#273847");
  p.r(30 - move, 55, 9, 6, dark).r(31 - move, 56, 7, 4, "#3b322b").r(34 - move, 56, 3, 1, brass);

  // Dorsal back fin silhouette rising behind the collar.
  p.r(26, 4, 5, 7, dark).r(27, 5, 3, 6, sharkShade).r(27, 6, 2, 4, shark);

  // Broad weathered Dutchman first-mate coat & flared tails.
  p.r(14, 25, 28, 22, dark).r(15, 26, 26, 20, coat);
  p.r(12, 39, 11, 11, dark).r(13, 39, 9, 9, coatShade);
  p.r(33, 39, 11, 11, dark).r(34, 39, 9, 9, coatShade);
  p.r(16, 27, 4, 17, coatLit).r(36, 27, 3, 17, coatShade);
  // Open collar showing pale scarred shark-hide chest & diagonal crimson baldric.
  p.r(22, 26, 12, 16, "#162636").r(24, 26, 8, 9, belly).r(25, 28, 6, 1, sharkShade).r(25, 30, 6, 1, sharkShade);
  for (let i = 0; i < 14; i++) {
    p.r(19 + i, 27 + i, 4, 2, sash);
  }
  p.r(18, 41, 20, 3, sash).r(26, 40, 4, 4, brass).r(27, 41, 2, 2, dark);
  // Brass coat buttons & encrusted reef barnacles / coral on left pauldron.
  for (const y of [30, 34, 38]) {
    p.r(21, y, 2, 2, brass).r(33, y, 2, 2, brass);
  }
  p.r(36, 24, 8, 6, dark).r(37, 25, 6, 4, barnacle).r(39, 23, 3, 3, coral).r(41, 26, 2, 2, "#e2dcc0");
  p.r(15, 33, 2, 2, barnacle).r(38, 42, 2, 2, barnacle);

  // Muscular shark forearms & heavy notched boarding cutlass.
  p.r(9, 28, 7, 13, dark).r(10, 29, 5, 9, coat).r(9, 37, 6, 4, shark);
  p.r(40, 28, 7, 13, dark).r(41, 29, 5, 9, coat).r(41, 37, 6, 4, shark);
  // Jagged sea-forged cleaver/cutlass held forward.
  p.r(2, 36, 16, 4, dark).r(3, 37, 14, 2, "#9cb3c2").r(4, 36, 10, 1, "#dce8ef");
  p.r(6, 39, 2, 1, dark).r(10, 39, 2, 1, dark); // blade notches
  p.r(15, 35, 3, 7, brass).r(17, 37, 5, 2, "#5c422c");

  // Signature wide Hammerhead cephalofoil: unmistakable horizontal T-bar lobes with stalk eyes.
  p.r(8, 11, 40, 9, dark);
  p.r(9, 12, 38, 7, shark);
  p.r(11, 11, 34, 2, sharkLit).r(14, 10, 28, 2, dark).r(15, 11, 26, 2, sharkLit);
  p.r(10, 17, 36, 2, sharkShade);
  // Stalk eyes on the extreme left and right hammer lobes.
  p.r(9, 13, 4, 4, dark).r(10, 14, 2, 2, "#facc15").r(10, 14, 1, 1, "#fef08a");
  p.r(43, 13, 4, 4, dark).r(44, 14, 2, 2, "#facc15").r(45, 14, 1, 1, "#fef08a");
  // Barnacle cluster & scar across the hammer brow.
  p.r(33, 11, 3, 2, barnacle).r(35, 12, 2, 2, "#e2dcc0").r(19, 12, 1, 4, "#2a3948").r(20, 13, 1, 3, "#2a3948");

  // Thick shark jaw, gill slits, and rows of jagged white teeth.
  p.r(18, 19, 20, 8, dark).r(19, 19, 18, 7, belly);
  p.r(19, 19, 3, 5, shark).r(34, 19, 3, 5, shark);
  // Gill slits flanking the jaw.
  p.r(20, 20, 1, 4, dark).r(22, 21, 1, 3, dark).r(35, 20, 1, 4, dark).r(33, 21, 1, 3, dark);
  // Snarling shark maw with alternating fangs.
  p.r(23, 21, 10, 4, dark).r(24, 22, 8, 2, "#4a1c24");
  for (const x of [24, 26, 28, 30]) {
    p.r(x, 21, 1, 2, "#f8fafc");
    p.r(x + 1, 23, 1, 2, "#e2e8f0");
  }

  const body = p.cells.map((row) => row.map((c) => c !== "."));
  const before = p.cells.map((row) => row.slice());
  const pad = shapeAura(p, body, "#38bdf8", frame, 4, true);
  const layers = {
    body: p.cells.map((row, y) => row.map((c, x) => (before[y - pad]?.[x - pad] ?? ".") === "." ? "." : c).join("")),
    aura: p.cells.map((row, y) => row.map((c, x) => (before[y - pad]?.[x - pad] ?? ".") === "." ? c : ".").join("")),
  };
  return { ...p.finish(22 + pad, 9 + pad), scale: 2, layers };
}

const cache = new Map<string, RunnerSprite>();
export function maccusHd(frame = 0, pose: Pose = -1): RunnerSprite {
  const key = `${pose}:${frame}`;
  let sprite = cache.get(key);
  if (!sprite) {
    sprite = build(pose, frame);
    cache.set(key, sprite);
  }
  return sprite;
}

const runnerCache = new Map<Pose, RunnerSprite>();
export function maccusRunner(pose: Pose): RunnerSprite {
  let sprite = runnerCache.get(pose);
  if (!sprite) {
    const hd = maccusHd(0, pose);
    const rows: string[] = [];
    for (let y = 0; y < hd.height; y += 2) {
      let row = "";
      for (let x = 0; x < hd.width; x += 2) {
        const body = hd.layers!.body;
        row += [body[y]?.[x], body[y]?.[x + 1], body[y + 1]?.[x], body[y + 1]?.[x + 1]].find((c) => c && c !== ".")
          ?? hd.rows[y]?.[x] ?? ".";
      }
      rows.push(row);
    }
    sprite = {
      width: rows[0].length,
      height: rows.length,
      rows,
      palette: hd.palette,
      goldHat: { x: Math.floor(hd.goldHat.x / 2), y: Math.floor(hd.goldHat.y / 2) },
    };
    runnerCache.set(pose, sprite);
  }
  return sprite;
}
