import type { CSSProperties, ReactElement } from "react";
import { DONATION_URL, PixelHeart } from "../Donation";

/*
 * Season 2 · "The Void Century" pixel-art scenery for the Ranked home page hero.
 * Every sprite is drawn procedurally on a seeded pixel grid (identical on server and client)
 * and merged into horizontal <rect> runs for minimal DOM cost and razor-sharp pixel edges.
 */

type Grid = (string | null)[][];

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function grid(w: number, h: number): Grid {
  return Array.from({ length: h }, () => Array<string | null>(w).fill(null));
}

function put(g: Grid, x: number, y: number, c: string | null) {
  if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = c;
}

function toRects(g: Grid, glow: readonly string[] = []): ReactElement[] {
  const out: ReactElement[] = [];
  g.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      if (!c) {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === c) end++;
      out.push(
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width={end - x}
          height={1}
          fill={c}
          className={glow.includes(c) ? "vc-glow" : undefined}
        />,
      );
      x = end;
    }
  });
  return out;
}

// ---------------------------------------------------------------- Zunesha & Ancient Kingdom Horizon
const HORIZON_W = 108;
const HORIZON_H = 54;
const HZ = {
  hideDark: "#24223b",
  hideMid: "#393659",
  hideLight: "#55507d",
  brow: "#6f699c",
  tusk: "#f4ebd0",
  tuskShade: "#cbbba0",
  canopyDark: "#1d3b3a",
  canopyMid: "#2c5952",
  canopyLight: "#4c8577",
  whaleTree: "#386b7a",
  stoneDark: "#1a182e",
  stoneMid: "#2c2847",
  stoneLight: "#463f6b",
  gold: "#fbbf24",
  sunFlame: "#fde047",
  glyph: "#67e8f9",
  foam: "#fde68a",
} as const;

function drawVoidHorizon() {
  const g = grid(HORIZON_W, HORIZON_H);
  const rnd = seeded(800);

  // ---- 1. Zunesha striding in clear left-channel view (x=2..36) ----
  const legs: Array<[number, number, string]> = [
    [6, 9, HZ.hideDark],
    [12, 15, HZ.hideMid],
    [19, 22, HZ.hideDark],
    [25, 28, HZ.hideMid],
  ];
  for (const [x0, x1, base] of legs) {
    for (let y = 30; y <= 49; y++) {
      for (let x = x0; x <= x1; x++) {
        let c: string = base;
        if (x === x0) c = HZ.hideLight;
        else if (x === x1 || y % 5 === 0) c = HZ.hideDark;
        put(g, x, y, c);
      }
    }
    for (let x = x0 - 1; x <= x1 + 1; x++) {
      put(g, x, 49, HZ.foam);
    }
  }

  for (let y = 17; y <= 31; y++) {
    const archTop = y < 20 ? (20 - y) * 2 : 0;
    const xStart = 5 + archTop;
    const xEnd = 29 - Math.floor(archTop * 0.5);
    for (let x = xStart; x <= xEnd; x++) {
      let c: string = HZ.hideMid;
      if (y <= 19) c = HZ.hideLight;
      else if (y >= 29 || x <= xStart + 1) c = HZ.hideDark;
      else if ((x + y) % 7 === 0) c = HZ.brow;
      put(g, x, y, c);
    }
  }

  // Zou forest cradle & Whale Tree on mid-back (x=9..22)
  for (let y = 14; y <= 17; y++) {
    for (let x = 9; x <= 22; x++) {
      put(g, x, y, y === 14 ? HZ.canopyLight : HZ.canopyMid);
    }
  }
  for (let y = 8; y <= 14; y++) {
    const x0 = 12 + Math.max(0, 10 - y);
    const x1 = 19 - Math.max(0, y - 12);
    for (let x = x0; x <= x1; x++) {
      put(g, x, y, x <= x0 + 1 ? HZ.canopyLight : HZ.whaleTree);
    }
  }
  put(g, 10, 7, HZ.canopyLight);
  put(g, 11, 8, HZ.whaleTree);
  put(g, 9, 8, HZ.whaleTree);
  put(g, 17, 9, HZ.sunFlame);

  // Sloped skull, broad ear, heavy brow & glowing millennial eye (x=24..34)
  for (let y = 15; y <= 27; y++) {
    const x0 = 24;
    const x1 = y < 19 ? 32 : 34;
    for (let x = x0; x <= x1; x++) {
      let c: string = HZ.hideMid;
      if (y <= 17) c = HZ.brow;
      else if (x <= 27 && y >= 18 && y <= 25) c = HZ.hideDark;
      else if (x >= 32) c = HZ.hideLight;
      put(g, x, y, c);
    }
  }
  put(g, 31, 20, HZ.glyph);
  put(g, 30, 20, HZ.hideDark);

  // Hanging trunk & curved ivory tusks (x=32..39, clearly visible to the left of the fighter!)
  for (let y = 23; y <= 47; y++) {
    const sway = y > 40 ? Math.round((y - 40) * 0.4) : 0;
    const tx = 33 + sway;
    put(g, tx, y, HZ.hideMid);
    put(g, tx + 1, y, y % 3 === 0 ? HZ.brow : HZ.hideLight);
  }
  for (let i = 0; i < 7; i++) {
    const tx = 32 + i;
    const ty = 26 + Math.floor(i * 0.45) - (i >= 4 ? i - 3 : 0);
    put(g, tx, ty, i >= 4 ? HZ.tusk : HZ.tuskShade);
    put(g, tx, ty - 1, HZ.tusk);
  }

  // ---- 2. Sunken Ancient Kingdom spires, arches & Mother-Flame dome (x=70..105, clear of fighter!) ----
  for (let y = 34; y <= 49; y++) {
    for (let x = 70; x <= 104; x++) {
      const inArch1 = y >= 40 && x >= 76 && x <= 81;
      const inArch2 = y >= 40 && x >= 90 && x <= 95;
      if (inArch1 || inArch2) continue;
      let c: string = y % 4 === 0 ? HZ.stoneDark : HZ.stoneMid;
      if (y === 34) c = HZ.stoneLight;
      if (x === 70 || x === 104) c = HZ.stoneDark;
      put(g, x, y, c);
    }
  }
  for (let y = 21; y < 34; y++) {
    const inset = Math.floor((33 - y) * 0.45);
    for (let x = 77 + inset; x <= 97 - inset; x++) {
      put(g, x, y, y === 21 ? HZ.stoneLight : x < 84 ? HZ.stoneMid : HZ.stoneDark);
    }
  }
  for (const sx of [73, 101]) {
    for (let y = 16; y < 34; y++) {
      const w = y < 20 ? 0 : 1;
      for (let dx = -w; dx <= w; dx++) {
        put(g, sx + dx, y, dx < 0 ? HZ.stoneLight : HZ.stoneMid);
      }
    }
    put(g, sx, 14, HZ.sunFlame);
    put(g, sx, 15, HZ.gold);
  }
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (dx * dx + dy * dy <= 5) {
        put(g, 87 + dx, 16 + dy, dx * dx + dy * dy <= 1 ? HZ.sunFlame : HZ.gold);
      }
    }
  }
  for (const wx of [81, 85, 89, 93]) {
    put(g, wx, 26, HZ.glyph);
    put(g, wx, 27, HZ.glyph);
  }
  for (const gx of [74, 83, 87, 97, 102]) {
    put(g, gx, 37, rnd() > 0.4 ? HZ.gold : HZ.glyph);
  }

  return toRects(g, [HZ.sunFlame, HZ.glyph]);
}
const VOID_HORIZON_RECTS = drawVoidHorizon();

// ---------------------------------------------------------------- Poneglyph & Road Poneglyph Monoliths
const MONO_W = 24;
const MONO_H = 62;

function drawPoneglyph(variant: "indigo" | "crimson") {
  const g = grid(MONO_W, MONO_H);
  const rnd = seeded(variant === "indigo" ? 901 : 902);
  const pal =
    variant === "indigo"
      ? {
          edge: "#0b1120",
          dark: "#141e36",
          face: "#1d2b4a",
          bevel: "#314773",
          glyph: "#67e8f9",
          glyphDim: "#38bdf8",
          step: "#26233d",
        }
      : {
          edge: "#1c080e",
          dark: "#38101b",
          face: "#541828",
          bevel: "#7a253b",
          glyph: "#fde047",
          glyphDim: "#fda4af",
          step: "#2e1c2b",
        };

  for (let y = 52; y < MONO_H; y++) {
    const pad = y < 56 ? 2 : 0;
    for (let x = pad; x < MONO_W - pad; x++) {
      put(g, x, y, y === 52 || y === 56 ? pal.bevel : pal.step);
    }
  }

  for (let y = 4; y <= 52; y++) {
    const topNotch = y === 4;
    for (let x = 3 + (topNotch ? 1 : 0); x <= 20 - (topNotch ? 1 : 0); x++) {
      let c = pal.face;
      if (x === 3 || y === 4) c = pal.bevel;
      else if (x === 20 || y === 52) c = pal.edge;
      else if (x === 5 || x === 18 || y === 7 || y === 49) c = pal.dark;
      put(g, x, y, c);
    }
  }

  for (let gy = 10; gy <= 45; gy += 3) {
    for (let gx = 7; gx <= 16; gx += 2) {
      if (rnd() < 0.22) continue;
      const bright = rnd() > 0.45 ? pal.glyph : pal.glyphDim;
      put(g, gx, gy, bright);
      if (rnd() > 0.4 && gx + 1 <= 16) put(g, gx + 1, gy, pal.glyphDim);
      if (rnd() > 0.5) put(g, gx, gy + 1, bright);
    }
  }

  put(g, 11, 16, pal.glyph);
  put(g, 12, 16, pal.glyph);
  put(g, 11, 17, pal.glyph);
  put(g, 12, 17, pal.glyph);

  return toRects(g, [pal.glyph]);
}
const PONEGLYPH_INDIGO = drawPoneglyph("indigo");
const PONEGLYPH_CRIMSON = drawPoneglyph("crimson");

// ---------------------------------------------------------------- Void Century Reliquary Coffer (Donate Link)
const COFFER = {
  stone: "#23203d",
  stoneDark: "#121024",
  gold: "#f59e0b",
  goldBright: "#fde047",
  rune: "#67e8f9",
} as const;

function drawReliquaryCoffer() {
  const g = grid(18, 13);
  for (let y = 0; y < 13; y++) {
    const inset = y === 0 ? 2 : y === 1 ? 1 : 0;
    for (let x = inset; x < 18 - inset; x++) {
      let c: string = y % 3 === 2 ? COFFER.stoneDark : COFFER.stone;
      if (y === 0 || y === 4 || y === 12) c = COFFER.gold;
      if (x === 3 || x === 14) c = y <= 4 ? COFFER.goldBright : COFFER.gold;
      if (x === 0 || x === 17) c = COFFER.stoneDark;
      put(g, x, y, c);
    }
  }
  for (let y = 4; y <= 7; y++) {
    for (let x = 7; x <= 10; x++) {
      put(g, x, y, COFFER.goldBright);
    }
  }
  put(g, 8, 5, COFFER.rune);
  put(g, 9, 5, COFFER.rune);
  put(g, 8, 6, COFFER.rune);
  put(g, 9, 6, COFFER.rune);
  return toRects(g);
}
const COFFER_RECTS = drawReliquaryCoffer();

const VOID_MOTES: Array<[number, number, number, number, "gold" | "cyan"]> = [
  [7, 0, 10, 3, "gold"],
  [15, 3.2, 12, 2, "cyan"],
  [24, 1.4, 9, 3, "gold"],
  [33, 5.0, 11, 2, "cyan"],
  [43, 2.1, 10, 3, "gold"],
  [52, 6.1, 9, 2, "gold"],
  [60, 0.9, 13, 3, "cyan"],
  [68, 4.2, 10, 2, "gold"],
  [76, 2.7, 9, 3, "cyan"],
  [84, 5.4, 12, 2, "gold"],
  [91, 1.8, 8, 3, "gold"],
  [96, 3.9, 11, 2, "cyan"],
];

export function VoidCenturyHorizon() {
  return (
    <div className="vc-horizon" aria-hidden="true">
      <div className="vc-horizon-stride">
        <svg className="vc-horizon-svg" viewBox={`0 0 ${HORIZON_W} ${HORIZON_H}`} shapeRendering="crispEdges">
          {VOID_HORIZON_RECTS}
        </svg>
      </div>
      <div className="vc-horizon-ripples" />
    </div>
  );
}

export function PoneglyphMonolith({ side, variant = "indigo" }: { side: "left" | "right"; variant?: "indigo" | "crimson" }) {
  return (
    <div className={`vc-monolith is-${side} is-${variant}`} aria-hidden="true">
      <svg viewBox={`0 0 ${MONO_W} ${MONO_H}`} shapeRendering="crispEdges">
        {variant === "indigo" ? PONEGLYPH_INDIGO : PONEGLYPH_CRIMSON}
      </svg>
    </div>
  );
}

export function VoidReliquaryChest() {
  return (
    <a
      className="vc-coffer"
      href={DONATION_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Donate on Ko-fi (opens in a new tab)"
    >
      <PixelHeart size={22} className="vc-heart" />
      <svg className="vc-coffer-box" viewBox="0 0 18 13" shapeRendering="crispEdges" aria-hidden="true">
        {COFFER_RECTS}
      </svg>
      <strong>DONATE</strong>
    </a>
  );
}

export function VoidCenturyWeather() {
  return (
    <>
      <div className="vc-cloud c1" aria-hidden="true" />
      <div className="vc-cloud c2" aria-hidden="true" />
      <div className="vc-cloud c3" aria-hidden="true" />
      <div className="vc-mist m1" aria-hidden="true" />
      <div className="vc-mist m2" aria-hidden="true" />
      <div className="vc-motes" aria-hidden="true">
        {VOID_MOTES.map(([x, delay, dur, size, kind], i) => (
          <i
            key={i}
            className={`is-${kind}`}
            style={{ "--x": `${x}%`, "--d": `${delay}s`, "--t": `${dur}s`, "--s": `${size}px` } as CSSProperties}
          />
        ))}
      </div>
    </>
  );
}

export function VoidCosmosBackdrop() {
  return (
    <div className="vc-cosmos" aria-hidden="true">
      <div className="vc-dawn-rays" />
      <div className="vc-stardust" />
      <div className="vc-stardust p2" />
    </div>
  );
}
