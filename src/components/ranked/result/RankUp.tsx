"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { RANK_TIERS, type RankTierInfo } from "@/lib/ranked";
import { loadScore, playScore } from "@/lib/score";
import { playClick } from "@/lib/sound";
import { DeckFx } from "../deck/fx";
import { Sky } from "./sky";
import "./result.css";

const ART = "/art/ranks/";
export const crest = (id: string) => `${ART}${id}.png`;
export const Crest = ({ id, className = "" }: { id: string; className?: string }) => <i className={`rz-crest ${className}`} aria-hidden="true" style={{ backgroundImage: `url(${crest(id)})` }} />;
/** Which of the four ceremonies a rank gets: bigger from Platinum, bigger again for Legend, and Immortal's own. */
const place = (id: string) => Math.max(1, RANK_TIERS.findIndex((t) => t.id === id)), size = (id: string) => { const i = place(id); return i < 3 ? 0 : i < 6 ? 1 : i < 11 ? 2 : 3; };
export function warmRankUp(id: string) { for (const u of [`rise-${id}`, id, "gate-door", "gate-ring"]) { const i = new Image(); i.src = `${ART}${u}.png`; } void loadScore(`rank-up-${place(id)}`)?.catch(() => undefined); }
/** The old crest in twelve pieces: each a slice from the middle out, and the way it flies. */
const SHARDS = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.283 + 0.2, b = ((i + 1) / 12) * 6.283 + 0.2, m = (a + b) / 2, P = (q: number) => `${50 + Math.cos(q) * 82}% ${50 + Math.sin(q) * 82}%`; return { clip: `polygon(50% 50%, ${P(a)}, ${P(m)}, ${P(b)})`, x: Math.cos(m), y: Math.sin(m), r: ((i * 137) % 300) - 150 }; });
/** The twelve gems in the gate, one for each rank, from the bottom round. */
const GEMS = Array.from({ length: 12 }, (_, k) => { const a = Math.PI / 2 + (k + 0.5) * (Math.PI / 6); return { x: ((280 + Math.cos(a) * 183) / 560) * 100, y: ((270 + Math.sin(a) * 183) / 640) * 100 }; });
/** When the door goes, for each rank: the higher it is, the longer the gate takes to fill. The scores are cut to these (scripts/art/forge-sounds.py). */
const RISES = [3100, 3100, 3300, 3500, 3750, 4000, 4400, 4500, 4600, 4700, 4850, 6000];
const HIT = [550, 1150], BREAK = 1700, LIT = 1950;
type Step = "hold" | "break" | "rise" | "name" | "end";
const UP: Step[] = ["rise", "name", "end"];

/** A new rank: the old crest cracks and goes, the gate at the top of the world lights up, and the new one bursts out of it. */
export default function RankUp({ from, to, points, chest, onClose }: { from: RankTierInfo; to: RankTierInfo; points: number; /** The chest this rank pays, if it pays one. */ chest?: { name: string; color: string } | null; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), [step, setStep] = useState<Step>("hold"), [cracks, setCracks] = useState(0), go = useRef<HTMLButtonElement>(null), n = place(to.id), lv = size(to.id), k = 0.8 + n * 0.12, RISE = RISES[n], NAME = RISE + 1200, END = RISE + 2400, hush = lv === 3 ? 1000 : 0, [lit, setLit] = useState(0), [twice, setTwice] = useState(false), end = useRef(onClose);
  useEffect(() => { end.current = onClose; }, [onClose]);
  useEffect(() => { const was = document.activeElement as HTMLElement | null, key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); end.current(); } }; box.current?.focus(); window.addEventListener("keydown", key, true); return () => { window.removeEventListener("keydown", key, true); was?.focus?.(); }; }, []);
  useEffect(() => {
    const f = new DeckFx(canvas.current!), fit = () => f.size(), calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches, T: number[] = [], t = (ms: number, g: () => void) => T.push(window.setTimeout(g, calm ? 0 : ms)), quiet = playScore(`rank-up-${n}`), at = () => { const o = canvas.current!.getBoundingClientRect(); return { x: o.width / 2, y: o.height * (o.width > o.height ? 0.35 : 0.4) }; };
    const gate = () => (box.current?.querySelector<HTMLElement>(".ru-scene")?.offsetWidth ?? 400) * 0.33, sky = new Sky(to.color, () => ({ ...at(), r: gate() })), bolt = (i: number, hard = 6) => { const p = at(), r = gate(), a = -Math.PI / 2 + (i % 2 ? 1 : -1) * (0.25 + Math.random() * 0.9), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; sky.strike(x + (i % 2 ? 1 : -1) * (20 + Math.random() * 120), -10, x, y); f.pop(0.32); quake(hard, 220); f.burst(x, y, [to.color, "#ffffff"], 34, 420); f.ring(x, y, 110, "#ffffff", 0.35); }; f.extra = sky.paint;
    const quake = (n: number, ms = 360) => { if (!calm) box.current?.querySelector(".ru-cam")?.animate([[0, 0], [-n, n / 2], [n, -n / 2], [-n / 2, -n / 3], [n / 3, n / 4], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })), ms); };
    f.tone = from.color; f.aim = 0.14; f.at = { x: 0.5, y: 0.4 }; f.drift = 0.3; window.addEventListener("resize", fit);
    HIT.forEach((ms, i) => t(ms, () => { const p = at(); setCracks(i + 1); quake(5 + i * 4); f.burst(p.x, p.y, [from.color, "#ffffff"], 22 + i * 14, 300); f.ring(p.x, p.y, 200, "#ffffff", 0.3); }));
    t(BREAK, () => { const p = at(); setStep("break"); quake(14, 480); f.pop(0.7); f.aim = 0; f.burst(p.x, p.y, [from.color, "#ffffff", "#8a94b8"], 130, 620); f.ring(p.x, p.y, 560, from.color, 0.6); });
    // the gate fills: a gem for every rank they have, and from Diamond the sky joins in
    const E = RISE - hush, gap = (E - 250 - LIT) / (n + 1);
    for (let i = 0; i <= n; i++) t(LIT + gap * i, () => { const o = box.current!.querySelector(".ru-scene")!.getBoundingClientRect(), x = o.left + (GEMS[i].x / 100) * o.width, y = o.top + (GEMS[i].y / 100) * o.height; setLit(i + 1); quake(2 + i * 0.9, 160); f.burst(x, y, [to.color, "#ffffff"], 16 + i * 3, 260 + i * 18); f.ring(x, y, 60 + i * 7, "#ffffff", 0.35); });
    t(LIT, () => { sky.pull = 14 + n * 14; f.tone = to.color; });
    if (n > 3) for (let i = 0; i < n - 2; i++) t(2100 + ((E - 2300) * (i + 0.5)) / (n - 2), () => bolt(i));
    if (hush) t(E, () => { sky.pull = 420; sky.dark = 0.93; f.aim = 0; f.drift = 0; });
    t(RISE, () => { const p = at(); setStep("rise"); sky.pull = 0; sky.dark = 0; if (n > 4) sky.stones = Math.min(9, n - 2); if (n > 5) sky.fall = (n - 5) * 0.55; if (n > 6) t(120, () => { const w = canvas.current!.clientWidth; for (let i = 0; i < n - 5; i++) sky.jet(w * (0.06 + (0.88 * i) / Math.max(1, n - 6)), 46); }); f.tone = to.color; f.aim = 0.6; f.drift = 1; f.pop(1); quake(16 * k, 700); f.burst(p.x, p.y, [to.color, "#ffffff", "#fff4b0"], Math.round(170 * k), 760); f.burst(p.x, p.y, [to.color, "#fff4b0"], Math.round(70 * k), 620, true); f.ring(p.x, p.y, 900, "#ffffff", 0.9); f.ring(p.x, p.y, 600, to.color, 0.7); for (let i = 1; i < 2 + lv * 2; i++) t(i * 130, () => f.ring(p.x, p.y, 480 + i * 130, i % 2 ? to.color : "#ffffff", 0.8)); });
    t(NAME, () => { const p = at(); setStep("name"); f.aim = 0.22; quake(10 * k); f.pop(0.45); f.burst(p.x, p.y, [to.color, "#ffffff"], Math.round(90 * k), 560); f.ring(p.x, p.y, 520, to.color, 0.6); });
    t(END, () => { const p = at(); setStep("end"); f.pop(0.6); quake(12 * k); f.burst(p.x, p.y, [to.color, "#ffffff", "#ffd84a"], Math.round(160 * k), 720); f.burst(p.x, p.y, [to.color, "#ffd84a", "#ffffff"], Math.round(110 * k), 640, true); f.ring(p.x, p.y, 800, "#ffffff", 0.9); if (n > 4) { bolt(0, 3); bolt(1, 3); } go.current?.focus({ preventScroll: true }); });
    if (lv === 3) { t(RISE + 3500, () => { sky.pull = 380; f.aim = 0.5; }); t(RISE + 4600, () => { const p = at(), w = canvas.current!.clientWidth; setTwice(true); sky.pull = 0; f.pop(1); quake(22, 800); f.burst(p.x, p.y, [to.color, "#ffffff", "#ffd84a"], 340, 900); f.burst(p.x, p.y, ["#ffd84a", "#fff4b0", to.color], 240, 760, true); for (let i = 0; i < 6; i++) t(i * 120, () => f.ring(p.x, p.y, 500 + i * 150, i % 2 ? "#ffd84a" : "#ffffff", 0.9)); for (let i = 0; i < 7; i++) sky.jet(w * (0.05 + 0.15 * i), 60); for (let i = 0; i < 6; i++) t(150 + i * 170, () => bolt(i, 5)); }); }
    if (!calm) for (let i = 0; i < 2 + n * 2; i++) t(END + 700 + i * Math.max(260, 760 - n * 45), () => { const o = canvas.current!.getBoundingClientRect(), x = o.width * (0.12 + Math.random() * 0.76), y = o.height * (0.08 + Math.random() * 0.34); f.burst(x, y, [to.color, "#ffffff", ["#ffd84a", "#7deaff", "#ff8ad0"][i % 3]], 60, 380, false, 0.1); f.ring(x, y, 130, to.color, 0.5); });
    t(END + 4200 + n * 700, () => { f.aim = 0.12; f.drift = 0.4; });
    return () => { f.stop(); quiet(); T.forEach(window.clearTimeout); window.removeEventListener("resize", fit); };
  }, [from, to, lv, k, n, RISE, NAME, END, hush]);
  const skip = () => { playClick(); onClose(); };
  return createPortal(<div ref={box} className="ru" role="dialog" aria-modal="true" aria-label={`Rank up: ${to.name}`} tabIndex={-1} data-step={step} data-cracks={cracks} data-lv={lv} data-twice={twice || undefined} style={{ "--old": from.color, "--tone": to.color, "--fill": `${RISE - LIT}ms`, "--spin": `${1 + Math.floor(n / 2)}`, "--rise": `url(${ART}rise-${to.id}.png)` } as CSSProperties}>
    <div className="ru-cam" aria-hidden="true"><div className="ru-scene"><i className="ru-sky" />{n > 5 && <i className="ru-ring" />}{n > 8 && <i className="ru-ring is-far" />}
      {GEMS.slice(0, n + 1).map((g, i) => <i key={i} className="ru-gem" data-lit={lit > i || UP.includes(step) || undefined} style={{ left: `${g.x}%`, top: `${g.y}%` }} />)}
      <span className="ru-door"><i className="ru-turn" /><i className="ru-half" /><i className="ru-half is-right" /><i className="ru-crack" /></span><i className="ru-beam" /><span className="ru-new"><Crest id={to.id} /><i className="ru-gleam" style={{ maskImage: `url(${crest(to.id)})`, WebkitMaskImage: `url(${crest(to.id)})` }} /></span><i className="ru-spout" /></div><i className="ru-night" />
      <span className="ru-old">{SHARDS.map((s, i) => <i key={i} style={{ backgroundImage: `url(${crest(from.id)})`, clipPath: s.clip, "--x": s.x, "--y": s.y, "--r": `${s.r}deg`, "--i": i % 4 } as CSSProperties} />)}</span></div>
    <canvas ref={canvas} className="ru-fx" aria-hidden="true" />
    <button type="button" className="rz-x" aria-label="Close" onClick={skip}><X size={20} /></button>
    <div className="ru-words"><p className="ru-up">{lv === 3 ? "THE TOP OF THE SEA" : lv === 2 ? "A LEGEND RISES" : "RANK UP"}</p><h2 aria-live="polite">{[...to.name.toUpperCase()].map((c, i) => <span key={i} style={{ "--i": i } as CSSProperties}>{c === " " ? "\u00a0" : c}</span>)}</h2>
      <div className="ru-more"><p><b>{points.toLocaleString("en-US")} RP</b> You can&apos;t drop below {to.name} now.</p>{chest && <p className="ru-chest" style={{ "--c": chest.color } as CSSProperties}>A <b>{chest.name} Chest</b> is waiting in your shop.</p>}<button ref={go} type="button" className="rz-btn is-gold" onClick={skip}>CONTINUE</button></div></div>
  </div>, document.body);
}
