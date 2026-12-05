import { circle, line, poly, R, type Env } from "./sagas";
import { wanoDragonX } from "./voyage-motion";

/** One Azure Dragon, drawn as layered pixel art rather than repeated sprites. */
export function drawWanoDragon({ c, W, gy, t }: Env) {
  // The whole dragon flies forward; wrap only after the tail leaves view.
  const x = wanoDragonX(W, t);
  const y = Math.max(34, gy * 0.25) + Math.sin(t / 2200) * 1.5;
  const body = (k: number) => ({
    x: x - 12 - k * 5,
    y: y + 13 + Math.sin(k * 0.25 - t / 1800) * 8,
    r: Math.max(0.5, (11 - k * 0.2) * Math.min(1, (34 - k) / 6)),
  });
  const top: number[] = [], bottom: number[] = [], innerTop: number[] = [], innerBottom: number[] = [], belly: number[] = [];
  for (let k = 0; k <= 34; k++) {
    const p = body(k);
    top.push(p.x, p.y - p.r);
    bottom.unshift(p.x, p.y + p.r);
    innerTop.push(p.x, p.y - p.r + 2);
    innerBottom.unshift(p.x, p.y + p.r - 2);
    belly.unshift(p.x, p.y + p.r - 1);
  }
  // The connected, tapering body has a dark outline and a warm plated belly.
  poly(c, [...top, ...bottom], "#122b43");
  poly(c, [...innerTop, ...innerBottom], "#16629b");
  const bellyTop: number[] = [];
  for (let k = 0; k <= 34; k++) {
    const p = body(k);
    bellyTop.push(p.x, p.y + p.r - Math.min(5, p.r * 1.2));
  }
  poly(c, [...bellyTop, ...belly], "#d3aa68");
  for (let k = 3; k < 34; k += 3) {
    const p = body(k);
    R(c, p.x - 2, p.y - p.r + 3, 3, 2, "#388ec0");
    R(c, p.x + 1, p.y - p.r + 5, 3, 2, "#0e4e82");
    line(c, p.x, p.y + p.r - 5, p.x - 1, p.y + p.r - 1, "#9d794b");
    if (k % 6 === 3) poly(c, [p.x - 4, p.y - p.r + 2, p.x, p.y - p.r - 4, p.x + 4, p.y - p.r + 2], "#182638");
  }
  // Two clawed limbs sit behind the head and belly.
  for (const k of [7, 20]) {
    const p = body(k);
    line(c, p.x, p.y + 3, p.x + 3, p.y + 13, "#122b43", 4);
    line(c, p.x + 3, p.y + 13, p.x + 10, p.y + 16, "#236d9d", 3);
    for (let toe = 0; toe < 3; toe++) R(c, p.x + 8 + toe * 2, p.y + 16, 1, 3, "#f5dfad");
  }

  // Black flame-like mane, with the curved ivory horns in front of it.
  poly(c, [x - 17, y - 13, x - 22, y - 25, x - 13, y - 20, x - 11, y - 31, x - 4, y - 23,
    x, y - 32, x + 5, y - 23, x + 12, y - 31, x + 14, y - 20, x + 22, y - 25, x + 18, y - 12,
    x + 25, y - 8, x + 18, y - 3, x + 24, y + 4, x + 16, y + 4, x + 20, y + 14, x + 10, y + 11,
    x + 8, y + 21, x, y + 16, x - 8, y + 21, x - 10, y + 11, x - 20, y + 14, x - 16, y + 4,
    x - 24, y + 4, x - 18, y - 3, x - 25, y - 8], "#17202d");
  // Sweeping horns curl upward instead of reading as straight antennae.
  poly(c, [x - 12, y - 15, x - 19, y - 14, x - 28, y - 17, x - 33, y - 24, x - 32, y - 31,
    x - 28, y - 25, x - 24, y - 22, x - 18, y - 22, x - 14, y - 24], "#b68a55");
  poly(c, [x + 12, y - 15, x + 19, y - 14, x + 28, y - 17, x + 33, y - 24, x + 32, y - 31,
    x + 28, y - 25, x + 24, y - 22, x + 18, y - 22, x + 14, y - 24], "#b68a55");
  line(c, x - 30, y - 27, x - 26, y - 21, "#f1daa5", 2);
  line(c, x + 30, y - 27, x + 26, y - 21, "#f1daa5", 2);

  // Angular blue face, brows and narrow gold eyes.
  poly(c, [x - 14, y - 16, x - 8, y - 20, x, y - 17, x + 8, y - 20, x + 14, y - 16,
    x + 15, y - 5, x + 11, y + 4, x + 8, y + 11, x, y + 15, x - 8, y + 11, x - 11, y + 4, x - 15, y - 5], "#154875");
  poly(c, [x - 12, y - 15, x - 6, y - 17, x, y - 14, x + 6, y - 17, x + 12, y - 15,
    x + 12, y - 5, x + 8, y + 5, x, y + 11, x - 8, y + 5, x - 12, y - 5], "#247bb4");
  poly(c, [x - 13, y - 11, x - 3, y - 8, x - 4, y - 5, x - 12, y - 7], "#122d43");
  poly(c, [x + 13, y - 11, x + 3, y - 8, x + 4, y - 5, x + 12, y - 7], "#122d43");
  R(c, x - 10, y - 8, 5, 2, "#f2c55a");
  R(c, x + 5, y - 8, 5, 2, "#f2c55a");
  R(c, x - 7, y - 8, 1, 2, "#17202d");
  R(c, x + 6, y - 8, 1, 2, "#17202d");
  R(c, x - 2, y - 15, 4, 2, "#5da7c5");
  R(c, x - 1, y - 12, 2, 5, "#4b9ac0");
  // Snarling jaw, fangs and a broad muzzle; no flat smiling face.
  poly(c, [x - 10, y + 1, x + 10, y + 1, x + 8, y + 12, x, y + 17, x - 8, y + 12], "#102435");
  poly(c, [x - 8, y + 4, x + 8, y + 4, x + 6, y + 11, x, y + 14, x - 6, y + 11], "#743b40");
  poly(c, [x - 10, y - 2, x - 6, y - 6, x + 6, y - 6, x + 10, y - 2, x + 8, y + 3, x - 8, y + 3], "#4c9bc2");
  R(c, x - 6, y - 2, 3, 2, "#164871");
  R(c, x + 3, y - 2, 3, 2, "#164871");
  for (const dx of [-7, -3, 2, 6]) R(c, x + dx, y + 3, 2, 3, "#f6e8c8");
  R(c, x - 5, y + 10, 2, 2, "#f6e8c8");
  R(c, x + 3, y + 10, 2, 2, "#f6e8c8");
  // Long dark whiskers frame the face without becoming extra dragons.
  line(c, x - 9, y + 1, x - 20, y + 3, "#101e2d");
  line(c, x - 20, y + 3, x - 27, y + 11, "#101e2d");
  line(c, x + 9, y + 1, x + 20, y + 3, "#101e2d");
  line(c, x + 20, y + 3, x + 27, y + 11, "#101e2d");
  circle(c, x, y - 17, 1, "#81c7d8");
}
