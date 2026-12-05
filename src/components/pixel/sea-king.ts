import { circle, line, poly, R, type Env } from "./sagas";

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Head position; both ends are offscreen before the leftward wrap. */
export function seaKingX(width: number, t: number) {
  return mod(width * 0.6 + 230 - t * 0.025, width + 480) - 230;
}

/** One enormous Sea King, inspired by the long, toothed creatures around Fish-Man Island. */
export function drawSeaKing({ c, W, gy, t }: Env) {
  // Left-facing: the entire body clears the screen before it wraps around.
  const sx = seaKingX(W, t);
  const sy = gy * 0.30 + Math.sin(t / 1800) * 3;
  const wave = (k: number) => Math.sin(t / 1000 + k * 0.32) * 4;
  const point = (k: number) => ({ x: sx + 25 + k * 8, y: sy + wave(k), r: 16 - k * 0.52 });
  const end = point(22);
  // Forked tail and deep spiny fins are behind the continuous body.
  poly(c, [end.x - 3, end.y, end.x + 24, end.y - 22, end.x + 18, end.y - 5,
    end.x + 23, end.y + 18, end.x - 3, end.y + 4], "#174d68");
  poly(c, [end.x, end.y, end.x + 19, end.y - 16, end.x + 13, end.y - 3,
    end.x + 17, end.y + 13, end.x, end.y + 3], "#4b9a9b");
  for (let k = 2; k <= 19; k += 3) {
    const p = point(k);
    poly(c, [p.x - 9, p.y - p.r + 3, p.x - 2, p.y - p.r - 9,
      p.x + 7, p.y - p.r - 3, p.x + 10, p.y - p.r + 3], "#174d68");
    poly(c, [p.x - 5, p.y - p.r + 2, p.x - 2, p.y - p.r - 6,
      p.x + 6, p.y - p.r + 2], "#65aba4");
  }
  const top: number[] = [], bottom: number[] = [], insideTop: number[] = [], insideBottom: number[] = [], bellyTop: number[] = [], bellyBottom: number[] = [];
  for (let k = 0; k <= 22; k++) {
    const p = point(k);
    top.push(p.x, p.y - p.r);
    bottom.unshift(p.x, p.y + p.r * 0.72);
    insideTop.push(p.x, p.y - p.r + 2);
    insideBottom.unshift(p.x, p.y + p.r * 0.72 - 2);
    bellyTop.push(p.x, p.y + p.r * 0.35);
    bellyBottom.unshift(p.x, p.y + p.r * 0.72 - 1);
  }
  poly(c, [...top, ...bottom], "#174d68");
  poly(c, [...insideTop, ...insideBottom], "#287587");
  poly(c, [...bellyTop, ...bellyBottom], "#93bba5");
  // Large interlocking scales follow the swimming wave and stay on the body.
  for (let k = 2; k <= 20; k += 2) {
    const p = point(k);
    poly(c, [p.x - 4, p.y - p.r + 4, p.x, p.y - p.r + 3,
      p.x + 4, p.y - p.r + 5, p.x, p.y - p.r + 9], "#398c94");
    line(c, p.x - 2, p.y + 1, p.x + 1, p.y + 4, "#1c6478");
    line(c, p.x, p.y + p.r * 0.4, p.x - 1, p.y + p.r * 0.65, "#688f88");
  }
  const fin = point(4);
  poly(c, [fin.x - 6, fin.y + 4, fin.x + 10, fin.y + 6, fin.x + 5, fin.y + 23,
    fin.x - 4, fin.y + 18, fin.x - 12, fin.y + 13], "#1b526b");
  poly(c, [fin.x - 5, fin.y + 7, fin.x + 7, fin.y + 8, fin.x + 3, fin.y + 19,
    fin.x - 3, fin.y + 15], "#6cae9f");
  line(c, fin.x - 2, fin.y + 8, fin.x + 2, fin.y + 17, "#367d83");

  // Broad armored head with a raised brow, layered gills and open jaws.
  poly(c, [sx - 19, sy - 5, sx - 12, sy - 15, sx + 3, sy - 22, sx + 24, sy - 20,
    sx + 38, sy - 13, sx + 40, sy + 5, sx + 29, sy + 13, sx + 5, sy + 13,
    sx - 17, sy + 7], "#123d54");
  poly(c, [sx - 16, sy - 5, sx - 9, sy - 13, sx + 4, sy - 19, sx + 24, sy - 17,
    sx + 35, sy - 10, sx + 36, sy + 2, sx + 26, sy + 8, sx + 4, sy + 8,
    sx - 15, sy + 4], "#327f89");
  // Jaw opens toward the left: dark mouth, contrasting teeth and lower jaw.
  poly(c, [sx - 16, sy + 1, sx + 4, sy + 4, sx + 27, sy + 5, sx + 25, sy + 11,
    sx + 2, sy + 15, sx - 15, sy + 11, sx - 22, sy + 5], "#112c3a");
  poly(c, [sx - 21, sy + 7, sx - 13, sy + 10, sx + 1, sy + 12, sx + 24, sy + 9,
    sx + 27, sy + 13, sx + 5, sy + 17, sx - 12, sy + 16, sx - 21, sy + 12], "#a7c7ad");
  for (let k = 0; k < 6; k++) {
    const x = sx - 12 + k * 6;
    poly(c, [x, sy + 3, x + 4, sy + 4, x + 2, sy + 8], "#f4e9cf");
    if (k < 5) poly(c, [x + 2, sy + 13, x + 5, sy + 13, x + 4, sy + 10], "#e9e4c9");
  }
  // Eye socket and yellow eye stay visible at the voyage's pixel scale.
  poly(c, [sx + 1, sy - 13, sx + 5, sy - 19, sx + 17, sy - 18,
    sx + 22, sy - 12, sx + 17, sy - 6, sx + 5, sy - 6], "#153f4d");
  circle(c, sx + 11, sy - 12, 5, "#e5b85d");
  circle(c, sx + 10, sy - 12, 2, "#122f38");
  R(c, sx + 9, sy - 14, 1, 1, "#fff2ca");
  // An overhanging armored brow gives the eye a sharper, predatory profile.
  poly(c, [sx + 3, sy - 19, sx + 19, sy - 18, sx + 20, sy - 14,
    sx + 13, sy - 15, sx + 5, sy - 13], "#174b5b");
  R(c, sx - 10, sy - 6, 3, 2, "#174b57");
  for (let g = 0; g < 3; g++) line(c, sx + 24 + g * 3, sy - 8, sx + 22 + g * 3, sy + 2, "#1b5966", 2);
  // Whiskers trail out in front of the mouth, reinforcing its aquatic profile.
  line(c, sx - 14, sy - 1, sx - 26, sy - 5, "#a8cbb2");
  line(c, sx - 26, sy - 5, sx - 32, sy - 3, "#a8cbb2");
  line(c, sx - 14, sy + 6, sx - 27, sy + 12, "#a8cbb2");
}
