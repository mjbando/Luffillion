"use client";

import { useEffect, useRef } from "react";
import { art, bow, Brush, BULB, cane, gift, GOLD, GREEN, GREEN2, mix, mod, noise, pineArt, RED, RED2, rnd, wreath } from "./pixel/christmas-kit";

/** One painted pixel is this many screen pixels. */
const U = 3;
/** Room around the panel, in painted pixels: snow above, the band all round, bulbs below. */
const TOP = 8, SIDE = 7, LOW = 9, BAND = 3;
const HOLLY = ["#0d4a2a", "#1f8a4c", "#3ab868"];

function holly(b: Brush, x: number, y: number, dir: number) {
  for (const [a, c] of [[-0.35, 1], [0.75, 0], [2.6, 1]] as const) {
    const C = Math.cos(a) * dir, S = Math.sin(a);
    for (let i = 1; i < 8; i++) { const w = [0, 1, 2, 1.4, 2.4, 1.6, 1.2, 0.4][i]; b.d(x + C * i, y + S * i, w, HOLLY[c]); if (i < 7) b.r(x + C * i, y + S * i, 1, 1, HOLLY[2]); }
  }
  for (const [i, j] of [[0, 0], [3 * dir, -1], [1 * dir, 3]] as const) b.d(x + i, y + j, 1.5, RED2, 1.5).r(x + i - 1, y + j - 1, 2, 2, RED).r(x + i - 1, y + j - 1, 1, 1, "#ffb4bc");
}

/** A candy-cane frame with settled snow, holly and a string of bulbs. Sits around its parent without touching the layout. */
export function ChristmasFrame({ small = false, lights = !small }: { small?: boolean; lights?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current, box = el?.parentElement, g = el?.getContext("2d");
    if (!el || !box || !g) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let bulbs: [number, number, number][] = [], beat = 0;
    const glow = () => {
      const b = new Brush(g, el.width, el.height);
      for (const [x, y, i] of bulbs) {
        const c = BULB[i % 5], on = still || (i + beat) % 3 !== 0;
        b.r(x - 1, y, 3, 3, on ? c : mix(c, "#000000", 0.5)).r(x, y + 3, 1, 1, on ? c : mix(c, "#000000", 0.5));
        if (on) b.r(x - 1, y, 1, 1, "#ffffff");
      }
    };
    const paint = () => {
      const w = Math.round(box.offsetWidth / U), h = Math.round(box.offsetHeight / U);
      if (!w || !h) return;
      const W = w + SIDE * 2, H = h + TOP + LOW;
      el.width = W; el.height = H; el.style.width = `${W * U}px`; el.style.height = `${H * U}px`;
      const b = new Brush(g, W, H), x0 = SIDE - BAND, y0 = TOP - BAND, x1 = SIDE + w + BAND, y1 = TOP + h + BAND;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const dx = Math.min(x - x0, x1 - 1 - x), dy = Math.min(y - y0, y1 - 1 - y), d = Math.min(dx, dy);
        if (d >= BAND || dx + dy < 2) continue;
        const red = mod(x + y, 10) < 5;
        b.r(x, y, 1, 1, d === 0 ? (red ? "#ff6672" : "#ffffff") : d === 1 ? (red ? RED : "#f4f8ff") : red ? RED2 : "#b8c8dc");
      }
      bulbs = [];
      if (lights) {
        const n = Math.max(2, Math.round(w / 34)), L = (w - 4) / n;
        for (let i = 0; i < n; i++) for (let q = 0; q <= L; q++) {
          const x = SIDE + 2 + i * L + q, y = y1 - 1 + Math.sin((q / L) * Math.PI) * 3;
          b.r(x, y, 1, 1, "#0d3a24");
          if (Math.round(q) % 7 === 4 && y + 4 < H) bulbs.push([Math.round(x), Math.round(y) + 1, bulbs.length]);
        }
      }
      for (let x = x0; x < x1; x++) {
        const edge = Math.min(x - x0, x1 - 1 - x), k = noise(x * 0.17, 3) * 0.7 + noise(x * 0.5, 8) * 0.3, up = Math.round(Math.min(edge * 0.8, 1 + k * (small ? 2 : 4))), drip = Math.round((small ? 1 : 2) + noise(x * 0.42, 21) * 2 + (rnd(x, 4) > 0.9 ? 2 : 0));
        b.r(x, y0 - up, 1, up + drip, "#ffffff").r(x, y0 + drip - 1, 1, 1, "#a8c8ec");
        if (up > 1) b.r(x, y0 + drip - 2, 1, 1, "#dcecff");
      }
      if (!small) { holly(b, x0 + 4, y0 + 2, 1); holly(b, x1 - 5, y0 + 2, -1); bow(b, Math.round(W / 2), y0, 0.9, RED, RED2); }
      glow();
    };
    const size = new ResizeObserver(paint);
    size.observe(box); paint();
    const id = lights && !still ? window.setInterval(() => { beat++; if (!document.hidden) glow(); }, 520) : 0;
    return () => { size.disconnect(); window.clearInterval(id); };
  }, [small, lights]);
  return <canvas ref={ref} aria-hidden="true" className="xm-frame" style={{ left: -SIDE * U, top: -TOP * U }} />;
}

type Pic = "gift" | "open" | "coal" | "cane" | "cane-left" | "wreath" | "tree";
const PICS: Record<Pic, (lit: number, of: number) => HTMLCanvasElement> = {
  gift: () => art("ui-gift", 26, 28, (b) => { gift(b, 3, 27, 20, 16, RED, GOLD); b.snow(1); }),
  open: () => art("ui-open", 30, 32, (b) => {
    for (let i = 0; i < 9; i++) { const a = -2.75 + i * 0.29; for (let q = 5; q < 14 - (i % 2) * 3; q += 2) b.r(15 + Math.cos(a) * q, 18 + Math.sin(a) * q, 1, 1, i % 2 ? "#fff6c0" : GOLD); }
    b.p([15, 3, 17, 8, 22, 8, 18, 11, 20, 16, 15, 13, 10, 16, 12, 11, 8, 8, 13, 8], GOLD).r(14, 7, 2, 3, "#fffbe0");
    b.r(5, 18, 20, 13, GREEN).r(5, 18, 20, 2, GREEN2).r(21, 18, 4, 13, GREEN2).r(13, 18, 4, 13, RED).r(16, 18, 1, 13, RED2).p([2, 14, 11, 17, 10, 20, 1, 17], "#2fae63").p([28, 14, 19, 17, 20, 20, 29, 17], "#2fae63");
  }),
  coal: () => art("ui-coal", 30, 26, (b) => {
    b.p([4, 24, 2, 17, 8, 10, 15, 8, 19, 13, 18, 24], "#2a2c3a").p([8, 10, 15, 8, 13, 15, 6, 16], "#4a4e62").p([14, 24, 14, 16, 20, 11, 27, 15, 28, 24], "#1c1e2a").p([20, 11, 27, 15, 21, 18, 15, 16], "#3c4054").r(9, 11, 2, 1, "#8a90a8").r(21, 13, 2, 1, "#7a8098");
    bow(b, 15, 7, 0.7, RED, RED2); b.r(2, 24, 27, 2, "#ffffff");
  }),
  cane: () => art("ui-cane", 16, 20, (b) => { cane(b, 3, 20, 18, 1, 3, GREEN); }),
  "cane-left": () => art("ui-cane-l", 16, 20, (b) => { cane(b, 10, 20, 18, -1, 3, GREEN); }),
  wreath: () => art("ui-wreath", 26, 28, (b) => { wreath(b, 13, 12, 9); }),
  /** The tree on the results screen: one ornament for each question, lit when it was answered. */
  tree: (lit, of) => art(`ui-tree:${lit}:${of}`, 62, 70, (b) => {
    const p = pineArt(46, 56, ["#0c3a26", "#145234", "#1f7044", "#3a9a5c"], false, "ui"), at = [[31, 25], [25, 34], [37, 35], [31, 43], [21, 48], [41, 49], [31, 55]];
    b.g.drawImage(p, Math.round(31 - p.width / 2), 68 - p.height);
    b.p([31, 4, 33, 9, 39, 9, 34, 12, 36, 18, 31, 14, 26, 18, 28, 12, 23, 9, 29, 9], lit >= of ? GOLD : "#8a7a4a").r(30, 8, 2, 3, lit >= of ? "#fffbe0" : "#b0a070");
    for (let i = 0; i < of; i++) { const [x, y] = at[i % at.length], on = i < lit, c = BULB[i % 5]; if (on) { b.g.globalAlpha = 0.3; b.d(x, y, 4.5, c); b.g.globalAlpha = 1; } b.d(x, y, 2.4, on ? c : "#26443a").r(x - 1, y - 1, 1, 1, on ? "#ffffff" : "#4a6a5c"); }
    gift(b, 6, 69, 11, 9, RED, GOLD); gift(b, 46, 69, 11, 8, "#3a7ae0", "#ffffff"); b.r(0, 68, 62, 2, "#ffffff");
  }),
};

/** A small painted prop. */
export function ChristmasPic({ name, zoom = 2, lit = 0, of = 7, className = "" }: { name: Pic; zoom?: number; lit?: number; of?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current, s = PICS[name](lit, of);
    if (!el) return;
    el.width = s.width; el.height = s.height; el.style.width = `${s.width * zoom}px`; el.style.height = `${s.height * zoom}px`;
    el.getContext("2d")?.drawImage(s, 0, 0);
  }, [name, zoom, lit, of]);
  return <canvas ref={ref} aria-hidden="true" className={`xm-pic ${className}`} />;
}

/** The question timer as a wreath. Its leaves go out one by one. */
export function WreathTimer({ frac, seconds, low }: { frac: number; seconds: number; low: boolean }) {
  const N = 28;
  return (
    <div className="xm-timer" data-low={low || undefined}>
      <svg viewBox="0 0 56 56" shapeRendering="crispEdges" aria-hidden="true">
        {Array.from({ length: N }, (_, i) => {
          const a = (i / N) * Math.PI * 2 - Math.PI / 2, on = i < Math.ceil(frac * N), r = i % 2 ? 23 : 21, x = Math.round((28 + Math.cos(a) * r) / 2) * 2, y = Math.round((28 + Math.sin(a) * r) / 2) * 2, berry = i % 4 === 2;
          return <g key={i}><rect x={x - 4} y={y - 4} width="8" height="8" fill={on ? (low ? "#b01e34" : i % 2 ? "#1f8a4c" : "#2fae63") : "#1b3a30"} />{berry && <rect x={x - 2} y={y - 2} width="4" height="4" fill={on ? (low ? "#ffd23c" : "#ff3b4a") : "#0f2a22"} />}</g>;
        })}
        <path d="M28 50h-10v-6h4v2h4v2h4v-2h4v-2h4v6zM24 50h4v4h-4zM30 50h4v4h-4z" fill="#d8283a" /><rect x="26" y="46" width="4" height="4" fill="#ff8a94" />
      </svg>
      <span>{seconds}</span>
    </div>
  );
}
