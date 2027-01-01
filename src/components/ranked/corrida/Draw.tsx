"use client";
/** The block draw: an urn of balls in four colours, and one of them is yours. */
import { useEffect, useRef, useState } from "react";
import { BLOCKS, type BlockId, type ColosseumView, type ColosseumYou } from "@/lib/colosseum";
import { actTrack, awake, sound, theme, wake } from "./audio";
import CorridaStage from "./CorridaStage";
import { BlockCrest } from "./Parts";
import type { Act } from "./scene";
import { Full, still } from "./Full";

const TAU = Math.PI * 2, clip = (x: number) => Math.max(0, Math.min(1, x)), go = (t: number, a: number, d: number) => clip((t - a) / d), out = (k: number) => 1 - (1 - k) ** 3, rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const RAMP = [["#3a0614", "#8c1430", "#e02c48", "#ff6a72", "#ffd0cc"], ["#08163e", "#173c90", "#2f7ae0", "#6ec0ff", "#e0f6ff"], ["#03281f", "#0b5c48", "#1cae80", "#5cf0b8", "#e0fff0"], ["#3c1604", "#8a3c08", "#e08418", "#ffc244", "#fff4c8"]] as const, HOT = ["#a86a18", "#ffc84a", "#fff0a8", "#ffffff", "#ffffff"] as const;
/** A lacquered ball, painted once for each size, colour and turn. */
const made = new Map<string, HTMLCanvasElement>();
function ball(r: number, k: number, turn = 0): HTMLCanvasElement {
  const id = `${r}|${k}|${turn}`, had = made.get(id); if (had) return had; const c = document.createElement("canvas"), n = r * 2 + 3; c.width = c.height = n; const g = c.getContext("2d")!, R = k < 0 ? HOT : RAMP[k], band = (turn / 8) * TAU;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x - r - 1, Y = y - r - 1, d = Math.hypot(X, Y); if (d > r + 0.9) continue; if (d > r - 0.1) { g.fillStyle = "#0c0408"; g.fillRect(x, y, 1, 1); continue; } const nx = X / r, ny = Y / r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), lit = -nx * 0.5 - ny * 0.62 + nz * 0.6, stripe = Math.abs(nx * Math.cos(band) + ny * Math.sin(band)) < 0.2 && k >= 0; let q = Math.round(clip(lit * 0.9 + 0.12) * 4 + (((x + y) & 1) - 0.5) * 0.45); q = Math.max(0, Math.min(4, q)); g.fillStyle = stripe ? ["#6a4a2a", "#a8804a", "#e0b868", "#ffe49a", "#ffffff"][q] : R[q]; g.fillRect(x, y, 1, 1); }
  g.fillStyle = "#ffffff"; g.fillRect(Math.round(r * 0.62), Math.round(r * 0.5), Math.max(1, Math.round(r * 0.26)), Math.max(1, Math.round(r * 0.14))); made.set(id, c); return c;
}
/** Hammered bronze, a row of pixels at a time. */
const WIDTH = [30, 32, 33, 33, 31, 28, 26, 26, 28, 31, 34, 37, 39, 41, 42, 43, 44, 44, 45, 45, 45, 45, 44, 44, 43, 42, 41, 40, 38, 36, 34, 31, 28, 25, 22, 19, 17, 16, 16, 18, 22, 26, 28, 28];
function urn(c: CanvasRenderingContext2D, x: number, y: number, s: number, glow: number) {
  const B = ["#1c0a06", "#4a2008", "#8a4a12", "#c8802a", "#f4c058", "#fff0b0"]; WIDTH.forEach((w, j) => { const Y = y + j * s; c.fillStyle = "#0c0408"; c.fillRect(x - (w + 1.5) * s, Y, (w * 2 + 3) * s, s + 0.5); for (let i = -w; i < w; i += 2) { const u = i / w, rim = j < 5 || (j > 12 && j < 15) || j > 39, l = clip(0.72 - Math.abs(u + 0.35) * 0.9 + (rim ? 0.24 : 0) + (rnd(Math.floor(i / 2) + j * 31) - 0.5) * 0.16); c.fillStyle = B[Math.min(5, Math.floor(l * 5.99))]; c.fillRect(x + i * s, Y, 2 * s + 0.5, s + 0.5); } });
  // four stones set round its belly
  BLOCKS.forEach((b, i) => { const X = x + (-27 + i * 18) * s, Y = y + 21 * s; c.fillStyle = "#0c0408"; c.fillRect(X - 5 * s, Y - 5 * s, 10 * s, 10 * s); c.fillStyle = b.tone; c.fillRect(X - 3.5 * s, Y - 3.5 * s, 7 * s, 7 * s); c.fillStyle = "#fff"; c.fillRect(X - 2.5 * s, Y - 2.5 * s, 2 * s, 2 * s); if (glow > 0) { c.save(); c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(X, Y, 0, X, Y, 16 * s); g.addColorStop(0, b.tone); g.addColorStop(1, b.tone + "00"); c.globalAlpha = glow; c.fillStyle = g; c.fillRect(X - 16 * s, Y - 16 * s, 32 * s, 32 * s); c.restore(); } });
}
/** When each part begins: the shaking, the one ball climbing, the colours slowing down, and the crack. */
const UP = 1.15, SPIN = 1.9, CRACK = 4.5;
/** Which colour shows while the ball turns. It slows down and always ends on yours. */
function showing(t: number, end: BlockId): BlockId { const k = go(t, SPIN, CRACK - SPIN - 0.45), left = Math.ceil((1 - (1 - (1 - k) ** 2.2)) * 27); return (((end - left) % 4) + 4) % 4 as BlockId; }

interface Play { at: number; block: BlockId | null; asked: number }
function BallCanvas({ play }: { play: React.RefObject<Play> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!, c = el.getContext("2d")!; let raf = 0, W = 0, H = 0, s = 1; const size = () => { const w = el.clientWidth, h = el.clientHeight, q = Math.max(1.6, Math.min(3, h / 300)); W = el.width = Math.ceil(w / q); H = el.height = Math.ceil(h / q); c.imageSmoothingEnabled = false; s = Math.min(1.5, Math.max(1, W / 260)); }; size(); const ro = new ResizeObserver(size); ro.observe(el);
    const put = (i: HTMLCanvasElement, x: number, y: number) => c.drawImage(i, Math.round(x - i.width / 2), Math.round(y - i.height / 2)), glow = (x: number, y: number, r: number, col: string, a: number) => { if (a <= 0 || r <= 0) return; c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = a; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col + "00"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
    const t0 = performance.now(); let last = -1;
    const loop = (n: number) => {
      raf = requestAnimationFrame(loop); const now = (n - t0) / 1000, P = play.current, t = P.at ? (n - P.at) / 1000 : -1, cx = W / 2, uy = H - 62 * s, by = H * 0.4, done = t >= CRACK && P.block !== null, shake = t > 0 && t < SPIN ? 3 * go(t, 0, 0.5) * (1 - go(t, UP, 0.7)) : done ? 7 * Math.exp(-(t - CRACK) * 5) : 0; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.translate((rnd(Math.floor(now * 40)) - 0.5) * shake, (rnd(Math.floor(now * 40) + 7) - 0.5) * shake);
      const sink = out(go(t, CRACK, 0.5)) * 90 * s, ux = cx, lift = t > 0 ? Math.abs(Math.sin(now * 26)) * 1.6 * (1 - go(t, UP, 0.6)) : 0;
      glow(cx, uy, 120 * s, "#ffb84a", 0.28 + 0.08 * Math.sin(now * 3)); // the heap inside, behind the lip
      for (let i = 0; i < 15; i++) { const r = 8, a = i * 2.4, q = (i % 5) / 4 - 0.5, gone = go(t, UP - 0.5 + rnd(i) * 0.7, 0.01), jig = t > 0 ? Math.sin(now * (20 + i)) * 2.4 : Math.sin(now * 1.4 + a) * 0.5; if (!gone) put(ball(r, i % 4, Math.floor(now * (t > 0 ? 12 : 0.6) + i) % 8), ux + q * 44 * s + (i % 2) * 5, uy + sink - 2 * s - Math.floor(i / 5) * 7 - lift + jig); }
      // everything that isn't yours goes over the side
      if (t > 0) for (let i = 0; i < 40; i++) { const q = t - (UP - 0.35 + rnd(i) * 0.95); if (q < 0 || q > 1.9) continue; const vx = (rnd(i + 5) - 0.5) * 250 * s, x = cx + vx * q * 0.8, y = uy - (150 + 150 * rnd(i + 9)) * s * 0.9 * q + 210 * s * q * q; put(ball(i % 3 ? 6 : 8, i % 4, Math.floor(now * 14 + i) % 8), x, y); }
      urn(c, Math.round(ux), Math.round(uy + sink - lift), s, t > 0 ? 0.35 + 0.65 * go(t, 0, 1) : 0.22 + 0.16 * Math.sin(now * 2.2));
      if (t >= UP && !done) {
        const k = out(go(t, UP, 0.75)), held = P.block === null && t > SPIN + 1.4, tt = held ? SPIN + 1.3 : t, col = t < SPIN ? -1 : P.block === null ? (Math.floor(now * 11) % 4) as BlockId : showing(tt, P.block), y = uy + (by - uy) * k, r = Math.round(8 + 26 * k), tone = col < 0 ? "#ffe08a" : BLOCKS[col as BlockId].tone, near = go(t, CRACK - 0.45, 0.45); if (col !== last && col >= 0) { last = col; if (awake()) sound("tap", 0, 0.8, 0.8 + 0.5 * k); }
        for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + now * 0.8; c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.2 * k; c.fillStyle = tone; c.beginPath(); c.moveTo(cx, y); c.lineTo(cx + Math.cos(a) * 260, y + Math.sin(a) * 260); c.lineTo(cx + Math.cos(a + 0.2) * 260, y + Math.sin(a + 0.2) * 260); c.fill(); c.restore(); } glow(cx, y, r * 3.2, tone, 0.7); put(ball(r, col, Math.floor(now * (5 + 12 * (1 - go(t, SPIN, 2)))) % 8), cx + (rnd(Math.floor(now * 50)) - 0.5) * 6 * near, y);
        if (near > 0) { c.strokeStyle = "#ffffff"; c.lineWidth = 1.5; for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; c.beginPath(); c.moveTo(cx, y); for (let j = 1; j <= 3; j++) c.lineTo(cx + Math.cos(a + (rnd(i * 4 + j) - 0.5) * 0.7) * r * near * (j / 3), y + Math.sin(a + (rnd(i * 4 + j) - 0.5) * 0.7) * r * near * (j / 3)); c.stroke(); } glow(cx, y, r * 2.4 * near, "#ffffff", near); }
      }
      if (done) { const q = t - CRACK, b = BLOCKS[P.block!], R = RAMP[b.id]; for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + now * 0.18; c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.17 + 0.3 * Math.exp(-q * 3); c.fillStyle = b.tone; c.beginPath(); c.moveTo(cx, by); c.lineTo(cx + Math.cos(a) * 420, by + Math.sin(a) * 420); c.lineTo(cx + Math.cos(a + 0.17) * 420, by + Math.sin(a + 0.17) * 420); c.fill(); c.restore(); }
        for (let i = 0; i < 3; i++) { const k = go(q, i * 0.09, 0.7); if (k > 0 && k < 1) { c.strokeStyle = i === 1 ? "#ffffff" : b.tone; c.lineWidth = 12 * (1 - k); c.beginPath(); c.arc(cx, by, 300 * out(k), 0, TAU); c.stroke(); } } glow(cx, by, 130, b.tone, 0.5 + 0.1 * Math.sin(now * 4));
        for (const d of [-1, 1]) { const k = out(go(q, 0, 1.2)); c.save(); c.translate(cx + d * (18 + 150 * k), by + 210 * q * q - 60 * q); c.rotate(d * q * 4); c.beginPath(); c.rect(d < 0 ? -40 : 0, -40, 40, 80); c.clip(); const I = ball(34, b.id, 1); c.drawImage(I, -I.width / 2, -I.height / 2); c.restore(); }
        for (let i = 0; i < 70; i++) { const a = rnd(i) * TAU, v = (60 + 240 * rnd(i + 3)) * s, x = cx + Math.cos(a) * v * q, y = by + Math.sin(a) * v * q + 120 * q * q, z = 1 + 3 * rnd(i + 8); if (q < 2.6) { c.globalAlpha = 1 - q / 2.6; c.fillStyle = R[2 + (i % 3)]; c.fillRect(Math.round(x), Math.round(y), z, z); } } c.globalAlpha = 1; for (let i = 0; i < 34; i++) { const k = (now * 0.24 + rnd(i)) % 1; c.globalAlpha = (1 - k) * 0.9; c.fillStyle = R[2 + (i % 3)]; c.fillRect(Math.round(rnd(i + 30) * W + Math.sin(now + i) * 6), Math.round(H - k * H), 2, 2); } c.globalAlpha = Math.max(0, 1 - q / 0.16); c.fillStyle = "#fffaf0"; c.fillRect(-20, -20, W + 40, H + 40); c.globalAlpha = 1; }
    }; raf = requestAnimationFrame(loop); return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [play]);
  return <canvas ref={ref} className="cw-balls" aria-hidden="true" />;
}
/** Everything starts on a tap, because phones only let sound begin inside one. */
export default function BlockDraw({ act, music, draw, done }: { act: Act; music: boolean; draw: () => Promise<ColosseumView>; done: (v: ColosseumView | null) => void }) {
  const play = useRef<Play>({ at: 0, block: null, asked: 0 }), [step, setStep] = useState<"wait" | "roll" | "won">("wait"), [you, setYou] = useState<ColosseumYou | null>(null), [error, setError] = useState(""), got = useRef<ColosseumView | null>(null), clocks = useRef<number[]>([]);
  useEffect(() => () => { for (const id of clocks.current) window.clearTimeout(id); }, []);
  async function reach() {
    if (step !== "wait") return; setStep("roll"); setError(""); theme(""); void wake(actTrack(act)).then(() => { sound("roll"); sound("rise", 1.05); sound("heart", 1.9, 0.8); }).catch(() => undefined); const began = performance.now(); play.current = { at: still() ? began - CRACK * 1000 : began, block: null, asked: began };
    try {
      const v = await draw(); if (!v.you) throw new Error("The box is empty. Try again."); got.current = v;
      // A slow answer never skips the show: the colours go on turning until it is here.
      const p = play.current, t = (performance.now() - p.at) / 1000; if (!still() && t > SPIN + 1) p.at = performance.now() - (SPIN + 1) * 1000; p.block = v.you.block; const you = v.you, wait = Math.max(0, CRACK * 1000 - (performance.now() - p.at));
      clocks.current.push(window.setTimeout(() => { setYou(you); setStep("won"); if (awake()) { sound("title"); sound("roar", 0.1); } if (music) clocks.current.push(window.setTimeout(() => theme(actTrack(act), 1.5), 1800)); }, wait));
    } catch (e) { play.current = { at: 0, block: null, asked: 0 }; setError(e instanceof Error ? e.message : "The draw didn't go through. Try again."); setStep("wait"); }
  }
  const b = you ? BLOCKS[you.block] : null;
  return <Full label="The block draw" skip={step === "won" ? null : "Later"} onSkip={() => done(got.current)}>
    <CorridaStage act={act} plain /><div className="cw-dim" /><BallCanvas play={play} />
    {step !== "won" && <button type="button" className="cw-reach" disabled={step === "roll"} onClick={() => void reach()}><small>FOUR BLOCKS. 25 GO THROUGH FROM EACH.</small><b>{step === "roll" ? "" : "DRAW YOUR BLOCK"}</b>{error && <em role="alert">{error}</em>}{step === "wait" && <span>REACH IN</span>}</button>}
    {b && you && <div className="cw-won" style={{ "--b": b.tone, "--d": b.deep } as React.CSSProperties} role="status"><div className="cw-crest"><BlockCrest block={b.id} size={190} /></div><small>BALL #{String(you.ball).padStart(3, "0")}</small><h2>BLOCK {b.name}</h2><p>{b.word}</p><button type="button" className="cd-gold" onClick={() => done(got.current)}>FIGHT FOR BLOCK {b.name}</button></div>}
  </Full>;
}
