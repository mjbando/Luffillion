"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { PIRATES } from "@/data/davy-roster";
import { BOSS_TRIES, bossCrew, BOSSES } from "@/lib/davy-boss";
import type { DeckState } from "@/lib/davy-deck";
import type { ArenaReport } from "@/lib/ranked-vote";
import type { ArenaMatch } from "../vote/ArenaFrame";
import CharacterPortrait from "../../CharacterPortrait";
import { loadScore, playScore } from "@/lib/score";
import { isMuted, playClick } from "@/lib/sound";
import { Notice, useNow, useWindow } from "../void/VoidWindow";
import PirateCard, { ART, cardLabel, JOB_NAME } from "./PirateCard";
import { DeckFx } from "./fx";
import { deckOf } from "./useDecks";

const hour = (ms: number) => { const m = Math.max(0, Math.floor(ms / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24; return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m}m`; };

/** The weekly boss crew's ship: who leads it, who sails with them, and what beating them pays. */
export default function Boss({ state, captain, act }: { state: DeckState; captain: { username: string; characterId: string }; act: (b: Record<string, unknown>) => Promise<DeckState> }) {
  const now = useNow(), v = state.boss, b = BOSSES.find((x) => x.id === v.id)!, p = PIRATES.get(b.id)!, crew = bossCrew(b.id)!, deck = deckOf(state), [run, setRun] = useState<{ id: string; crews: { you: string[]; foe: string[] } } | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(""), [prize, setPrize] = useState(false), next = BOSSES[(BOSSES.indexOf(b) + 1) % BOSSES.length];
  async function start() { if (busy) return; playClick(); setBusy(true); setError(""); try { const s = await act({ action: "boss-start" }); if (!s.run) throw new Error("They didn't answer. Try again."); playScore("boss-in"); setRun(s.run); } catch (e) { setError(e instanceof Error ? e.message : "They didn't answer. Try again."); } finally { setBusy(false); } }
  /** The result is kept trying until it is saved: a prize this hard is never lost to one bad moment of signal. */
  async function end(r: ArenaReport | null) { const id = run!.id; setRun(null); const won = !!r?.won; for (let i = 0; ; i++) { try { await act({ action: "boss-end", run: id, won }); break; } catch (e) { if (i >= 4) { setError(e instanceof Error ? e.message : "Couldn't save the result."); return; } await new Promise((ok) => window.setTimeout(ok, 1200 * (i + 1))); } } if (won) setPrize(true); }
  return <>
    <section className="bs" style={{ "--tone": b.tone, backgroundImage: `url(${ART}boss.png)` } as CSSProperties}><i className="bs-tint" /><i className="bs-bolt" /><div className="bs-who" aria-hidden="true"><CharacterPortrait characterId={b.id} size={122} /></div><span className="bs-left">Leaves in {hour(v.ends - now)}</span></section>
    <div className="bs-name" style={{ "--tone": b.tone } as CSSProperties}><small>{b.ship}</small><h3>{p.name}</h3><p>{b.line}</p></div>
    <ul className="bs-crew" aria-label="Their crew">{crew.map((id) => <li key={id} aria-label={cardLabel(id)}><PirateCard id={id} /></li>)}</ul>
    <div className="bs-prize"><PirateCard id={b.id} size={76} /><p><b>{v.won ? `${p.name} sails with you` : `Beat them and ${p.name} is yours`}</b><span>{v.won ? `${PIRATES.get(next.id)!.name} sails in on Monday.` : `A Celestial ${JOB_NAME[p.job]}, +15% in every event. This crew is stronger and faster than any captain on the ladder, but they can't steal from your deck.`}</span></p></div>
    <Notice error={error} />
    <div className="bs-go"><button type="button" className="vr-btn is-gold is-big" disabled={busy || v.won || !v.left || !deck} onClick={() => void start()}>{v.won ? "✓ BEATEN" : !deck ? "EQUIP A DECK FIRST" : !v.left ? "COME BACK TOMORROW" : "CHALLENGE THEM"}</button>{!v.won && <small>{v.left} of {BOSS_TRIES} tries left today</small>}</div>
    {run && <Fight run={run} captain={captain} boss={b.id} onEnd={end} />}
    {prize && <Prize id={b.id} tone={b.tone} onClose={() => setPrize(false)} />}
  </>;
}

/** The fight itself, on the same page every ranked Davy Back Fight is played on. */
function Fight({ run, captain, boss, onEnd }: { run: { id: string; crews: { you: string[]; foe: string[] } }; captain: { username: string; characterId: string }; boss: string; onEnd: (r: ArenaReport | null) => void }) {
  const frame = useRef<HTMLIFrameElement>(null), done = useRef(false), cb = useRef(onEnd), [src] = useState(() => { const m: ArenaMatch = { you: { name: captain.username, character: captain.characterId }, foe: { name: PIRATES.get(boss)!.name, character: boss, skill: 1, boss: true }, muted: isMuted(), crews: run.crews, hints: 0 }; return `/arena/davy-back.html#m=${encodeURIComponent(JSON.stringify(m))}`; });
  useEffect(() => { cb.current = onEnd; }, [onEnd]);
  useEffect(() => { const hear = (e: MessageEvent) => { if (e.source !== frame.current?.contentWindow || done.current) return; const d = e.data as { arena?: string; report?: ArenaReport }; if (d?.arena === "end" && d.report) { done.current = true; cb.current(d.report); } else if (d?.arena === "quit") { done.current = true; cb.current(null); } }, was = document.body.style.overflow; window.addEventListener("message", hear); document.body.style.overflow = "hidden"; return () => { window.removeEventListener("message", hear); document.body.style.overflow = was; }; }, []);
  return createPortal(<main className="bs-fight"><iframe ref={frame} src={src} title="Boss crew fight" allow="autoplay; fullscreen" onLoad={() => frame.current?.contentWindow?.focus()} /></main>, document.querySelector(".rk-ab") ?? document.body);
}

/** Beaten: the Celestial walks over to your ship. */
function Prize({ id, tone, onClose }: { id: string; tone: string; onClose: () => void }) {
  const box = useWindow(onClose), canvas = useRef<HTMLCanvasElement>(null), [up, setUp] = useState(false), p = PIRATES.get(id)!;
  useEffect(() => { const f = new DeckFx(canvas.current!), fit = () => f.size(), o = canvas.current!.getBoundingClientRect(), x = o.width / 2, y = o.height * 0.45; f.tone = tone; f.aim = 0.2; f.drift = 0.6; window.addEventListener("resize", fit); void loadScore("locker-open"); playScore("locker-open"); const T = [window.setTimeout(() => { f.burst(x, y, [tone, "#ffffff"], 40, 300); }, 400), window.setTimeout(() => { setUp(true); f.pop(1); f.aim = 1; f.burst(x, y, [tone, "#ffffff", "#ffd84a"], 220, 680); f.burst(x, y, [tone, "#fff4b0"], 90, 560, true); f.ring(x, y, 720, "#ffffff", 0.8); f.ring(x, y, 460, tone, 0.6); }, 1350)]; return () => { f.stop(); window.removeEventListener("resize", fit); T.forEach(window.clearTimeout); }; }, [tone]);
  return createPortal(<div ref={box} className="dk-open is-steal is-prize" role="dialog" aria-modal="true" aria-label={`${p.name} joins your crew`} data-void-window="boss-prize" style={{ "--tone": tone } as CSSProperties}><canvas ref={canvas} className="dk-fx" aria-hidden="true" />
    <div className="dk-stage"><header><h2 key={String(up)} aria-live="polite">{up ? `${p.name} sails with you now!` : "The boss crew has fallen"}</h2><p>{up ? `A Celestial ${JOB_NAME[p.job]}. A deck can bring one Celestial.` : ""}</p></header><div className="dk-table"><span className="bs-card"><span className="dk-flip" key={up ? "up" : "down"} data-up={up || undefined}><PirateCard id={id} down={!up} /></span></span></div><div className="dk-under">{up && <button type="button" className="vr-btn is-gold is-big" autoFocus onClick={() => { playClick(); onClose(); }}>WELCOME ABOARD</button>}</div></div></div>, document.querySelector(".rk-ab") ?? document.body);
}
