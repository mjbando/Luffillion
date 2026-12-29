"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { RANK_TIERS, type RankTierInfo } from "@/lib/ranked";
import { loadScore, playScore } from "@/lib/score";
import { playClick } from "@/lib/sound";
import { DeckFx } from "../deck/fx";
import "./result.css";

const ART = "/art/ranks/";
export const crest = (id: string) => `${ART}${id}.png`;
export const Crest = ({ id, className = "" }: { id: string; className?: string }) => <i className={`rz-crest ${className}`} aria-hidden="true" style={{ backgroundImage: `url(${crest(id)})` }} />;
/** Which of the four ceremonies a rank gets: bigger from Platinum, bigger again for Legend, and Immortal's own. */
const size = (id: string) => { const i = RANK_TIERS.findIndex((t) => t.id === id); return i < 3 ? 0 : i < 6 ? 1 : i < 11 ? 2 : 3; };
export function warmRankUp(id: string) { for (const u of [`rise-${id}`, `lip-${id}`, id]) { const i = new Image(); i.src = `${ART}${u}.png`; } void loadScore(`rank-up-${size(id)}`)?.catch(() => undefined); }
/** The old crest in twelve pieces: each a slice from the middle out, and the way it flies. */
const SHARDS = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.283 + 0.2, b = ((i + 1) / 12) * 6.283 + 0.2, m = (a + b) / 2, P = (q: number) => `${50 + Math.cos(q) * 82}% ${50 + Math.sin(q) * 82}%`; return { clip: `polygon(50% 50%, ${P(a)}, ${P(m)}, ${P(b)})`, x: Math.cos(m), y: Math.sin(m), r: ((i * 137) % 300) - 150 }; });
const HIT = [550, 1150], BREAK = 1700, RISE = 3250, NAME = RISE + 1200, END = RISE + 2400;
type Step = "hold" | "break" | "rise" | "name" | "end";

/** A new rank: the old crest cracks and goes, the sea opens, and the new one comes up out of it. */
export default function RankUp({ from, to, points, chest, onClose }: { from: RankTierInfo; to: RankTierInfo; points: number; /** The chest this rank pays, if it pays one. */ chest?: { name: string; color: string } | null; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), [step, setStep] = useState<Step>("hold"), [cracks, setCracks] = useState(0), go = useRef<HTMLButtonElement>(null), lv = size(to.id), k = 1 + lv * 0.35, end = useRef(onClose);
  useEffect(() => { end.current = onClose; }, [onClose]);
  useEffect(() => { const was = document.activeElement as HTMLElement | null, key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); end.current(); } }; box.current?.focus(); window.addEventListener("keydown", key, true); return () => { window.removeEventListener("keydown", key, true); was?.focus?.(); }; }, []);
  useEffect(() => {
    const f = new DeckFx(canvas.current!), fit = () => f.size(), calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches, T: number[] = [], t = (ms: number, g: () => void) => T.push(window.setTimeout(g, calm ? 0 : ms)), hush = playScore(`rank-up-${lv}`), at = () => { const o = canvas.current!.getBoundingClientRect(); return { x: o.width / 2, y: o.height * 0.4, h: o.height }; };
    const quake = (n: number, ms = 360) => { if (!calm) box.current?.querySelector(".ru-cam")?.animate([[0, 0], [-n, n / 2], [n, -n / 2], [-n / 2, -n / 3], [n / 3, n / 4], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })), ms); };
    f.tone = from.color; f.aim = 0.14; f.at = { x: 0.5, y: 0.4 }; f.drift = 0.3; window.addEventListener("resize", fit);
    HIT.forEach((ms, i) => t(ms, () => { const p = at(); setCracks(i + 1); quake(5 + i * 4); f.burst(p.x, p.y, [from.color, "#ffffff"], 22 + i * 14, 300); f.ring(p.x, p.y, 200, "#ffffff", 0.3); }));
    t(BREAK, () => { const p = at(); setStep("break"); quake(14, 480); f.pop(0.7); f.aim = 0; f.burst(p.x, p.y, [from.color, "#ffffff", "#8a94b8"], 130, 620); f.ring(p.x, p.y, 560, from.color, 0.6); });
    for (let i = 0; i < 6; i++) t(BREAK + 350 + i * 190, () => { const p = at(); quake(3 + i * 1.6, 200); f.ring(p.x, p.h * 0.74, 90 + i * 40, to.color, 0.45); f.burst(p.x, p.h * 0.74, [to.color, "#ffffff"], 10 + i * 6, 260 + i * 50); });
    t(RISE, () => { const p = at(); setStep("rise"); f.tone = to.color; f.aim = 0.6; f.drift = 1; f.pop(1); quake(16 * k, 700); f.burst(p.x, p.h * 0.72, [to.color, "#ffffff", "#bfe8ff"], Math.round(170 * k), 760); f.burst(p.x, p.h * 0.72, [to.color, "#fff4b0"], Math.round(70 * k), 620, true); f.ring(p.x, p.h * 0.72, 900, "#ffffff", 0.9); f.ring(p.x, p.h * 0.72, 600, to.color, 0.7); });
    t(NAME, () => { const p = at(); setStep("name"); f.aim = 0.22; quake(10 * k); f.pop(0.45); f.burst(p.x, p.y, [to.color, "#ffffff"], Math.round(90 * k), 560); f.ring(p.x, p.y, 520, to.color, 0.6); });
    t(END, () => { const p = at(); setStep("end"); f.pop(0.6); quake(12 * k); f.burst(p.x, p.y, [to.color, "#ffffff", "#ffd84a"], Math.round(160 * k), 720); f.burst(p.x, p.y, [to.color, "#ffd84a", "#ffffff"], Math.round(110 * k), 640, true); f.ring(p.x, p.y, 800, "#ffffff", 0.9); go.current?.focus({ preventScroll: true }); });
    if (!calm) for (let i = 0; i < 4 + lv * 3; i++) t(END + 700 + i * 620, () => { const o = canvas.current!.getBoundingClientRect(), x = o.width * (0.12 + Math.random() * 0.76), y = o.height * (0.08 + Math.random() * 0.34); f.burst(x, y, [to.color, "#ffffff", ["#ffd84a", "#7deaff", "#ff8ad0"][i % 3]], 60, 380, false, 0.1); f.ring(x, y, 130, to.color, 0.5); });
    t(END + 5200 + lv * 1500, () => { f.aim = 0.12; f.drift = 0.4; });
    return () => { f.stop(); hush(); T.forEach(window.clearTimeout); window.removeEventListener("resize", fit); };
  }, [from, to, lv, k]);
  const skip = () => { playClick(); onClose(); };
  return createPortal(<div ref={box} className="ru" role="dialog" aria-modal="true" aria-label={`Rank up: ${to.name}`} tabIndex={-1} data-step={step} data-cracks={cracks} data-lv={lv} style={{ "--old": from.color, "--tone": to.color, "--rise": `url(${ART}rise-${to.id}.png)`, "--lip": `url(${ART}lip-${to.id}.png)` } as CSSProperties}>
    <div className="ru-cam" aria-hidden="true"><div className="ru-scene"><i className="ru-sky" /><i className="ru-beam" /><span className="ru-new"><Crest id={to.id} /><i className="ru-gleam" style={{ maskImage: `url(${crest(to.id)})`, WebkitMaskImage: `url(${crest(to.id)})` }} /></span><i className="ru-lip" /><i className="ru-spout" /></div><i className="ru-night" />
      <span className="ru-old">{SHARDS.map((s, i) => <i key={i} style={{ backgroundImage: `url(${crest(from.id)})`, clipPath: s.clip, "--x": s.x, "--y": s.y, "--r": `${s.r}deg`, "--i": i % 4 } as CSSProperties} />)}</span></div>
    <canvas ref={canvas} className="ru-fx" aria-hidden="true" />
    <button type="button" className="rz-x" aria-label="Close" onClick={skip}><X size={20} /></button>
    <div className="ru-words"><p className="ru-up">{lv === 3 ? "THE TOP OF THE SEA" : lv === 2 ? "A LEGEND RISES" : "RANK UP"}</p><h2 aria-live="polite">{[...to.name.toUpperCase()].map((c, i) => <span key={i} style={{ "--i": i } as CSSProperties}>{c === " " ? "\u00a0" : c}</span>)}</h2>
      <div className="ru-more"><p><b>{points.toLocaleString("en-US")} RP</b> You can&apos;t drop below {to.name} now.</p>{chest && <p className="ru-chest" style={{ "--c": chest.color } as CSSProperties}>A <b>{chest.name} Chest</b> is waiting in your shop.</p>}<button ref={go} type="button" className="rz-btn is-gold" onClick={skip}>CONTINUE</button></div></div>
  </div>, document.body);
}
