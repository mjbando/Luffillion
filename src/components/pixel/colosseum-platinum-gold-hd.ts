import type { Pose, RunnerSprite } from "./kit";
import { SculptCanvas } from "./hd-sculpt";
import { epicAura } from "./epic-hd";

function finishTierSprite(c: SculptCanvas, ink: string, tier: "epic" | "rare", accent: string, frame: number): RunnerSprite {
  c.outline(ink);
  if (tier === "epic") {
    const body = c.p.cells.map((row) => row.map((px) => px !== "."));
    const before = c.p.cells.map((row) => row.slice());
    const pad = epicAura(c.p, body, accent, frame);
    const layers = {
      body: c.p.cells.map((row, y) => row.map((px, x) => ((before[y - pad]?.[x - pad] ?? ".") === "." ? "." : px)).join("")),
      aura: c.p.cells.map((row, y) => row.map((px, x) => ((before[y - pad]?.[x - pad] ?? ".") === "." ? px : ".")).join("")),
    };
    return { ...c.p.finish(Math.floor(c.W / 2) - 4 + pad, 2 + pad), scale: 2, layers };
  }
  const done = c.p.finish(Math.floor(c.W / 2) - 4, 2);
  return { ...done, scale: 2 };
}

function makeTierSet(tier: "epic" | "rare", accent: string, ink: string, W: number, H: number, draw: (c: SculptCanvas, step: number) => void) {
  const hdCache = new Map<string, RunnerSprite>();
  const runCache = new Map<Pose, RunnerSprite>();
  const hd = (frame = 0, pose: Pose = -1): RunnerSprite => {
    const key = `${pose}:${frame}`;
    let s = hdCache.get(key);
    if (!s) {
      const c = new SculptCanvas(W, H);
      draw(c, pose === -1 ? 0 : pose === 0 ? -2 : 2);
      s = finishTierSprite(c, ink, tier, accent, frame);
      hdCache.set(key, s);
    }
    return s;
  };
  const runner = (pose: Pose): RunnerSprite => {
    let s = runCache.get(pose);
    if (!s) {
      const src = hd(0, pose);
      const body = src.layers?.body ?? src.rows;
      const rows: string[] = [];
      for (let y = 0; y < src.height; y += 2) {
        let row = "";
        for (let x = 0; x < src.width; x += 2) {
          const fg = [body[y]?.[x], body[y]?.[x + 1], body[y + 1]?.[x], body[y + 1]?.[x + 1]].find((px) => px && px !== ".");
          row += fg ?? src.rows[y]?.[x] ?? ".";
        }
        rows.push(row);
      }
      s = { width: rows[0]?.length ?? 0, height: rows.length, rows, palette: src.palette, goldHat: { x: Math.floor(src.goldHat.x / 2), y: Math.floor(src.goldHat.y / 2) } };
      runCache.set(pose, s);
    }
    return s;
  };
  return { hd, runner };
}

/* ============================================================================
 * 1. PLATINUM — REBECCA ("colosseum-rebecca")
 *    Ref ("Rebecca_Anime_Infobox.webp"): Warm peach skin, dark-lashed warm
 *    brown eyes, woven rose-pink crown braids + bangs + white ribbon bows,
 *    sculpted golden-amber tiered ruffled Dressrosa gown + rose Epic aura!
 * ============================================================================ */
export const rebeccaColosseumSprites = makeTierSet("epic", "#f472b6", "#18101c", 68, 78, (c, step) => {
  const cx = 34;
  const skHi = "#ffece0", skL = "#f8cdb2", sk = "#e5ac8a", skSh = "#be7e5c";
  const gHi = "#fef08a", gL = "#fcd34d", g = "#f59e0b", gSh = "#d97706", gDk = "#92400e";
  const hHi = "#fce7f3", hL = "#f9a8d4", h = "#ec6b9e", hDk = "#be3e72";

  // 1. Back Pink Braid Tail Peeking Behind Right Waist + Subtle White Hair Ribbons!
  c.disc(26, 35, 2.2, hDk).disc(25, 38, 2.0, h).set(25, 37, hL);
  c.poly([[25, 18], [22, 20], [24, 22], [27, 20]], "#ffffff");
  c.poly([[43, 18], [46, 20], [44, 22], [41, 20]], "#e2e8f0");

  // 2. Slender Legs Peeking Beneath Tiered Golden Skirt
  const ls = Math.round(step * 0.5);
  c.rect(30 + ls, 66, 3, 7, skL).rect(35 - ls, 66, 3, 7, sk);
  c.rect(29 + ls, 72, 5, 3, gDk).rect(35 - ls, 72, 5, 3, gDk);

  // 3. Flowing Bell-Shaped Golden-Amber Tiered Ruffled Dressrosa Gown!
  c.poly([[29, 39], [39, 39], [50, 66], [18, 66]], g);
  c.poly([[29, 39], [34, 39], [32, 65], [19, 65]], gL);
  c.poly([[37, 39], [39, 39], [49, 65], [42, 65]], gSh);
  // Subtle vertical fabric fold creases
  c.line(27, 43, 24, 62, gSh).line(40, 43, 43, 62, gDk);
  // Tier 1 & Tier 2 scalloped skirt ruffles with crisp dark-amber shadow under-folds!
  for (let rx = 19; rx <= 49; rx += 4) {
    c.disc(rx, 55.2, 2.4, gDk).disc(rx, 54.3, 2.1, rx < 34 ? gHi : gL);
    c.disc(rx - 1, 65.2, 2.6, gDk).disc(rx - 1, 64.2, 2.2, rx < 34 ? gL : g);
  }
  // Cinched Sweetheart Bodice + Waist Peplum Ruffle + Center Vertical Frill Plisse!
  c.poly([[27, 27], [41, 27], [39, 39], [29, 39]], g);
  c.poly([[27, 27], [34, 27], [33, 39], [29, 39]], gL);
  c.line(28, 31, 32, 32, gSh).line(36, 32, 40, 31, gDk); // bust contour
  for (let rx = 25; rx <= 43; rx += 3) c.disc(rx, 39.5, 2.0, gDk).disc(rx, 38.8, 1.7, gHi);
  for (let fy = 27; fy <= 38; fy += 2) c.disc(cx, fy, 1.4, gHi).set(cx + 1, fy, gSh);

  // 4. Slender Feminine Neck, Rounded Bare Peach Shoulders & Graceful Bare Arms!
  c.rect(32, 21, 4, 5, sk).span(22, 32, 35, skSh); // slender neck w/ soft chin shadow
  c.poly([[26, 25], [42, 25], [40, 28], [28, 28]], skL); // smooth bare collarbone chest
  c.span(25, 28, 33, skHi).set(34, 26, sk); // gentle collarbone highlight
  // Delicate 1px golden dress straps (like Rebecca_Anime_Infobox.webp!)
  c.line(29, 25, 29, 28, gL).line(39, 25, 39, 28, g);
  for (let tx = 28; tx <= 40; tx += 3) c.disc(tx, 27.6, 1.3, gHi);
  // Smooth bare shoulders & natural arms (welcoming right hand + relaxed left hand)
  c.curve(26, 26, 21, 33, 16, 39, 2.2, 1.8, skL, skHi, skSh);
  c.poly([[16, 38], [13, 40], [14, 41], [17, 40]], skL);
  c.curve(42, 26, 45, 34, 46, 41, 2.2, 1.8, sk, skL, skSh);

  // 5. Expressive Anime Face & Woven Rose-Pink Crown Braids!
  c.disc(cx, 13, 7.5, h);
  for (const [bx, by] of [[27, 11], [26, 14], [27, 17], [41, 11], [42, 14], [41, 17]]) {
    c.disc(bx, by, 2.0, bx < cx ? hL : hDk).set(bx - 1, by - 1, hHi);
  }
  c.shadedEllipse(cx, 15.5, 5.8, 5.8, [skHi, skL, sk, skSh]);
  // Soft rose-pink bangs & cheek-framing side locks!
  c.poly([[28, 10], [40, 10], [40, 13], [38, 11], [36, 13], [34, 11], [32, 13], [30, 11], [28, 13]], hL);
  c.span(9, 30, 38, hHi);
  c.line(28, 13, 28, 20, h).line(40, 13, 40, 20, hDk);
  // Crisp anime eyes + rosy cheek blush + gentle warm smile!
  c.span(14, 30, 32, "#18101c").span(14, 36, 38, "#18101c");
  c.rect(30, 15, 2, 2, "#6b2c1a").rect(36, 15, 2, 2, "#6b2c1a");
  c.set(30, 15, "#ffffff").set(36, 15, "#ffffff");
  c.set(29, 17, "#f497a9").set(39, 17, "#f497a9");
  c.span(19, 33, 35, "#c96272");
});

/* ============================================================================
 * 2. PLATINUM — SAI ("colosseum-sai")
 *    Ref: Spiky black hair + red headband, white pleated neck ruff, dark green
 *    cape, bare chest with "13" tattoo, red sash, yellow/blue striped pants,
 *    and tall bisento polearm!
 * ============================================================================ */
export const saiColosseumSprites = makeTierSet("epic", "#38bdf8", "#110d18", 68, 76, (c, step) => {
  const cx = 34;
  // 1. Dark Forest-Green Cape Flowing Behind Body
  c.poly([[18, 22], [50, 22], [56, 62], [12, 62]], "#14532d");
  c.poly([[18, 22], [25, 22], [20, 61], [13, 61]], "#1f6f43");

  // 2. Baggy Horizontal Yellow-and-Blue Striped Pants + Brown Cuffed Boots!
  for (const [lx, sh] of [[22 + step, -1], [36 - step, 1]] as const) {
    c.shadedEllipse(lx + 5, 55, 6.2, 8.5, ["#eab308", "#eab308", "#ca8a04", "#1d4ed8"]);
    for (let y = 47; y <= 62; y++) {
      const w = y < 50 || y > 60 ? 8 : 11;
      const x0 = lx + 5 - Math.floor(w / 2);
      c.span(y, x0, x0 + w, Math.floor((y - 47) / 3) % 2 === 0 ? (sh === -1 ? "#facc15" : "#eab308") : "#1d4ed8");
    }
    c.rect(lx + 2, 63, 7, 8, "#57331d").span(64, lx + 2, lx + 8, "#cbd5e1");
  }

  // 3. Bare Tan Torso + "13" Rib Tattoo + Crimson Knotted Sash!
  c.shadedEllipse(cx, 35, 10.5, 11.5, ["#f6c8a0", "#e3a778", "#c88758", "#9c623b"]);
  c.line(27, 32, 33, 33, "#9c623b").line(35, 33, 41, 32, "#9c623b");
  // Iconic black "13" Happo Navy tattoo on left ribs (viewer's right)!
  c.line(38, 37, 38, 41, "#110d18").span(37, 40, 42, "#110d18").span(39, 40, 42, "#110d18").span(41, 40, 42, "#110d18").set(42, 38, "#110d18").set(42, 40, "#110d18");
  // Crimson waist sash + hanging center knot
  c.rect(24, 44, 20, 4, "#dc2626").span(44, 25, 43, "#f87171");
  c.poly([[32, 46], [36, 46], [38, 56], [31, 56]], "#dc2626");

  // 4. Big White Pleated Neck Ruff Collar!
  for (let rx = 21; rx <= 47; rx += 3) {
    c.disc(rx, 23, 2.8, "#94a3b8").disc(rx, 22.3, 2.2, "#f8fafc");
  }

  // 5. Fierce Square-Jawed Scowl + Spiky Black Hair & Red Headband!
  c.shadedEllipse(cx, 15, 6.0, 6.2, ["#f6c8a0", "#e3a778", "#c88758", "#9c623b"]);
  c.poly([[27, 11], [25, 6], [29, 8], [32, 4], [35, 8], [39, 4], [40, 8], [43, 6], [41, 11]], "#18181b");
  c.span(11, 28, 40, "#dc2626"); // red headband
  c.span(13, 30, 32, "#ffffff").span(13, 36, 38, "#ffffff").set(31, 13, "#110d18").set(37, 13, "#110d18");
  c.rect(30, 16, 8, 3, "#110d18").rect(31, 17, 6, 2, "#ffffff"); // wide bared teeth!

  // 6. Muscular Arms + Diagonal Steel Bisento Polearm Across Chest!
  c.curve(23, 26, 19, 34, 28, 36, 3.0, 2.6, "#e3a778", "#f6c8a0");
  c.curve(45, 26, 49, 36, 48, 45, 3.0, 2.6, "#c88758");
  // Long red-brown polearm shaft + curved gleaming silver bisento blade + white cord tassel!
  c.line(13, 64, 48, 13, "#7c2d12").line(14, 64, 49, 13, "#9a3412");
  c.poly([[47, 15], [56, 2], [58, 7], [51, 18]], "#cbd5e1");
  c.line(48, 14, 56, 2, "#ffffff");
  c.disc(46, 17, 1.8, "#fef08a").line(46, 18, 45, 24, "#f8fafc");
});

/* ============================================================================
 * 3. PLATINUM — HAJRUDIN ("colosseum-hajrudin")
 *    Ref: Crested olive-bronze gladiator helm, long wild black mane, beard,
 *    bare giant torso, MASSIVE olive/iron barrel gauntlets, brown Roman kilt!
 * ============================================================================ */
export const hajrudinColosseumSprites = makeTierSet("epic", "#f59e0b", "#120d16", 74, 78, (c, step) => {
  const cx = 37;
  // 1. Massive Wild Spiky Black Mane Billowing Behind Shoulders!
  c.poly([[24, 12], [52, 10], [66, 18], [64, 34], [60, 44], [18, 34], [16, 20]], "#18181b");
  c.poly([[48, 12], [65, 19], [56, 24], [64, 31], [54, 36]], "#27272a");

  // 2. Muscular Giant Legs + Tall Dark-Brown Boots + Roman Pteruges Kilt & Gold Buckle!
  for (const [lx, d] of [[25 + step, -1], [43 - step, 1]] as const) {
    c.rect(lx, 52, 7, 12, d === -1 ? "#d99b72" : "#b87a52");
    c.rect(lx - 1, 63, 9, 10, "#3b2316").span(63, lx, lx + 7, "#5c3824");
  }
  c.rect(25, 45, 24, 4, "#3b2316");
  for (let kx = 25; kx <= 46; kx += 5) c.rect(kx, 48, 4, 7, "#4a2c1d");
  c.ellipse(cx, 47, 3.2, 2.2, "#fde047").ellipse(cx, 47, 1.8, 1.2, "#eab308"); // gold oval belt buckle!

  // 3. Broad Bare Muscular Giant Chest & 6-Pack Abs!
  c.shadedEllipse(cx, 32, 14.5, 13.5, ["#f6c6a0", "#df9e73", "#c28056", "#965b38"]);
  c.line(27, 31, 35, 32, "#965b38").line(39, 32, 47, 31, "#965b38").line(cx, 28, cx, 44, "#965b38");
  for (const ay of [36, 40]) c.span(ay, 33, 36, "#965b38").span(ay, 38, 41, "#965b38");

  // 4. Bearded Face + Crested Olive-Bronze Gladiator Helmet!
  c.shadedEllipse(cx, 16, 5.5, 6.2, ["#f6c6a0", "#df9e73", "#c28056", "#965b38"]);
  c.poly([[32, 18], [42, 18], [40, 23], [34, 23]], "#18181b"); // black beard & mustache
  c.span(19, 35, 39, "#df9e73");
  // Crested olive-bronze gladiator helm + brow visor!
  c.shadedEllipse(cx, 11, 6.5, 4.5, ["#d9dfc0", "#a6ad88", "#787f5e", "#4d523b"]);
  c.span(13, 30, 44, "#4d523b").span(14, 32, 35, "#ffffff").span(14, 39, 42, "#ffffff");
  c.poly([[34, 2], [38, 2], [41, 8], [33, 8]], "#a6ad88").line(35, 2, 35, 8, "#d9dfc0");

  // 5. ENORMOUS Olive-Steel Triple-Banded Barrel Gauntlets!
  const drawBarrelGauntlet = (gx: number, side: -1 | 1) => {
    c.curve(cx + side * 12, 26, gx, 31, gx, 36, 4.5, 5.0, "#df9e73", "#f6c6a0");
    // Spiked dark-iron buckler on right forearm (viewer's left)
    if (side === -1) c.disc(gx - 4, 43, 5.5, "#3f3f46").disc(gx - 4, 43, 3.8, "#71717a");
    c.rect(gx - 6, 36, 13, 15, "#9ca37c");
    c.rect(gx - 5, 36, 5, 15, "#bec49d");
    // Dark riveted iron bands
    for (const by of [37, 43, 49]) {
      c.rect(gx - 7, by, 15, 2, "#27272a");
      c.set(gx - 4, by, "#cbd5e1").set(gx, by, "#cbd5e1").set(gx + 4, by, "#cbd5e1");
    }
    // Padded iron-knuckle giant fists!
    c.shadedEllipse(gx, 54, 6.2, 4.8, ["#e2e8f0", "#cbd5e1", "#a16207", "#78350f"]);
  };
  drawBarrelGauntlet(15, -1);
  drawBarrelGauntlet(59, 1);
});

/* ============================================================================
 * 4. PLATINUM — IDEO ("colosseum-ideo")
 *    Ref: Towering sky-high V-shaped black/crimson Longarm shoulder pillars,
 *    oversized red boxing gloves, high ponytail, "++" chest tattoo, green "+"
 *    cross belt buckle, black/red pants, white knee pads & shin wraps!
 * ============================================================================ */
export const ideoColosseumSprites = makeTierSet("epic", "#ef4444", "#120c18", 72, 78, (c, step) => {
  const cx = 36;
  // 1. ICONIC LONGARM TRIBE SKY-HIGH V-SHAPED BLACK/RED SHOULDER TOWERS!
  // Left & Right towering double-jointed arm pillars rising to y=3!
  c.poly([[26, 28], [16, 4], [8, 8], [12, 36], [22, 32]], "#1c1318");
  c.poly([[46, 28], [56, 4], [64, 8], [60, 36], [50, 32]], "#1c1318");
  c.line(15, 6, 11, 34, "#dc2626").line(57, 6, 61, 34, "#dc2626"); // crimson trim stripes!

  // 2. Black/Crimson Pants + White Rounded Knee Pads + White Shin/Foot Wraps!
  for (const [lx, sh] of [[25 + step, -1], [40 - step, 1]] as const) {
    c.rect(lx, 46, 7, 13, "#181520");
    c.line(lx + 3, 47, lx + 3, 58, "#dc2626").span(49, lx + 1, lx + 5, "#dc2626");
    c.rect(lx, 56, 7, 4, "#e2e8f0").span(57, lx + 1, lx + 5, "#ffffff"); // white knee pad!
    c.rect(lx + 1, 60, 5, 11, "#f1f5f9"); // white martial-arts shin wraps!
    for (let wy = 62; wy <= 69; wy += 2) c.span(wy, lx + 1, lx + 5, "#cbd5e1");
    c.span(71, lx, lx + 6, sh === -1 ? "#f6c8a0" : "#dfa276");
  }

  // 3. Bare Ripped Torso + "++" Pec Tattoos + Green "+" Cross Belt Buckle!
  c.shadedEllipse(cx, 35, 9.5, 10.5, ["#ffe2c6", "#f5c299", "#dc9e72", "#ae714a"]);
  c.line(cx, 30, cx, 43, "#ae714a");
  // Twin black "+" cross tattoos on left pec!
  c.span(31, 38, 40, "#120c18").line(39, 30, 39, 32, "#120c18");
  c.span(31, 42, 44, "#120c18").line(43, 30, 43, 32, "#120c18");
  // Brown leather belt + green/white "+" cross oval buckle
  c.rect(26, 43, 20, 4, "#78350f");
  c.ellipse(cx, 45, 4.2, 2.5, "#e2e8f0").ellipse(cx, 45, 3.0, 1.7, "#10b981");
  c.span(45, 34, 38, "#ffffff").line(cx, 44, cx, 46, "#ffffff");

  // 4. High Ponytail, Sharp Eyeliner & Chinstrap Beard!
  // Spiky high ponytail behind head + gold band
  c.poly([[32, 11], [23, 3], [28, 12], [22, 9], [30, 15]], "#27243d");
  c.disc(31, 11, 1.5, "#fde047");
  c.shadedEllipse(cx, 18, 5.5, 6.0, ["#ffe2c6", "#f5c299", "#dc9e72", "#ae714a"]);
  c.poly([[30, 12], [42, 12], [42, 16], [36, 14], [30, 16]], "#27243d");
  c.span(17, 32, 34, "#ffffff").span(17, 38, 40, "#ffffff").set(33, 17, "#120c18").set(39, 17, "#120c18");
  c.line(31, 21, 35, 23, "#27243d").line(41, 21, 37, 23, "#27243d"); // chinstrap
  c.span(20, 34, 38, "#120c18");

  // 5. Forearms Folding Inward Into Oversized Crimson Boxing Gloves!
  c.curve(12, 34, 18, 34, 24, 29, 3.2, 3.0, "#1c1318", "#dc2626");
  c.curve(60, 34, 54, 34, 48, 29, 3.2, 3.0, "#1c1318", "#dc2626");
  c.shadedEllipse(25, 28, 5.4, 4.8, ["#fecaca", "#f87171", "#dc2626", "#991b1b"]);
  c.shadedEllipse(47, 28, 5.4, 4.8, ["#fecaca", "#f87171", "#dc2626", "#991b1b"]);
});

/* ============================================================================
 * 5. GOLD — BELLAMY ("colosseum-bellamy")
 *    Ref: Spiky blonde hair, long navy-and-gold coat + huge gold epaulets,
 *    pink tank top, crossed muscular arms, green sash, white cropped pants!
 * ============================================================================ */
export const bellamyColosseumSprites = makeTierSet("rare", "#facc15", "#120e1a", 68, 76, (c, step) => {
  const cx = 34;
  // 1. Long Royal-Navy Coat with Gold Trim & Big Golden Fringe Epaulets!
  c.poly([[17, 22], [51, 22], [58, 66], [46, 67], [34, 50], [22, 67], [10, 66]], "#172554");
  c.poly([[17, 22], [25, 22], [21, 66], [11, 65]], "#1e3a8a");
  c.poly([[43, 22], [51, 22], [57, 65], [47, 66]], "#1e3a8a");
  c.line(24, 22, 21, 66, "#eab308").line(44, 22, 47, 66, "#eab308");
  // Golden fringe epaulets on both shoulders!
  c.rect(16, 21, 8, 4, "#fde047").span(24, 16, 23, "#ca8a04");
  c.rect(44, 21, 8, 4, "#fde047").span(24, 44, 51, "#ca8a04");

  // 2. White Cropped Trousers + Chunky Brown Cuffed Boots + Long Olive-Green Sash!
  for (const [lx, sh] of [[25 + step, -1], [37 - step, 1]] as const) {
    c.rect(lx, 44, 6, 17, sh === -1 ? "#f8fafc" : "#e2e8f0");
    c.rect(lx + 1, 61, 4, 5, "#d99b72");
    c.rect(lx - 1, 65, 8, 7, "#45271d").span(65, lx, lx + 6, "#5c3528");
  }
  // Olive-green waist sash + bronze buckle + long hanging sash tail
  c.rect(25, 41, 18, 5, "#2f5233").rect(31, 42, 5, 3, "#b45309");
  c.poly([[36, 44], [41, 44], [43, 60], [38, 60]], "#2f5233");

  // 3. Pink Tank Top + Crossed Muscular Arms (with red bicep tattoo bands)!
  c.poly([[26, 24], [42, 24], [41, 41], [27, 41]], "#ec7ba4");
  c.poly([[27, 24], [34, 24], [33, 41], [27, 41]], "#f49cbb");
  // Crossed muscular tan arms across chest!
  c.curve(24, 26, 28, 33, 42, 32, 3.0, 2.6, "#d99b72", "#f2bc94");
  c.curve(44, 26, 40, 34, 26, 33, 3.0, 2.6, "#c28258", "#d99b72");
  c.line(24, 28, 27, 28, "#b91c1c").line(41, 28, 44, 28, "#b91c1c"); // red bicep tattoos!

  // 4. Scarred Cocky Grinning Face + Spiky Golden-Blonde Hair!
  c.shadedEllipse(cx, 15, 5.8, 6.2, ["#f2bc94", "#d99b72", "#c28258", "#995f3b"]);
  c.line(31, 11, 34, 13, "#991b1b"); // forehead scar
  c.poly([[27, 12], [26, 7], [30, 8], [32, 4], [35, 7], [38, 4], [40, 8], [43, 7], [41, 12]], "#facc15");
  c.poly([[29, 8], [35, 5], [37, 10], [29, 10]], "#fef08a");
  c.span(14, 30, 32, "#ffffff").span(14, 36, 38, "#ffffff").set(31, 14, "#120e1a").set(37, 14, "#120e1a");
  c.span(18, 31, 37, "#ffffff").span(19, 31, 37, "#120e1a");
});

/* ============================================================================
 * 6. GOLD — SULEIMAN ("colosseum-suleiman")
 *    Ref: Black skull-crest bicorne + pale-mint plume, long double-breasted
 *    dark-plum greatcoat with horizontal gold frog-buttons, chest medals,
 *    black fur cuff + white glove gripping his gold-hilted saber!
 * ============================================================================ */
export const suleimanColosseumSprites = makeTierSet("rare", "#94a3b8", "#110c18", 66, 76, (c, step) => {
  const cx = 33;
  // 1. Dark-Navy Trousers + Long Flaring Double-Breasted Plum Greatcoat!
  c.rect(26 + step, 50, 5, 21, "#0f172a").rect(35 - step, 50, 5, 21, "#0f172a");
  c.poly([[22, 22], [44, 22], [53, 69], [42, 69], [36, 47], [30, 47], [24, 69], [13, 69]], "#581c3c");
  c.poly([[22, 22], [33, 22], [32, 47], [23, 68], [14, 68]], "#73244f");
  // Horizontal gold frog-buttons + chest star medal & rosette!
  for (const by of [26, 30, 34, 38, 42]) {
    c.span(by, 30, 36, "#ca8a04").set(30, by, "#fef08a").set(36, by, "#fef08a");
  }
  for (const [bx, by] of [[27, 50], [24, 57], [21, 64], [39, 50], [42, 57], [45, 64]]) c.disc(bx, by, 1.1, "#fef08a");
  c.disc(26, 33, 1.8, "#fde047").disc(26, 38, 1.5, "#f59e0b").line(26, 39, 26, 41, "#38bdf8");

  // 2. Arms: Right hand in coat pocket, Left black-fur cuff + white glove gripping Gold-Hilted Saber!
  c.curve(22, 25, 18, 34, 22, 41, 2.8, 2.4, "#73244f");
  c.curve(44, 25, 48, 36, 50, 45, 2.8, 2.4, "#581c3c");
  c.disc(50, 45, 2.8, "#18181b"); // black fur cuff
  c.rect(49, 47, 4, 4, "#f8fafc"); // white glove
  // Gold knuckle-bow saber extending lower-right!
  c.disc(51, 49, 2.4, "#eab308").line(52, 50, 62, 68, "#e2e8f0").line(53, 50, 63, 68, "#1e293b");

  // 3. Grim Scarred Face, Dark Wavy Hair, Gold Skull Cap & Tall Pale-Mint Plume!
  // Pale-mint feather plume behind right side of hat
  for (const [px, py] of [[40, 6], [43, 10], [44, 15], [42, 19]]) c.disc(px, py, 3.2, "#bbf7d0").disc(px - 0.5, py - 0.5, 2.0, "#ecfdf5");
  c.shadedEllipse(cx, 16, 5.5, 6.0, ["#f5d0b5", "#dfb193", "#be8e70", "#96684d"]);
  c.poly([[26, 11], [40, 11], [42, 16], [39, 13], [27, 13], [24, 16]], "#18181b");
  c.line(29, 15, 37, 15, "#96684d"); // horizontal nose-bridge scar!
  c.span(14, 30, 32, "#ffffff").span(14, 35, 37, "#ffffff").set(31, 14, "#110c18").set(36, 14, "#110c18");
  c.span(19, 31, 35, "#110c18");
  // Black military cap with gold skull-cross emblem!
  c.poly([[25, 11], [28, 5], [38, 5], [41, 11]], "#18181b");
  c.rect(28, 7, 10, 3, "#eab308").disc(cx, 8, 1.5, "#18181b").set(cx, 8, "#ffffff");
});

/* ============================================================================
 * 7. GOLD — BLUE GILLY ("colosseum-blue-gilly")
 *    Ref: Wavy royal-blue hair, open black jacket with orange figure-8 rings
 *    & pink lining, purple thigh swirl tattoo, ULTRA-LONG Longleg legs,
 *    black knee pads with pink "X"s, white shin wraps!
 * ============================================================================ */
export const blueGillyColosseumSprites = makeTierSet("rare", "#38bdf8", "#110d1a", 64, 78, (c, step) => {
  const cx = 32;
  // 1. ULTRA-LONG Longleg Tribe Martial-Arts Legs (y=36..74)!
  for (const [lx, sh] of [[24 + step, -1], [35 - step, 1]] as const) {
    // Upper muscular thigh + purple swirl tattoo on right leg (viewer's right)
    c.rect(lx, 37, 5, 14, sh === -1 ? "#f6c8a0" : "#e0a679");
    if (sh === 1) c.line(lx + 2, 40, lx + 4, 45, "#701a75").set(lx + 2, 43, "#701a75");
    // Black knee pad with bright hot-pink "X"!
    c.rect(lx, 50, 5, 6, "#18181b");
    c.line(lx + 1, 51, lx + 3, 54, "#ec4899").line(lx + 3, 51, lx + 1, 54, "#ec4899");
    // Lower shin + white martial-arts shin wraps + dark shoe!
    c.rect(lx + 1, 56, 4, 6, "#e0a679");
    c.rect(lx + 1, 62, 4, 8, "#f8fafc").span(65, lx + 1, lx + 4, "#cbd5e1");
    c.rect(lx, 70, 6, 4, "#292524");
  }
  // Studded black briefs
  c.poly([[24, 34], [40, 34], [36, 39], [28, 39]], "#18181b");
  for (let sx = 26; sx <= 38; sx += 3) c.set(sx, 35, "#fde047");

  // 2. Compact Ripped Upper Torso + Open Black/Orange-Patterned Jacket (with pink lining)!
  c.poly([[22, 18], [42, 18], [44, 34], [20, 34]], "#18181b");
  c.line(25, 19, 24, 34, "#ec4899").line(39, 19, 40, 34, "#ec4899"); // hot-pink inner lining!
  c.poly([[27, 19], [37, 19], [36, 34], [28, 34]], "#f6c8a0");
  c.line(cx, 23, cx, 33, "#b87e56");
  // Orange figure-8 pattern on jacket sleeves & lapels!
  c.curve(22, 20, 16, 27, 17, 35, 2.4, 2.0, "#18181b");
  c.curve(42, 20, 49, 25, 42, 33, 2.4, 2.0, "#18181b");
  for (const [ox, oy] of [[23, 22], [22, 28], [17, 28], [41, 22], [42, 28], [46, 25]]) {
    c.set(ox, oy, "#f97316").set(ox, oy + 1, "#fbbf24");
  }

  // 3. Wide Grin + Wavy Royal-Blue Hair!
  c.shadedEllipse(cx, 12, 4.8, 5.2, ["#ffe2c6", "#f6c8a0", "#e0a679", "#b87e56"]);
  c.poly([[26, 9], [28, 5], [36, 5], [38, 9], [39, 13], [37, 9], [27, 9], [25, 13]], "#2563eb");
  c.disc(31, 6, 2.2, "#60a5fa").disc(34, 6, 1.8, "#3b82f6");
  c.set(30, 11, "#110d1a").set(34, 11, "#110d1a").span(14, 30, 34, "#ffffff");
});

/* ============================================================================
 * 8. GOLD — ORLUMBUS ("colosseum-orlumbus")
 *    Ref: Red skull bicorne + 6 blonde braided pigtails + mustache, huge open
 *    dark-brown Commodore coat with gold loops & epaulets, bare scarred chest,
 *    teal sash, olive shorts, red boots & coiled black bullwhip!
 * ============================================================================ */
export const orlumbusColosseumSprites = makeTierSet("rare", "#60a5fa", "#120c16", 74, 78, (c, step) => {
  const cx = 37;
  // 1. Huge Open Dark-Brown Commodore Greatcoat + Gold Trim & Giant Gold Epaulets!
  c.poly([[16, 21], [58, 21], [63, 62], [51, 63], [37, 48], [23, 63], [11, 62]], "#3b1d24");
  c.line(23, 22, 22, 62, "#ca8a04").line(51, 22, 52, 62, "#ca8a04");
  for (let by = 26; by <= 56; by += 5) c.span(by, 21, 23, "#fde047").span(by, 51, 53, "#fde047");
  // Giant golden fringe epaulets!
  c.rect(14, 20, 10, 5, "#facc15").span(24, 14, 23, "#a16207");
  c.rect(50, 20, 10, 5, "#facc15").span(24, 50, 59, "#a16207");

  // 2. Olive-Green Shorts + Teal Sash + Red Gold-Cuffed Pirate Boots!
  for (const [lx, sh] of [[27 + step, -1], [41 - step, 1]] as const) {
    c.rect(lx, 50, 6, 11, "#9aa37e");
    c.rect(lx + 1, 61, 4, 4, "#e0a679");
    c.rect(lx, 65, 6, 8, "#991b1b").span(65, lx - 1, lx + 6, "#eab308");
    if (sh === 1) c.set(lx + 2, 67, "#dc2626");
  }
  c.rect(26, 46, 22, 5, "#155e75").poly([[42, 48], [47, 48], [49, 57], [44, 57]], "#0e7490");

  // 3. Broad Scarred Muscular Chest & 6-Pack Abs!
  c.shadedEllipse(cx, 34, 13.0, 12.0, ["#f6c8a0", "#e0a679", "#c28458", "#965d39"]);
  c.line(38, 28, 44, 34, "#991b1b").line(40, 29, 45, 35, "#991b1b"); // chest battle scars
  c.line(cx, 30, cx, 44, "#965d39");
  for (const ay of [36, 40]) c.span(ay, 33, 36, "#965d39").span(ay, 38, 41, "#965d39");

  // 4. Coat Sleeves with Red Cuffs + Coiled Black Bullwhip!
  c.curve(16, 25, 11, 36, 12, 47, 4.0, 3.6, "#3b1d24").rect(9, 45, 6, 3, "#dc2626").disc(12, 50, 3.2, "#e0a679");
  c.curve(58, 25, 63, 36, 62, 47, 4.0, 3.6, "#3b1d24").rect(59, 45, 6, 3, "#dc2626").disc(62, 50, 3.2, "#e0a679");
  // Gold whip handle in right hand (viewer's left) + sweeping black bullwhip!
  c.line(8, 51, 14, 49, "#eab308").curve(7, 52, 2, 64, 24, 72, 1.3, 0.9, "#18181b");

  // 5. Red Skull Bicorne Hat + Blonde Handlebar Mustache + Six Braided Blonde Pigtails!
  c.shadedEllipse(cx, 15, 5.2, 5.6, ["#f6c8a0", "#e0a679", "#c28458", "#965d39"]);
  c.poly([[32, 16], [42, 16], [43, 19], [40, 18], [34, 18], [31, 19]], "#fde047"); // blonde mustache!
  // Six thick blonde braided pigtails fanning from under hat!
  for (const [bx, by, tx, ty] of [[31, 11, 24, 14], [31, 14, 27, 24], [32, 16, 30, 26], [43, 11, 50, 14], [43, 14, 47, 24], [42, 16, 44, 26]]) {
    c.line(bx, by, tx, ty, "#eab308").line(bx, by - 1, tx, ty - 1, "#fef08a");
  }
  // Crimson pirate bicorne + gold border + white skull!
  c.poly([[27, 11], [37, 4], [47, 11], [44, 12], [30, 12]], "#991b1b");
  c.line(27, 11, 37, 4, "#facc15").line(37, 4, 47, 11, "#facc15");
  c.disc(cx, 8, 1.6, "#ffffff");
});
