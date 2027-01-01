import { loadSprite } from "../ranked/raid/scene";
import { BLOCKS, type BlockId } from "@/lib/colosseum";

/** What a share card can be about. */
export type Card =
  | { kind: "rank"; name: string; character: string; tier: { id: string; name: string; color: string }; points: number; place: number | null; bounty: number; wins: number; losses: number; streak: number }
  | { kind: "place"; name: string; character: string; place: number; points: number; wins: number; block: BlockId; /** Still being fought, or the last word on it. */ stage: "blocks" | "finals" | "over"; /** The badge, drawn from the page's own. */ badge?: string }
  | { kind: "find"; name: string | null; tier: "rare" | "epic" | "luffillion"; answer: string; question: string; /** Today's voyage is the same for everyone, so the answer can stay hidden. */ today: boolean };
export const W = 1080, H = 1350;
const FACE = '"Pixelify Sans"', TEXT = "VT323", INK = "#0a0515", n = (v: number) => v.toLocaleString("en-US");
type C = CanvasRenderingContext2D;
const pictures = new Map<string, Promise<HTMLImageElement>>();
const picture = (src: string) => { let p = pictures.get(src); if (!p) { p = new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; }); pictures.set(src, p); p.catch(() => pictures.delete(src)); } return p; };

/** Letters cut in gold, like the game's title. */
function gold(c: C, text: string, x: number, y: number, size: number, max: number, tones = ["#fff8d8", "#ffe27a", "#ffb02e", "#d8641c"], deep = "#7a2410") {
  let s = size; const set = () => { c.font = `700 ${s}px ${FACE}`; }; set(); while (c.measureText(text).width > max && s > 20) { s -= 2; set(); } c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
  c.strokeStyle = INK; c.lineWidth = s * 0.2; c.strokeText(text, x, y); c.strokeText(text, x, y + s * 0.09); c.strokeStyle = deep; c.lineWidth = s * 0.055; c.strokeText(text, x, y + s * 0.045); c.fillStyle = deep; c.fillText(text, x, y + s * 0.045);
  const g = c.createLinearGradient(0, y - s * 0.72, 0, y + s * 0.04); [0.05, 0.38, 0.62, 1].forEach((k, i) => g.addColorStop(k, tones[i])); c.fillStyle = g; c.fillText(text, x, y); return s;
}
function say(c: C, text: string, x: number, y: number, size: number, color: string, o: { max?: number; align?: CanvasTextAlign; space?: number; shade?: boolean } = {}) {
  let s = size; const set = () => { c.font = `400 ${s}px ${TEXT}, monospace`; c.letterSpacing = `${(o.space ?? 0.004) * s}px`; }; set(); while (o.max && c.measureText(text).width > o.max && s > 20) { s -= 1; set(); } c.textAlign = o.align ?? "center"; c.textBaseline = "alphabetic"; if (o.shade !== false) { c.fillStyle = INK; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3]]) c.fillText(text, x + a, y + b); } c.fillStyle = color; c.fillText(text, x, y); c.letterSpacing = "0px"; return s;
}
function wrap(c: C, text: string, size: number, max: number, face: string) { c.font = face.replace("#", String(size)); const out: string[] = []; let row = ""; for (const w of text.split(" ")) { const t = row ? `${row} ${w}` : w; if (c.measureText(t).width > max && row) { out.push(row); row = w; } else row = t; } if (row) out.push(row); return out; }
function plate(c: C, x: number, y: number, w: number, h: number, edge: string, fill: string | CanvasGradient) { c.fillStyle = INK; c.fillRect(x - 14, y - 14, w + 28, h + 28); c.fillStyle = edge; c.fillRect(x - 9, y - 9, w + 18, h + 18); c.fillStyle = INK; c.fillRect(x - 4, y - 4, w + 8, h + 8); c.fillStyle = fill; c.fillRect(x, y, w, h); for (const [a, b] of [[x - 14, y - 14], [x + w + 2, y - 14], [x - 14, y + h + 2], [x + w + 2, y + h + 2]]) { c.fillStyle = INK; c.fillRect(a, b, 12, 12); c.fillStyle = "#fff0b0"; c.fillRect(a + 3, b + 3, 6, 6); } }
const down = (c: C, y0: number, y1: number, a: string, b: string) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
/** The captain, standing with their feet at `y`. */
async function captain(c: C, id: string, x: number, y: number, tall: number, glow: string) {
  const s = await loadSprite(id), fw = s.img.width / s.frames, k = (tall * s.grow) / s.img.height; c.save(); c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(x, y - tall * 0.5, 10, x, y - tall * 0.5, tall * 0.95); g.addColorStop(0, `${glow}88`); g.addColorStop(1, `${glow}00`); c.fillStyle = g; c.fillRect(x - tall, y - tall * 1.6, tall * 2, tall * 2); c.restore();
  c.fillStyle = "#05020cb0"; c.beginPath(); c.ellipse(x, y - 2, tall * 0.34, tall * 0.07, 0, 0, Math.PI * 2); c.fill(); c.imageSmoothingEnabled = false; c.drawImage(s.img, 0, 0, fw, s.img.height, Math.round(x - (fw * k) / 2), Math.round(y - s.img.height * k), Math.round(fw * k), Math.round(s.img.height * k));
}
function frame(c: C, tone: string) { c.lineJoin = "miter"; for (const [w, col, at] of [[22, INK, 11], [10, tone, 21], [6, INK, 29]] as const) { c.strokeStyle = col; c.lineWidth = w; c.strokeRect(at, at, W - at * 2, H - at * 2); } for (const [x, y] of [[21, 21], [W - 21, 21], [21, H - 21], [W - 21, H - 21]]) { c.fillStyle = INK; c.fillRect(x - 21, y - 21, 42, 42); c.fillStyle = tone; c.fillRect(x - 15, y - 15, 30, 30); c.fillStyle = "#fff6c8"; c.fillRect(x - 8, y - 8, 10, 10); } }
const mark = (c: C, y = 92) => say(c, "LUFFILLION.COM", W / 2, y, 44, "#ffe7a0", { space: 0.14 });
/** Three small facts side by side. */
function facts(c: C, L: readonly (readonly [string, string])[], y: number, x0 = 70, w = W - 140) { const q = w / L.length; L.forEach(([k, v], i) => { const x = x0 + q * (i + 0.5); if (i) { c.fillStyle = "#ffffff26"; c.fillRect(x0 + q * i - 1, y - 62, 3, 84); } say(c, k, x, y - 36, 32, "#cdbbd6", { shade: false, space: 0.06 }); say(c, v, x, y + 16, 56, "#fff3d8", { max: q - 20, shade: false }); }); }

export async function paintCard(canvas: HTMLCanvasElement, card: Card, hidden: boolean): Promise<void> {
  await Promise.all([document.fonts.load(`700 40px ${FACE}`, "Aa1"), document.fonts.load(`400 40px ${TEXT}`, "Aa1")]).catch(() => undefined);
  const off = document.createElement("canvas"); off.width = W; off.height = H; const c = off.getContext("2d")!; c.imageSmoothingEnabled = false; c.fontVariantCaps = "normal"; c.fillStyle = INK; c.fillRect(0, 0, W, H);
  if (card.kind === "rank") {
    const t = card.tier, [bg, crest] = await Promise.all([picture(`/art/ranks/rise-${t.id === "bronze" ? "silver" : t.id}.png`), picture(`/art/ranks/${t.id}.png`)]), k = W / 560; c.drawImage(bg, 0, -76, W, 840 * k); c.fillStyle = down(c, 0, 260, "#05020ccc", "#05020c00"); c.fillRect(0, 0, W, 260); c.fillStyle = down(c, 760, H, "#05020c00", "#05020ce0"); c.fillRect(0, 760, W, H - 760);
    mark(c); c.save(); c.shadowColor = t.color; c.shadowBlur = 60; c.drawImage(crest, W / 2 - 336, 180, 672, 512); c.restore(); c.drawImage(crest, W / 2 - 336, 180, 672, 512);
    await captain(c, card.character, W / 2, 1018, 208, t.color); gold(c, t.name.toUpperCase(), W / 2, 768, 130, W - 150);
    plate(c, 70, 1046, W - 140, 218, t.color, down(c, 1046, 1264, "#2c1c4a", "#120a22")); say(c, card.name, W / 2, 1114, 76, "#ffffff", { max: W - 220 });
    const L: [string, string][] = [["RANK POINTS", `${n(card.points)} RP`], ["BOUNTY", `\u0e3f${n(card.bounty)}`], ["WINS", n(card.wins)]]; if (card.place) L.splice(1, 0, ["LEADERBOARD", `#${n(card.place)}`]); facts(c, L, 1222); frame(c, t.color); 
  } else if (card.kind === "place") {
    const b = BLOCKS[card.block], won = card.stage === "over" && card.place <= 3, tone = card.stage === "blocks" ? b.tone : won ? ["", "#ffd84a", "#cfe0ff", "#ffa46a"][card.place] : "#ffb02e", bg = await picture("/art/share/arena.png"); c.drawImage(bg, 0, 0, W, H); c.fillStyle = down(c, 0, 420, "#05020c90", "#05020c00"); c.fillRect(0, 0, W, 420);
    mark(c); say(c, "THE GRAND CORRIDA", W / 2, 158, 58, "#ffffff", { space: 0.1 }); gold(c, `#${card.place}`, W / 2, 470, 330, W - 200); say(c, won ? ["", "CHAMPION", "SECOND PLACE", "THIRD PLACE"][card.place] : card.stage === "blocks" ? `IN BLOCK ${b.name}, RIGHT NOW` : card.stage === "finals" ? "IN THE FINALS, RIGHT NOW" : "IN THE FINAL 100", W / 2, 560, 62, tone, { space: 0.06, max: W - 140 });
    await captain(c, card.character, W / 2, 1096, 330, "#ffc860"); if (card.badge && won) { const i = await picture(card.badge).catch(() => null); if (i) c.drawImage(i, W - 330, 640, 250, 250); }
    plate(c, 70, 1130, W - 140, 142, tone, down(c, 1130, 1272, "#3a121c", "#170810")); say(c, card.name, 104, 1222, 78, "#ffffff", { align: "left", max: 560 }); say(c, n(card.points), W - 104, 1206, 78, "#ffe27a", { align: "right", shade: false }); say(c, `POINTS · ${card.wins} ${card.wins === 1 ? "WIN" : "WINS"}`, W - 104, 1248, 36, "#e8cfa8", { align: "right", shade: false }); frame(c, tone);
  } else {
    const T = { rare: ["#6cb4ff", "A RARE FIND", "#0c2c84"], epic: ["#c98aff", "AN EPIC FIND", "#3c0c78"], luffillion: ["#ffc83c", "ONE IN A LUFFILLION", "#7a1230"] }[card.tier], bg = await picture(`/art/share/find-${card.tier}.png`); c.drawImage(bg, 0, 0, W, H); c.fillStyle = down(c, 0, 360, "#05020cc0", "#05020c00"); c.fillRect(0, 0, W, 360); mark(c);
    let y = 236; if (card.tier === "luffillion") { gold(c, "ONE IN A", W / 2, 218, 104, W - 160); gold(c, "LUFFILLION", W / 2, 372, 176, W - 130); y = 420; } else { gold(c, T[1], W / 2, 270, 150, W - 140, ["#ffffff", "#f2ecff", card.tier === "rare" ? "#a8d8ff" : "#dcb0ff", T[0]], T[2]); y = 322; }
    const q = wrap(c, card.question, 40, W - 260, `400 #px ${TEXT}, monospace`).slice(0, 3), big = hidden ? "????????" : card.answer, h = 128 + q.length * 44; plate(c, 90, y + 14, W - 180, h, T[0], down(c, y, y + h, "#1c1030f2", "#0c0618f2")); q.forEach((r, i) => say(c, r, W / 2, y + 62 + i * 44, 40, "#d8c8e4", { shade: false }));
    say(c, big, W / 2, y + 62 + q.length * 44 + 50, 84, hidden ? T[0] : "#ffffff", { max: W - 250 }); if (hidden) say(c, "Play today's voyage to find out", W / 2, y + h + 76, 42, "#ffffff"); if (card.name) { plate(c, 210, H - 124, W - 420, 66, T[0], down(c, H - 124, H - 58, "#1c1030", "#0c0618")); say(c, `Found by ${card.name}`, W / 2, H - 77, 46, "#ffffff", { max: W - 460, shade: false }); } frame(c, T[0]);
  }
  canvas.width = W; canvas.height = H; canvas.getContext("2d")!.drawImage(off, 0, 0);
}
export function cardText(card: Card, hidden: boolean): string {
  if (card.kind === "rank") return `I'm ${card.tier.name} on Luffillion${card.place ? `, #${n(card.place)} on the leaderboard` : ""}. Come and take it from me.`;
  if (card.kind === "place") return card.stage === "blocks" ? `I'm #${card.place} in Block ${BLOCKS[card.block].name} of The Grand Corrida.` : card.stage === "finals" ? `I'm #${card.place} in the finals of The Grand Corrida.` : `I finished #${card.place} in The Grand Corrida.`;
  const what = card.tier === "luffillion" ? "a One in a Luffillion answer" : `${card.tier === "epic" ? "an epic" : "a rare"} answer`; return hidden ? `I found ${what} on today's Luffillion voyage. Can you?` : `I found ${what} on Luffillion: ${card.answer}`;
}
