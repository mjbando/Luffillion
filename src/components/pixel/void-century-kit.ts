import { Pixels, type Pose, type RunnerSprite } from "./kit";
import { shapeAura } from "./mythic-hd";
import { epicAura } from "./epic-hd";

export type Point = readonly [number, number];

export function setPx(p: Pixels, x: number, y: number, color: string) {
  p.r(Math.round(x), Math.round(y), 1, 1, color);
}

export function span(p: Pixels, y: number, x0: number, x1: number, color: string) {
  const a = Math.round(x0);
  const b = Math.round(x1);
  if (b >= a) p.r(a, Math.round(y), b - a + 1, 1, color);
}

export function ellipse(p: Pixels, x: number, y: number, w: number, h: number, color: string) {
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      if (((xx + 0.5 - w / 2) / (w / 2)) ** 2 + ((yy + 0.5 - h / 2) / (h / 2)) ** 2 <= 1) {
        p.r(x + xx, y + yy, 1, 1, color);
      }
    }
  }
}

export function disc(p: Pixels, cx: number, cy: number, r: number, color: string) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) p.r(x, y, 1, 1, color);
    }
  }
}

export function line(p: Pixels, x0: number, y0: number, x1: number, y1: number, color: string, thickness = 1) {
  let x = Math.round(x0);
  let y = Math.round(y0);
  const tx = Math.round(x1);
  const ty = Math.round(y1);
  const dx = Math.abs(tx - x);
  const dy = -Math.abs(ty - y);
  const sx = x < tx ? 1 : -1;
  const sy = y < ty ? 1 : -1;
  let err = dx + dy;
  while (true) {
    if (thickness <= 1) {
      p.r(x, y, 1, 1, color);
    } else {
      disc(p, x, y, (thickness - 0.5) / 2, color);
    }
    if (x === tx && y === ty) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

export function polygon(p: Pixels, points: readonly Point[], color: string) {
  const minY = Math.round(Math.min(...points.map((pt) => pt[1])));
  const maxY = Math.round(Math.max(...points.map((pt) => pt[1])));
  for (let y = minY; y <= maxY; y++) {
    const crossings: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        crossings.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
      }
    }
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const x0 = Math.ceil(crossings[i]);
      const x1 = Math.floor(crossings[i + 1]);
      if (x1 >= x0) p.r(x0, y, x1 - x0 + 1, 1, color);
    }
  }
}

export function outlinedPolygon(p: Pixels, points: readonly Point[], fill: string, ink: string) {
  polygon(p, points, fill);
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    line(p, x1, y1, x2, y2, ink);
  }
}

export function quadTube(
  p: Pixels,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  r0: number,
  r1: number,
  fill: string,
  ink?: string,
  steps = 24,
) {
  const samples: [number, number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1;
    const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1;
    const r = r0 + (r1 - r0) * t;
    samples.push([x, y, r]);
  }
  if (ink) {
    for (const [x, y, r] of samples) disc(p, x, y, r + 0.85, ink);
  }
  for (const [x, y, r] of samples) disc(p, x, y, r, fill);
}

/** Add a 4-connected 1px dark silhouette contour around currently painted cells. */
export function contourSilhouette(p: Pixels, inkColor: string) {
  const snap = p.cells.map((row) => row.slice());
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
  for (let y = 0; y < p.height; y++) {
    for (let x = 0; x < p.width; x++) {
      if (snap[y][x] !== ".") continue;
      if (dirs.some(([dx, dy]) => (snap[y + dy]?.[x + dx] ?? ".") !== ".")) {
        p.r(x, y, 1, 1, inkColor);
      }
    }
  }
}

export function finalizeHdSprite(
  p: Pixels,
  opts: {
    tier: "epic" | "legendary" | "mythic";
    accent: string;
    frame?: number;
    hatX?: number;
    hatY?: number;
    bleed?: number;
  },
): RunnerSprite {
  const frame = opts.frame ?? 0;
  const body = p.cells.map((row) => row.map((c) => c !== "."));
  const before = p.cells.map((row) => row.slice());
  const pad =
    opts.tier === "epic"
      ? epicAura(p, body, opts.accent, frame, 3)
      : opts.tier === "legendary"
        ? shapeAura(p, body, opts.accent, frame, 4, true)
        : shapeAura(p, body, opts.accent, frame, 5, false);
  const layers = {
    body: p.cells.map((row, y) =>
      row.map((c, x) => ((before[y - pad]?.[x - pad] ?? ".") === "." ? "." : c)).join(""),
    ),
    aura: p.cells.map((row, y) =>
      row.map((c, x) => ((before[y - pad]?.[x - pad] ?? ".") === "." ? c : ".")).join(""),
    ),
  };
  return {
    ...p.finish((opts.hatX ?? Math.floor(p.width / 2)) + pad, (opts.hatY ?? 4) + pad),
    scale: 2,
    ...(opts.bleed ? { bleed: opts.bleed } : {}),
    layers,
  };
}

export function downsampleHdToRunner(hd: RunnerSprite): RunnerSprite {
  const rows: string[] = [];
  const body = hd.layers?.body ?? hd.rows;
  for (let y = 0; y < hd.height; y += 2) {
    let row = "";
    for (let x = 0; x < hd.width; x += 2) {
      row +=
        [body[y]?.[x], body[y]?.[x + 1], body[y + 1]?.[x], body[y + 1]?.[x + 1]].find(
          (c) => c && c !== ".",
        ) ??
        hd.rows[y]?.[x] ??
        ".";
    }
    rows.push(row);
  }
  return {
    width: rows[0]?.length ?? 1,
    height: rows.length,
    rows,
    palette: hd.palette,
    goldHat: { x: Math.floor(hd.goldHat.x / 2), y: Math.floor(hd.goldHat.y / 2) },
  };
}

export function poseStep(pose: Pose, amp = 2): number {
  return pose === -1 ? 0 : pose === 0 ? -amp : amp;
}
