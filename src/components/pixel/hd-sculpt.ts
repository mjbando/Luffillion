import { Pixels, type Pose, type RunnerSprite } from "./kit";
import { shapeAura } from "./mythic-hd";

export type Pt = readonly [number, number];

/**
 * High-precision 2× HD pixel-sculpting canvas used by bespoke Mythic character painters.
 * Produces crisp cel-shaded pixel silhouettes + standard `shapeAura` 4-frame Mythic flame layers.
 */
export class SculptCanvas {
  readonly p: Pixels;

  constructor(readonly W: number, readonly H: number) {
    this.p = new Pixels(W, H);
  }

  mx(x: number): number {
    return this.W - 1 - x;
  }

  set(x: number, y: number, c: string): this {
    const rx = Math.round(x), ry = Math.round(y);
    if (rx >= 0 && ry >= 0 && rx < this.W && ry < this.H) this.p.r(rx, ry, 1, 1, c);
    return this;
  }

  under(x: number, y: number, c: string): this {
    const rx = Math.round(x), ry = Math.round(y);
    if (rx >= 0 && ry >= 0 && rx < this.W && ry < this.H && !this.p.filled(rx, ry)) {
      this.p.r(rx, ry, 1, 1, c);
    }
    return this;
  }

  span(y: number, x0: number, x1: number, c: string): this {
    const ry = Math.round(y);
    if (ry < 0 || ry >= this.H) return this;
    const a = Math.max(0, Math.round(Math.min(x0, x1)));
    const b = Math.min(this.W - 1, Math.round(Math.max(x0, x1)));
    if (b >= a) this.p.r(a, ry, b - a + 1, 1, c);
    return this;
  }

  rect(x: number, y: number, w: number, h: number, c: string): this {
    for (let j = 0; j < h; j++) this.span(y + j, x, x + w - 1, c);
    return this;
  }

  disc(cx: number, cy: number, r: number, c: string, behind = false): this {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) {
          if (behind) this.under(x, y, c);
          else this.set(x, y, c);
        }
      }
    }
    return this;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, c: string, behind = false): this {
    if (rx <= 0 || ry <= 0) return this;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) {
          if (behind) this.under(x, y, c);
          else this.set(x, y, c);
        }
      }
    }
    return this;
  }

  /** Cel-shaded ellipsoid lit from upper-left using a 4-stop [hi, light, base, dark] ramp. */
  shadedEllipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    ramp: readonly [string, string, string, string],
    behind = false,
  ): this {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        const light = -nx * 0.62 - ny * 0.58;
        const c = light > 0.34 ? ramp[0] : light > 0.04 ? ramp[1] : light > -0.34 ? ramp[2] : ramp[3];
        if (behind) this.under(x, y, c);
        else this.set(x, y, c);
      }
    }
    return this;
  }

  line(x0: number, y0: number, x1: number, y1: number, c: string, behind = false): this {
    let x = Math.round(x0), y = Math.round(y0);
    const tx = Math.round(x1), ty = Math.round(y1);
    const dx = Math.abs(tx - x), dy = -Math.abs(ty - y);
    const sx = x < tx ? 1 : -1, sy = y < ty ? 1 : -1;
    let err = dx + dy;
    while (true) {
      if (behind) this.under(x, y, c);
      else this.set(x, y, c);
      if (x === tx && y === ty) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
    return this;
  }

  /** Tapered quadratic Bezier stroke with optional upper highlight and lower shadow. */
  curve(
    x0: number,
    y0: number,
    cx: number,
    cy: number,
    x1: number,
    y1: number,
    r0: number,
    r1: number,
    base: string,
    hi?: string,
    sh?: string,
    behind = false,
  ): this {
    const steps = 36;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, mt = 1 - t;
      const px = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
      const py = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
      const r = r0 * mt + r1 * t;
      this.disc(px, py, r, base, behind);
      if (hi && r >= 1.1) this.disc(px - 0.4, py - r * 0.45, Math.max(0.6, r * 0.45), hi, behind);
      if (sh && r >= 1.2) this.disc(px + 0.4, py + r * 0.45, Math.max(0.6, r * 0.42), sh, behind);
    }
    return this;
  }

  poly(pts: readonly Pt[], c: string, behind = false): this {
    if (pts.length < 3) return this;
    const minY = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[1]))));
    const maxY = Math.min(this.H - 1, Math.ceil(Math.max(...pts.map((p) => p[1]))));
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = Math.max(0, Math.ceil(xs[i]));
        const b = Math.min(this.W - 1, Math.floor(xs[i + 1]));
        for (let x = a; x <= b; x++) {
          if (behind) this.under(x, y, c);
          else this.set(x, y, c);
        }
      }
    }
    return this;
  }

  /** Draws a mirrored polygon on left (-1) or right (+1) side with optional X/Y offsets. */
  polySide(side: -1 | 1, pts: readonly Pt[], c: string, dx = 0, dy = 0, behind = false): this {
    return this.poly(
      pts.map(([x, y]) => [(side === -1 ? x : this.mx(x)) + dx, y + dy] as const),
      c,
      behind,
    );
  }

  /** Strokes the closed perimeter of a polygon with a crisp 1px seam/outline color. */
  strokePoly(pts: readonly Pt[], c: string): this {
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
      this.line(x1, y1, x2, y2, c);
    }
    return this;
  }

  /** Awakened Zoan Black-Flame Cloud Scarf ("Hagoromo") — obsidian black flames with violet-smoke cloud curls. */
  hagoromo(cx: number, topY: number, shoulderY: number, halfSpan: number, rim = "#7c3aed", mid = "#1e1333", core = "#07050d"): this {
    // Thin outer smoky violet-purple aura rim
    for (let a = -16; a <= 196; a += 5) {
      const rad = (a * Math.PI) / 180;
      const px = cx - Math.cos(rad) * halfSpan;
      const py = shoulderY - Math.sin(rad) * (shoulderY - topY);
      const puff = 2.9 + Math.sin(a * 0.16) * 0.8;
      this.disc(px, py, puff, rim, true);
    }
    // Deep twilight-indigo smoke body
    for (let a = -16; a <= 196; a += 4) {
      const rad = (a * Math.PI) / 180;
      const px = cx - Math.cos(rad) * halfSpan;
      const py = shoulderY - Math.sin(rad) * (shoulderY - topY);
      const puff = 2.4 + Math.sin(a * 0.16) * 0.7;
      this.set(px, py, mid).disc(px, py, puff, mid);
    }
    // Dominant pitch-black Awakened Zoan flame core!
    for (let a = -14; a <= 194; a += 4) {
      const rad = (a * Math.PI) / 180;
      const px = cx - Math.cos(rad) * halfSpan;
      const py = shoulderY - Math.sin(rad) * (shoulderY - topY);
      const puff = 1.85 + Math.sin(a * 0.16) * 0.5;
      this.disc(px, py, puff, core);
    }
    // Iconic One Piece curling black-flame cloud licks & floating smoke loops!
    for (const ang of [18, 48, 76, 104, 132, 162]) {
      const rad = (ang * Math.PI) / 180;
      const bx = Math.round(cx - Math.cos(rad) * (halfSpan + 2.2));
      const by = Math.round(shoulderY - Math.sin(rad) * (shoulderY - topY + 2.0));
      const dir = ang < 90 ? -1 : 1;
      this.disc(bx, by, 1.4, core).set(bx + dir, by - 2, rim).set(bx, by - 2, core).set(bx + dir, by - 1, mid);
    }
    // Floating black-flame teardrops under left & right shoulders
    this.disc(cx - halfSpan - 1, shoulderY + 4, 1.8, core).set(cx - halfSpan - 2, shoulderY + 2, rim);
    this.disc(cx + halfSpan + 1, shoulderY + 4, 1.8, core).set(cx + halfSpan + 2, shoulderY + 2, rim);
    return this;
  }

  /** Surrounds every painted pixel with a 1px crisp silhouette outline. */
  outline(inkHex = "#100c18"): this {
    const edge: Pt[] = [];
    for (let y = 1; y < this.H - 1; y++) {
      for (let x = 1; x < this.W - 1; x++) {
        if (
          !this.p.filled(x, y) &&
          (this.p.filled(x + 1, y) || this.p.filled(x - 1, y) || this.p.filled(x, y + 1) || this.p.filled(x, y - 1))
        ) {
          edge.push([x, y]);
        }
      }
    }
    for (const [x, y] of edge) this.set(x, y, inkHex);
    return this;
  }

  /** Applies the standard Mythic `shapeAura` 4-frame glow and splits clean body/aura layers. */
  finishMythic(accent: string, frame: number, hatX = Math.floor(this.W / 2) - 6, hatY = 2): RunnerSprite {
    const body = this.p.cells.map((row) => row.map((c) => c !== "."));
    const before = this.p.cells.map((row) => row.slice());
    const pad = shapeAura(this.p, body, accent, frame);
    const layers = {
      body: this.p.cells.map((row, y) => row.map((c, x) => ((before[y - pad]?.[x - pad] ?? ".") === "." ? "." : c)).join("")),
      aura: this.p.cells.map((row, y) => row.map((c, x) => ((before[y - pad]?.[x - pad] ?? ".") === "." ? c : ".")).join("")),
    };
    return { ...this.p.finish(hatX + pad, hatY + pad), scale: 2, layers };
  }
}

/** Creates cached 4-frame HD portrait + 3-pose runner functions for a bespoke Mythic painter. */
export function createMythicSpriteSet(painter: (pose: Pose, frame: number) => RunnerSprite) {
  const hdCache = new Map<string, RunnerSprite>();
  const runCache = new Map<Pose, RunnerSprite>();

  const hd = (frame = 0, pose: Pose = -1): RunnerSprite => {
    const key = `${pose}:${frame}`;
    let s = hdCache.get(key);
    if (!s) {
      s = painter(pose, frame);
      hdCache.set(key, s);
    }
    return s;
  };

  const runner = (pose: Pose): RunnerSprite => {
    let s = runCache.get(pose);
    if (!s) {
      const src = hd(0, pose);
      const body = src.layers!.body;
      const rows: string[] = [];
      for (let y = 0; y < src.height; y += 2) {
        let row = "";
        for (let x = 0; x < src.width; x += 2) {
          const fg = [body[y]?.[x], body[y]?.[x + 1], body[y + 1]?.[x], body[y + 1]?.[x + 1]].find(
            (c) => c && c !== ".",
          );
          row += fg ?? src.rows[y]?.[x] ?? ".";
        }
        rows.push(row);
      }
      s = {
        width: rows[0]?.length ?? 0,
        height: rows.length,
        rows,
        palette: src.palette,
        goldHat: { x: Math.floor(src.goldHat.x / 2), y: Math.floor(src.goldHat.y / 2) },
      };
      runCache.set(pose, s);
    }
    return s;
  };

  return { hd, runner };
}
