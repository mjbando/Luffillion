import type { Pose, RunnerSprite } from "./kit";
import { SculptCanvas } from "./hd-sculpt";

function makeCleanHdSet(ink: string, W: number, H: number, draw: (c: SculptCanvas, step: number) => void) {
  const hdCache = new Map<string, RunnerSprite>();
  const runCache = new Map<Pose, RunnerSprite>();
  const hd = (_frame = 0, pose: Pose = -1): RunnerSprite => {
    const key = `${pose}`;
    let s = hdCache.get(key);
    if (!s) {
      const c = new SculptCanvas(W, H);
      draw(c, pose === -1 ? 0 : pose === 0 ? -2 : 2);
      c.outline(ink);
      const done = c.p.finish(Math.floor(W / 2) - 4, 2);
      s = { ...done, scale: 2 };
      hdCache.set(key, s);
    }
    return s;
  };
  const runner = (pose: Pose): RunnerSprite => {
    let s = runCache.get(pose);
    if (!s) {
      const src = hd(0, pose);
      const rows: string[] = [];
      for (let y = 0; y < src.height; y += 2) {
        let row = "";
        for (let x = 0; x < src.width; x += 2) {
          const fg = [src.rows[y]?.[x], src.rows[y]?.[x + 1], src.rows[y + 1]?.[x], src.rows[y + 1]?.[x + 1]].find((px) => px && px !== ".");
          row += fg ?? ".";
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
 * 1. SILVER — HACK ("colosseum-hack")
 *    Ref: Wavy lavender hair + top head fin, spotted olive-ochre Fish-Man skin,
 *    white jaw frills + curled white mustache, open crisp white karate gi &
 *    knotted black belt!
 * ============================================================================ */
export const hackColosseumSprites = makeCleanHdSet("#120f18", 68, 76, (c, step) => {
  const cx = 34;
  // 1. Baggy White Karate Gi Pants + Bare Spotted Fish-Man Feet!
  for (const [lx, sh] of [[24 + step, -1], [37 - step, 1]] as const) {
    c.poly([[lx, 47], [lx + 8, 47], [lx + 7, 65], [lx + 1, 65]], sh === -1 ? "#f8fafc" : "#e2e8f0");
    c.rect(lx + 1, 65, 6, 4, "#a88d67").span(69, lx, lx + 7, "#c2a882");
  }

  // 2. Open Crisp White Fish-Man Karate Gi + Spotted Muscular Chest & Black Belt!
  c.poly([[20, 23], [48, 23], [49, 53], [19, 53]], "#f8fafc");
  c.poly([[36, 23], [48, 23], [49, 53], [36, 53]], "#e2e8f0");
  // Open V-chest showing olive-tan spotted fish-man pecs & abs!
  c.poly([[28, 23], [40, 23], [37, 43], [31, 43]], "#a88d67");
  c.line(27, 23, 31, 43, "#cbd5e1").line(41, 23, 37, 43, "#94a3b8");
  for (const [sx, sy] of [[31, 27], [36, 29], [33, 34], [35, 38]]) c.set(sx, sy, "#6b5335");
  // Knotted Black Karate Belt!
  c.rect(21, 43, 26, 4, "#18181b").disc(cx, 45, 2.4, "#27272a");
  c.poly([[32, 46], [30, 56], [33, 56]], "#18181b").poly([[36, 46], [39, 56], [36, 56]], "#18181b");

  // 3. Wide Gi Sleeves + Fish-Man Karate Guard Fists!
  c.curve(20, 26, 13, 35, 16, 42, 4.2, 3.6, "#f8fafc", "#ffffff", "#cbd5e1");
  c.curve(48, 26, 55, 35, 52, 42, 4.2, 3.6, "#e2e8f0", "#f8fafc", "#94a3b8");
  c.disc(17, 43, 3.4, "#c2a882").disc(51, 43, 3.4, "#a88d67");

  // 4. Wavy Lavender Hair + Top Dorsal Fin + White Jaw Frills & White Mustache!
  // Wavy lilac-lavender shoulder-length mane!
  for (const [hx, hy, r] of [[25, 16, 4.0], [23, 21, 3.6], [43, 16, 4.0], [45, 21, 3.6], [29, 10, 4.0], [39, 10, 4.0]] as const) {
    c.disc(hx, hy, r, "#a78bfa").disc(hx - 0.6, hy - 0.6, r * 0.6, "#ddd6fe");
  }
  // Dorsal fin rising from crown of head!
  c.poly([[32, 3], [36, 2], [38, 9], [31, 9]], "#a88d67").line(33, 3, 33, 8, "#c2a882");
  // Spotted fish-man face + white jaw fin-frills + white mustache!
  c.shadedEllipse(cx, 15, 5.8, 6.2, ["#d6be9c", "#c2a882", "#a88d67", "#7d6647"]);
  c.poly([[26, 16], [29, 15], [28, 20]], "#f8fafc").poly([[42, 16], [39, 15], [40, 20]], "#f8fafc");
  c.span(14, 30, 32, "#ffffff").span(14, 36, 38, "#ffffff").set(31, 14, "#120f18").set(37, 14, "#120f18");
  c.span(18, 29, 39, "#ffffff").set(29, 17, "#ffffff").set(39, 17, "#ffffff"); // curled white mustache!
});

/* ============================================================================
 * 2. SILVER — BOO ("colosseum-boo")
 *    Ref: Orange hair swept over right eye, wide gap-toothed shout, dark green
 *    cape on diagonal chest chain, round bare torso, white/navy swirl right
 *    pauldron & bracer, steel axe & back ring-hilts!
 * ============================================================================ */
export const booColosseumSprites = makeCleanHdSet("#120d16", 68, 76, (c, step) => {
  const cx = 34;
  // 1. Dark Forest-Green Cape + Twin Back Weapon Ring Hilts!
  c.poly([[18, 23], [50, 23], [55, 61], [13, 61]], "#14532d");
  c.disc(46, 17, 2.2, "#94a3b8").disc(50, 20, 2.2, "#94a3b8");

  // 2. Dark-Navy Baggy Pants + Brown Cuffed Kung-Fu Boots + Red Waist Sash!
  for (const [lx, sh] of [[24 + step, -1], [37 - step, 1]] as const) {
    c.poly([[lx, 47], [lx + 8, 47], [lx + 7, 63], [lx + 1, 63]], sh === -1 ? "#1e293b" : "#0f172a");
    c.rect(lx + 1, 63, 6, 8, "#57331d").span(63, lx + 1, lx + 7, "#e2e8f0");
  }
  c.rect(23, 44, 22, 4, "#991b1b");

  // 3. Round Bare Muscular Torso + Heavy Diagonal Iron Cape-Chain!
  c.shadedEllipse(cx, 35, 11.5, 10.5, ["#f8cfa8", "#e3a778", "#c6885a", "#9c623b"]);
  // Diagonal dark-iron chain from right shoulder to left rib!
  for (let i = 0; i <= 7; i++) c.disc(26 + i * 2.4, 25 + i * 1.9, 1.2, i % 2 === 0 ? "#334155" : "#94a3b8");

  // 4. White-and-Navy Swirl Right Pauldron & Forearm Bracer + Battle Axe!
  c.disc(21, 25, 5.2, "#f8fafc").disc(21, 25, 3.6, "#1e293b").disc(21, 25, 2.0, "#f8fafc"); // swirl pauldron!
  c.curve(19, 29, 15, 36, 17, 44, 3.4, 3.0, "#e3a778", "#f8cfa8");
  c.rect(14, 37, 6, 6, "#f8fafc").span(39, 14, 19, "#1e293b").span(41, 14, 19, "#1e293b"); // swirl bracer!
  // Battle axe held at right side!
  c.line(15, 44, 9, 60, "#78350f").poly([[6, 51], [13, 53], [11, 61], [4, 58]], "#cbd5e1");
  // Left muscular arm
  c.curve(46, 26, 51, 35, 49, 44, 3.2, 2.8, "#c6885a").rect(47, 38, 5, 5, "#1e293b");

  // 5. Shouting Gap-Toothed Face + Orange Hair Swept Over One Eye!
  c.shadedEllipse(cx, 15, 5.8, 6.2, ["#f8cfa8", "#e3a778", "#c6885a", "#9c623b"]);
  c.span(11, 29, 39, "#dc2626"); // red headband
  // Shaggy orange hair covering viewer's left eye!
  c.poly([[27, 9], [34, 6], [41, 9], [41, 13], [34, 12], [33, 17], [27, 16]], "#ea580c");
  c.poly([[28, 9], [35, 7], [34, 14], [28, 15]], "#f97316");
  c.span(13, 36, 38, "#ffffff").set(37, 13, "#120d16"); // visible glaring eye
  // Big shouting gap-toothed mouth + dark chin beard!
  c.rect(30, 16, 8, 4, "#7f1d1d").span(16, 31, 37, "#ffffff").set(34, 16, "#7f1d1d").span(19, 31, 37, "#ffffff");
  c.poly([[33, 21], [35, 21], [34, 24]], "#18181b");
});

/* ============================================================================
 * 3. SILVER — JEET & ABDULLAH ("colosseum-jeet") — COMBINED WIDE DUO (96x78)!
 *    Ref ("Screenshot 2026-12-07 at 4.23.50 PM.png"):
 *      LEFT  = JEET (white turban, dark pointed beard, white pearl necklace,
 *              yellow striped V-tunic, twin raised curved scimitars!)
 *      RIGHT = ABDULLAH (tall 3-scar pointed bald head, sunglasses, twin black
 *              braids, bare belly + brown X-suspenders, magenta pants, twin
 *              raised 3-pronged tridents!)
 * ============================================================================ */
export const jeetAbdullahDuoSprites = makeCleanHdSet("#120d18", 96, 78, (c, step) => {
  /* ---------------- LEFT FIGHTER: JEET (cx = 26) ---------------- */
  const jx = 26;
  // Twin Curved Silver Scimitars Raised High in Both Hands!
  c.curve(9, 27, 4, 15, 14, 4, 1.8, 1.0, "#e2e8f0", "#ffffff");
  c.disc(10, 28, 2.0, "#eab308");
  c.curve(42, 27, 46, 15, 37, 4, 1.8, 1.0, "#cbd5e1", "#ffffff");
  c.disc(41, 28, 2.0, "#eab308");

  // Jeet's Dark Pants & Pointed Shoes
  for (const [lx, sh] of [[19 + step, -1], [29 - step, 1]] as const) {
    c.rect(lx, 50, 5, 16, sh === -1 ? "#27272a" : "#18181b");
    c.poly([[lx - 1, 66], [lx + 6, 66], [lx + 7, 71], [lx - 2, 71]], "#4c1d95");
  }

  // Jeet's Yellow Vertical-Striped Tunic + Brown Collar Trim & Sash!
  c.poly([[16, 26], [36, 26], [38, 52], [14, 52]], "#eab308");
  c.poly([[16, 26], [26, 26], [25, 52], [15, 52]], "#facc15");
  for (let sx = 18; sx <= 34; sx += 4) c.line(sx, 28, sx, 51, "#a16207");
  // Open chest V + brown trim + brown waist sash
  c.poly([[23, 26], [29, 26], [26, 36]], "#d99b72");
  c.line(22, 26, 26, 37, "#78350f").line(30, 26, 26, 37, "#78350f");
  c.rect(16, 44, 20, 4, "#78350f");
  // Big White Pearl Bead Necklace!
  for (const [px, py] of [[20, 26], [22, 29], [25, 31], [28, 31], [31, 29], [33, 26]]) c.disc(px, py, 1.3, "#ffffff");
  // Raised Tunic Arms Holding Twin Scimitars!
  c.curve(16, 29, 11, 33, 10, 28, 2.6, 2.2, "#facc15");
  c.curve(36, 29, 41, 33, 41, 28, 2.6, 2.2, "#eab308");

  // Jeet's Sinister Grinning Bearded Face + Big Rounded White Turban!
  c.shadedEllipse(jx, 19, 5.2, 5.6, ["#f2bc94", "#d99b72", "#b87a52", "#8c5432"]);
  c.poly([[22, 22], [30, 22], [26, 27]], "#18181b"); // black pointed beard!
  c.line(22, 17, 25, 18, "#120d18").line(30, 17, 27, 18, "#120d18");
  c.set(24, 18, "#ffffff").set(28, 18, "#ffffff").span(21, 23, 29, "#ffffff");
  // Big wrapped White Turban!
  c.shadedEllipse(jx, 12, 7.6, 5.2, ["#ffffff", "#f1f5f9", "#cbd5e1", "#94a3b8"]);
  c.curve(19, 13, 26, 9, 33, 13, 1.0, 1.0, "#94a3b8");

  /* ---------------- RIGHT FIGHTER: ABDULLAH (cx = 70) ---------------- */
  const ax = 70;
  // Twin Raised 3-Pronged Tridents Flanking Abdullah!
  const drawTrident = (tx: number) => {
    c.line(tx, 10, tx, 46, "#78350f");
    c.span(11, tx - 3, tx + 3, "#eab308");
    c.line(tx - 3, 3, tx - 3, 11, "#e2e8f0").line(tx, 1, tx, 11, "#ffffff").line(tx + 3, 3, tx + 3, 11, "#cbd5e1");
  };
  drawTrident(51);
  drawTrident(89);

  // Abdullah's Baggy Crimson-Magenta Trousers + Brown Boots!
  for (const [lx, sh] of [[60 + step, -1], [73 - step, 1]] as const) {
    c.shadedEllipse(lx + 4, 57, 5.4, 8.2, sh === -1 ? ["#e11d48", "#be123c", "#9f1239", "#881337"] : ["#be123c", "#9f1239", "#881337", "#4c0519"]);
    c.rect(lx + 1, 65, 6, 6, "#57331d");
  }

  // Abdullah's Big Round Bare Belly + Brown Leather X-Suspenders & Gold Buckles!
  c.shadedEllipse(ax, 38, 13.0, 12.0, ["#f5c299", "#df9e73", "#c28056", "#965b38"]);
  c.line(61, 26, 78, 47, "#5c3317").line(62, 26, 79, 47, "#78350f");
  c.line(79, 26, 62, 47, "#5c3317").line(78, 26, 61, 47, "#78350f");
  c.rect(58, 46, 24, 4, "#facc15").rect(68, 46, 4, 4, "#a16207");
  // Gold spiked shoulder pad + muscular raised arms gripping both tridents!
  c.disc(81, 26, 3.2, "#eab308").set(83, 23, "#fef08a");
  c.curve(58, 29, 53, 31, 51, 26, 3.4, 3.0, "#df9e73", "#f5c299");
  c.curve(82, 29, 87, 31, 89, 26, 3.4, 3.0, "#c28056", "#df9e73");
  c.rect(50, 27, 4, 3, "#27272a").rect(87, 27, 4, 3, "#27272a"); // dark wrist bands

  // Abdullah's Tall 3-Scar Pointed Head + Sunglasses + Twin Black Braids!
  // Twin long black braided locks falling over shoulders
  c.line(63, 18, 60, 29, "#18181b").line(77, 18, 80, 29, "#18181b");
  c.set(61, 24, "#fde047").set(79, 24, "#fde047");
  // Tall egg/cone-shaped bald forehead with THREE stitched scars!
  c.shadedEllipse(ax, 15, 5.8, 8.2, ["#f5c299", "#df9e73", "#c28056", "#965b38"]);
  for (const sy of [8, 11, 13]) c.span(sy, 67, 73, "#7f1d1d");
  // Dark sunglasses + huge bared-teeth grin!
  c.rect(65, 15, 4, 2, "#110d18").rect(71, 15, 4, 2, "#110d18").span(15, 69, 71, "#110d18");
  c.rect(66, 19, 8, 3, "#110d18").rect(67, 19, 6, 2, "#ffffff");
});

/* ============================================================================
 * 4. SILVER — DAGAMA ("colosseum-dagama")
 *    Ref: Huge spherical round bare belly, bald head + tiny glasses + GIANT
 *    spiky black W-mustache, gold sun-eye bead necklace, yellow red-spotted
 *    cape, black/gold coin shorts with domino-striped fringe!
 * ============================================================================ */
export const dagamaColosseumSprites = makeCleanHdSet("#120d16", 74, 76, (c, step) => {
  const cx = 37;
  // 1. Bright Yellow Cape Covered in Crimson-Red Spots!
  c.poly([[14, 22], [60, 22], [66, 61], [8, 61]], "#eab308");
  c.poly([[14, 22], [30, 22], [24, 60], [9, 60]], "#facc15");
  for (const [rx, ry] of [[15, 32], [19, 44], [14, 54], [58, 30], [55, 43], [60, 54]]) c.disc(rx, ry, 2.4, "#dc2626");

  // 2. Stubby Legs + Sandals + Black/Gold Coin Shorts with Domino Fringe!
  c.rect(28 + step, 62, 5, 8, "#f3bfa0").rect(41 - step, 62, 5, 8, "#df9e78");
  c.span(70, 27 + step, 34 + step, "#78350f").span(70, 40 - step, 47 - step, "#78350f");
  c.poly([[21, 50], [53, 50], [51, 61], [23, 61]], "#18181b");
  for (let gx = 25; gx <= 49; gx += 6) c.disc(gx, 54, 1.8, "#eab308");
  for (let dx = 23; dx <= 50; dx += 2) c.rect(dx, 59, 1, 3, dx % 4 === 1 ? "#ffffff" : "#18181b");

  // 3. ENORMOUS Spherical Bare Belly + Gold Sun-Eye Bead Necklace!
  c.shadedEllipse(cx, 39, 16.5, 14.0, ["#ffe2cc", "#f5c4a4", "#df9e78", "#b57450"]);
  c.disc(cx, 45, 1.2, "#b57450"); // belly button
  // Stubby open arms
  c.curve(21, 31, 13, 35, 9, 39, 3.2, 2.8, "#f5c4a4", "#ffe2cc");
  c.curve(53, 31, 61, 35, 65, 39, 3.2, 2.8, "#df9e78");
  // Big gold bead necklace + oval gold Eye/Sun medallion!
  for (const [bx, by] of [[27, 25], [30, 28], [33, 30], [41, 30], [44, 28], [47, 25]]) c.disc(bx, by, 1.6, "#eab308");
  c.ellipse(cx, 31, 4.0, 2.6, "#fde047").disc(cx, 31, 1.4, "#92400e");

  // 4. Bald Head + Tiny Round Glasses + GIANT Spiky Black W-Mustache & Laughing Mouth!
  c.shadedEllipse(cx, 17, 8.2, 8.0, ["#ffe2cc", "#f5c4a4", "#df9e78", "#b57450"]);
  c.disc(34, 13, 1.6, "#334155").disc(40, 13, 1.6, "#334155").span(13, 35, 39, "#120d16"); // tiny dark glasses!
  // Laughing open mouth with pink tongue
  c.ellipse(cx, 21, 5.0, 3.6, "#7f1d1d").ellipse(cx, 23, 3.2, 1.6, "#fb7185");
  // Giant spiky black W-mustache spanning across cheeks!
  c.poly([[21, 14], [29, 19], [33, 16], [37, 19], [41, 16], [45, 19], [53, 14], [46, 22], [37, 18], [28, 22]], "#18181b");
});

/* ============================================================================
 * 5. BRONZE — JEAN ANGO ("colosseum-jango-hunter")
 *    Sky-high emerald cactus sombrero, purple bandit coat, crossed bandoliers
 *    of looted Colosseum weapons, hurled twin daggers!
 * ============================================================================ */
export const jeanAngoSprites = makeCleanHdSet("#120e18", 66, 78, (c, step) => {
  const cx = 33;
  // Legs + Boots
  c.rect(26 + step, 54, 5, 14, "#334155").rect(35 - step, 54, 5, 14, "#1e293b");
  c.rect(25 + step, 67, 7, 6, "#451a03").rect(34 - step, 67, 7, 6, "#451a03");
  // Purple Bandit Longcoat + Crossed Weapon Bandolier!
  c.poly([[22, 31], [44, 31], [48, 57], [18, 57]], "#581c87");
  c.poly([[22, 31], [33, 31], [31, 56], [19, 56]], "#7e22ce");
  c.line(24, 32, 42, 50, "#92400e").line(42, 32, 24, 50, "#92400e");
  for (const [bx, by] of [[28, 36], [33, 41], [38, 46]]) c.rect(bx, by, 2, 3, "#fde047");
  // Arms Hurling Twin Stolen Steel Daggers!
  c.curve(22, 34, 15, 37, 11, 34, 2.6, 2.2, "#7e22ce").line(4, 31, 11, 34, "#ffffff");
  c.curve(44, 34, 51, 37, 55, 34, 2.6, 2.2, "#581c87").line(55, 34, 62, 31, "#ffffff");
  // Scheming Bandit Face + Towering Emerald Cactus Sombrero!
  c.shadedEllipse(cx, 25, 5.0, 5.2, ["#f6c8a0", "#dfa276", "#b87a52", "#8c5432"]);
  c.set(31, 24, "#120e18").set(35, 24, "#120e18").span(27, 31, 35, "#ffffff");
  // Wide green sombrero brim + ultra-tall ribbed cactus crown!
  c.ellipse(cx, 20, 15.0, 3.2, "#15803d").span(19, 20, 46, "#eab308");
  c.shadedEllipse(cx, 11, 5.2, 9.5, ["#86efac", "#4ade80", "#16a34a", "#14532d"]);
  c.line(cx, 2, cx, 18, "#14532d");
  for (const sy of [5, 9, 13]) c.set(27, sy, "#dcfce7").set(39, sy, "#dcfce7");
});

/* ============================================================================
 * 6. BRONZE — DAMASK ("colosseum-damask")
 *    Horned bronze fire-breathing iron mask with glowing orange eye-slits,
 *    crimson pyromancer robe & twin brass flamethrower gauntlets!
 * ============================================================================ */
export const damaskSprites = makeCleanHdSet("#140c14", 68, 76, (c, step) => {
  const cx = 34;
  // Dark Crimson Pyromancer Robe + Gold Flame Hem
  c.rect(26 + step, 58, 5, 12, "#292524").rect(37 - step, 58, 5, 12, "#1c1917");
  c.poly([[21, 24], [47, 24], [52, 61], [16, 61]], "#7f1d1d");
  c.poly([[21, 24], [34, 24], [32, 60], [17, 60]], "#991b1b");
  for (let fx = 18; fx <= 49; fx += 5) c.poly([[fx, 60], [fx + 2, 55], [fx + 4, 60]], "#f59e0b");
  c.rect(23, 42, 22, 4, "#b45309").disc(cx, 44, 2.4, "#fde047");
  // Twin Brass Flamethrower Gauntlets + Jets of Flame!
  c.curve(21, 28, 14, 35, 12, 40, 3.4, 3.0, "#991b1b");
  c.curve(47, 28, 54, 35, 56, 40, 3.4, 3.0, "#7f1d1d");
  c.rect(8, 38, 7, 6, "#ca8a04").rect(53, 38, 7, 6, "#ca8a04");
  c.disc(6, 40, 3.2, "#f97316").disc(5, 39, 1.8, "#fef08a");
  c.disc(62, 40, 3.2, "#f97316").disc(63, 39, 1.8, "#fef08a");
  // Horned Bronze Iron Mask with Blazing Furnace Eyes & Mouth Grill!
  c.poly([[26, 12], [22, 5], [29, 10]], "#cbd5e1").poly([[42, 12], [46, 5], [39, 10]], "#94a3b8");
  c.shadedEllipse(cx, 16, 6.2, 6.8, ["#fde047", "#d97706", "#92400e", "#451a03"]);
  c.span(14, 30, 33, "#fef08a").span(14, 35, 38, "#fef08a");
  c.rect(30, 18, 8, 4, "#1c1917");
  for (const gx of [31, 33, 35, 37]) c.line(gx, 18, gx, 21, "#f97316");
});

/* ============================================================================
 * 7. BRONZE — ROLLING LOGAN ("colosseum-logan")
 *    Hulking bear-chested brawler with wild brown mane, criss-cross spiked
 *    iron chest chains & wide bone-crushing bear-hug grapple arms!
 * ============================================================================ */
export const rollingLoganSprites = makeCleanHdSet("#120d14", 72, 76, (c, step) => {
  const cx = 36;
  // Thick Brawler Legs + Iron-Studded Boots
  for (const [lx, sh] of [[24 + step, -1], [41 - step, 1]] as const) {
    c.rect(lx, 50, 7, 14, sh === -1 ? "#475569" : "#334155");
    c.rect(lx - 1, 63, 9, 8, "#292524").span(64, lx, lx + 7, "#94a3b8");
  }
  // Massive Hairy Barrel Torso + Criss-Cross Spiked Iron Chains!
  c.shadedEllipse(cx, 35, 15.0, 13.5, ["#f5c6a5", "#df9e76", "#bc7c54", "#8f5636"]);
  c.line(24, 25, 48, 46, "#475569").line(25, 25, 49, 46, "#cbd5e1");
  c.line(48, 25, 24, 46, "#475569").line(47, 25, 23, 46, "#cbd5e1");
  c.disc(cx, 35, 3.0, "#64748b").disc(cx, 35, 1.5, "#e2e8f0");
  c.rect(23, 46, 26, 4, "#451a03").rect(33, 46, 6, 4, "#eab308");
  // Wide Outstretched Bear-Hug Grapple Arms + Spiked Wrist Bracers!
  c.curve(21, 29, 10, 32, 7, 25, 4.4, 3.8, "#df9e76", "#f5c6a5");
  c.curve(51, 29, 62, 32, 65, 25, 4.4, 3.8, "#bc7c54", "#df9e76");
  c.rect(5, 26, 5, 4, "#334155").rect(62, 26, 5, 4, "#334155");
  c.disc(7, 23, 3.6, "#f5c6a5").disc(65, 23, 3.6, "#df9e76");
  // Wild Brown Hair, Scruffy Beard & Crazy Grin!
  c.poly([[27, 8], [36, 5], [45, 8], [47, 19], [25, 19]], "#5c3317");
  c.shadedEllipse(cx, 16, 6.2, 6.2, ["#f5c6a5", "#df9e76", "#bc7c54", "#8f5636"]);
  c.poly([[30, 18], [42, 18], [40, 23], [32, 23]], "#5c3317");
  c.set(33, 14, "#120d14").set(39, 14, "#120d14").rect(32, 17, 8, 3, "#ffffff");
});

/* ============================================================================
 * 8. BRONZE — SPARTAN ("colosseum-spartan")
 *    Scarlet-crested bronze Corinthian helmet, scarred Colosseum champion
 *    chest + leather baldric, round bronze shield & steel gladius!
 * ============================================================================ */
export const spartanSprites = makeCleanHdSet("#120d16", 70, 76, (c, step) => {
  const cx = 35;
  // Bronze Greaves + Crimson Pleated Pteruges Gladiator Skirt!
  for (const [lx, sh] of [[26 + step, -1], [39 - step, 1]] as const) {
    c.rect(lx, 52, 6, 9, "#d99b72");
    c.rect(lx, 60, 6, 11, sh === -1 ? "#d97706" : "#92400e").span(60, lx, lx + 5, "#fde047");
  }
  c.rect(24, 45, 22, 4, "#78350f");
  for (let kx = 24; kx <= 43; kx += 4) c.rect(kx, 48, 3, 6, kx % 8 === 0 ? "#dc2626" : "#78350f");
  // Scarred Muscular Chest + Leather Baldric & Bronze Pauldron!
  c.shadedEllipse(cx, 34, 12.0, 11.5, ["#f5c299", "#d99b72", "#b87a52", "#8c5432"]);
  c.line(26, 25, 43, 44, "#78350f").disc(24, 26, 4.2, "#d97706").disc(23, 25, 2.4, "#fde047");
  // Right Arm Raising Steel Gladius; Left Arm Bearing Round Bronze Shield!
  c.curve(22, 29, 15, 34, 12, 28, 3.4, 3.0, "#d99b72", "#f5c299");
  c.line(12, 27, 8, 10, "#ffffff").line(13, 27, 9, 10, "#94a3b8").span(26, 10, 15, "#eab308");
  c.shadedEllipse(52, 36, 8.5, 9.5, ["#fef08a", "#eab308", "#b45309", "#78350f"]);
  c.disc(52, 36, 3.0, "#fef08a");
  // Scarlet-Crested Corinthian Bronze Gladiator Helmet!
  c.poly([[30, 2], [42, 2], [45, 9], [28, 9]], "#dc2626").span(3, 31, 41, "#f87171");
  c.shadedEllipse(cx, 15, 6.0, 6.5, ["#fef08a", "#eab308", "#b45309", "#78350f"]);
  c.rect(31, 14, 8, 3, "#120d16").set(32, 15, "#ffffff").set(37, 15, "#ffffff");
  c.rect(34, 15, 2, 6, "#eab308"); // nose guard
});
