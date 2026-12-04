/**
 * "Summon the Kraken" reward art: a 32×32 procedural pixel scene.
 *
 * A free-standing pixel icon (no background box): lightning and the Kraken from the Locker: mottled rust-red tentacles with
 * pale suckers lifting a doomed galleon while the ringed, tooth-lined maw breaks the surface
 * below it. Drawn once at module load into merged pixel runs (one <path> per colour).
 */

const W = 32;
const H = 32;

type Px = string | null;

const C = {
  bolt: "#e6f7ff",
  boltGlow: "#5aa7d8",
  sea0: "#0a2530",
  sea1: "#0d313d",
  crest: "#6ea5b3",
  foam: "#d5ebef",
  // Kraken flesh: dark, wet, mottled rust/maroon like the films.
  tOut: "#1a080c",
  tShade: "#4c1a1f",
  tBase: "#7b2f2b",
  tLight: "#a8513f",
  tSpot: "#5e2224",
  sucker: "#e8cdaa",
  suckerShade: "#a57a62",
  // Maw
  lip: "#6a2427",
  lipLight: "#92403a",
  gum: "#3a0f14",
  tooth: "#f0e4c8",
  toothShade: "#bfae8c",
  throat: "#12050a",
  throatDeep: "#000000",
  // Ship
  hull: "#3d281b",
  hullLight: "#5c3d27",
  rail: "#7a5634",
  mast: "#2a1a10",
  sail: "#b8aa8a",
  sailShade: "#857a61",
  lamp: "#f8c75a",
} as const;

const NO_OUTLINE = new Set<string>([C.sail, C.sailShade, C.mast, C.bolt, C.boltGlow]);

function build(): Px[][] {
  const g: Px[][] = Array.from({ length: H }, () => Array<Px>(W).fill(null));
  const set = (x: number, y: number, c: string) => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi >= 0 && xi < W && yi >= 0 && yi < H) g[yi][xi] = c;
  };
  const get = (x: number, y: number) => (x >= 0 && x < W && y >= 0 && y < H ? g[y][x] : null);

  // ---- lightning ----
  const bolt: [number, number][] = [
    [27, 0], [27, 1], [26, 2], [26, 3], [25, 4], [26, 5], [27, 5], [26, 6], [25, 7], [24, 8], [24, 9], [23, 10],
    [24, 6], [23, 7], [22, 8],
  ];
  for (const [x, y] of bolt) {
    for (const [dx, dy] of [[-1, 0], [1, 0]]) if (!get(x + dx, y + dy)) set(x + dx, y + dy, C.boltGlow);
  }
  for (const [x, y] of bolt) set(x, y, C.bolt);

  // ---- tentacle rasteriser ----
  type P = [number, number];
  const bez = (p: P[], t: number): P => {
    const u = 1 - t;
    return [
      u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0],
      u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1],
    ];
  };
  function tentacle(p: P[], r0: number, r1: number, inner: 1 | -1, suckerEvery = 3) {
    const steps = 90;
    const samples: { x: number; y: number; r: number; nx: number; ny: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const [x, y] = bez(p, t);
      const [x2, y2] = bez(p, Math.min(1, t + 0.01));
      let dx = x2 - x;
      let dy = y2 - y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      samples.push({ x, y, r: r0 + (r1 - r0) * Math.pow(t, 0.85), nx: -dy * inner, ny: dx * inner });
    }
    const disc = (cx: number, cy: number, r: number, c: string) => {
      for (let yy = Math.floor(cy - r - 1); yy <= Math.ceil(cy + r + 1); yy++) {
        for (let xx = Math.floor(cx - r - 1); xx <= Math.ceil(cx + r + 1); xx++) {
          if ((xx - cx) ** 2 + (yy - cy) ** 2 <= r * r + 0.15) {
            set(xx, yy, c);
          }
        }
      }
    };
    // Shadow body, then lit body shifted away from the sucker side, then a wet highlight.
    for (const s of samples) disc(s.x, s.y, s.r, C.tShade);
    for (const s of samples) disc(s.x - s.nx * 0.45, s.y - s.ny * 0.45, Math.max(0.35, s.r - 0.75), C.tBase);
    samples.forEach((s, i) => {
      if (s.r > 1.2 && i % 2 === 0) set(s.x - s.nx * (s.r * 0.55), s.y - s.ny * (s.r * 0.55), C.tLight);
      if (s.r > 1.6 && i % 11 === 5) set(s.x - s.nx * 0.2 + 0.6, s.y - s.ny * 0.2, C.tSpot);
    });
    // Suckers along the inner curve.
    let k = 0;
    for (let i = 4; i < samples.length - 3; i += suckerEvery) {
      const s = samples[i];
      if (s.r < 0.9) break;
      const off = Math.max(0.6, s.r - 0.6);
      set(s.x + s.nx * off, s.y + s.ny * off, k % 2 === 0 ? C.sucker : C.suckerShade);
      k++;
    }
  }

  // Thin tentacle behind the ship.
  tentacle([[9, 31], [6, 22], [13, 16], [10, 12]], 1.7, 0.5, 1, 4);

  // ---- the doomed galleon (lifted out of the sea) ----
  // Masts
  for (let y = 7; y <= 18; y++) set(15, y, C.mast);
  for (let y = 10; y <= 18; y++) set(19, y, C.mast);
  for (let y = 11; y <= 18; y++) set(11, y, C.mast);
  // Torn sails
  const sails: [number, number, number, number][] = [
    [13, 8, 5, 3], [13, 12, 5, 3], [17, 11, 4, 3], [17, 15, 4, 2], [10, 12, 3, 2], [10, 15, 3, 2],
  ];
  sails.forEach(([x0, y0, w, h], si) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        // Ragged bottom edge and a single rip per sail.
        const torn = (y === y0 + h - 1 && (x + si) % 2 === 0) || (x === x0 + 1 + (si % 2) && y === y0 + 1 && si % 3 === 0);
        if (!torn) set(x, y, x === x0 + w - 1 || y === y0 + h - 1 ? C.sailShade : C.sail);
      }
    }
  });
  // Hull, tilted bow-up as the Kraken lifts it.
  const hullRows: [number, number, number][] = [
    [18, 8, 23], [19, 8, 22], [20, 9, 21], [21, 10, 20],
  ];
  for (const [y, x0, x1] of hullRows) for (let x = x0; x <= x1; x++) set(x, y, y === 18 ? C.rail : C.hull);
  set(23, 17, C.rail);
  set(24, 16, C.rail);
  for (let x = 9; x <= 21; x++) if (x % 3 === 0) set(x, 19, C.hullLight);
  set(12, 20, C.lamp);
  set(16, 20, C.lamp);

  // ---- the sea: a rounded swell around the Kraken, not a full box ----
  const inPool = (x: number, y: number) => ((x - 16) / 15.2) ** 2 + ((y - 27) / 4.7) ** 2 <= 1;
  for (let y = 22; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!inPool(x, y)) continue;
      const wave = Math.sin(x * 0.7 + y * 1.3) > 0.55;
      set(x, y, (y % 2 === 0) !== wave ? C.sea1 : C.sea0);
    }
  }
  for (let x = 0; x < W; x++) {
    for (let y = 22; y < H; y++) {
      if (!inPool(x, y)) continue;
      if (x % 4 !== 3) set(x, y, C.crest); // crest along the top edge of the swell
      break;
    }
  }

  // ---- the maw rising beneath the ship ----
  const mx = 16;
  const my = 28;
  for (let y = 22; y < H; y++) {
    for (let x = 4; x < 29; x++) {
      const e = ((x - mx) / 8.6) ** 2 + ((y - my) / 4.1) ** 2;
      if (e > 1) continue;
      const ei = ((x - mx) / 7.0) ** 2 + ((y - my) / 3.1) ** 2;
      const ej = ((x - mx) / 4.4) ** 2 + ((y - my) / 1.9) ** 2;
      if (ei > 1) set(x, y, y < my - 1 ? C.lipLight : C.lip);
      else if (ej > 1) set(x, y, C.gum);
      else set(x, y, ej < 0.35 ? C.throatDeep : C.throat);
    }
  }
  // Rings of fangs around the maw (outer ring and an inner ring).
  // Fangs point inward: a root pixel on the ring and a tip pixel toward the throat.
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
    set(mx + Math.cos(a) * 6.4, my + Math.sin(a) * 2.8, C.toothShade);
    set(mx + Math.cos(a) * 5.4, my + Math.sin(a) * 2.2, C.tooth);
  }
  for (let a = Math.PI / 10; a < Math.PI * 2; a += Math.PI / 5) {
    set(mx + Math.cos(a) * 3.6, my + Math.sin(a) * 1.4, C.tooth);
  }
  // Foam where it breaks the surface.
  for (const [x, y] of [[5, 25], [6, 24], [4, 26], [26, 24], [27, 25], [28, 26], [8, 23], [24, 23], [3, 28], [29, 28]] as const) set(x, y, C.foam);

  // ---- the great tentacles: sinuous, tapering, tips curling like a hook ----
  tentacle([[3, 31], [-1, 20], [1, 7], [8, 4]], 2.7, 0.9, 1, 3);
  tentacle([[8, 4], [11, 2.5], [13, 6], [10.5, 7.5]], 0.9, 0.4, 1, 9);
  tentacle([[29, 31], [33, 20], [27, 10], [23, 12]], 2.6, 0.9, -1, 3);
  tentacle([[23, 12], [20.5, 13], [20, 17], [23, 18]], 0.9, 0.45, -1, 9);


  // Dark pixel outline around the whole silhouette, matching the other pass icons.
  const edge: [number, number][] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (g[y][x]) continue;
      // Rigging, sails and lightning stay unoutlined so the gaps between masts don't fill in.
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
        const c = get(x + dx, y + dy);
        return c !== null && !NO_OUTLINE.has(c);
      })) edge.push([x, y]);
    }
  }
  for (const [x, y] of edge) g[y][x] = C.tOut;

  return g;
}

/** Merge pixels into one path per colour (horizontal runs). */
function toPaths(g: Px[][]): { fill: string; d: string }[] {
  const by = new Map<string, string[]>();
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const c = g[y][x];
      if (!c) {
        x++;
        continue;
      }
      let x2 = x + 1;
      while (x2 < W && g[y][x2] === c) x2++;
      const list = by.get(c) ?? [];
      list.push(`M${x} ${y}h${x2 - x}v1H${x}z`);
      by.set(c, list);
      x = x2;
    }
  }
  return [...by.entries()].map(([fill, parts]) => ({ fill, d: parts.join("") }));
}

const PATHS = toPaths(build());
const BOLT_COLOURS = new Set<string>([C.boltGlow]);

export default function KrakenSummonArt({ size = 44, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      className={`kraken-art ${className}`}
      width={size}
      height={size}
      viewBox={`0 0 ${W} ${H}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="The Kraken rising from the sea to devour a ship"
    >
      {PATHS.map((p) => (
        <path key={p.fill} fill={p.fill} d={p.d} className={BOLT_COLOURS.has(p.fill) ? "kraken-art-bolt" : undefined} />
      ))}
    </svg>
  );
}
