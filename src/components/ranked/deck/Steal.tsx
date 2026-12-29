"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Lock, X } from "lucide-react";
import { PIRATES } from "@/data/davy-roster";
import { HIDE_MS } from "@/lib/davy-deck";
import { loadScore, playScore } from "@/lib/score";
import { playClick, playTick } from "@/lib/sound";
import { RARITY, useWindow } from "../void/VoidWindow";
import PirateCard, { bonus, cardLabel, JOB_NAME } from "./PirateCard";
import { DeckFx } from "./fx";

type Step = "choose" | "hook" | "done";
/**
 * After a ranked fight. The beaten captain hides one of their five (`hiding`), then the winner looks over the rest and
 * hauls one aboard. `left` is how long there is to hide somebody, and `hidden` is who can't be taken once that is settled.
 */
export default function Steal({ rival, cards, owned, hidden, left = 0, hiding = false, onTake, onClose }: { rival: string; cards: readonly string[]; owned?: ReadonlySet<string>; hidden: string | null; left?: number; hiding?: boolean; onTake: (id: string) => Promise<void>; onClose: () => void }) {
  const box = useWindow(onClose), canvas = useRef<HTMLCanvasElement>(null), fx = useRef<DeckFx | null>(null), row = useRef<HTMLDivElement>(null), [L] = useState(cards), [had] = useState(owned), [on, setOn] = useState<string | null>(null), [step, setStep] = useState<Step>("choose"), [busy, setBusy] = useState(false), [error, setError] = useState(""), p = on ? PIRATES.get(on)! : null;
  // The server says how long is left now and then; between answers it runs down here.
  const [ends, setEnds] = useState(() => Date.now() + left), [now, setNow] = useState(() => Date.now()), clock = hiding || !hidden, rest = Math.max(0, ends - now), sec = Math.ceil(rest / 1000), waiting = !hiding && !hidden && step === "choose";
  useEffect(() => { const id = window.setTimeout(() => setEnds(Date.now() + left), 0); return () => window.clearTimeout(id); }, [left]);
  useEffect(() => { if (!clock || step !== "choose") return; const id = window.setInterval(() => setNow(Date.now()), 200); return () => window.clearInterval(id); }, [clock, step]);
  useEffect(() => { if (hiding && step === "choose" && sec > 0 && sec <= 5) playTick(true); }, [sec, hiding, step]);
  useEffect(() => { const f = new DeckFx(canvas.current!), fit = () => f.size(); fx.current = f; f.tone = hiding ? "#6cb4ff" : "#ff8a5a"; f.aim = 0.18; f.drift = 0.3; f.at = { x: 0.5, y: 0.4 }; window.addEventListener("resize", fit); for (const n of ["deck-steal", "deck-land"]) void loadScore(n)?.catch(() => undefined); playScore("deck-land"); return () => { f.stop(); window.removeEventListener("resize", fit); }; }, [hiding]);
  useEffect(() => { if (hiding && step === "choose" && rest <= 0) { const id = window.setTimeout(onClose, 400); return () => window.clearTimeout(id); } }, [hiding, step, rest, onClose]);
  useEffect(() => { if (step !== "hook") return; const f = fx.current!, tone = RARITY[PIRATES.get(on!)!.rarity], at = () => { const r = row.current?.querySelector(`[data-id="${on}"]`)?.getBoundingClientRect(), o = canvas.current!.getBoundingClientRect(); return r ? { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 } : { x: o.width / 2, y: o.height * 0.42 }; };
    playScore("deck-steal"); const T = [window.setTimeout(() => { const m = at(); f.burst(m.x, m.y, ["#ffffff", "#cfd8ea", tone], 34, 320); f.ring(m.x, m.y, 150, "#ffffff", 0.4); }, 550), window.setTimeout(() => { const r = canvas.current!.getBoundingClientRect(); f.tone = tone; f.aim = 0.95; f.pop(0.7); f.burst(r.width / 2, r.height * 0.42, [tone, "#ffffff", "#ffd84a"], 130, 520); f.ring(r.width / 2, r.height * 0.42, 560, tone, 0.7); setStep("done"); }, 1500)]; return () => T.forEach(window.clearTimeout); }, [step, on]);
  async function go() { if (!on || busy) return; playClick(); setBusy(true); setError(""); try { await onTake(on); if (hiding) onClose(); else setStep("hook"); } catch (e) { setError(e instanceof Error ? e.message : "That didn't go through. Try again."); } finally { setBusy(false); } }
  const head = step === "done" ? `${p!.name} sails with you now!` : hiding ? "Hide one of your pirates" : waiting ? `${rival} is hiding somebody…` : "Take one of their crew", line = step === "done" ? `${rival} has lost a ${JOB_NAME[p!.job].toLowerCase()}.` : hiding ? `${rival} won, and takes one of the others. If time runs out, your rarest is hidden.` : waiting ? "Then you choose from the rest." : `These fought for ${rival}. One of them is yours to keep.`;
  return createPortal(<div ref={box} className="dk-open is-steal" role="dialog" aria-modal="true" aria-label={hiding ? "Hide one of your pirates" : `Take a pirate from ${rival}`} data-void-window="steal" data-step={waiting ? "wait" : step} style={{ "--tone": p ? RARITY[p.rarity] : hiding ? "#6cb4ff" : "#ff8a5a" } as CSSProperties}>
    <canvas ref={canvas} className="dk-fx" aria-hidden="true" /><button type="button" data-close className="vr-x dk-x" aria-label="Close" onClick={() => { playClick(); onClose(); }}><X size={20} /></button>
    <div className="dk-stage"><header><h2 key={head} aria-live="polite">{head}</h2><p>{line}</p>{clock && step === "choose" && <span className="dk-timer" role="timer" aria-label={`${sec} seconds left`} data-low={sec <= 5 || undefined}><i style={{ width: `${(rest / HIDE_MS) * 100}%` }} /></span>}</header>
      <div ref={row} className="dk-row" data-picked={!!on || undefined}>{L.map((id, i) => { const off = !hiding && id === hidden; return <button key={id} type="button" data-id={id} data-on={on === id || undefined} disabled={step !== "choose" || waiting || off} aria-pressed={on === id} aria-label={off ? `${cardLabel(id)}, hidden` : cardLabel(id)} onClick={() => { playClick(); setOn(id); }} style={{ "--i": i } as CSSProperties}><PirateCard id={id} />{off && <span className="dk-hid"><Lock />HIDDEN</span>}{step === "hook" && on === id && <i className="dk-hook" aria-hidden="true" />}{had?.has(id) && !off && !waiting && step === "choose" && <em>Owned</em>}</button>; })}</div>
      <div className="dk-under">{step === "choose" && p && <div className="dk-info" key={p.id}><p><b>{p.name}</b><span>{bonus(p.rarity)}</span></p></div>}{error && <p role="alert" className="dk-bad">{error}</p>}
        {step === "choose" && !waiting ? <button type="button" className="vr-btn is-gold is-big" disabled={!on || busy} onClick={() => void go()}>{hiding ? (p ? `HIDE ${p.name.toUpperCase()}` : "PICK A PIRATE") : busy ? "THROWING THE HOOK…" : p ? `STEAL ${p.name.toUpperCase()}` : "PICK A PIRATE"}</button> : step === "done" && <button type="button" className="vr-btn is-gold is-big" autoFocus onClick={() => { playClick(); onClose(); }}>WELCOME ABOARD</button>}</div>
    </div></div>, document.querySelector(".rk-ab") ?? document.body);
}
