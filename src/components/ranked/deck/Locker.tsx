"use client";
import { Reset } from "../../LocalTime";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { PIRATES } from "@/data/davy-roster";
import { LOCKER_MS, type DeckState, type LockerView } from "@/lib/davy-deck";
import { loadScore, playScore } from "@/lib/score";
import { playClick } from "@/lib/sound";
import { RARITY, useWindow } from "../void/VoidWindow";
import PirateCard, { ART, Badge, bonus, capital, cardLabel, JOB_DOES, JOB_NAME } from "./PirateCard";
import { DeckFx } from "./fx";

type Step = "rise" | "asked" | "turning" | "choose" | "taken" | "sunk";
const bg = (n: string) => ({ backgroundImage: `url(${ART}${n}.png)` });
const SOUNDS = ["locker-rise", "locker-ask", "locker-knock", "locker-open", "locker-sink", "deck-join", "deck-flip4"], TEAL = "#5cf0c8";
/** A few jellyfish that live down there: where, how big, how slow. */
const JELLIES = [[8, 22, 1, 19], [84, 14, 0.8, 23], [70, 52, 0.55, 17], [20, 60, 0.6, 21], [93, 40, 1.15, 26]] as const;

/**
 * Davy Jones' Locker, once a day: you sink down to it, it asks one question, and it opens for a rare answer. The clock and
 * the answers are the server's, so closing the page never buys more time, and an open Locker waits until somebody is chosen.
 */
export default function Locker({ locker, act, owned, onClose }: { locker: LockerView; act: (b: Record<string, unknown>) => Promise<DeckState>; owned: ReadonlySet<string>; onClose: () => void }) {
  const box = useWindow(onClose), canvas = useRef<HTMLCanvasElement>(null), fx = useRef<DeckFx | null>(null), hand = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null), hush = useRef<(() => void) | null>(null), timers = useRef<number[]>([]);
  const [had] = useState(owned), [step, setStep] = useState<Step>(locker.stage === "open" ? "turning" : locker.stage === "asked" ? "asked" : locker.stage === "sunk" ? "sunk" : "rise"), [cards, setCards] = useState(locker.cards), [question, setQuestion] = useState(locker.question), [ends, setEnds] = useState(() => Date.now() + locker.left), [now, setNow] = useState(() => Date.now());
  const [text, setText] = useState(""), [note, setNote] = useState<{ n: number; text: string } | null>(null), [could, setCould] = useState(locker.could), [on, setOn] = useState<string | null>(null), [up, setUp] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState(""), sending = useRef(false);
  const later = useCallback((ms: number, f: () => void) => { timers.current.push(window.setTimeout(f, ms)); }, []), quake = useCallback((n: number) => { if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) box.current?.querySelector(".lk-cam")?.animate([[0, 0], [-n, n / 2], [n, -n / 2], [-n / 2, -n / 3], [n / 3, 0], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })), 340); }, [box]);
  const rest = Math.max(0, ends - now), sec = Math.ceil(rest / 1000), p = on ? PIRATES.get(on)! : null, k = step === "asked" ? 1 - rest / LOCKER_MS : 0;

  useEffect(() => { const f = new DeckFx(canvas.current!), fit = () => f.size(), T = timers.current; fx.current = f; f.tone = TEAL; f.aim = 0.12; f.drift = 0.7; f.at = { x: 0.5, y: 0.4 }; window.addEventListener("resize", fit); for (const n of SOUNDS) void loadScore(n)?.catch(() => undefined); return () => { f.stop(); window.removeEventListener("resize", fit); T.forEach(window.clearTimeout); hush.current?.(); }; }, []);
  // A phone's keyboard takes half the screen: the scene moves up into what is left.
  useEffect(() => { const v = window.visualViewport, el = box.current; if (!v || !el) return; const fit = () => { el.style.height = `${v.height}px`; el.style.top = `${v.offsetTop}px`; el.toggleAttribute("data-tight", v.height < 600); fx.current?.size(); }; fit(); v.addEventListener("resize", fit); v.addEventListener("scroll", fit); return () => { v.removeEventListener("resize", fit); v.removeEventListener("scroll", fit); }; }, [box]);
  // Down through the water once, and then it opens its eyes.
  useEffect(() => { if (step !== "rise") return; const a = window.setTimeout(() => playScore("locker-rise"), 80), b = window.setTimeout(() => { quake(12); const o = canvas.current!.getBoundingClientRect(); fx.current?.burst(o.width / 2, o.height * 0.66, ["#e8dcb0", "#8cc8b0", "#ffffff"], 70, 300); fx.current?.ring(o.width / 2, o.height * 0.3, 420, TEAL, 0.8); }, 2700); return () => { window.clearTimeout(a); window.clearTimeout(b); }; }, [step, quake]);
  // The doors swing, light comes out, and three pirates come with it.
  useEffect(() => {
    if (step !== "turning") return; hush.current?.(); playScore("locker-open"); const f = fx.current!, o = canvas.current!.getBoundingClientRect(), T: number[] = [], t = (ms: number, g: () => void) => T.push(window.setTimeout(g, ms)); f.aim = 0.3;
    t(340, () => { quake(9); f.burst(o.width / 2, o.height * 0.4, ["#ffd84a", "#fff4b0", "#c49468"], 40, 340); }); t(1350, () => { f.tone = "#ffe08a"; f.pop(0.9); f.aim = 1; quake(16); f.burst(o.width / 2, o.height * 0.42, ["#ffd84a", "#ffffff", TEAL, "#fb7185"], 170, 640); f.burst(o.width / 2, o.height * 0.42, ["#ffd84a", "#fff4b0"], 70, 520, true); f.ring(o.width / 2, o.height * 0.42, 700, "#ffffff", 0.8); });
    t(2100, () => setStep("choose")); [0, 1, 2].forEach((i) => t(2700 + i * 620, () => { setUp(i + 1); playScore("deck-flip4"); const r = hand.current?.children[i]?.getBoundingClientRect(); if (r) { const tone = RARITY[PIRATES.get(cards[i])!.rarity]; f.burst(r.left - o.left + r.width / 2, r.top - o.top + r.height / 2, [tone, "#ffffff"], 70, 460); f.ring(r.left - o.left + r.width / 2, r.top - o.top + r.height / 2, 260, tone, 0.5); } quake(7); })); t(3000, () => { f.aim = 0.5; });
    // The step moves on while the cards are still turning, so these outlive this effect and go with the scene.
    timers.current.push(...T);
  }, [step, cards, quake]);
  const sink = useCallback((L: string[]) => { hush.current?.(); setCould(L); setStep("sunk"); playScore("locker-sink"); const f = fx.current; if (f) { f.aim = 0; f.tone = "#24606c"; } quake(12); }, [quake]);
  useEffect(() => { if (step !== "asked") return; const id = window.setInterval(() => setNow(Date.now()), 100); return () => window.clearInterval(id); }, [step]);
  // A moment after the clock, the server is asked how it ended: an answer may still have been on its way.
  useEffect(() => { if (step !== "asked" || rest > 0) return; const id = window.setTimeout(() => { void act({ action: "locker-ask" }).then((s) => { if (s.locker?.stage === "open") { setCards(s.locker.cards); setStep("turning"); } else sink(s.locker?.could ?? []); }, () => sink([])); }, 2700); return () => window.clearTimeout(id); }, [step, rest, act, sink]);
  useEffect(() => { if (step === "asked") field.current?.focus({ preventScroll: true }); }, [step]);

  async function face() { if (busy) return; playClick(); setBusy(true); setError(""); try { const { locker: l } = await act({ action: "locker-ask" }); if (!l?.question) throw new Error("The Locker isn't here any more."); setQuestion(l.question); setNow(Date.now()); setEnds(Date.now() + l.left); hush.current = playScore("locker-ask", (LOCKER_MS - l.left) / 1000, 1.5); if (fx.current) fx.current.aim = 0.05; setStep("asked"); } catch (e) { setError(e instanceof Error ? e.message : "It didn't answer. Try again."); } finally { setBusy(false); } }
  async function send(e: FormEvent) {
    e.preventDefault(); const t = text.trim(); if (!t || sending.current || step !== "asked") return; sending.current = true; setText("");
    try { const { locker: l } = await act({ action: "locker-answer", text: t }); if (l?.stage === "open") { setCards(l.cards); setStep("turning"); } else { playScore("locker-knock"); quake(8); setNote((n) => ({ n: (n?.n ?? 0) + 1, text: l?.said === "easy" ? `${t} is true, but too easy. Go rarer!` : `${t} isn't an answer.` })); } }
    catch (x) { setNote((n) => ({ n: (n?.n ?? 0) + 1, text: x instanceof Error ? x.message : "That didn't get through. Try again." })); } finally { sending.current = false; field.current?.focus({ preventScroll: true }); }
  }
  async function take() { if (!on || busy) return; setBusy(true); setError(""); try { await act({ action: "locker-choose", pirate: on }); playScore("deck-join"); const f = fx.current!, o = canvas.current!.getBoundingClientRect(); setStep("taken"); later(170, () => { f.tone = RARITY[PIRATES.get(on)!.rarity]; f.aim = 1; f.pop(0.6); quake(12); f.burst(o.width / 2, o.height * 0.45, [f.tone, "#ffffff", "#ffd84a"], 150, 560); f.ring(o.width / 2, o.height * 0.45, 620, f.tone, 0.8); }); } catch (e) { setError(e instanceof Error ? e.message : "That didn't go through. Try again."); } finally { setBusy(false); } }

  const head = { rise: `${capital(locker.rarity)} Locker`, asked: "", turning: "", choose: up < 3 ? "" : "One of them is free", taken: `${p?.name} is free, and yours!`, sunk: "The Locker sank" }[step];
  return createPortal(<div ref={box} className="dk-open is-locker" role="dialog" aria-modal="true" aria-label="Davy Jones' Locker" data-void-window="locker-deep" data-step={step} data-low={(step === "asked" && sec <= 5) || undefined} data-rarity={locker.rarity} style={{ "--tone": step === "asked" ? TEAL : RARITY[locker.rarity], "--k": k } as CSSProperties}>
    <div className="lk-world" aria-hidden="true"><div className="lk-cam"><i className="lk-sea" style={bg("locker-sea")} /><i className="lk-shafts" />{JELLIES.map(([x, y, k, t], n) => <i key={n} className="lk-jelly" style={{ ...bg("locker-jelly"), left: `${x}%`, top: `${y}%`, "--k2": k, animationDuration: `1.5s, ${t}s`, animationDelay: `${-n * 0.4}s, ${-n * 5}s` } as CSSProperties} />)}
      <div className="lk-box"><i className="lk-in" /><i className="lk-door" style={bg("locker-door")} /><i className="lk-door is-right" style={bg("locker-door")} /><i className="lk-frame" style={bg("locker-frame")} /><i className="lk-eyes" /><i className="lk-wheel" key={note?.n ?? 0} data-hit={!!note || undefined}><i style={bg("locker-wheel")} /><b style={bg(`locker-stone-${locker.rarity}`)} /></i></div></div><i className="lk-hoard" style={bg("locker-hoard")} /><i className="lk-dark" /></div>
    <canvas ref={canvas} className="dk-fx" aria-hidden="true" />
    {step !== "asked" && <button type="button" data-close className="vr-x dk-x" aria-label="Close" onClick={() => { playClick(); onClose(); }}><X size={20} /></button>}
    <div className="dk-stage"><header><h2 key={head} aria-live="polite">{head}</h2><p>{step === "rise" ? `One question a day. Today it holds ${locker.rarity === "epic" ? "an Epic" : `a ${capital(locker.rarity)}`} pirate.` : step === "sunk" ? <>It rises again at <Reset />, with {locker.next === "epic" ? "an Epic" : `a ${capital(locker.next)}`} pirate inside.</> : step === "choose" && up > 2 && !on ? "Tap a card to look closer" : ""}</p></header>
      <div className="dk-table">{(step === "choose" || step === "taken") && <div ref={hand} className="dk-hand" data-picked={!!on || undefined}>{cards.map((id, i) => <button key={id} type="button" data-id={id} data-on={on === id || undefined} disabled={step !== "choose" || up < 3} aria-pressed={on === id} aria-label={up > i ? cardLabel(id) : "A card, face down"} onClick={() => { playClick(); setOn(id); }} style={{ "--i": i - 1 } as CSSProperties}><span className="dk-flip" key={up > i ? "up" : "down"} data-up={up > i || undefined}><PirateCard id={id} down={up <= i} /></span>{up > i && had.has(id) && step !== "taken" && <em>Owned</em>}</button>)}</div>}</div>
      <div className="dk-under">
        {step === "rise" && <div className="lk-rules"><ul><li><b>15 seconds</b> on the clock</li><li>Only a <b>rare answer or better</b> turns the lock</li><li>Guess as often as you like</li></ul></div>}
        {step === "asked" && <form className="lk-ask" onSubmit={(e) => void send(e)} autoComplete="off"><span className="lk-clock" role="timer" aria-label={`${sec} seconds left`}><i style={{ width: `${(rest / LOCKER_MS) * 100}%` }} /><b>{sec}</b></span><p className="lk-q">{question}</p><p className="lk-note" key={note?.n ?? 0} role="status" data-bad={!!note || undefined}>{rest <= 0 ? "Too late…" : note?.text ?? "Rare answers or better"}</p><div className="lk-in-row"><input ref={field} value={text} maxLength={80} onChange={(e) => setText(e.target.value)} disabled={rest <= 0} placeholder="Your answer" aria-label={question ?? "Your answer"} autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="send" name="answer" /><button type="submit" className="vr-btn is-gold" onPointerDown={(e) => e.preventDefault()} disabled={rest <= 0}>TURN</button></div></form>}
        {step === "choose" && p && <div className="dk-info" key={p.id}><p><Badge job={p.job} /><b>{p.name}</b><span>{bonus(p.rarity)}</span></p><p>{JOB_DOES[p.job]}.</p></div>}
        {step === "sunk" && could.length > 0 && <p className="lk-could">Any of these would have opened it: <b>{could.join(", ")}</b></p>}
        {error && <p role="alert" className="dk-bad">{error}</p>}
        {step === "rise" && <button type="button" className="vr-btn is-gold is-big" disabled={busy} onClick={() => void face()}>ASK ME</button>}
        {step === "choose" && up > 2 && <button type="button" className="vr-btn is-gold is-big" disabled={!on || busy} onClick={() => void take()}>{p ? `FREE ${p.name.toUpperCase()}` : "PICK A CARD"}</button>}
        {step === "taken" && <button type="button" className="vr-btn is-gold is-big" autoFocus onClick={() => { playClick(); onClose(); }}>{`WELCOME ABOARD, ${JOB_NAME[p!.job].toUpperCase()}`}</button>}
        {step === "sunk" && <button type="button" className="vr-btn is-big" onClick={() => { playClick(); onClose(); }}>SWIM BACK UP</button>}
      </div></div></div>, document.querySelector(".rk-ab") ?? document.body);
}
