import type { ChestCharacterId } from "@/data/chest-characters";
import { gold, ink, shade, type Pixels, type Pose, type RunnerSprite } from "./kit";
import { buildFigure } from "./generated";
import { Detail, renderHd, type Painter } from "./mythic-hd";

const HAKI_RED = "#ff2d55";
const HAKI_DARK = "#1a0618";
const ASTRAL_CYAN = "#38f8ff";
const SOLAR_GOLD = "#fde047";
const GOLD_DEEP = "#b45309";

export type DivineCharacterId =
  | "sun-god-nika"
  | "joy-boy-true"
  | "imu-abyssal"
  | "ryuma-sword-god"
  | "rocks-demon-king"
  | "roger-laugh-tale"
  | "whitebeard-prime"
  | "shanks-haki-god";

const DIVINE_ACCENT_SECOND: Record<DivineCharacterId, string> = {
  "sun-god-nika": ASTRAL_CYAN,
  "joy-boy-true": SOLAR_GOLD,
  "imu-abyssal": HAKI_RED,
  "ryuma-sword-god": "#c084fc",
  "rocks-demon-king": "#a855f7",
  "roger-laugh-tale": HAKI_RED,
  "whitebeard-prime": SOLAR_GOLD,
  "shanks-haki-god": SOLAR_GOLD,
};

function isDivineId(id: string): id is DivineCharacterId {
  return id in DIVINE_ACCENT_SECOND;
}

/** Paint sculpted pectorals & abdominal definition on an open/bare chest. */
function paintSculptedTorso(d: Detail, width = 8) {
  const { tc, ty, th, sk } = d;
  const half = Math.floor(width / 2);
  const hi = shade(sk, 0.16);
  const ab = shade(sk, -0.24);
  d.r(tc - half, ty + 2, width, th - 8, sk);
  d.r(tc - half, ty + 2, 1, th - 9, hi);
  d.r(tc - half + 1, ty + 5, half - 1, 1, ab).r(tc + 1, ty + 5, half - 1, 1, ab);
  d.r(tc, ty + 3, 1, Math.max(3, th - 10), ab);
  for (let y = ty + 8; y < ty + th - 8; y += 3) {
    d.r(tc - 3, y, 2, 1, ab).r(tc + 1, y, 2, 1, ab);
  }
}

/** Paint a dramatic flaring ankle-length sovereign greatcoat/cloak behind the character (`d.u`). */
function paintFlaringGreatcoat(
  d: Detail,
  outer: string,
  lining: string,
  trimColor = SOLAR_GOLD,
  maxSpread = 7,
) {
  const { tx, tw, ty, bottom } = d;
  const outerDark = shade(outer, -0.28);
  d.asBody(() => {
    for (let y = ty; y < bottom - 1; y++) {
      const k = y - ty;
      const spread = Math.min(maxSpread, Math.floor(k / 3));
      const w = 3 + spread;
      const linW = Math.min(2, Math.max(1, Math.floor(k / 5)));
      for (const side of [-1, 1] as const) {
        for (let i = 0; i < w; i++) {
          const x = side < 0 ? tx - 1 - i : tx + tw + i;
          const col =
            i === w - 1
              ? outerDark
              : i < linW
                ? lining
                : i === linW
                  ? trimColor
                  : (x + y) % 7 === 0
                    ? outerDark
                    : outer;
          d.u(x, y, 1, 1, col);
        }
      }
    }
  });
}

/** Draw an angled 2-tone HD weapon line with crisp dark outline. */
function drawGreatWeapon(
  d: Detail,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  edgeColor: string,
  coreColor: string,
  width = 2,
) {
  d.asBody(() => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps);
      const y = Math.round(y0 + ((y1 - y0) * i) / steps);
      d.r(x - 1, y - 1, width + 2, width + 2, ink);
    }
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps);
      const y = Math.round(y0 + ((y1 - y0) * i) / steps);
      d.r(x, y, width, width, coreColor);
      d.r(x, y, 1, 1, edgeColor);
    }
  });
}

function paintSunGodNika(d: Detail) {
  const { cx, hx, hy, hw, sk, tc, ty, th, tx, tw, lx, rx, lhy, rhy, aw } = d;
  d.wipeScar();
  d.clear(hx - 4, hy - 8, hw + 8, 9);
  const puffs: [number, number, number][] = [
    [-9, -1, 5], [-3, -5, 6], [4, -5, 6], [10, -1, 5], [0, -8, 5], [-12, 5, 4], [12, 5, 4],
  ];
  d.asBody(() => {
    for (const [ox, oy, r] of puffs) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy <= r * r + 2) {
            const px = cx + ox + dx;
            const py = hy + oy + dy;
            if (py < 0) continue;
            if (px > hx - 1 && px < hx + hw && py >= hy + 3 && py < ty) continue;
            const c = dy < -r / 2 ? "#ffffff" : dy > r / 2 ? "#ddd6fe" : (px + py) % 5 === 0 ? "#fef9c3" : "#fffbeb";
            d.r(px, py, 1, 1, c);
          }
        }
      }
    }
    // Floating hagoromo liberation cloud ribbon looping around shoulders & waist
    for (let a = -15; a <= 15; a++) {
      const yOff = Math.round((a * a) / 28) - 3;
      if (Math.abs(a) > 7 || yOff < -1) {
        d.u(cx + a - 1, Math.max(0, ty + yOff), 3, 3, "#e0f2fe");
        d.u(cx + a, Math.max(0, ty + yOff), 2, 2, "#ffffff");
      }
    }
  });

  d.eyes("nika").mouth("laugh");
  paintSculptedTorso(d, 8);
  // White ancient warrior tunic straps + golden solar medallion sash & armlets
  d.r(tc - 5, ty + 1, 2, th - 8, "#ffffff").r(tc + 3, ty + 1, 2, th - 8, "#e2e8f0");
  const sy = ty + th - 7;
  d.r(tx, sy, tw, 3, "#f59e0b").r(tx, sy, tw, 1, SOLAR_GOLD);
  d.r(tc - 2, sy - 1, 4, 4, SOLAR_GOLD).r(tc - 1, sy, 2, 2, "#ffffff");
  d.cuffs(SOLAR_GOLD);
  d.folds("#f8f4e8", d.legY, 4);

  // Spear of Dawn in right hand + Blazing Sun-Disc Shield on left arm
  const spearX = rx + aw + 3;
  const spearTop = Math.max(2, hy - 4);
  drawGreatWeapon(d, spearX - 2, d.bottom - 1, spearX + 3, spearTop + 5, SOLAR_GOLD, "#92400e", 1);
  d.asBody(() => {
    d.r(spearX + 1, spearTop, 5, 6, ink)
      .r(spearX + 2, spearTop + 1, 3, 5, SOLAR_GOLD)
      .r(spearX + 3, spearTop, 1, 6, "#ffffff");
    const bx = lx - 4, by = lhy - 4;
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        const dist2 = dx * dx + dy * dy;
        if (dist2 <= 34) {
          const col = dist2 >= 24 ? ink : dist2 >= 15 ? "#f59e0b" : dist2 <= 4 ? "#ffffff" : SOLAR_GOLD;
          d.r(bx + dx, by + dy, 1, 1, col);
        }
      }
    }
  });
  d.r(rx, rhy - 2, aw, 2, sk).r(lx, lhy - 2, aw, 2, sk);
}

function paintJoyBoyTrue(d: Detail) {
  const { cx, hx, hy, hw, tc, ty, th, tx, tw, lx, rx, lhy, rhy, aw } = d;
  d.wipeScar();
  paintFlaringGreatcoat(d, "#b91c1c", "#1e293b", SOLAR_GOLD, 6);
  const crownTop = Math.max(1, hy - 6);
  d.asBody(() => {
    d.r(cx - 14, hy - 1, 28, 3, ink)
      .r(cx - 13, hy, 26, 2, "#fbbf24")
      .r(cx - 12, hy, 24, 1, "#fde68a");
    d.r(cx - 9, crownTop, 18, hy - crownTop, ink)
      .r(cx - 8, crownTop + 1, 16, Math.max(2, hy - crownTop - 2), "#f59e0b")
      .r(cx - 7, crownTop + 1, 14, 2, SOLAR_GOLD)
      .r(cx - 8, hy - 2, 16, 2, "#dc2626")
      .r(cx - 8, hy - 2, 16, 1, "#ef4444");
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < 9; i++) {
        const px = side < 0 ? hx - 3 - (i >> 2) : hx + hw + 1 + (i >> 2);
        d.r(px, hy + 2 + i, 2, 2, i % 2 === 0 ? "#ffffff" : "#bae6fd");
      }
    }
  });

  d.eyes("stern", ASTRAL_CYAN, "#0f172a").mouth("grin");
  d.epaulettes(SOLAR_GOLD);
  paintSculptedTorso(d, 8);
  // Dawn sun-cross medallion over chest
  d.r(tc - 1, ty + 4, 2, 4, "#f59e0b").r(tc - 2, ty + 5, 4, 2, SOLAR_GOLD);
  const sy = ty + th - 7;
  d.r(tx, sy, tw, 3, "#0284c7").r(tx, sy, tw, 1, ASTRAL_CYAN);
  d.r(tc - 2, sy - 1, 4, 4, SOLAR_GOLD).r(tc - 1, sy, 2, 2, ASTRAL_CYAN);
  d.folds("#e2e8f0", d.legY, 4);

  // Glowing 800-year Haki Knot orb crackling with astral & Conqueror's lightning
  d.asBody(() => {
    const ox = rx + aw + 2, oy = rhy - 2;
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const r2 = dx * dx + dy * dy;
        if (r2 <= 24) {
          d.r(ox + dx, oy + dy, 1, 1, r2 <= 4 ? "#ffffff" : r2 <= 13 ? ASTRAL_CYAN : "#0284c7");
        }
      }
    }
  });
  d.bolt(rx + aw + 3, rhy - 7, 1, 8, ASTRAL_CYAN, "#ffffff");
  d.bolt(lx - 3, lhy - 4, -1, 7, HAKI_RED, HAKI_DARK);
}

function paintImuAbyssal(d: Detail) {
  const { cx, hy, tc, ty, th, lx, rx, lhy, aw, bottom } = d;
  d.wipeScar();
  paintFlaringGreatcoat(d, "#090414", "#4c1d95", "#c084fc", 7);
  d.asBody(() => {
    // Cathedral-scale Abyssal Sovereign Wings spanning wide left & right!
    for (const side of [-1, 1] as const) {
      const baseX = side < 0 ? lx - 1 : rx + aw + 1;
      for (let span = 0; span < 13; span++) {
        const wx = baseX + side * span;
        const topY = Math.max(2, ty - 5 - Math.floor(span * 0.55));
        const wingH = 16 - Math.floor(span * 0.65) + (span % 3 === 0 ? 4 : 0);
        d.u(wx, topY - 1, 1, wingH + 2, ink);
        d.u(wx, topY, 1, wingH, span % 3 === 0 ? "#581c87" : "#1e0b3a");
        d.u(wx, topY, 1, 2, span % 2 === 0 ? "#e879f9" : "#c084fc");
      }
    }
    const spires: [number, number][] = [[-5, 6], [-3, 9], [0, 12], [3, 9], [5, 6]];
    for (const [ox, sh] of spires) {
      const syTop = Math.max(0, hy - sh);
      const shClamped = hy - syTop + 1;
      d.r(cx + ox - 1, syTop, 3, shClamped, ink);
      d.r(cx + ox, syTop + 1, 1, Math.max(1, shClamped - 1), ox === 0 ? "#ffffff" : "#e879f9");
    }
    d.r(cx - 7, hy - 1, 14, 2, SOLAR_GOLD).r(cx - 6, hy - 1, 12, 1, "#ffffff");
    d.r(tc - 11, bottom - 4, 22, 5, "#090414");
    d.r(tc - 9, bottom - 3, 18, 1, "#a855f7");
  });

  d.eyes("ring").mouth("none");
  // Glowing royal void stole down chest
  d.r(tc - 2, ty + 2, 4, th - 3, "#3b0764").r(tc - 1, ty + 2, 2, th - 3, "#c084fc");
  const spearTop = Math.max(2, hy - 4);
  drawGreatWeapon(d, lx - 6, bottom - 1, lx - 3, spearTop, "#e879f9", HAKI_DARK, 1);
  d.asBody(() => {
    const ax = lx - 3, ay = Math.max(1, spearTop - 2);
    d.r(ax - 3, ay, 7, 4, ink).r(ax - 2, Math.max(0, ay - 1), 5, 5, HAKI_RED).r(ax, Math.max(0, ay - 2), 1, 5, "#ffffff");
  });
  d.bolt(rx + aw + 3, lhy - 6, 1, 9, HAKI_RED, "#c084fc");
}

function paintRyumaSwordGod(d: Detail) {
  const { cx, hx, hy, hw, tc, ty, th, tx, tw, rx, rhy, aw, bottom } = d;
  d.wipeScar();
  paintFlaringGreatcoat(d, "#134e4a", "#0f172a", "#2dd4bf", 6);
  const knotTop = Math.max(0, hy - 6);
  d.asBody(() => {
    d.r(cx - 3, knotTop, 6, hy - knotTop + 1, ink)
      .r(cx - 2, knotTop + 1, 4, Math.max(2, hy - knotTop - 1), "#1f2937")
      .r(cx - 3, hy - 2, 6, 2, "#f59e0b");
    d.r(hx - 2, hy + 2, 2, 10, "#111827").r(hx + hw, hy + 2, 2, 10, "#111827");
  });
  d.eyes("hawk", "#2dd4bf", "#0f172a").mouth("smirk");
  // Clean 1px legendary samurai scar across left cheek & brow
  d.line(d.L, d.ey - 3, d.L + 2, d.ey + 4, "#991b1b");

  d.suit("#f8fafc", undefined, "#94a3b8");
  const sy = ty + th - 7;
  d.r(tx, sy, tw, 3, "#d97706").r(tx, sy, tw, 1, SOLAR_GOLD);
  d.folds("#0f172a", d.legY, 3);

  // Legendary Black Blade SHUSUI with crimson-violet sawtooth hamon!
  const gx = rx + aw + 1, gy = rhy - 1;
  const bladeTop = Math.max(2, hy - 6);
  drawGreatWeapon(d, gx, gy, gx + 10, bladeTop, "#e11d48", "#05070d", 2);
  d.asBody(() => {
    d.r(gx - 2, gy - 1, 5, 3, SOLAR_GOLD);
    d.r(gx - 3, gy + 1, 2, 4, "#312e81");
    for (let i = 1; i <= 6; i++) {
      const bx = gx + Math.round((10 * i) / 7);
      const by = Math.round(gy + ((bladeTop - gy) * i) / 7);
      d.r(bx, by, 1, 1, i % 2 === 0 ? "#2dd4bf" : "#fb7185");
    }
    d.r(tc - 9, bottom - 2, 5, 1, "#2dd4bf").r(tc + 5, bottom - 2, 5, 1, "#2dd4bf");
  });
}

function paintRocksDemonKing(d: Detail) {
  const { cx, hx, hy, hw, tc, ty, rx, lx, rhy, lhy, aw } = d;
  d.wipeScar();
  paintFlaringGreatcoat(d, "#3b0718", "#090414", HAKI_RED, 7);
  d.asBody(() => {
    const spikes: [number, number, number][] = [
      [-10, 2, 7], [-6, 0, 9], [-2, -1, 10], [2, -1, 10], [6, 0, 9], [10, 2, 7],
    ];
    for (const [ox, syOff, len] of spikes) {
      for (let i = 0; i < len; i++) {
        const py = hy + syOff - i;
        if (py < 0) continue;
        const w = Math.max(1, 3 - Math.floor(i / 4));
        const px = cx + ox - Math.floor(w / 2) + (ox < 0 ? -Math.floor(i / 4) : Math.floor(i / 4));
        d.r(px - 1, py, w + 2, 1, ink);
        d.r(px, py, w, 1, i > len - 3 ? "#60a5fa" : "#1d4ed8");
      }
    }
    d.r(hx - 2, hy + 1, hw + 4, 3, "#1e3a8a");
  });

  d.eyes("ring").mouth("fangs");
  d.epaulettes(HAKI_RED);
  paintSculptedTorso(d, 8);
  d.line(tc - 3, ty + 3, tc + 2, ty + 9, "#991b1b");
  d.belt("#18181b", SOLAR_GOLD);
  d.folds("#0f0a19", d.legY, 4);

  const bladeTop = Math.max(2, hy - 6);
  drawGreatWeapon(d, rx + aw + 1, rhy, rx + aw + 10, bladeTop, HAKI_RED, HAKI_DARK, 2);
  d.asBody(() => d.r(rx + aw - 1, rhy - 1, 5, 2, SOLAR_GOLD));
  d.bolt(rx + aw + 5, bladeTop + 3, 1, 9, HAKI_RED, "#ffffff");
  d.bolt(lx - 4, lhy - 5, -1, 9, HAKI_RED, "#a855f7");
}

function paintRogerLaughTale(d: Detail) {
  const { cx, hy, ty, th, tx, tw, rx, rhy, aw } = d;
  d.wipeScar();
  paintFlaringGreatcoat(d, "#b91c1c", "#fef08a", SOLAR_GOLD, 7);
  const hatTop = Math.max(0, hy - 6);
  d.asBody(() => {
    d.r(cx - 13, hy - 2, 26, 4, ink)
      .r(cx - 12, hy - 1, 24, 3, "#991b1b")
      .r(cx - 8, hatTop, 16, hy - hatTop, ink)
      .r(cx - 7, hatTop + 1, 14, Math.max(2, hy - hatTop - 1), "#dc2626")
      .r(cx - 12, hy - 2, 24, 1, SOLAR_GOLD)
      .r(cx - 2, hy - 4, 4, 3, SOLAR_GOLD)
      .r(cx - 1, hy - 3, 2, 2, "#ffffff");
  });

  d.eyes("glare", SOLAR_GOLD, "#18181b").mouth("laugh");
  // Sweeping upturned Pirate King conqueror mustache!
  d.asBody(() => {
    d.r(cx - 6, hy + 10, 12, 2, "#18181b")
      .r(cx - 9, hy + 9, 4, 2, "#18181b")
      .r(cx + 5, hy + 9, 4, 2, "#18181b")
      .r(cx - 10, hy + 8, 2, 1, "#18181b")
      .r(cx + 8, hy + 8, 2, 1, "#18181b");
  });

  d.epaulettes(SOLAR_GOLD);
  paintSculptedTorso(d, 8);
  d.r(d.tc - 5, ty + 2, 1, th - 7, SOLAR_GOLD).r(d.tc + 4, ty + 2, 1, th - 7, SOLAR_GOLD);
  const sy = ty + th - 7;
  d.r(tx, sy, tw, 3, "#eab308").r(tx, sy, tw, 1, "#fef08a");
  d.folds("#1e1b4b", d.legY, 4);

  const aceTop = Math.max(2, hy - 6);
  drawGreatWeapon(d, rx + aw + 1, rhy - 1, rx + aw + 10, aceTop, SOLAR_GOLD, HAKI_RED, 2);
  d.asBody(() => d.r(rx + aw - 1, rhy - 2, 5, 3, SOLAR_GOLD));
  d.bolt(rx + aw + 6, aceTop + 3, 1, 9, SOLAR_GOLD, HAKI_RED);
}

function paintWhitebeardPrime(d: Detail) {
  const { cx, hx, hy, hw, tc, ty, th, tx, tw, lx, rx, lhy, aw, bottom } = d;
  d.wipeScar(["crescent"]);
  paintFlaringGreatcoat(d, "#f8fafc", "#991b1b", SOLAR_GOLD, 7);
  const hatTop = Math.max(0, hy - 5);
  d.asBody(() => {
    // Flowing golden wavy mane cascading past shoulders!
    for (const side of [-1, 1] as const) {
      const baseX = side < 0 ? hx - 4 : hx + hw;
      for (let i = 0; i < 13; i++) {
        const wave = Math.round(Math.sin(i / 2.2));
        d.r(baseX + wave + (side < 0 ? -(i >> 2) : i >> 2), hy + 1 + i, 4, 2, i % 2 === 0 ? SOLAR_GOLD : "#f59e0b");
      }
    }
    d.r(cx - 12, hy - 2, 24, 3, ink)
      .r(cx - 11, hy - 1, 22, 2, "#1e293b")
      .r(cx - 7, hatTop, 14, hy - hatTop, "#0f172a")
      .r(cx - 11, hy - 2, 22, 1, SOLAR_GOLD);
    // Iconic wide upward-curving ivory crescent mustache!
    for (const side of [-1, 1] as const) {
      for (let t = 0; t <= 12; t++) {
        const mx = cx + side * t;
        const my = hy + 11 - Math.floor((t * t) / 22);
        const h = t < 5 ? 2 : 1;
        d.r(mx, my, 1, h, "#ffffff");
        if (t < 9) d.r(mx, my + h, 1, 1, "#e2e8f0");
      }
    }
  });

  d.eyes("glare", SOLAR_GOLD, "#92400e").mouth("grin");
  d.epaulettes(SOLAR_GOLD);
  paintSculptedTorso(d, 10);
  // Whitebeard's battle scars across his sculpted chest
  d.line(tc - 4, ty + 4, tc - 1, ty + 8, GOLD_DEEP).line(tc + 4, ty + 5, tc + 1, ty + 9, GOLD_DEEP);
  d.r(tx, ty + th - 7, tw, 3, "#1d4ed8").r(tx, ty + th - 7, tw, 1, ASTRAL_CYAN);
  d.folds("#1e293b", d.legY, 4);

  const mx = rx + aw + 3;
  drawGreatWeapon(d, mx, bottom, mx, hy + 5, SOLAR_GOLD, "#78350f", 2);
  d.asBody(() => {
    d.r(mx - 2, hy + 4, 6, 3, ink).r(mx - 1, hy + 4, 4, 2, SOLAR_GOLD).r(mx + 3, hy + 6, 2, 5, HAKI_RED);
    for (let i = 0; i < 11; i++) {
      const curve = i > 6 ? 1 : 0;
      const w = i > 8 ? 3 : 4;
      const bx = mx - 1 + curve;
      const by = Math.max(0, hy + 3 - i);
      d.r(bx - 1, by, w + 2, 2, ink);
      d.r(bx, by, w, 1, HAKI_DARK);
      d.r(bx + w - 1, by, 1, 1, "#ffffff");
      d.r(bx, by, 1, 1, HAKI_RED);
    }
    const qx = lx - 3, qy = lhy - 2;
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        const r2 = dx * dx + dy * dy;
        if (r2 >= 18 && r2 <= 34) d.r(qx + dx, qy + dy, 1, 1, r2 >= 26 ? ASTRAL_CYAN : "#e0f2fe");
      }
    }
    d.line(qx - 6, qy - 2, qx, qy, "#ffffff").line(qx, qy, qx + 6, qy + 3, "#ffffff");
    d.line(qx + 3, qy - 5, qx, qy, "#ffffff");
  });
}

function paintShanksHakiGod(d: Detail) {
  const { hx, hy, hw, ty, th, tx, tw, rx, rhy, aw } = d;
  d.wipeScar();
  paintFlaringGreatcoat(d, "#110c1d", "#7f1d1d", gold, 7);
  d.asBody(() => {
    d.r(hx - 2, Math.max(0, hy - 2), hw + 4, 5, "#b91c1c")
      .r(hx - 1, Math.max(0, hy - 3), hw + 2, 3, "#ef4444")
      .r(hx - 3, hy + 2, 2, 8, "#991b1b")
      .r(hx + hw + 1, hy + 2, 2, 8, "#991b1b");
  });

  d.eyes("glare", HAKI_RED, "#7f1d1d").mouth("line");
  // Three crisp crimson scars over Shanks's left eye while keeping the glowing red pupil crystal-clear
  for (const ox of [0, 2]) {
    d.r(d.R + ox, d.ey - 3, 1, 2, "#991b1b");
    d.r(d.R + ox, d.ey + 2, 1, 2, "#991b1b");
  }
  d.r(d.R + 1, d.ey - 4, 1, 2, "#b91c1c").r(d.R + 1, d.ey + 3, 1, 2, "#b91c1c");

  d.suit("#f8fafc", undefined, "#cbd5e1");
  paintSculptedTorso(d, 4);
  const sy = ty + th - 7;
  d.r(tx, sy, tw, 3, GOLD_DEEP).r(tx, sy, tw, 1, SOLAR_GOLD);
  d.folds("#1f2937", d.legY, 3);

  const gryphTop = Math.max(2, hy - 6);
  drawGreatWeapon(d, rx + aw + 1, rhy - 1, rx + aw + 10, gryphTop, "#ffffff", HAKI_RED, 2);
  d.asBody(() => {
    d.r(rx + aw - 1, rhy - 2, 4, 3, SOLAR_GOLD);
    // Spectral Golden-Crimson Haki Gryphon pinion flaring over shoulder
    for (let i = 0; i < 9; i++) {
      d.u(d.lx - 4 - (i >> 1), Math.max(1, ty - 1 - i), 4, 2, i > 6 ? "#ffffff" : i > 3 ? SOLAR_GOLD : HAKI_RED);
    }
  });
  d.bolt(rx + aw + 6, gryphTop + 3, 1, 9, HAKI_RED, SOLAR_GOLD);
}

const PAINTERS: Record<DivineCharacterId, Painter> = {
  "sun-god-nika": paintSunGodNika,
  "joy-boy-true": paintJoyBoyTrue,
  "imu-abyssal": paintImuAbyssal,
  "ryuma-sword-god": paintRyumaSwordGod,
  "rocks-demon-king": paintRocksDemonKing,
  "roger-laugh-tale": paintRogerLaughTale,
  "whitebeard-prime": paintWhitebeardPrime,
  "shanks-haki-god": paintShanksHakiGod,
};

/**
 * 6-frame Celestial Divine Aura (`pad = 14`):
 *  - Full visible Sacred Astrolabe Halo Ring (`r = 25..28`) + 8 rotating compass star-rays (`r -> 31`)
 *  - 5-ring Prismatic Diamond-White → Signature Accent → Astral Cyan/Gold Silhouette Glow
 *  - Bold Sky-Splitting Conqueror's Haki Lightning arcs outside both flanks
 *  - Orbiting 4-point Astral Star-Diamonds
 */
function divineAura(p: Pixels, body: boolean[][], primary: string, secondary: string, frame: number): number {
  const pad = 14;
  const W = p.width + pad * 2;
  const H = p.height + pad * 2;
  p.cells = Array.from({ length: H }, (_, y) =>
    Array.from({ length: W }, (_, x) => p.cells[y - pad]?.[x - pad] ?? "."),
  );
  p.width = W;
  p.height = H;

  const isBody = (x: number, y: number) => Boolean(body[y - pad]?.[x - pad]);
  const setEmpty = (x: number, y: number, c: string) => {
    if (x >= 0 && y >= 0 && x < W && y < H && p.cells[y][x] === ".") {
      p.cells[y][x] = p.key(c);
    }
  };

  // 1. Distance-field 5-ring Prismatic Silhouette Glow
  const dist = Array.from({ length: H }, () => Array<number>(W).fill(99));
  const queue: [number, number][] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (isBody(x, y)) {
        dist[y][x] = 0;
        queue.push([x, y]);
      }
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    const nd = dist[y][x] + 1;
    if (nd > 5) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < W && ny < H && dist[ny][nx] > nd) {
        dist[ny][nx] = nd;
        queue.push([nx, ny]);
      }
    }
  }

  const cx = Math.floor(W / 2);
  const deepOuter = shade(primary, -0.32);
  for (let y = 0; y < H - 1; y++) {
    for (let x = 0; x < W; x++) {
      if (p.cells[y][x] !== ".") continue;
      const d = dist[y][x];
      if (d === 1) {
        setEmpty(x, y, "#ffffff");
      } else if (d === 2) {
        setEmpty(x, y, (x + y + frame) % 4 === 0 ? "#ffffff" : primary);
      } else if (d === 3) {
        if ((x * 3 + y + frame * 2) % 4 !== 0) {
          setEmpty(x, y, (x + frame) % 2 === 0 ? secondary : primary);
        }
      } else if (d === 4 && (x * 5 + y * 3 + frame * 2) % 3 === 0) {
        setEmpty(x, y, (y + frame) % 2 === 0 ? secondary : deepOuter);
      } else if (d === 5 && y < H - 12 && (x * 7 + y * 5 + frame * 3) % 5 === 0) {
        setEmpty(x, y, deepOuter);
      }
    }
  }

  // Rising divine crown flames off silhouette shoulders & head
  for (let x = 4; x < W - 4; x++) {
    if ((x * 5 + frame * 2) % 3 !== 0) continue;
    for (let y = 5; y < H - 18; y++) {
      if (isBody(x, y) && !isBody(x, y - 1)) {
        const fh = 4 + ((x * 7 + frame * 3) % 4);
        for (let i = 1; i <= fh; i++) {
          const fx = x + ((i + frame) % 3 === 0 ? (x < cx ? -1 : 1) : 0);
          setEmpty(fx, y - i, i === 1 ? "#ffffff" : i <= 2 ? primary : secondary);
        }
        break;
      }
    }
  }

  // 2. Sacred Celestial Astrolabe Halo Ring + 8 Rotating Compass Star-Spikes
  const cy = pad + 15;
  const rot = (frame * Math.PI) / 24;
  for (let y = Math.max(0, cy - 28); y <= Math.min(H - 1, cy + 15); y++) {
    for (let x = Math.max(0, cx - 28); x <= Math.min(W - 1, cx + 28); x++) {
      if (dist[y][x] <= 2) continue;
      const dx = x - cx;
      const dy = y - cy;
      const r2 = dx * dx + dy * dy;
      if (r2 >= 420 && r2 <= 468) {
        p.cells[y][x] = p.key((x + y + frame) % 3 === 0 ? "#ffffff" : primary);
      } else if (r2 >= 635 && r2 <= 705) {
        if ((x + y + frame) % 2 === 0) {
          p.cells[y][x] = p.key((x + frame) % 3 === 0 ? "#ffffff" : secondary);
        } else {
          setEmpty(x, y, shade(primary, 0.2));
        }
      }
    }
  }
  for (let k = 0; k < 8; k++) {
    const a = rot + (k * Math.PI) / 4;
    const isMajor = k % 2 === 0;
    const maxR = isMajor ? 31 : 28;
    for (let r = 21; r <= maxR; r++) {
      const rx = Math.round(cx + Math.cos(a) * r);
      const ry = Math.round(cy + Math.sin(a) * r);
      if (ry > cy + 14 || rx < 0 || ry < 0 || rx >= W || ry >= H) continue;
      if (dist[ry][rx] <= 2) continue;
      p.cells[ry][rx] = p.key(r >= maxR - 1 ? "#ffffff" : isMajor ? primary : secondary);
    }
  }

  // 3. Bold Sky-Splitting Conqueror's Haki Lightning Arcs outside both flanks
  const boltConfigs: [number, number, 1 | -1][] = [
    [cx - 24 - (frame % 2), pad + 18 + ((frame * 3) % 7), -1],
    [cx + 24 + ((frame + 1) % 2), pad + 16 + ((frame * 4) % 8), 1],
    [cx - 22, pad + 36 + ((frame * 3) % 7), -1],
    [cx + 22, pad + 34 + ((frame * 2) % 7), 1],
  ];
  for (let b = 0; b < boltConfigs.length; b++) {
    let [bx, by] = boltConfigs[b];
    const dir = boltConfigs[b][2];
    const boltColor = b % 2 === 0 ? HAKI_RED : secondary;
    for (let s = 0; s < 11; s++) {
      if (bx >= 1 && bx < W - 1 && by >= 1 && by < H - 1 && dist[by][bx] > 2) {
        p.cells[by][bx] = p.key(s % 3 === 0 ? "#ffffff" : boltColor);
        setEmpty(bx - dir, by, boltColor);
        setEmpty(bx + dir, by, HAKI_DARK);
      }
      bx += dir * ((s + frame) % 3 === 2 ? -2 : 1);
      by += 1;
    }
  }

  // 4. Orbiting 4-Point Celestial Star-Diamonds
  const stars: [number, number][] = [
    [5 + (frame % 2), pad + 4 + ((frame * 2) % 6)],
    [W - 6 - (frame % 2), pad + 3 + (((frame + 3) * 2) % 6)],
    [4, H - 16 - ((frame * 2) % 8)],
    [W - 5, H - 15 - (((frame + 2) * 2) % 8)],
  ];
  stars.forEach(([sx, sy], idx) => {
    const sc = idx % 2 === 0 ? primary : secondary;
    if ((idx + frame) % 3 !== 0) {
      setEmpty(sx, sy - 1, sc);
      setEmpty(sx, sy + 1, sc);
      setEmpty(sx - 1, sy, sc);
      setEmpty(sx + 1, sy, sc);
    }
    setEmpty(sx, sy, "#ffffff");
  });

  return pad;
}

function buildDivineHd(id: ChestCharacterId, pose: Pose, frame: number): RunnerSprite {
  const secondary = isDivineId(id) ? DIVINE_ACCENT_SECOND[id] : ASTRAL_CYAN;
  const sprite = renderHd(
    buildFigure(id, pose, true),
    buildFigure(id, pose, true, true),
    isDivineId(id) ? PAINTERS[id] : undefined,
    frame,
    pose,
    {
      margin: 14,
      aura: (p, body, accent, fr) => divineAura(p, body, accent, secondary, fr),
    },
  );
  return { ...sprite, bleed: 8 };
}

const auraCache = new Map<string, RunnerSprite>();
export function divineHdAuraFrame(id: ChestCharacterId, frame: number): RunnerSprite {
  const key = `${id}:${frame}`;
  let sprite = auraCache.get(key);
  if (!sprite) {
    sprite = buildDivineHd(id, -1, frame);
    auraCache.set(key, sprite);
  }
  return sprite;
}

const spriteCache = new Map<ChestCharacterId, (RunnerSprite | undefined)[]>();
export function divineHdSprite(id: ChestCharacterId, frame: 0 | 1 | 2): RunnerSprite {
  let frames = spriteCache.get(id);
  if (!frames) {
    frames = [undefined, undefined, undefined];
    spriteCache.set(id, frames);
  }
  if (!frames[frame]) {
    const pose: Pose = frame === 0 ? -1 : frame === 1 ? 0 : 1;
    frames[frame] = buildDivineHd(id, pose, frame);
  }
  return frames[frame]!;
}
