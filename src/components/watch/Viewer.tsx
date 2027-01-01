"use client";
import "@/app/ranked/void-sprites.css";
import "@/app/ranked/void-celestials.css";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Eye, Volume2, VolumeX, X } from "lucide-react";
import CharacterPortrait from "../CharacterPortrait";
import { crest } from "../ranked/result/RankUp";
import { actTrack, setMute, sleep, theme, wake } from "../ranked/corrida/audio";
import { BlockCrest } from "../ranked/corrida/Parts";
import { colosseumAct, COLOSSEUM_SCHEDULED_START_ISO } from "@/lib/colosseum";
import { isMuted, playClick, setMuted as keepMuted } from "@/lib/sound";
import { MODE_NAME, WATCH_DELAY_MS, type WatchCard, type WatchMove, type WatchSide, type WatchView } from "@/lib/watch";
import RingStage, { type Ring } from "./Ring";
import "./watch.css";

const TIER: Record<string, string> = { common: "#dfe8f4", uncommon: "#5fe08c", rare: "#6cb4ff", epic: "#c98aff", luffillion: "#ffd84a", "fake-luffillion": "#ffd84a" };
interface Said { id: number; r: 0 | 1; text: string; tier: string; note?: string }
interface Score { hp: [number, number]; of: number; q: string; label: string; side: number }
const pair = (v: unknown): [number, number] => (Array.isArray(v) ? [Number(v[0]) || 0, Number(v[1]) || 0] : [0, 0]), word = (v: unknown) => (typeof v === "string" ? v : "");
const me = () => { const k = "luffillion:eye"; try { let v = sessionStorage.getItem(k); if (!v) { v = Math.random().toString(36).slice(2, 14); sessionStorage.setItem(k, v); } return v; } catch { return "someone"; } };

/** Hearts, a bar, or the crews won so far. */
function Life({ have, of, flip }: { have: number; of: number; flip?: boolean }) {
  if (of < 0) return null;
  if (of > 5) return <span className="wt-bar" data-flip={flip || undefined} data-low={have / of < 0.3 || undefined}><i style={{ width: `${Math.max(0, Math.min(1, have / of)) * 100}%` }} /><b>{have}</b></span>;
  if (of > 0) return <span className="wt-hearts" data-flip={flip || undefined}>{Array.from({ length: of }, (_, i) => <i key={i} data-on={i < have || undefined} />)}</span>;
  return <span className="wt-won">{have} won</span>;
}
function Corner({ s, i, score }: { s: WatchSide; i: 0 | 1; score: Score }) {
  return <section className="wt-side" data-i={i}><span className="wt-face"><CharacterPortrait characterId={s.characterId} size={62} /></span><div><h2 title={s.username}>{s.username}</h2><p>{s.block !== undefined ? <><BlockCrest block={s.block} size={18} /> #{s.place} · {s.points}<em> pts</em></> : <><i className="wt-crest" style={{ backgroundImage: `url(${crest(s.rank)})` }} /> {s.rankName}</>}</p><Life have={score.hp[i]} of={score.of} flip={i === 1} /></div></section>;
}

/** One battle, from the front row. */
export default function Viewer({ card, onClose, onNext, feed }: { card: WatchCard; onClose: () => void; /** Another battle that is still going. */ onNext: (() => void) | null; /** The preview plays a battle of its own. */ feed?: (from: number) => Promise<WatchView> }) {
  const [view, setView] = useState<WatchView | null>(null), [score, setScore] = useState<Score>({ hp: card.lives ?? (card.mode === "roulette" ? [1400, 1400] : card.mode === "showdown" ? [3, 3] : [0, 0]), of: card.mode === "classic" ? 3 : card.mode === "davyback" ? 0 : card.mode === "showdown" ? 3 : card.mode === "roulette" ? 1400 : -1, q: "", label: "", side: -1 }), [said, setSaid] = useState<Said[]>([]), [won, setWon] = useState<{ winner: 0 | 1 | null; forfeit: boolean } | null>(null), [gone, setGone] = useState(""), [muted, setMuted] = useState(() => isMuted()), [now, setNow] = useState(0), [cover, setCover] = useState(230);
  const ring = useRef<Ring | null>(null), panel = useRef<HTMLDivElement>(null), ids = useRef(0), offset = useRef(0), get = useRef(feed), act = colosseumAct(Date.parse(COLOSSEUM_SCHEDULED_START_ISO), view?.now ?? card.since).act, mode = view?.mode ?? card.mode, big = !!mode && mode !== "classic";
  useEffect(() => { get.current = feed; });
  useEffect(() => { setMute(muted); }, [muted]);
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = "hidden"; void wake(actTrack(act)).then(() => theme(actTrack(act), 1.5)).catch(() => undefined); return () => { document.body.style.overflow = was; sleep(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [onClose]);
  useEffect(() => { const el = panel.current; if (!el) return; const f = () => setCover(el.offsetHeight), o = new ResizeObserver(f); o.observe(el); return () => o.disconnect(); }, []);
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now() + offset.current), 200); return () => window.clearInterval(t); }, []);
  useEffect(() => {
    let live = true, from = 0, rounds = -1, first = true, over = false, fails = 0, t = 0; const due: WatchMove[] = [], put = (x: Omit<Said, "id">) => setSaid((L) => [{ ...x, id: ++ids.current }, ...L].slice(0, 8)), who = me();
    const play = (m: WatchMove, quiet: boolean) => {
      const i = m.r === "p2" ? 1 : 0, d = m.d, tier = word(d.tier) || "common";
      if (d.k === "eye") { const f = Array.isArray(d.fruit) ? d.fruit : [], up = Array.isArray(d.awake) ? d.awake : []; setScore((s) => { const hp = pair(d.hp); return { hp, of: Number(d.of) || 0, q: word(d.q), label: word(d.event) || (Number(d.round) ? `Round ${Number(d.round)}` : ""), side: typeof d.side === "number" ? d.side : -1 }; }); for (const k of [0, 1] as const) if (d.fruit) ring.current?.fruit(k, typeof f[k] === "string" ? f[k] : null, up[k] === true); return; }
      if (quiet) return; const name = word(d.name) || word(d.t);
      if (d.k === "hit") { if (name) put({ r: i, text: name, tier }); if (d.kind === "self") ring.current?.blow(i); else ring.current?.hit(i, tier, name, Number(d.amt) || 0); }
      else if (d.k === "row" || d.k === "pass" || (d.k === "push" && name)) { put({ r: i, text: name, tier }); ring.current?.hit(i, tier, name); } else if (d.k === "gem" || d.k === "rung") { const n = Number(d.by) || 0; if (n > 0) ring.current?.hit(i, n > 1 ? "uncommon" : "common", `+${n}`); } else if (d.k === "blast" || d.k === "push") ring.current?.hit(i, "epic", "HAKI!"); else if (d.k === "boom") { put({ r: i, text: "The cannon fired!", tier: "epic" }); ring.current?.blow(i); }
      else if (d.k === "ult") ring.current?.special(i, word(d.id)); else if (d.k === "revive") { put({ r: i, text: "Second life!", tier: "luffillion" }); ring.current?.rise(i); }
    };
    const ask = async () => {
      try {
        const v = get.current ? await get.current(from) : await fetch(`/api/ranked/watch?m=${card.id}&from=${from}&who=${who}`).then(async (r) => { if (!r.ok) throw new Error(r.status === 404 ? "gone" : "late"); return (await r.json()) as WatchView; });
        if (!live) return; fails = 0; offset.current = v.now - Date.now(); from = v.next; setView(v);
        // Whoever walks in late starts at what is happening now. Only the score is caught up.
        if (first) { const start = v.now - WATCH_DELAY_MS - 2500; for (const m of v.moves) if (m.t < start) play(m, true); else due.push(m); } else due.push(...v.moves);
        if (v.mode === "classic") {
          if (v.lives) { const hp = v.lives; setScore((s) => ({ ...s, hp, of: 3, q: v.round?.prompt || s.q, label: v.round ? `${v.round.showdown ? "Showdown" : "Round"} ${v.round.n}` : s.label })); }
          const fresh = rounds < 0 ? [] : v.rounds.slice(rounds); if (rounds < 0) setSaid(v.rounds.slice(-2).reverse().flatMap((r) => [r.p2 && { id: ++ids.current, r: 1 as const, text: r.p2.answer, tier: r.p2.tier, note: `${r.p2.seconds}s` }, r.p1 && { id: ++ids.current, r: 0 as const, text: r.p1.answer, tier: r.p1.tier, note: `${r.p1.seconds}s` }].filter((x) => x !== null))); rounds = v.rounds.length;
          for (const r of fresh) {
            if (r.p1) put({ r: 0, text: r.p1.answer, tier: r.p1.tier, note: `${r.p1.seconds}s` }); if (r.p2) put({ r: 1, text: r.p2.answer, tier: r.p2.tier, note: `${r.p2.seconds}s` });
            if (r.loser === "both") { ring.current?.blow(0); window.setTimeout(() => ring.current?.blow(1), 260); } else if (r.loser) { const w = r.loser === "p1" ? r.p2 : r.p1; if (!v.result) ring.current?.hit(r.loser === "p1" ? 1 : 0, w?.tier ?? "common", w?.answer ?? "No answer"); } else { if (r.p1) ring.current?.hit(0, r.p1.tier === "luffillion" ? "epic" : "common", r.p1.answer); if (r.p2) window.setTimeout(() => { if (live && r.p2) ring.current?.hit(1, r.p2.tier === "luffillion" ? "epic" : "common", r.p2.answer); }, 620); }
          }
        }
        if (v.result && !over && !due.length) { over = true; const winner = v.result.winner === "draw" ? null : v.result.winner === "p2" ? 1 : 0; if (winner !== null && v.mode !== "davyback") setScore((s) => ({ ...s, hp: winner ? [0, s.hp[1]] : [s.hp[0], 0] })); ring.current?.end(winner); window.setTimeout(() => { if (live) setWon({ winner, forfeit: v.result!.forfeit }); }, first ? 300 : 2300); } first = false;
      } catch (e) { if (!live) return; if (e instanceof Error && e.message === "gone") { setGone("This battle isn't on any more."); return; } if (++fails > 12) { setGone("The picture was lost. Check your connection."); return; } }
      if (live && !over) t = window.setTimeout(() => void ask(), document.hidden ? 4000 : fails ? 2000 : 1100);
    };
    t = window.setTimeout(() => void ask(), 50); const tick = window.setInterval(() => { const head = Date.now() + offset.current - WATCH_DELAY_MS - 1600; while (due.length && due[0].t <= head) play(due.shift()!, false); }, 60);
    return () => { live = false; window.clearTimeout(t); window.clearInterval(tick); };
  }, [card.id]);
  const r = view?.round, left = r ? Math.max(0, (r.endsAt - Math.max(now, r.startsAt)) / Math.max(1, r.endsAt - r.startsAt)) : 0, sides = [view?.p1 ?? card.p1, view?.p2 ?? card.p2] as const, winner = won && won.winner !== null ? sides[won.winner] : null;
  return <main className="wt" data-mode={mode ?? "vote"} aria-label={`${card.p1.username} against ${card.p2.username}`}>
    <RingStage wheel={mode === "roulette"} act={act} p1={{ id: card.p1.characterId, name: card.p1.username }} p2={{ id: card.p2.characterId, name: card.p2.username }} inset={cover} ring={ring} />
    <header className="wt-top"><div className="wt-tools"><span className="wt-live"><i />{card.final ? "FINAL 100" : "LIVE"}</span><span className="wt-eyes" title="Watching now"><Eye size={17} aria-hidden="true" /> {Math.max(1, view?.watching ?? 1)}</span><span className="wt-mode">{mode ? MODE_NAME[mode] : "Choosing a battle"}</span><button type="button" aria-label={muted ? "Turn sound on" : "Turn sound off"} onClick={() => { keepMuted(!muted); setMuted(!muted); void wake(actTrack(act)); }}>{muted ? <VolumeX size={19} /> : <Volume2 size={19} />}</button><button type="button" aria-label="Stop watching" onClick={() => { playClick(); onClose(); }}><X size={20} /></button></div>
      <div className="wt-two"><Corner s={sides[0]} i={0} score={score} /><b className="wt-vs">{score.label || "VS"}</b><Corner s={sides[1]} i={1} score={score} /></div></header>
    <div ref={panel} className="wt-panel">
      {gone ? <div className="wt-end"><p>{gone}</p><div>{onNext && <button type="button" className="is-gold" onClick={onNext}>WATCH ANOTHER</button>}<button type="button" onClick={onClose}>ALL BATTLES</button></div></div>
        : won ? <div className="wt-end" role="status"><small>{won.forfeit ? "THE OTHER CAPTAIN LEFT" : "THE BATTLE IS OVER"}</small><h1>{winner ? `${winner.username} WINS!` : "IT'S A DRAW"}</h1><div>{onNext && <button type="button" className="is-gold" onClick={() => { playClick(); onNext(); }}>NEXT BATTLE</button>}<button type="button" onClick={() => { playClick(); onClose(); }}>ALL BATTLES</button></div></div>
        : <><div className="wt-q" aria-live="off">{mode === "classic" && <span className="wt-clock" data-low={left < 0.25 || undefined}><i style={{ width: `${left * 100}%` }} /></span>}<p>{view?.phase === "vote" ? "The captains are choosing a battle…" : score.q || (!view ? "Finding you a seat…" : score.label && mode === "roulette" ? "The wheel is spinning…" : score.label && mode === "davyback" ? "The next game is being set up…" : "Get ready…")}</p>{mode === "classic" && r && <div className="wt-lock"><span data-on={r.locked[0] || undefined}>{r.locked[0] ? "LOCKED IN" : "thinking…"}</span><span data-on={r.locked[1] || undefined}>{r.locked[1] ? "LOCKED IN" : "thinking…"}</span></div>}</div>
          <div className="wt-feed">{([0, 1] as const).map((i) => <ol key={i} aria-label={`Answers from ${sides[i].username}`}>{said.filter((x) => x.r === i).slice(0, 3).map((x) => <li key={x.id} style={{ "--t": TIER[x.tier] ?? TIER.common } as CSSProperties}>{x.text}{x.note && <small>{x.note}</small>}</li>)}</ol>)}</div>{big && <p className="wt-delay">Shown a few seconds late, so nobody gets help.</p>}</>}
    </div>
  </main>;
}
