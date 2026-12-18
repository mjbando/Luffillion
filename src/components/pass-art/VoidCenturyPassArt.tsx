/**
 * Season 2 ("The Void Century") Battle Pass procedural pixel-art icons (`32×32`)
 * and current-tier Zunesha track marker (`22×16`).
 *
 * Precomputed once at module load into merged horizontal-run SVG `<path>` elements
 * (`shapeRendering="crispEdges"`), matching `KrakenSummonArt.tsx`.
 */

const W = 32;
const H = 32;

type Px = string | null;

function makeGrid(w = W, h = H) {
  const g: Px[][] = Array.from({ length: h }, () => Array<Px>(w).fill(null));
  const set = (x: number, y: number, c: string) => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi >= 0 && xi < w && yi >= 0 && yi < h) g[yi][xi] = c;
  };
  const get = (x: number, y: number): Px =>
    x >= 0 && x < w && y >= 0 && y < h ? g[y][x] : null;
  const span = (y: number, x0: number, x1: number, c: string) => {
    for (let x = x0; x <= x1; x++) set(x, y, c);
  };
  const box = (x0: number, y0: number, bw: number, bh: number, c: string) => {
    for (let y = y0; y < y0 + bh; y++) span(y, x0, x0 + bw - 1, c);
  };
  const disc = (cx: number, cy: number, r: number, c: string) => {
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) {
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.2) set(x, y, c);
      }
    }
  };
  const outline = (outlineColor: string, skip: Set<string>) => {
    const edge: [number, number][] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (g[y][x]) continue;
        if (
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(([dx, dy]) => {
            const c = get(x + dx, y + dy);
            return c !== null && !skip.has(c);
          })
        ) {
          edge.push([x, y]);
        }
      }
    }
    for (const [x, y] of edge) g[y][x] = outlineColor;
  };
  return { g, set, get, span, box, disc, outline };
}

function toPaths(g: Px[][]): { fill: string; d: string }[] {
  const h = g.length;
  const w = g[0]?.length ?? 0;
  const by = new Map<string, string[]>();
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      const c = g[y][x];
      if (!c) {
        x++;
        continue;
      }
      let x2 = x + 1;
      while (x2 < w && g[y][x2] === c) x2++;
      const list = by.get(c) ?? [];
      list.push(`M${x} ${y}h${x2 - x}v1H${x}z`);
      by.set(c, list);
      x = x2;
    }
  }
  return [...by.entries()].map(([fill, parts]) => ({ fill, d: parts.join("") }));
}

// ---------------- 1. Joy Boy's Haki Knot (Emet Lv 18 Finisher) ----------------

const KNOT_C = {
  out: "#12070b",
  bronzeDark: "#3f2e21",
  bronzeMid: "#6f5338",
  bronzeHi: "#a57e52",
  patina: "#4d7c73",
  cavity: "#1a0a12",
  ropeShade: "#b49b73",
  ropeMid: "#e5d3ad",
  ropeLight: "#fff7df",
  hakiCore: "#ffe4e8",
  hakiRed: "#f43f5e",
  hakiDeep: "#881337",
  goldSpark: "#fbbf24",
} as const;

function buildHakiKnot(): Px[][] {
  const { g, set, span, box, disc, outline } = makeGrid();

  // Central Haki burst halo inside Emet's opened chest hatch
  disc(15.5, 16, 7.2, KNOT_C.cavity);
  disc(15.5, 16, 5.2, KNOT_C.hakiDeep);

  // Weathered bronze chest plates left & right (pulled open)
  box(2, 10, 6, 12, KNOT_C.bronzeDark);
  box(3, 11, 4, 10, KNOT_C.bronzeMid);
  span(11, 3, 6, KNOT_C.bronzeHi);
  set(4, 19, KNOT_C.patina);
  set(5, 20, KNOT_C.patina);

  box(24, 10, 6, 12, KNOT_C.bronzeDark);
  box(25, 11, 4, 10, KNOT_C.bronzeMid);
  span(11, 25, 28, KNOT_C.bronzeHi);
  set(26, 19, KNOT_C.patina);
  set(27, 20, KNOT_C.patina);

  // Braided ancient rope pulled taut horizontally + figure-eight Joy Boy knot
  span(15, 5, 26, KNOT_C.ropeShade);
  span(16, 4, 27, KNOT_C.ropeMid);
  span(17, 5, 26, KNOT_C.ropeShade);
  for (let x = 6; x <= 25; x += 3) set(x, 16, KNOT_C.ropeLight);

  // Central knot loops
  box(12, 13, 8, 6, KNOT_C.ropeShade);
  box(13, 14, 6, 4, KNOT_C.ropeMid);
  span(14, 14, 17, KNOT_C.ropeLight);
  set(15, 16, KNOT_C.bronzeDark);
  set(16, 15, KNOT_C.ropeLight);

  // Jagged Conqueror's Haki lightning bolts radiating outward
  const bolts: [number, number][] = [
    [15, 11], [14, 9], [15, 7], [13, 5], [14, 3], [12, 1],
    [17, 11], [19, 9], [18, 7], [21, 5], [22, 3], [25, 1],
    [12, 20], [10, 22], [11, 24], [8, 26], [7, 28], [5, 30],
    [19, 20], [21, 22], [20, 24], [23, 26], [25, 28], [27, 30],
    [9, 13], [7, 11], [5, 9],
    [22, 13], [24, 11], [26, 9],
  ];
  for (const [x, y] of bolts) {
    set(x - 1, y, KNOT_C.hakiRed);
    set(x + 1, y, KNOT_C.hakiRed);
    set(x, y, KNOT_C.hakiCore);
  }
  for (const [x, y] of [[11, 8], [21, 10], [10, 25], [22, 24], [16, 4], [16, 28]] as const) {
    set(x, y, KNOT_C.goldSpark);
  }

  outline(KNOT_C.out, new Set<string>([KNOT_C.hakiCore, KNOT_C.hakiRed, KNOT_C.goldSpark]));
  return g;
}

const KNOT_PATHS = toPaths(buildHakiKnot());
const KNOT_FLASH = new Set<string>([KNOT_C.hakiCore, KNOT_C.hakiRed]);

export function EmetHakiKnotArt({ size = 44, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      className={`kraken-art vc-pass-art ${className}`}
      width={size}
      height={size}
      viewBox={`0 0 ${W} ${H}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="Joy Boy's Haki Knot unleashing Conqueror's lightning"
    >
      {KNOT_PATHS.map((p) => (
        <path key={p.fill} fill={p.fill} d={p.d} className={KNOT_FLASH.has(p.fill) ? "kraken-art-bolt" : undefined} />
      ))}
    </svg>
  );
}

// ---------------- 2. Bonfire Dance of Liberation (Nika Lv 24 Finisher) ----------------

const BONFIRE_C = {
  out: "#140907",
  sunOuter: "#f59e0b",
  sunMid: "#fde047",
  sunCore: "#fffbeb",
  cloud: "#f8fafc",
  flameRed: "#e11d48",
  flameOrange: "#f97316",
  flameGold: "#facc15",
  logDark: "#3b2114",
  logLight: "#6b3e26",
  sil: "#1e1024",
  spark: "#fef08a",
} as const;

function buildNikaBonfire(): Px[][] {
  const { g, set, span, disc, outline } = makeGrid();

  // Rising Dawn Sun disc behind the leaping Sun God
  disc(16, 11, 8.6, BONFIRE_C.sunOuter);
  disc(16, 11, 7.0, BONFIRE_C.sunMid);
  disc(16, 10.5, 4.8, BONFIRE_C.sunCore);

  // Floating Gear 5 cloud scarf arc around sun top
  for (const [x, y] of [
    [9, 7], [10, 6], [11, 5], [21, 5], [22, 6], [23, 7],
    [8, 9], [24, 9],
  ] as const) {
    set(x, y, BONFIRE_C.cloud);
  }

  // Iconic Nika leaping liberation silhouette across the sun
  // Head + flowing flame hair
  span(6, 15, 17, BONFIRE_C.sil);
  span(7, 14, 17, BONFIRE_C.sil);
  span(8, 15, 17, BONFIRE_C.sil);
  // Raised left arm & lowered/bent right arm (drum dance pose)
  set(12, 6, BONFIRE_C.sil);
  set(13, 7, BONFIRE_C.sil);
  set(14, 9, BONFIRE_C.sil);
  span(10, 14, 18, BONFIRE_C.sil);
  span(11, 15, 17, BONFIRE_C.sil);
  set(19, 9, BONFIRE_C.sil);
  set(20, 8, BONFIRE_C.sil);
  // High-kicking joyful knees
  span(12, 14, 17, BONFIRE_C.sil);
  set(13, 13, BONFIRE_C.sil);
  set(12, 14, BONFIRE_C.sil);
  set(17, 13, BONFIRE_C.sil);
  set(18, 14, BONFIRE_C.sil);
  set(19, 13, BONFIRE_C.sil);

  // Roaring Skypiea bonfire flames below (y = 16..27)
  const flameRows: [number, number, number][] = [
    [16, 15, 17],
    [17, 13, 19],
    [18, 12, 20],
    [19, 10, 22],
    [20, 9, 23],
    [21, 8, 24],
    [22, 7, 25],
    [23, 7, 25],
    [24, 8, 24],
    [25, 9, 23],
    [26, 10, 22],
  ];
  for (const [y, x0, x1] of flameRows) {
    span(y, x0, x1, BONFIRE_C.flameRed);
    if (x1 - x0 >= 4) span(y, x0 + 2, x1 - 2, BONFIRE_C.flameOrange);
    if (x1 - x0 >= 8) span(y, x0 + 4, x1 - 4, BONFIRE_C.flameGold);
  }
  //licking side tongues
  for (const [x, y] of [[9, 17], [10, 18], [22, 17], [21, 18], [16, 15]] as const) {
    set(x, y, BONFIRE_C.flameOrange);
  }

  // Criss-crossed timber logs at base
  span(27, 6, 25, BONFIRE_C.logDark);
  span(28, 5, 26, BONFIRE_C.logLight);
  span(29, 7, 24, BONFIRE_C.logDark);
  for (let x = 8; x <= 23; x += 4) set(x, 28, BONFIRE_C.flameGold);

  // Rising bonfire embers
  for (const [x, y] of [[5, 14], [6, 9], [26, 13], [25, 8], [11, 2], [21, 2]] as const) {
    set(x, y, BONFIRE_C.spark);
  }

  outline(BONFIRE_C.out, new Set<string>([BONFIRE_C.spark, BONFIRE_C.cloud]));
  return g;
}

const BONFIRE_PATHS = toPaths(buildNikaBonfire());
const BONFIRE_GLOW = new Set<string>([BONFIRE_C.spark, BONFIRE_C.flameGold]);

export function NikaBonfireArt({ size = 44, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      className={`kraken-art vc-pass-art ${className}`}
      width={size}
      height={size}
      viewBox={`0 0 ${W} ${H}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="Sun God Nika leaping above a roaring liberation bonfire"
    >
      {BONFIRE_PATHS.map((p) => (
        <path key={p.fill} fill={p.fill} d={p.d} className={BONFIRE_GLOW.has(p.fill) ? "kraken-art-bolt" : undefined} />
      ))}
    </svg>
  );
}

// ---------------- 3. Wrath of the Storm (Beast Luffy Lv 27 Finisher) ----------------

const STORM_C = {
  out: "#090612",
  cloudDark: "#1e1b38",
  cloudMid: "#37306b",
  cloudEdge: "#6366f1",
  eyeGlow: "#fde047",
  lanceCore: "#fffbeb",
  lanceGold: "#facc15",
  lanceViolet: "#a855f7",
  hakiBolt: "#fb7185",
  rockDark: "#1f2433",
  rockLight: "#475569",
} as const;

function buildBeastStorm(): Px[][] {
  const { g, set, span, disc, outline } = makeGrid();

  // Split stormcloud anvil across top of scene
  disc(9, 7, 5.2, STORM_C.cloudDark);
  disc(16, 6, 5.8, STORM_C.cloudMid);
  disc(23, 7, 5.2, STORM_C.cloudDark);
  span(10, 5, 26, STORM_C.cloudDark);
  span(11, 7, 24, STORM_C.cloudEdge);

  // Primal Beast eyes blazing inside the thunderhead
  span(6, 12, 13, STORM_C.eyeGlow);
  span(6, 18, 19, STORM_C.eyeGlow);

  // Shattered bedrock crater at base
  span(27, 4, 12, STORM_C.rockLight);
  span(27, 19, 27, STORM_C.rockLight);
  span(28, 3, 28, STORM_C.rockDark);
  span(29, 5, 26, STORM_C.rockDark);

  // Colossal Void-Thunder Great-Lance plunging diagonally from storm center into crater
  for (let i = 0; i <= 18; i++) {
    const x = Math.round(21 - i * 0.45);
    const y = 9 + i;
    set(x - 1, y, STORM_C.lanceViolet);
    set(x + 1, y, STORM_C.lanceGold);
    set(x, y, STORM_C.lanceCore);
  }
  // Great-lance crossguard & impact flare
  span(13, 16, 22, STORM_C.lanceGold);
  span(14, 17, 21, STORM_C.lanceCore);
  disc(13, 26.5, 2.6, STORM_C.lanceGold);
  disc(13, 26.5, 1.4, STORM_C.lanceCore);

  // Three sky-bolts + Conqueror's crimson arcs flanking the lance
  const arcs: [number, number][] = [
    [6, 12], [7, 14], [6, 16], [8, 18], [7, 20], [9, 22],
    [25, 12], [24, 14], [26, 16], [24, 18], [25, 20], [23, 22],
    [10, 25], [8, 24], [17, 25], [19, 24],
  ];
  for (const [x, y] of arcs) {
    set(x, y, STORM_C.hakiBolt);
  }

  outline(STORM_C.out, new Set<string>([STORM_C.hakiBolt, STORM_C.lanceCore, STORM_C.eyeGlow]));
  return g;
}

const STORM_PATHS = toPaths(buildBeastStorm());
const STORM_FLASH = new Set<string>([STORM_C.hakiBolt, STORM_C.lanceCore]);

export function BeastStormWrathArt({ size = 44, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      className={`kraken-art vc-pass-art ${className}`}
      width={size}
      height={size}
      viewBox={`0 0 ${W} ${H}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="Void-Thunder Great-Lance striking from a primal storm vortex"
    >
      {STORM_PATHS.map((p) => (
        <path key={p.fill} fill={p.fill} d={p.d} className={STORM_FLASH.has(p.fill) ? "kraken-art-bolt" : undefined} />
      ))}
    </svg>
  );
}

// ---------------- 4. Zunesha Current-Tier Track Marker (22×16) ----------------

function buildZuneshaMarker(): Px[][] {
  const { g, set, span, box } = makeGrid(22, 16);
  const out = "#0b0f1e";
  const hideDark = "#475569";
  const hideMid = "#64748b";
  const hideLight = "#94a3b8";
  const tusk = "#fef3c7";
  const treeDark = "#15803d";
  const treeLight = "#4ade80";
  const mist = "#7dd3fc";

  // Zou Whale Tree canopy carried on Zunesha's back
  span(1, 7, 11, treeLight);
  span(2, 6, 12, treeDark);
  span(3, 7, 11, treeDark);

  // Domed ancient elephant back, head & ear
  box(5, 4, 10, 5, hideDark);
  box(6, 4, 8, 4, hideMid);
  span(4, 7, 13, hideLight);
  // Head & brow on right (marching forward -> right)
  box(14, 4, 4, 5, hideMid);
  span(4, 14, 17, hideLight);
  set(16, 6, "#fde047"); // ancient glowing eye

  // Arched trunk sweeping forward & upward
  set(18, 6, hideMid);
  set(18, 7, hideMid);
  set(19, 8, hideMid);
  set(20, 8, hideLight);
  set(20, 7, hideLight);

  // Curved ivory tusks
  set(17, 8, tusk);
  set(18, 9, tusk);
  set(19, 9, tusk);

  // Four towering pillar legs striding through sea-clouds
  for (const lx of [6, 9, 12, 15]) {
    box(lx, 9, 2, 5, lx % 2 === 0 ? hideMid : hideDark);
  }
  // Sea-cloud mist at Zunesha's feet
  span(14, 3, 19, mist);
  for (const x of [5, 10, 14, 18]) set(x, 13, "#e0f2fe");

  // Crisp 1px silhouette outline on top & sides
  for (const [x, y] of [[5, 3], [14, 3], [18, 5], [4, 5], [4, 6], [4, 7], [4, 8]] as const) {
    if (!g[y][x]) set(x, y, out);
  }

  return g;
}

const ZUNESHA_MARKER_PATHS = toPaths(buildZuneshaMarker());

export function ZuneshaMarker() {
  return (
    <svg
      className="bp-ship-mark bp-zunesha-mark"
      width="24"
      height="18"
      viewBox="0 0 22 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {ZUNESHA_MARKER_PATHS.map((p) => (
        <path key={p.fill} fill={p.fill} d={p.d} />
      ))}
    </svg>
  );
}
