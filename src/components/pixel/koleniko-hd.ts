import { type Pose, type RunnerSprite } from "./kit";
import type { Look } from "./chest-looks";
import { figureFromLook } from "./generated";
import { renderHd, type Detail } from "./mythic-hd";
import { epicAura } from "./epic-hd";

// Use the same proportions, shading and Epic rim as the chest Epic roster. The
// details keep the Dutchman crewman's encrusted headwrap and spiny cheek readable.
const look: Look = {
  b: "normal", sk: "#92a28c", h: "#35453b", hs: "none",
  t: "#344b43", sl: "#344b43", l: "#293a38", sh: "#192c2d",
  hand: "#92a28c", coat: "#253b37", ow: true,
};
const accent = "#a855f7";
const C = {
  dark: "#172721", hood: "#35453b", hoodHi: "#61735a", skinShadow: "#627969",
  shell: "#c6d0aa", shellHi: "#eff1d2", shellShade: "#899c80", tooth: "#e5e8cf",
  coatHi: "#658277", leather: "#57483c", brass: "#bcac78", blade: "#a6bcb4", bladeHi: "#e0ebe0",
} as const;

function paintKoleniko(d: Detail) {
  const { hx, hy, hw, cx, tx, ty, tw, th, tc } = d;
  // Stern, readable eyes and a crooked bared-teeth snarl, like the other Epic faces.
  d.eyes("glare", "#dce7b4", C.dark).mouth("none");
  d.f(cx - 1, hy + 9, 2, 2, C.skinShadow).f(cx, hy + 9, 1, 1, C.shellShade);
  d.r(cx - 4, hy + 11, 8, 3, C.dark).r(cx - 3, hy + 11, 6, 1, C.tooth);
  d.r(cx - 2, hy + 13, 5, 1, C.tooth).d(cx, hy + 11, C.dark).d(cx + 2, hy + 13, C.dark);

  // Close-fitting, encrusted seaweed headwrap, not a captain's hat.
  d.asBody(() => {
    d.r(hx, hy - 3, hw, 5, C.dark).r(hx + 1, hy - 4, hw - 2, 5, C.hood);
    d.r(hx + 1, hy - 3, hw - 3, 1, C.hoodHi).r(hx, hy + 1, hw, 2, C.hood);
    d.r(hx + 2, hy, hw - 4, 1, C.shellShade);
    for (const [x, y] of [[hx + 2, hy - 2], [cx - 1, hy - 3], [cx + 3, hy - 2], [hx + hw - 3, hy], [hx + 3, hy + 1]]) {
      d.r(x, y, 2, 2, C.shellShade).d(x, y, C.shellHi).d(x + 1, y + 1, C.dark);
    }
    // The long ivory cheek spines form Koleniko's asymmetrical silhouette.
    for (let i = 0; i < 4; i++) {
      const y = hy + 7 + i * 2, x = hx - 4 + (i > 1 ? 1 : 0);
      d.r(x, y, 6, 2, C.shellShade).r(x - 1, y, 5, 1, C.shell).d(x - 1, y, C.shellHi);
    }
    d.r(hx + hw - 1, hy + 8, 3, 2, C.shellShade).d(hx + hw + 1, hy + 8, C.shell);
  });
  d.f(hx + 3, hy + 6, 2, 1, C.shellShade).f(hx + hw - 4, hy + 10, 2, 2, C.skinShadow);

  // Weathered open coat, dull brass and a barnacle-encrusted shoulder.
  d.suit("#809383", undefined, C.coatHi).belt(C.leather, C.brass, ty + th - 4);
  for (const y of [ty + 5, ty + 9]) d.d(tx + 3, y, C.brass).d(tx + tw - 4, y, C.brass);
  d.asBody(() => {
    const x = tx + tw - 3;
    d.r(x, ty - 1, 6, 4, C.dark).r(x + 1, ty - 1, 4, 3, C.shellShade);
    d.d(x + 1, ty - 2, C.shell).d(x + 3, ty - 2, C.shellHi).d(x + 2, ty, C.shellHi).d(x + 4, ty + 1, C.shell);
    // A short, notched boarding blade, held at his side like the other Epic weapons.
    const xBlade = d.lx - 4, yHand = d.lhy + 2;
    d.r(xBlade, yHand - 16, 3, 15, C.dark).r(xBlade + 1, yHand - 15, 2, 13, C.blade);
    d.r(xBlade + 1, yHand - 16, 1, 11, C.bladeHi).d(xBlade + 2, yHand - 9, C.dark);
    d.r(xBlade - 1, yHand - 2, 6, 2, C.brass).r(xBlade + 1, yHand, 2, 4, C.leather).d(xBlade + 1, yHand + 3, C.brass);
  });
  d.cuffs(C.shellShade);
}

function build(pose: Pose): RunnerSprite {
  const frame = pose === -1 ? 0 : pose === 0 ? 1 : 2;
  return renderHd(figureFromLook(look, accent, pose, true), figureFromLook(look, accent, pose, true, true),
    paintKoleniko, frame, pose, { margin: 6, aura: (p, body, color, fr) => epicAura(p, body, color, fr) });
}

const portraits = new Map<Pose, RunnerSprite>();
export function kolenikoHd(pose: Pose = -1): RunnerSprite {
  let sprite = portraits.get(pose);
  if (!sprite) { sprite = build(pose); portraits.set(pose, sprite); }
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
