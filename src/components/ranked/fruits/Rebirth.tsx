"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { RARITIES, type Rarity } from "@/data/davy-roster";
import type { TreeState } from "@/lib/fruit-tree";
import { loadScore, playScore } from "@/lib/score";
import { playClick } from "@/lib/sound";
import { FRUITS, RANKS, type FruitId } from "../roulette/data";
import { useWindow } from "../void/VoidWindow";
import { DeckFx } from "../deck/fx";
import FruitPage, { FART, pageLabel, tone } from "./FruitPage";

export const PLAIN = ["apple", "pear", "orange", "banana", "grapes", "pineapple", "melon", "peach"] as const;
/** What an ordinary fruit is before the tree wakes it. The ones that grow later go round again. */
export const plainFor = (slot: number | null, grown = 0) => PLAIN[(slot ?? grown) % PLAIN.length];
type Step = "wait" | "burst" | "deal" | "choose" | "taken";
const SOUNDS = ["fruit-wake", "fruit-burst", "fruit-take", ...[0, 1, 2, 3, 4, 5].map((i) => `fruit-page${i}`)], HOLD = 1500;

/** The ordinary fruit, with the spirals closing over it as it wakes. `k` runs from 0 to 1. */
function Waking({ name, k, color }: { name: string; k: number; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null), base = useRef<ImageData | null>(null), now = useRef({ k, color });
  const draw = useCallback(() => {
    const c = ref.current?.getContext("2d"), src = base.current; if (!c || !src) return; const out = c.createImageData(44, 48), { k: p, color: col } = now.current, [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16));
    for (let y = 0; y < 48; y++) for (let x = 0; x < 44; x++) {
      const i = (y * 44 + x) * 4; if (!src.data[i + 3]) continue; const dx = x - 21.5, dy = y - 27.5, q = Math.hypot(dx, dy), a = Math.atan2(dy, dx) / 6.2832, u = (((q / 8.5 - a) % 1) + 1) % 1, on = p * 27 > q * 0.9 + u * 3 && y > 12, line = on && u < 0.36, edge = on && u >= 0.36 && u < 0.46;
      const L = (src.data[i] * 0.3 + src.data[i + 1] * 0.59 + src.data[i + 2] * 0.11) / 255, dark = src.data[i] + src.data[i + 1] + src.data[i + 2] < 60; const mix = (v: number, t: number) => (dark ? v : line ? Math.min(255, t * (0.45 + L * 0.8) + 40 * p) : edge ? v * 0.42 : on ? v * 0.55 + t * 0.45 * (0.4 + L) : v);
      out.data[i] = mix(src.data[i], r); out.data[i + 1] = mix(src.data[i + 1], g); out.data[i + 2] = mix(src.data[i + 2], b); out.data[i + 3] = 255;
    } c.putImageData(out, 0, 0);
  }, []);
  useEffect(() => { let gone = false; const i = new Image(); i.onload = () => { if (gone) return; const c = document.createElement("canvas"); c.width = 44; c.height = 48; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); base.current = g.getImageData(0, 0, 44, 48); draw(); }; i.src = `${FART}plain-${name}.png`; return () => { gone = true; }; }, [name, draw]);
  useEffect(() => { now.current = { k, color }; draw(); }, [k, color, draw]);
  return <canvas ref={ref} width={44} height={48} />;
}

/** Hold an ordinary fruit until it is reborn, turn over the three pages, keep one. The three were settled before they are shown, so closing this changes nothing. */
export default function Rebirth({ state, slot, act, onNext, onClose }: { state: TreeState; /** Which starting fruit this is, or null for one the tree grew. */ slot: number | null; act: (b: Record<string, unknown>) => Promise<TreeState>; /** Goes to the next fruit that is ready, if there is one. */ onNext: () => void; onClose: () => void }) {
  const box = useWindow(onClose), canvas = useRef<HTMLCanvasElement>(null), fx = useRef<DeckFx | null>(null), fruit = useRef<HTMLDivElement>(null), hand = useRef<HTMLDivElement>(null), timers = useRef<number[]>([]), held = useRef(false), hush = useRef<(() => void) | null>(null);
  const [offer] = useState(state.offer), [plain] = useState(() => plainFor(slot, state.grown)), [rarity, setRarity] = useState<Rarity | null>(offer?.rarity ?? null), [L, setL] = useState<FruitId[]>(offer?.fruits ?? []), [step, setStep] = useState<Step>("wait"), [k, setK] = useState(0), [up, setUp] = useState(0), [on, setOn] = useState<FruitId | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const color = rarity ? tone(rarity) : "#cbd8ea", level = rarity ? RARITIES.indexOf(rarity) : 0, ready = L.length > 0, F = on ? FRUITS[on] : null;
  const later = useCallback((ms: number, f: () => void) => { timers.current.push(window.setTimeout(f, ms)); }, []), quake = useCallback((n = 7) => { if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) box.current?.querySelector(".ft-play")?.animate([[0, 0], [-n, n / 2], [n, -n / 2], [-n / 2, -n / 3], [n / 3, 0], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })), 300); }, [box]);
  const middle = (el: Element | null) => { const r = el?.getBoundingClientRect(), o = canvas.current!.getBoundingClientRect(); return r ? { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 } : { x: o.width / 2, y: o.height * 0.42 }; };

  useEffect(() => { const f = new DeckFx(canvas.current!), fit = () => f.size(), T = timers.current; fx.current = f; f.tone = "#b0f0c0"; f.drift = 0.35; f.aim = 0.12; f.at = { x: 0.5, y: 0.42 }; window.addEventListener("resize", fit); for (const n of SOUNDS) void loadScore(n)?.catch(() => undefined); for (const r of [...RARITIES, "back"]) { const i = new Image(); i.src = `${FART}page-${r}.png`; } return () => { f.stop(); window.removeEventListener("resize", fit); T.forEach(window.clearTimeout); hush.current?.(); }; }, []);
  // Settled as soon as it is on screen, so waking it never has to wait.
  const wake = useCallback(async () => { setError(""); try { const s = await act({ action: "wake", ...(slot === null ? {} : { slot }) }); if (s.offer) { setL(s.offer.fruits); setRarity(s.offer.rarity); } } catch (e) { setError(e instanceof Error ? e.message : "Couldn't wake the fruit."); } }, [act, slot]);
  useEffect(() => { if (step !== "wait" || L.length) return; const id = window.setTimeout(() => void wake(), 0); return () => window.clearTimeout(id); }, [step, L.length, wake]);

  const burst = useCallback(() => {
    held.current = false; hush.current?.(); hush.current = null; const f = fx.current!, m = middle(fruit.current); setStep("burst"); playScore("fruit-burst"); try { navigator.vibrate?.([30, 40, 80]); } catch { /* not allowed here */ } f.tone = color; f.pop(0.9); f.aim = 1; quake(9 + level * 2); f.burst(m.x, m.y, [color, "#ffffff", "#ffe98c"], 90 + level * 26, 560 + level * 60); f.burst(m.x, m.y, ["#6ae88a", "#2c9c50", "#c8ffb0"], 34, 420, true); f.ring(m.x, m.y, 620, "#ffffff", 0.7); f.ring(m.x, m.y, 380, color, 0.55);
    later(520, () => setStep("deal")); later(1000, () => { f.aim = 0.34; }); const gap = level > 3 ? 640 : 460; L.forEach((_, i) => later(1420 + i * gap, () => { setUp(i + 1); playScore(`fruit-page${Math.min(5, level)}`); const c = middle(hand.current?.children[i] ?? null); f.burst(c.x, c.y, [color, "#ffffff"], 18 + level * 14, 260 + level * 50); f.ring(c.x, c.y, 130 + level * 30, color, 0.45); if (level > 2) quake(4 + level); })); later(1420 + (L.length - 1) * gap + 520, () => { setStep("choose"); if (L.length === 1) setOn(L[0]); });
  }, [L, color, level, later, quake]);
  // The spirals close while it is held and slip back when it is let go. A single tap wakes it all the way.
  const go = useRef(burst); useEffect(() => { go.current = burst; }, [burst]);
  useEffect(() => {
    if (step !== "wait" || !ready) return; let raf = 0, last = performance.now(), v = 0; const f = (n: number) => { const dt = Math.min(60, n - last); last = n; const was = v; v = Math.max(0, Math.min(1, v + (held.current ? dt / HOLD : -dt / 700))); if (v !== was) { setK(v); const e = fx.current; if (e) { e.aim = 0.12 + v * 0.5; e.tone = v > 0.15 ? color : "#b0f0c0"; if (held.current && Math.random() < 0.2 + v) { const m = middle(fruit.current); e.spray(m.x + (Math.random() - 0.5) * 90, m.y + (Math.random() - 0.3) * 90, [color, "#ffffff"], 1 + Math.round(v * 3)); } } } if (v >= 1) { go.current(); return; } raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [step, ready, color]);
  const hold = (e?: PointerEvent) => { if (step !== "wait" || !ready || held.current) return; if (e) (e.currentTarget as Element).setPointerCapture(e.pointerId); held.current = true; hush.current?.(); hush.current = playScore("fruit-wake", k * 1.5); }, from = useRef(0);
  const drop = () => { if (!held.current || step !== "wait") return; if (performance.now() - from.current < 260) return; held.current = false; hush.current?.(); hush.current = null; };

  async function take() {
    if (!on || busy) return; setBusy(true); setError("");
    try { await act({ action: "choose", fruit: on }); setStep("taken"); playScore("fruit-take"); const f = fx.current!, m = middle(hand.current?.querySelector(`[data-id="${on}"]`) ?? null), hue = FRUITS[on].hue; later(90, () => { quake(5); f.burst(m.x, m.y, [hue.mid, hue.hi], 24, 260); }); later(500, () => { const c = middle(null); f.tone = hue.mid; f.aim = 0.95; f.pop(0.5); quake(11); f.burst(c.x, c.y, [hue.mid, hue.hi, "#ffffff"], 130, 500); f.ring(c.x, c.y, 560, hue.mid, 0.75); }); }
    catch (e) { setError(e instanceof Error ? e.message : "That didn't go through. Try again."); } finally { setBusy(false); }
  }
  const more = state.waiting.length ? state.waiting.length : state.ripe ? 1 : 0, head = step === "wait" ? (slot === null ? "It's ripe!" : `${rarity ? RANKS[rarity].name : "An ordinary"} ${rarity ? "fruit" : plain}`) : step === "taken" ? `The ${F?.name} Fruit is yours!` : step === "choose" ? (L.length > 1 ? "Choose one to keep" : "The last one") : "";
  return createPortal(<div ref={box} className="dk-open ft-open" role="dialog" aria-modal="true" aria-label="Wake a devil fruit" data-void-window="rebirth" data-step={step} style={{ "--tone": color, "--k": k } as CSSProperties}>
    <i className="ft-back" aria-hidden="true" /><canvas ref={canvas} className="dk-fx" aria-hidden="true" /><button type="button" data-close className="vr-x dk-x" aria-label="Close" onClick={() => { playClick(); onClose(); }}><X size={20} /></button>
    <div className="dk-stage ft-play"><header><h2 key={head} aria-live="polite">{head}</h2><p>{step === "wait" ? "Something is about to be reborn inside it." : step === "choose" && !on ? "Tap a page to read it" : step === "taken" ? "It can turn up on your wheel from now on. Nobody can take it." : ""}</p></header>
      <div className="dk-table">
        {(step === "wait" || step === "burst") && <div ref={fruit} className="ft-fruit" role="button" tabIndex={0} aria-label="Hold to wake the fruit" data-ready={ready || undefined} data-held={k > 0.02 || undefined} onContextMenu={(e) => e.preventDefault()} onPointerDown={(e) => { from.current = performance.now(); hold(e); }} onPointerUp={drop} onPointerCancel={() => { from.current = 0; drop(); }} onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); from.current = performance.now(); hold(); } }}><i className="ft-stalk" /><Waking name={plain} k={k} color={color} /></div>}
        {(step === "burst" || step === "deal") && <div className="ft-spirits" aria-hidden="true">{L.map((id, i) => <i key={id} style={{ "--i": i - (L.length - 1) / 2 } as CSSProperties} />)}</div>}
        {(step === "deal" || step === "choose" || step === "taken") && <div ref={hand} className="dk-hand ft-hand" data-picked={!!on || undefined}>{L.map((id, i) => <button key={id} type="button" data-id={id} data-on={on === id || undefined} disabled={step !== "choose"} aria-pressed={on === id} aria-label={up > i ? pageLabel(id) : "A page, face down"} onClick={() => { playClick(); setOn(id); }} style={{ "--i": i - (L.length - 1) / 2 } as CSSProperties}><span className="dk-flip" key={up > i ? "up" : "down"} data-up={up > i || undefined}><FruitPage id={id} down={up <= i} /></span></button>)}</div>}
      </div>
      <div className="dk-under">{step === "wait" && <p className="dk-tip">{ready ? "Tap or hold the fruit" : error ? "" : "Listening…"}</p>}
        {step === "choose" && F && <div className="dk-info" key={on}><p><b style={{ color: F.hue.mid }}>{F.name}</b><span>{RANKS[F.rank].name} · {F.move}</span></p><p>{F.does}.</p></div>}
        {error && <p role="alert" className="dk-bad">{error} {step === "wait" && <button type="button" onClick={() => void wake()}>Try again</button>}</p>}
        {step === "choose" && <button type="button" className="vr-btn is-gold is-big" disabled={!on || busy} onClick={() => void take()}>{busy ? "EATING…" : F ? `EAT THE ${F.name.toUpperCase()} FRUIT` : "PICK A PAGE"}</button>}
        {step === "taken" && <button type="button" className="vr-btn is-gold is-big" autoFocus onClick={() => { playClick(); if (more) onNext(); else onClose(); }}>{more ? (state.waiting.length ? `NEXT FRUIT (${more} LEFT)` : "WAKE THE NEXT ONE") : "BACK TO THE TREE"}</button>}</div>
    </div></div>, document.querySelector(".rk-ab") ?? document.body);
}
