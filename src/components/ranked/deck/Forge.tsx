"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { PIRATES, RARITIES, type Rarity } from "@/data/davy-roster";
import { FORGE, forgeProblem, type DeckState } from "@/lib/davy-deck";
import { loadScore, playScore } from "@/lib/score";
import { playClick } from "@/lib/sound";
import { Notice, RARITY, useWindow } from "../void/VoidWindow";
import PirateCard, { ART, Badge, bonus, capital, cardLabel, JOB_DOES } from "./PirateCard";
import { DeckFx } from "./fx";

const RUNGS = RARITIES.filter((r) => FORGE[r]), an = (r: Rarity) => (r === "epic" || r === "uncommon" ? `an ${capital(r)}` : `a ${capital(r)}`), many = (r: Rarity) => (r === "legendary" ? "Legendaries" : `${capital(r)}s`);

/** The Forge: put enough of one rarity on the slabs and melt them into somebody of the next. */
export default function Forge({ state, act }: { state: DeckState; act: (b: Record<string, unknown>) => Promise<DeckState> }) {
  const count = (r: Rarity) => state.crew.reduce((n, c) => n + (PIRATES.get(c.id)!.rarity === r ? c.n : 0), 0), [from, setFrom] = useState<Rarity>(() => [...RUNGS].reverse().find((r) => count(r) >= FORGE[r]!.n) ?? "common"), [on, setOn] = useState<string[]>([]), [error, setError] = useState(""), [show, setShow] = useState<{ ids: string[]; to: Rarity } | null>(null);
  const way = FORGE[from]!, crew = new Map(state.crew.map((c) => [c.id, c.n])), deck = new Set(state.decks.find((d) => d.slot === state.equipped)?.pirates), mine = state.crew.filter((c) => PIRATES.get(c.id)!.rarity === from).sort((a, b) => b.n - a.n || a.id.localeCompare(b.id)), left = (id: string) => (crew.get(id) ?? 0) - on.filter((x) => x === id).length, full = on.length === way.n, why = full ? forgeProblem(on, crew) : null;
  const pick = (r: Rarity) => { playClick(); setFrom(r); setOn([]); setError(""); };
  /** Spares first: doubles, then anybody who isn't in the deck you fight with. */
  const fill = () => { playClick(); setError(""); const out: string[] = []; for (const pass of [0, 1, 2]) for (const c of mine) { const inDeck = deck.has(c.id), max = pass === 0 ? c.n - 1 : pass === 1 && inDeck ? c.n - 1 : c.n; while (out.length < way.n && out.filter((x) => x === c.id).length < max) out.push(c.id); } setOn(out.slice(0, way.n)); };
  return <section className="fg" style={{ "--from": RARITY[from], "--tone": RARITY[way.to] } as CSSProperties}>
    <ul className="fg-ladder" aria-label="What the Forge can make">{RUNGS.map((r) => { const w = FORGE[r]!, n = count(r); return <li key={r}><button type="button" aria-pressed={from === r} data-ready={n >= w.n || undefined} onClick={() => pick(r)} aria-label={`${w.n} ${many(r)} make ${an(w.to)}. You have ${n}`} style={{ "--from": RARITY[r], "--tone": RARITY[w.to] } as CSSProperties}><i style={{ backgroundImage: `url(${ART}back-${w.to}.png)` }} /><b>{capital(w.to)}</b><small>{Math.min(n, 99)}/{w.n}</small></button></li>; })}</ul>
    <div className="fg-room" style={{ backgroundImage: `url(${ART}forge-cave.png)` }}><i className="fg-embers" aria-hidden="true" />
      <div className="fg-slots" data-n={way.n}>{Array.from({ length: way.n }, (_, i) => <button key={i} type="button" disabled={!on[i]} aria-label={on[i] ? `Take back ${PIRATES.get(on[i])!.name}` : `Empty slab ${i + 1}`} onClick={() => { playClick(); setOn((L) => L.filter((_, k) => k !== i)); setError(""); }} style={{ backgroundImage: `url(${ART}forge-slot-${from}.png)` }}>{on[i] && <span key={on[i]}><PirateCard id={on[i]} /></span>}</button>)}</div>
      <div className="fg-pot" data-hot={full || undefined} aria-hidden="true"><i className="fg-steam" /><i style={{ backgroundImage: `url(${ART}forge-pot.png)` }} /></div></div>
    <p className="fg-say">{way.n} {many(from)} melt into <b>{an(way.to)}</b> pirate{way.to === "mythic" || way.to === "celestial" ? ", and this is the only way to get one" : ""}.</p>
    <Notice error={error || why || ""} />
    <div className="fg-go"><button type="button" className="vr-btn is-big" disabled={mine.reduce((n, c) => n + c.n, 0) < way.n} onClick={fill}>PICK MY SPARES</button><button type="button" className="vr-btn is-gold is-big" disabled={!full || !!why} onClick={() => { playClick(); setShow({ ids: on, to: way.to }); }}>{full ? `FORGE ${an(way.to).toUpperCase()}` : `${on.length} OF ${way.n}`}</button></div>
    <h4 className="fg-title">Your {many(from)}</h4>
    {mine.length ? <div className="dk-grid">{mine.map((c) => { const n = left(c.id); return <button key={c.id} type="button" className="dk-pick" disabled={!n || full} data-used={!n || undefined} aria-label={`Add ${cardLabel(c.id)}, ${n} left`} onClick={() => { playClick(); setOn((L) => [...L, c.id]); setError(""); }}><PirateCard id={c.id}>{c.n > 1 && <em className="dk-n">x{n}</em>}</PirateCard><small>{!n ? "On the slab" : deck.has(c.id) ? "In your deck" : c.n > 1 ? "Spare" : "Only one"}</small></button>; })}</div> : <p className="vr-fine">You don&apos;t have any {many(from)} yet.</p>}
    {show && <Melt ids={show.ids} to={show.to} act={act} fail={setError} onClose={() => { setShow(null); setOn([]); }} />}
  </section>;
}

type Step = "fall" | "boil" | "strike" | "born" | "done";
const SOUNDS = ["forge-drop", "forge-boil", "forge-strike", "forge-born", "forge-born-top"];
/** The making of one pirate. The server has already decided and saved it, so closing this early loses nothing. */
function Melt({ ids, to, act, fail, onClose }: { ids: string[]; to: Rarity; act: (b: Record<string, unknown>) => Promise<DeckState>; fail: (s: string) => void; onClose: () => void }) {
  const box = useWindow(onClose), canvas = useRef<HTMLCanvasElement>(null), sent = useRef(false), end = useRef(onClose), tell = useRef(fail), send = useRef(act), [made, setMade] = useState<string | null>(null), [step, setStep] = useState<Step>("fall"), [ready, setReady] = useState(false), top = to === "mythic" || to === "celestial", p = made ? PIRATES.get(made)! : null, tone = RARITY[to], fx = useRef<DeckFx | null>(null), timers = useRef<number[]>([]);
  const quake = useCallback((n: number) => { if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) box.current?.querySelector(".fm-cam")?.animate([[0, 0], [-n, n / 2], [n, -n / 2], [-n / 2, -n / 3], [n / 3, 0], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })), 320); }, [box]);
  useEffect(() => { end.current = onClose; tell.current = fail; send.current = act; }, [onClose, fail, act]);
  // Asked for once, however often this mounts.
  useEffect(() => { if (sent.current) return; sent.current = true; for (const n of SOUNDS) void loadScore(n)?.catch(() => undefined); send.current({ action: "forge", pirates: ids }).then((s) => { if (!s.made) throw new Error("The Forge went cold. Try again."); setMade(s.made); }).catch((e) => { tell.current(e instanceof Error ? e.message : "The Forge went cold. Try again."); end.current(); }); }, [ids]);
  useEffect(() => {
    const f = new DeckFx(canvas.current!), fit = () => f.size(), T = timers.current, t = (ms: number, g: () => void) => T.push(window.setTimeout(g, ms)), o = canvas.current!.getBoundingClientRect(), mouth = () => { const r = box.current!.querySelector(".fm-pot")!.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height * 0.19 }; }, FIRE = ["#ffdc5c", "#ff9828", "#ec5c10", "#fff8c4"];
    fx.current = f; f.tone = "#ff8a30"; f.aim = 0.12; f.drift = 0.8; f.at = { x: 0.5, y: 0.6 }; window.addEventListener("resize", fit);
    ids.forEach((_, i) => t(620 + i * 420, () => { const m = mouth(); playScore("forge-drop"); f.burst(m.x, m.y, FIRE, 46, 330); f.ring(m.x, m.y, 130, RARITY[PIRATES.get(ids[i])!.rarity], 0.4); quake(5); }));
    t(620 + ids.length * 420 + 160, () => setReady(true)); return () => { f.stop(); window.removeEventListener("resize", fit); T.forEach(window.clearTimeout); T.length = 0; };
  }, [ids, box, quake]);
  // Once everybody is in and the answer is back, the pot boils over, three blows fall, and somebody climbs out.
  useEffect(() => {
    if (!ready || !made) return; const f = fx.current!, T = timers.current, t = (ms: number, g: () => void) => T.push(window.setTimeout(g, ms)), o = canvas.current!.getBoundingClientRect(), r = box.current!.querySelector(".fm-pot")!.getBoundingClientRect(), x = r.left - o.left + r.width / 2, y = r.top - o.top + r.height * 0.19, k = RARITIES.indexOf(to);
    t(0, () => { setStep("boil"); playScore("forge-boil"); f.aim = 0.4; }); for (let i = 0; i < 9; i++) t(120 + i * 130, () => f.burst(x + (Math.random() - 0.5) * r.width * 0.5, y, ["#ffdc5c", "#ff9828", tone], 12, 260 + i * 26));
    const blows = top ? 4 : 3, at = 1450; for (let i = 0; i < blows; i++) t(at + i * 430, () => { setStep("strike"); playScore("forge-strike"); f.tone = i ? tone : "#ffb040"; f.pop(0.35 + i * 0.12); quake(9 + i * 4); f.burst(x, y, ["#ffffff", "#ffe08a", tone], 60 + i * 26, 520 + i * 80); f.ring(x, y, 260 + i * 120, i ? tone : "#ffdc5c", 0.45); });
    const B = at + blows * 430 + 160; t(B, () => { setStep("born"); playScore(top ? "forge-born-top" : "forge-born"); f.tone = tone; f.aim = 1; f.pop(1); quake(18); f.burst(x, y - 60, [tone, "#ffffff", "#ffd84a"], 150 + k * 24, 640); f.burst(x, y - 60, [tone, "#fff4b0"], 90, 560, true); f.ring(x, y - 60, 760, "#ffffff", 0.8); f.ring(x, y - 60, 480, tone, 0.6); });
    t(B + 1500, () => { setStep("done"); f.aim = 0.5; f.pop(0.5); f.burst(o.width / 2, o.height * 0.4, [tone, "#ffffff"], 110, 520); f.ring(o.width / 2, o.height * 0.4, 520, tone, 0.7); quake(8); });
  }, [ready, made, to, tone, top, box, quake]);
  const done = step === "done";
  return createPortal(<div ref={box} className="dk-open is-forge" role="dialog" aria-modal="true" aria-label="The Forge" data-void-window="forge" data-step={step} data-top={top || undefined} style={{ "--tone": tone } as CSSProperties}>
    <div className="fm-cam" aria-hidden="true"><i className="fm-cave" style={{ backgroundImage: `url(${ART}forge-cave.png)` }} /><i className="fm-heat" /><i className="fm-pillar" /><div className="fm-pot"><i style={{ backgroundImage: `url(${ART}forge-pot.png)` }} /><i className="fm-mouth" /></div>
      {step === "fall" && ids.map((id, i) => <span key={i} className="fm-card" style={{ "--i": i - (ids.length - 1) / 2, "--n": i } as CSSProperties}><PirateCard id={id} /></span>)}
      {made && (step === "born" || done) && <span className="fm-new"><span className="dk-flip" key={done ? "up" : "down"} data-up={done || undefined}>{done ? <PirateCard id={made} /> : <i className="dk-card" style={{ "--back": `url(${ART}back-${to}.png)`, "--frame": "none" } as CSSProperties}><i className="dk-back" /></i>}</span></span>}</div>
    <canvas ref={canvas} className="dk-fx" aria-hidden="true" />
    <div className="dk-stage"><header><h2 key={step === "done" ? "d" : "f"} aria-live="polite">{done ? p!.name : ""}</h2><p>{done ? `${an(to).replace(/^a/, "A")} pirate, forged by you` : ""}</p></header><div className="dk-table" />
      <div className="dk-under">{done && p && <><div className="dk-info"><p><Badge job={p.job} /><b>{p.name}</b><span>{bonus(p.rarity)}</span></p><p>{JOB_DOES[p.job]}.</p></div><button type="button" className="vr-btn is-gold is-big" autoFocus onClick={() => { playClick(); onClose(); }}>WELCOME ABOARD</button></>}</div></div>
  </div>, document.querySelector(".rk-ab") ?? document.body);
}
