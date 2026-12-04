import type { CSSProperties, ReactElement } from "react";

/*
 * Davy Jones' Locker: the pixel-art scenery for the Ranked home page hero.
 * Every sprite is drawn procedurally on a pixel grid (seeded, so it looks the same on the server
 * and in the browser) and merged into horizontal runs, so each one costs only a few dozen <rect>s.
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

/** Merges each row into same-colour runs. Colours listed in `glow` get the `dj-glow` class. */
function toRects(g: Grid, glow: readonly string[] = []): ReactElement[] {
  const out: ReactElement[] = [];
  g.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      if (!c) { x++; continue; }
      let end = x + 1;
      while (end < row.length && row[end] === c) end++;
      out.push(<rect key={`${x}-${y}`} x={x} y={y} width={end - x} height={1} fill={c} className={glow.includes(c) ? "dj-glow" : undefined} />);
      x = end;
    }
  });
  return out;
}

// ---------------------------------------------------------------- The Flying Dutchman
const SHIP = {
  hull: "#183a33", hullDark: "#0b231f", rail: "#5fae97", barnacle: "#86bba3", mast: "#06120f",
  sail: "#8fbfa8", sailLight: "#c4e6d3", sailDark: "#5f8f7b", glow: "#86f7cf", flag: "#050c0b", bone: "#d9fbe9",
} as const;
const SHIP_W = 78;
const SHIP_H = 50;

function drawShip() {
  const g = grid(SHIP_W, SHIP_H);
  const rnd = seeded(1726);

  // Hull: the stern (left) rides high, the bow tapers to the right.
  for (let y = 33; y < SHIP_H - 2; y++) {
    const t = y - 33;
    const left = 7 + Math.round(t * 0.7);
    const right = 65 - Math.round(t * 1.3 + Math.max(0, t - 9) * 1.2);
    for (let x = left; x <= right; x++) {
      const plankSeam = y === 36 || y === 40 || y === 44;
      let c: string = plankSeam ? SHIP.hullDark : SHIP.hull;
      if (y === 33) c = SHIP.rail;
      else if (t > 5 && rnd() < 0.09) c = SHIP.barnacle;
      put(g, x, y, c);
    }
  }
  // Stern castle with its glowing gallery windows.
  for (let y = 26; y < 33; y++) for (let x = 4; x <= 22; x++) put(g, x, y, y === 26 ? SHIP.rail : SHIP.hull);
  for (let y = 28; y < 33; y++) put(g, 3, y, SHIP.hullDark);
  for (const x of [7, 11, 15, 19]) { put(g, x, 28, SHIP.glow); put(g, x, 29, SHIP.glow); }
  // Forecastle.
  for (let y = 30; y < 33; y++) for (let x = 53; x <= 65; x++) put(g, x, y, y === 30 ? SHIP.rail : SHIP.hull);
  // Bowsprit.
  for (let i = 0; i < 12; i++) put(g, 65 + i, 31 - Math.floor(i / 2), SHIP.mast);
  // Gun ports.
  for (const x of [14, 21, 28, 35, 42, 49]) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(g, x + dx, 38 + dy, SHIP.glow);

  // Masts, yards and tattered sails.
  const masts: Array<[number, number]> = [[20, 10], [37, 3], [52, 8]];
  for (const [mx, top] of masts) {
    for (let y = top; y < 33; y++) put(g, mx, y, SHIP.mast);
    const h = 33 - top;
    const tiers: Array<[number, number, number]> = [
      [top + 2, top + 2 + Math.floor(h * 0.3), Math.round(h * 0.19)],
      [top + 4 + Math.floor(h * 0.3), top + 4 + Math.floor(h * 0.3) + Math.floor(h * 0.36), Math.round(h * 0.25)],
    ];
    for (const [y0, y1, half] of tiers) {
      for (let x = mx - half - 1; x <= mx + half + 1; x++) put(g, x, y0 - 1, SHIP.mast); // yard
      const drops = Array.from({ length: half * 2 + 1 }, () => (rnd() < 0.5 ? 1 + Math.floor(rnd() * 3) : 0));
      const rip = mx - half + 1 + Math.floor(rnd() * (half * 2 - 1));
      for (let y = y0; y <= y1; y++) {
        const belly = y > y0 + 1 && y < y1 - 1 ? 1 : 0;
        for (let x = mx - half - belly; x <= mx + half + belly; x++) {
          const col = Math.min(drops.length - 1, Math.max(0, x - (mx - half)));
          if (y > y1 - drops[col]) continue; // ragged hem
          if (x === rip && y > y0 + (y1 - y0) / 2) continue; // long tear
          if (rnd() < 0.05) continue; // moth holes
          let c: string = SHIP.sail;
          if (y === y0) c = SHIP.sailLight;
          else if (x <= mx - half) c = SHIP.sailDark;
          put(g, x, y, c);
        }
      }
      put(g, mx, y0 + 1, SHIP.mast);
    }
  }
  // Crow's nest.
  for (let x = 35; x <= 39; x++) { put(g, x, 9, SHIP.hull); put(g, x, 10, SHIP.hullDark); }
  // Torn jib between the fore mast and the bowsprit.
  for (let y = 12; y < 30; y++) {
    const span = Math.floor((y - 12) * 0.8);
    for (let x = 54; x <= 54 + span; x++) {
      if (rnd() < 0.07 || (y > 25 && rnd() < 0.3)) continue;
      put(g, x, y, x === 54 + span ? SHIP.sailLight : SHIP.sail);
    }
  }
  // Ragged black flag with a tiny skull.
  for (let y = 3; y <= 7; y++) {
    const len = 7 - (y === 3 || y === 7 ? 1 : 0) - Math.floor(rnd() * 2);
    for (let x = 38; x <= 38 + len; x++) put(g, x, y, SHIP.flag);
  }
  put(g, 41, 4, SHIP.bone); put(g, 42, 4, SHIP.bone); put(g, 41, 5, SHIP.bone); put(g, 42, 5, SHIP.bone); put(g, 41, 6, SHIP.bone);
  // Stern lanterns.
  put(g, 4, 25, SHIP.glow); put(g, 22, 25, SHIP.glow);
  return toRects(g, [SHIP.glow]);
}
const SHIP_RECTS = drawShip();

// ---------------------------------------------------------------- Kraken tentacle
const TENT = { body: "#347a68", shade: "#1d4a3f", light: "#5ea893", sucker: "#e2f5d4" } as const;
const TENT_W = 22;
const TENT_H = 60;

function drawTentacle(phase: number) {
  const g = grid(TENT_W, TENT_H);
  for (let y = 0; y < TENT_H; y++) {
    const p = 1 - y / TENT_H; // 1 at the tip
    const cx = TENT_W / 2 + 5 * Math.sin(p * Math.PI * 1.35 + phase);
    const w = 1.4 + 9 * Math.pow(y / TENT_H, 0.8);
    const x0 = Math.round(cx - w / 2);
    const x1 = Math.round(cx + w / 2);
    for (let x = x0; x <= x1; x++) {
      let c: string = TENT.body;
      if (x === x0) c = TENT.shade;
      else if (x === x1 && w > 2.5) c = TENT.light;
      put(g, x, y, c);
    }
    if (w > 2.6 && y % 4 === 1) { put(g, x1 - 1, y, TENT.sucker); if (w > 6) put(g, x1 - 2, y, TENT.sucker); }
  }
  // Curl at the tip.
  const tipX = Math.round(TENT_W / 2 + 5 * Math.sin(Math.PI * 1.35 + phase));
  const dir = Math.cos(Math.PI * 1.35 + phase) > 0 ? 1 : -1;
  put(g, tipX + dir, 0, TENT.body); put(g, tipX + dir * 2, 1, TENT.body); put(g, tipX + dir * 2, 2, TENT.shade);
  return toRects(g);
}
const TENTACLE_A = drawTentacle(0.2);
const TENTACLE_B = drawTentacle(2.4);

// ---------------------------------------------------------------- The Dead Man's Chest
const CHEST = { wood: "#5c3618", woodDark: "#3a200c", iron: "#23303a", ironLight: "#506270", gold: "#e3b341", key: "#140a04", barnacle: "#6fa08a" } as const;

function drawChest() {
  const g = grid(18, 13);
  for (let y = 0; y < 13; y++) {
    const inset = y === 0 ? 2 : y === 1 ? 1 : 0;
    for (let x = inset; x < 18 - inset; x++) {
      let c: string = y % 3 === 2 ? CHEST.woodDark : CHEST.wood;
      if (y === 4) c = CHEST.iron;
      if (x === 3 || x === 14) c = y === 0 || y === 4 ? CHEST.ironLight : CHEST.iron;
      if (x === 0 || x === 17) c = CHEST.woodDark;
      put(g, x, y, c);
    }
  }
  for (let y = 4; y <= 7; y++) for (let x = 7; x <= 10; x++) put(g, x, y, CHEST.gold);
  put(g, 8, 5, CHEST.key); put(g, 9, 5, CHEST.key); put(g, 8, 6, CHEST.key);
  for (const [x, y] of [[1, 10], [2, 11], [15, 9], [16, 11], [12, 12], [5, 12]]) put(g, x, y, CHEST.barnacle);
  return toRects(g);
}
const CHEST_RECTS = drawChest();

const HEART = ["0110110", "1221111", "1211111", "1111111", "0111110", "0011100", "0001000"];
const HEART_RECTS = (() => {
  const g = grid(7, 7);
  HEART.forEach((row, y) => [...row].forEach((ch, x) => put(g, x, y, ch === "2" ? "#fecdd3" : ch === "1" ? "#e11d48" : null)));
  return toRects(g);
})();

/** Glowing motes drifting up from the deep (x %, delay s, duration s, size px). */
const MOTES: Array<[number, number, number, number]> = [
  [6, 0, 9, 3], [14, 3.4, 11, 2], [23, 1.2, 8, 3], [31, 5.1, 12, 2], [42, 2.2, 10, 3], [51, 6.3, 9, 2],
  [58, 0.8, 13, 3], [66, 4.4, 10, 2], [74, 2.9, 9, 3], [83, 5.7, 12, 2], [90, 1.6, 8, 3], [96, 3.8, 11, 2],
];

export function FlyingDutchman() {
  return (
    <div className="dj-dutchman" aria-hidden="true">
      <div className="dj-dutchman-bob">
        <svg className="dj-ship" viewBox={`0 0 ${SHIP_W} ${SHIP_H}`} shapeRendering="crispEdges">
          <g stroke="#0b221e" strokeWidth={0.35}>
            <line x1={37} y1={3} x2={76} y2={25} />
            <line x1={37} y1={3} x2={4} y2={26} />
            <line x1={20} y1={10} x2={4} y2={26} />
            <line x1={52} y1={8} x2={66} y2={30} />
          </g>
          {SHIP_RECTS}
        </svg>
      </div>
      <div className="dj-wake" />
    </div>
  );
}

export function KrakenTentacle({ side, variant = "a" }: { side: "left" | "right"; variant?: "a" | "b" }) {
  return (
    <div className={`dj-tentacle is-${side} is-${variant}`} aria-hidden="true">
      <svg viewBox={`0 0 ${TENT_W} ${TENT_H}`} shapeRendering="crispEdges">{variant === "a" ? TENTACLE_A : TENTACLE_B}</svg>
    </div>
  );
}

export function DeadMansChest() {
  return (
    <div className="dj-chest" aria-hidden="true" title="The Dead Man's Chest">
      <svg className="dj-heart" viewBox="0 0 7 7" shapeRendering="crispEdges">{HEART_RECTS}</svg>
      <svg className="dj-chest-box" viewBox="0 0 18 13" shapeRendering="crispEdges">{CHEST_RECTS}</svg>
    </div>
  );
}

/** Storm, fog, rain, lightning and the glowing motes layered over the sky. */
export function CursedWeather() {
  return (
    <>
      <div className="dj-cloud c1" aria-hidden="true" />
      <div className="dj-cloud c2" aria-hidden="true" />
      <div className="dj-cloud c3" aria-hidden="true" />
      <svg className="dj-bolt" viewBox="0 0 40 120" aria-hidden="true" shapeRendering="crispEdges">
        <polyline points="24,0 14,38 24,40 8,78 18,80 4,120" fill="none" stroke="#c6fff0" strokeWidth={3} />
      </svg>
      <div className="dj-flash" aria-hidden="true" />
      <div className="dj-rain" aria-hidden="true" />
      <div className="dj-fog f1" aria-hidden="true" />
      <div className="dj-fog f2" aria-hidden="true" />
      <div className="dj-motes" aria-hidden="true">
        {MOTES.map(([x, delay, dur, size], i) => (
          <i key={i} style={{ "--x": `${x}%`, "--d": `${delay}s`, "--t": `${dur}s`, "--s": `${size}px` } as CSSProperties} />
        ))}
      </div>
    </>
  );
}

/** Fixed deep-sea backdrop behind the whole Ranked home page: light shafts and drifting plankton. */
export function AbyssBackdrop() {
  return (
    <div className="dj-depths" aria-hidden="true">
      <div className="dj-rays" />
      <div className="dj-plankton" />
      <div className="dj-plankton p2" />
    </div>
  );
}
