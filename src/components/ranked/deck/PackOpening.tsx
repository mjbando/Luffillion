"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { JOBS, PIRATES, RARITIES, type Rarity } from "@/data/davy-roster";
import { STARTER_PACKS, type DeckState } from "@/lib/davy-deck";
import { loadScore, playScore } from "@/lib/score";
import { playClick } from "@/lib/sound";
import { useWindow } from "../void/VoidWindow";
import PirateCard, { ART, Badge, bonus, capital, cardLabel, JOB_DOES, JOB_NAME } from "./PirateCard";
import { DeckFx } from "./fx";

export const PACK_TONES: Record<string, readonly string[]> = { common: ["#cddbea", "#8698b4", "#ffffff"], uncommon: ["#6edb98", "#2cab6c", "#ffd49a"], rare: ["#46a4f4", "#96d8ff", "#ffffff"], epic: ["#ac70f0", "#ff9ede", "#d8c4ff"], legendary: ["#ffd050", "#fb9c22", "#fff4b4"] };
type Step = "wait" | "rip" | "deal" | "choose" | "taken";
const SOUNDS = ["deck-land", "deck-rip", "deck-join", ...[0, 1, 2, 3, 4].map((i) => `deck-flip${i}`)];

/** Tear a pack open, turn over three pirates, keep one. The server dealt the three before they are shown, so closing this changes nothing. */
export default function PackOpening({ state, act, onClose }: { state: DeckState; act: (b: Record<string, unknown>) => Promise<DeckState>; onClose: () => void }) {
  const box = useWindow(onClose), canvas = useRef<HTMLCanvasElement>(null), fx = useRef<DeckFx | null>(null), pack = useRef<HTMLDivElement>(null), hand = useRef<HTMLDivElement>(null), pull = useRef<{ x: number; id: number; moved: boolean } | null>(null), timers = useRef<number[]>([]);
  // What is on the table now. The state moves on as soon as a card is taken, so the scene keeps its own copy.
  const [rarity, setRarity] = useState<Rarity>(state.offer?.rarity ?? state.packs[0]), [cards, setCards] = useState<string[]>(state.offer?.cards ?? []), [step, setStep] = useState<Step>("wait"), [tear, setTear] = useState(0), [up, setUp] = useState(0), [on, setOn] = useState<string | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(""), [round, setRound] = useState(0);
  const have = new Set(state.crew.map((c) => c.id)), jobs = new Set(state.crew.map((c) => PIRATES.get(c.id)!.job)), left = state.packs.length - (step === "taken" ? 0 : 1), tones = PACK_TONES[rarity], level = RARITIES.indexOf(rarity), rescue = !state.starting && !!state.offer?.rescue;
  const later = useCallback((ms: number, f: () => void) => { timers.current.push(window.setTimeout(f, ms)); }, []), quake = useCallback((n = 7) => { if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) box.current?.querySelector(".dk-stage")?.animate([[0, 0], [-n, n / 2], [n, -n / 2], [-n / 2, -n / 3], [n / 3, 0], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })), 300); }, [box]);
  const middle = (el: Element | null) => { const r = el?.getBoundingClientRect(), o = canvas.current!.getBoundingClientRect(); return r ? { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, w: r.width, h: r.height } : { x: o.width / 2, y: o.height * 0.45, w: 200, h: 280 }; };

  useEffect(() => { const f = new DeckFx(canvas.current!), fit = () => f.size(), T = timers.current; fx.current = f; window.addEventListener("resize", fit); for (const n of SOUNDS) void loadScore(n)?.catch(() => undefined); for (const r of new Set(STARTER_PACKS)) for (const a of ["pack", "frame", "back"]) { const i = new Image(); i.src = `${ART}${a}-${r}.png`; } return () => { f.stop(); window.removeEventListener("resize", fit); T.forEach(window.clearTimeout); }; }, []);
  // Each pack drops onto the table, and is dealt right away so tearing it never has to wait.
  const deal = useCallback(async () => { setError(""); try { const s = await act({ action: "open" }); if (s.offer) { setCards(s.offer.cards); setRarity(s.offer.rarity); } } catch (e) { setError(e instanceof Error ? e.message : "Couldn't open the pack."); } }, [act]);
  useEffect(() => { const f = fx.current!; f.tone = PACK_TONES[rarity][0]; f.aim = 0.16; f.at = { x: 0.5, y: 0.44 }; f.drift = 0.25; const id = window.setTimeout(() => playScore("deck-land"), 60), hit = window.setTimeout(() => { const m = middle(pack.current); f.ring(m.x, m.y + m.h * 0.3, 260, PACK_TONES[rarity][0], 0.5); }, 300); return () => { window.clearTimeout(id); window.clearTimeout(hit); }; }, [round, rarity]);
  useEffect(() => { if (step === "wait" && !cards.length) { const id = window.setTimeout(() => void deal(), 0); return () => window.clearTimeout(id); } }, [step, cards.length, deal]);

  const rip = useCallback(() => {
    if (step !== "wait" || !cards.length) return; const f = fx.current!, m = middle(pack.current); setTear(1); setStep("rip"); playScore("deck-rip"); f.burst(m.x, m.y - m.h * 0.42, tones, 46, 420, true);
    later(390, () => { f.pop(0.85); f.aim = 1; quake(9 + level * 2); f.burst(m.x, m.y - m.h * 0.34, [...tones, "#ffffff"], 70 + level * 26, 560 + level * 70); f.burst(m.x, m.y - m.h * 0.3, tones, 60, 480, true); f.ring(m.x, m.y - m.h * 0.3, 620, "#ffffff", 0.7); });
    later(620, () => { setStep("deal"); }); later(1050, () => { f.aim = 0.34; });
    [0, 1, 2].forEach((i) => later(1450 + i * (level > 3 ? 620 : 430), () => { setUp(i + 1); playScore(`deck-flip${level}`); const c = middle(hand.current?.children[i] ?? null); f.burst(c.x, c.y, [...tones, "#ffffff"], 18 + level * 14, 260 + level * 50); f.ring(c.x, c.y, 130 + level * 30, tones[0], 0.45); if (level > 2) quake(4 + level); }));
    later(1450 + 2 * (level > 3 ? 620 : 430) + 520, () => setStep("choose"));
  }, [step, cards.length, tones, later, quake, level]);

  const drag = { onPointerDown: (e: PointerEvent) => { if (step !== "wait") return; pull.current = { x: e.clientX, id: e.pointerId, moved: false }; (e.currentTarget as Element).setPointerCapture(e.pointerId); },
    onPointerMove: (e: PointerEvent) => { const p = pull.current, r = pack.current?.getBoundingClientRect(); if (!r) return; if (!p) { if (e.pointerType === "mouse") { pack.current!.style.setProperty("--rx", `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`); } return; } const d = Math.min(1, Math.max(0, (Math.abs(e.clientX - p.x) - 8) / (r.width * 0.72))); if (d > 0) p.moved = true; if (d > tear) { setTear(d); const o = canvas.current!.getBoundingClientRect(); fx.current?.spray(r.left - o.left + r.width * d, r.top - o.top + r.height * 0.1, tones, 2); } if (d >= 1) { pull.current = null; rip(); } },
    onPointerUp: () => { const p = pull.current; pull.current = null; if (!p || step !== "wait") return; if (!p.moved || tear > 0.5) rip(); else setTear(0); }, onPointerCancel: () => { pull.current = null; if (step === "wait") setTear(0); } };

  async function take() {
    if (!on || busy) return; setBusy(true); setError("");
    try { await act({ action: "choose", pirate: on }); setStep("taken"); playScore("deck-join"); const f = fx.current!, m = middle(hand.current?.querySelector(`[data-id="${on}"]`) ?? null); later(170, () => { f.aim = 0.9; f.pop(0.45); quake(10); f.burst(m.x, m.y, [...tones, "#ffffff"], 110, 460); f.ring(m.x, m.y, 520, tones[0], 0.7); }); }
    catch (e) { setError(e instanceof Error ? e.message : "That didn't go through. Try again."); } finally { setBusy(false); }
  }
  const next = () => { playClick(); timers.current.forEach(window.clearTimeout); timers.current.length = 0; if (!state.packs.length) { onClose(); return; } setCards(state.offer?.cards ?? []); setRarity(state.offer?.rarity ?? state.packs[0]); setUp(0); setOn(null); setTear(0); setStep("wait"); setRound((n) => n + 1); };
  const p = on ? PIRATES.get(on)! : null, open = step !== "wait" && step !== "rip";
  const head = step === "wait" ? `${capital(rarity)} Pack` : step === "taken" ? `${p?.name} joined your crew!` : step === "choose" ? "Choose one" : "";
  return createPortal(<div ref={box} className="dk-open" role="dialog" aria-modal="true" aria-label="Open a pack" data-void-window="packs" data-step={step} data-rarity={rarity} style={{ "--tone": tones[0] } as CSSProperties}>
    <canvas ref={canvas} className="dk-fx" aria-hidden="true" />
    <button type="button" data-close className="vr-x dk-x" aria-label="Close" onClick={() => { playClick(); onClose(); }}><X size={20} /></button>
    <div className="dk-stage">
      <header><h2 key={head} aria-live="polite">{head}</h2><p>{step === "wait" ? (rescue ? "One of your roles has nobody left. This one is free." : "Three pirates inside. You keep one.") : step === "choose" && !on ? "Tap a card to look closer" : ""}</p></header>
      <div className="dk-table" key={round}>
        {!open || step === "deal" ? <div ref={pack} className="dk-pack" role="button" tabIndex={0} aria-label={`Tear open the ${rarity} pack`} data-ready={!!cards.length || undefined} {...drag} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); rip(); } }} style={{ "--art": `url(${ART}pack-${rarity}.png)`, "--tear": tear } as CSSProperties}><i className="dk-body" /><i className="dk-strip" /><i className="dk-gash" /><i className="dk-gleam" /></div> : null}
        {open && <div ref={hand} className="dk-hand" data-picked={!!on || undefined}>{cards.map((id, i) => <button key={id} type="button" data-id={id} data-on={on === id || undefined} disabled={step !== "choose"} aria-pressed={on === id} aria-label={up > i ? cardLabel(id) : "A card, face down"} onClick={() => { playClick(); setOn(id); }} style={{ "--i": i - 1 } as CSSProperties}><span className="dk-flip" key={up > i ? "up" : "down"} data-up={up > i || undefined}><PirateCard id={id} down={up <= i} /></span>{up > i && have.has(id) && step !== "taken" && <em>Owned</em>}</button>)}</div>}
      </div>
      <div className="dk-under">
        {step === "wait" && <p className="dk-tip">{cards.length ? "Swipe across the top to tear it, or tap" : error ? "" : "Shuffling…"}</p>}
        {step === "choose" && p && <div className="dk-info" key={p.id}><p><Badge job={p.job} /><b>{JOB_NAME[p.job]}</b><span>{bonus(p.rarity)}</span></p><p>{JOB_DOES[p.job]}.{!jobs.has(p.job) ? <u> You don&apos;t have a {JOB_NAME[p.job].toLowerCase()} yet.</u> : ""}</p></div>}
        {error && <p role="alert" className="dk-bad">{error} {step === "wait" && <button type="button" onClick={() => void deal()}>Try again</button>}</p>}
        {step === "choose" && <button type="button" className="vr-btn is-gold is-big" disabled={!on || busy} onClick={() => void take()}>{busy ? "WELCOMING…" : p ? `TAKE ${p.name.toUpperCase()}` : "PICK A CARD"}</button>}
        {step === "taken" && <button type="button" className="vr-btn is-gold is-big" autoFocus onClick={next}>{left > 0 ? `NEXT PACK (${left} LEFT)` : "SEE YOUR DECK"}</button>}
      </div>
    </div>
    <footer className="dk-need" aria-label="Your crew so far"><ul>{JOBS.map((j) => <li key={j} data-on={jobs.has(j) || undefined}><Badge job={j} size={34} /><small>{JOB_NAME[j]}</small></li>)}</ul>{state.starting && <ol aria-label="Packs">{STARTER_PACKS.map((r, i) => { const at = STARTER_PACKS.length - state.packs.length - (step === "taken" ? 1 : 0); return <li key={i} data-s={i < at || (i === at && step === "taken") ? "done" : i === at ? "now" : ""} style={{ backgroundImage: `url(${ART}pack-${r}.png)` }} />; })}</ol>}</footer>
  </div>, document.querySelector(".rk-ab") ?? document.body);
}
