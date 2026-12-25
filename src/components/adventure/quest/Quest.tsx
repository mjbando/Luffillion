"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Heart, LogOut, SkipForward, Star, Sun, Volume2, VolumeX } from "lucide-react";
import { RaidSound, type SoundInfo, type SoundSource } from "@/components/ranked/raid/sound";
import { COUNT, HEARTS, LEVELS, NEED, REALMS, SKIP_SECONDS, STOPS, stopOf, WRONG_SECONDS } from "./data";
import { Quest, warmQuestions, type Ledger, type View } from "./journey";
import type { ArtSource } from "./places";
import { Voyage } from "./voyage";
import ArenaHint, { useArenaHint, type HintPurse } from "@/components/ranked/ArenaHint";

const LEVEL: Record<string, number> = { good: 0.5, crit: 0.55, bad: 0.42, pick: 0.32, count: 0.45, whoosh: 0.5, hit1: 0.75, hit2: 0.75, tell: 0.5, star: 0.6 };
const css = (o: Record<string, string | number>) => o as CSSProperties, KEY = "luffillion-lost-voyage-preview", clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** `skip` only exists in the preview: pretend everything before it is cleared. `seen` keeps every question you were asked, across voyages. */
interface Save extends Ledger { voyage: number; stars: Record<string, number>; best: Record<string, number>; skip: number }
/** Keeps a signed-in captain's voyage on their account. Without it, the voyage stays on this device. */
export interface VoyageCloud { save: Omit<Save, "skip">; start: (level: number) => Promise<string>; finish: (run: string, r: { won: boolean; right: number; hearts: number; time: number; seen: Record<string, number>; turn: number }) => Promise<{ save: Omit<Save, "skip">; berries: number; xp: number }>; again: () => Promise<Omit<Save, "skip">> }
const FRESH: Save = { voyage: 1, stars: {}, best: {}, skip: 0, seen: {}, turn: 0 };
const load = (): Save => { try { return { ...FRESH, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return FRESH; } };
const storeHere = (s: Save) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window */ } return s; };
/** Stuck? Give up on this question and move on. When that would end the level it asks once more. */
function Skip({ storm, off, last, skip }: { storm: boolean; off: boolean; last: () => boolean; skip: () => void }) {
  const [sure, setSure] = useState(false);
  useEffect(() => { if (!sure) return; const id = window.setTimeout(() => setSure(false), 3500); return () => clearTimeout(id); }, [sure]);
  return <button type="button" className="qs-skip" data-sure={sure || undefined} disabled={off} onPointerDown={(e) => e.preventDefault()} onClick={() => { if (!sure && last()) setSure(true); else skip(); }} aria-label={sure ? "This ends the level. Tap again to skip" : `Skip this question. It costs ${storm ? `${SKIP_SECONDS} seconds` : "one heart"}`}>
    {sure ? <b>{storm ? "ENDS THE LEVEL. SURE?" : "LAST HEART. SURE?"}</b> : <><SkipForward size={16} aria-hidden="true" />SKIP <b>{storm ? `-${SKIP_SECONDS}s` : <>-1 <Heart size={14} aria-hidden="true" /></>}</b></>}</button>;
}

const reached = (s: Save) => { let n = s.skip; while (s.stars[n + 1]) n++; return Math.min(COUNT, n); };
export interface QuestProps { sound: SoundSource; soundInfo: SoundInfo; art: ArtSource; onLeave?: () => void; /** Lets you jump ahead to any place. */ preview?: boolean; onStart?: (q: Quest, s: Voyage) => void; /** The captain's hint tokens. One can be spent in each level. */ hint?: HintPurse; cloud?: VoyageCloud }

export default function QuestGame({ sound, soundInfo, art, onLeave, preview = false, onStart, hint, cloud }: QuestProps) {
  const root = useRef<HTMLDivElement>(null), fg = useRef<HTMLCanvasElement>(null), scroller = useRef<HTMLDivElement>(null), deck = useRef<HTMLFormElement>(null), box = useRef<HTMLInputElement>(null), ship = useRef<Voyage | null>(null), game = useRef<Quest | null>(null), audio = useRef<RaidSound | null>(null);
  const [view, setView] = useState<View | null>(null), [, bump] = useState(0), [muted, setMuted] = useState(false), [loading, setLoading] = useState(false), [save, setSave] = useState<Save>(FRESH), [sel, setSel] = useState(1), [text, setText] = useState(""), [tight, setTight] = useState(false), [lay, setLay] = useState<{ tall: number; spots: [number, number, number][] }>({ tall: 0, spots: [] });
  /** The run on the server, still on its way for the first moment of a level. */ const grant = useRef<{ g: Quest; id: Promise<string>; saved: boolean } | null>(null), saving = useRef<Promise<void> | null>(null), [paid, setPaid] = useState<{ berries: number; xp: number } | null>(null), [trouble, setTrouble] = useState("");
  const store = useCallback((s: Save) => (cloud ? s : storeHere(s)), [cloud]);
  const [run, setRun] = useState(0), hinted = useArenaHint(hint, run);
  const done = useMemo(() => reached(save), [save]), v = view, scene = v?.scene ?? "map", over = scene === "won" || scene === "lost", playing = !!v && !over;
  const measure = useCallback(() => { const s = ship.current, el = root.current, w = window.visualViewport; if (!s || !el) return; const h = w?.height ?? window.innerHeight; el.style.height = `${h}px`; el.style.top = `${w?.offsetTop ?? 0}px`; setTight(h < 560 && window.innerWidth < 900); s.size(); if (s.chart) setLay({ tall: s.tall(), spots: LEVELS.map((l) => s.spot(l.no)) }); }, []);
  const seek = useCallback((n: number, smooth = false) => { const s = ship.current, d = scroller.current; if (!s || !d) return; /* the ship may be between two levels */ d.scrollTo({ top: s.spot(Math.max(1, Math.min(COUNT, Math.round(n))))[1] - d.clientHeight * 0.52, behavior: smooth ? "smooth" : ("instant" as ScrollBehavior) }); }, []);
  useEffect(() => {
    const s = new Voyage(root.current!, fg.current!, art), w = window.visualViewport; ship.current = s; let raf = 0, last = performance.now(); const loop = (n: number) => { const dt = Math.max(0, (n - last) / 1000); last = n; game.current?.tick(dt); if (s.chart && scroller.current) s.scroll = scroller.current.scrollTop; s.frame(dt, n / 1000); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
    const boot = window.setTimeout(() => { const q = cloud ? { ...FRESH, ...cloud.save } : load(), n = Math.min(COUNT, reached(q) + 1); s.at = n; setSave(q); setSel(n); void s.portraits(n); measure(); window.setTimeout(() => seek(n), 30); }, 0); window.addEventListener("resize", measure); w?.addEventListener("resize", measure); w?.addEventListener("scroll", measure); document.body.style.overflow = "hidden";
    return () => { clearTimeout(boot); cancelAnimationFrame(raf); window.removeEventListener("resize", measure); w?.removeEventListener("resize", measure); w?.removeEventListener("scroll", measure); document.body.style.overflow = ""; game.current?.stop(); audio.current?.stop(); ship.current = null; };
  }, [measure, seek, art, cloud]);
  useEffect(() => { const s = ship.current; if (s) Object.assign(s, { done, stars: save.stars, sel }); }, [done, save, sel]);
  useEffect(() => { const s = ship.current, d = deck.current; if (!s || !d) return; const set = () => { if (Math.abs(d.offsetHeight - s.inset) > 3) { s.inset = d.offsetHeight; s.fit(); } }; set(); const o = new ResizeObserver(set); o.observe(d); return () => o.disconnect(); }, [playing]);
  useEffect(() => { audio.current?.mute(muted); }, [muted]);
  const question = v?.question ?? ""; useEffect(() => { if (playing) box.current?.focus({ preventScroll: true }); }, [playing, question]);
  // Everything the next level needs is fetched while the captain looks at the chart, or at the last level's stars.
  const early = useRef(new Map<string, Promise<ArrayBuffer>>()), from = useCallback((n: string) => { const p = early.current.get(n); early.current.delete(n); return p ? p.catch(() => sound(n)) : sound(n); }, [sound]);
  useEffect(() => { const id = window.setTimeout(() => { for (const n of ["sfx", "m1"]) if (!audio.current && !early.current.has(n)) { const p = sound(n); p.catch(() => undefined); early.current.set(n, p); } }, 400); return () => clearTimeout(id); }, [sound]);
  useEffect(() => { if (playing) return; const n = scene === "won" ? Math.min(COUNT, sel + 1) : sel, id = window.setTimeout(() => { void ship.current?.warm(LEVELS[n - 1]); warmQuestions(); }, 500); return () => clearTimeout(id); }, [playing, scene, sel]);
  const wake = useCallback(async () => { audio.current ??= new RaidSound(from, soundInfo, LEVEL, ["m1", "m2", "m3", "m4", "m5", "m6"]); audio.current.mute(muted); try { await audio.current.start(); } catch { /* it still plays in silence */ } return audio.current; }, [from, soundInfo, muted]);
  const report = useCallback(async () => {
    const r0 = grant.current; if (!cloud || !r0 || r0.saved) return; const g = r0.g; setTrouble("");
    try { const r = await cloud.finish(await r0.id, { won: g.v.scene === "won", right: g.v.right, hearts: g.v.hearts, time: g.v.time, seen: g.ledger.seen, turn: g.ledger.turn }); r0.saved = true; if (game.current === g) setPaid(r); setSave((q) => ({ ...q, ...r.save })); } catch (e) { if (game.current === g) setTrouble(e instanceof Error ? e.message : "Your result isn't saved yet."); }
  }, [cloud]);
  const begin = async (n: number) => {
    const s = ship.current!; if (loading) return; setLoading(true); setTrouble(""); setPaid(null); const ready = s.warm(LEVELS[n - 1]).catch(() => undefined); warmQuestions();
    // The last result goes to the server first, then this level is asked for. Nobody waits: both happen while the enemy walks in.
    const last = grant.current, kept = saving.current, id = cloud ? (async () => { await kept; if (last && !last.saved && over) { await report(); if (!last.saved) throw new Error("Your last result isn't saved yet. Try again."); } return cloud.start(n); })() : null; id?.catch(() => undefined);
    const a = await wake(); a.play("sail", 0.8); s.tween(s.st, { dark: 1 }, 0.3); await Promise.all([ready, new Promise((r) => setTimeout(r, 320))]); if (ship.current !== s) return; game.current?.stop(); s.at = Math.round(s.at); const book: Ledger = { seen: { ...save.seen }, turn: save.turn }, g = new Quest(s, a, n, save.voyage, book, () => bump((k) => k + 1)); game.current = g; if (id) { grant.current = { g, id, saved: false }; id.catch((e: unknown) => { if (game.current !== g) return; backRef.current(n); grant.current = last && !last.saved ? last : null; setTrouble(e instanceof Error ? e.message : "The level couldn't start. Try again."); }); } onStart?.(g, s); setText(""); setRun((k) => k + 1); setSel(n); setView(g.v); setLoading(false); void g.run();
  };
  /** Whatever happened, remember what was asked, so the next try is seven new questions. */
  const remember = useCallback(() => { const b = game.current?.ledger; if (b) setSave((q) => store({ ...q, seen: b.seen, turn: b.turn })); }, [store]);
  const won = scene === "won", stars = v?.hearts ?? 0, time = v?.time ?? 0, level = LEVELS[sel - 1], stop = stopOf(sel), R = REALMS[level.realm], closes = won && level.boss, next = Math.min(COUNT, done + 1), old = save.best[sel];
  useEffect(() => { if (!over) return; const id = window.setTimeout(() => { remember(); if (won) setSave((q) => store({ ...q, stars: { ...q.stars, [sel]: Math.max(q.stars[sel] ?? 0, stars) }, best: { ...q.best, [sel]: Math.min(q.best[sel] ?? 1e9, time) } })); }, 0); return () => clearTimeout(id); }, [over, won, sel, stars, time, remember, store]);
  useEffect(() => { if (!over || !cloud) return; const id = window.setTimeout(() => { saving.current = report(); }, 0); return () => clearTimeout(id); }, [over, cloud, report]);
  /** Back to the chart; if a new level opened, the ship sails there while you watch. */
  const back = (to = next) => { const s = ship.current!; remember(); game.current?.stop(); game.current = null; audio.current?.music("m1", 0.5); s.openChart(); setView(null); measure(); const from = s.at; setSel(to); window.setTimeout(() => { measure(); seek(from); s.st.dark = 1; s.tween(s.st, { dark: 0 }, 0.35); if (from !== to) window.setTimeout(() => { audio.current?.play("sail", 0.6); s.sail(to, 1.6); seek(to, true); }, 420); }, 40); };
  const backRef = useRef(back); useEffect(() => { backRef.current = back; });
  const again = async () => { if (cloud) { try { const n = await cloud.again(); setSave({ ...FRESH, ...n }); } catch (e) { setTrouble(e instanceof Error ? e.message : "Try again."); return; } } else setSave((q) => store({ ...q, voyage: q.voyage + 1, stars: {}, skip: 0 })); const s = ship.current!; s.at = 1; if (view) back(1); else { setSel(1); seek(1); } };
  const skipTo = (k: number) => { const s = ship.current!; setSave((q) => store({ ...q, stars: Object.fromEntries(Object.entries(q.stars).filter(([m]) => Number(m) < k)), skip: k - 1 })); setSel(k); s.at = k; seek(k); };
  const pick = (k: number) => { if (k > next) return; setSel(k); void wake().then((a) => { a.play("pick", 0.9); a.music("m1", 0.6); }); };
  const send = (e: FormEvent) => { e.preventDefault(); if (game.current?.answer(text)) setText(""); box.current?.focus({ preventScroll: true }); };

  return (
    <div ref={root} className={`qs ${tight ? "is-tight" : ""}`} data-scene={scene}>
      <canvas ref={fg} className="qs-view" aria-hidden="true" />
      {!v && <><div ref={scroller} className="qs-scroll"><div style={{ height: lay.tall }}>{lay.spots.map(([x, y, r], i) => { const k = i + 1; return <button key={k} type="button" disabled={k > next} style={css({ left: `calc(50% + ${x}px)`, top: y, "--r": `${r}px` })} onClick={() => pick(k)} aria-label={`Level ${k}, ${stopOf(k).name}${k > next ? ", locked" : save.stars[k] ? `, ${save.stars[k]} stars` : ""}`} />; })}</div></div>
        <header className="qs-top"><p><b>THE LOST VOYAGE</b><span>{save.voyage > 1 ? `Voyage ${save.voyage} · ` : ""}{done}/{COUNT}</span></p><s role="img" aria-label={`${done} of ${COUNT} levels cleared`}><i style={{ width: `${(done / COUNT) * 100}%` }} /><Sun /></s><ul aria-label="Relics found">{REALMS.map((r, i) => <li key={i} data-on={done >= (i + 1) * 6} title={r.relic} style={{ backgroundImage: `url(${art(`r-${i}`)})` }} />)}</ul></header>
        <div className="qs-play">{!v && trouble && <p role="alert" className="qs-trouble">{trouble}</p>}{!cloud && !preview && <p className="qs-guest">Playing as a guest. Sign in to save your voyage and earn berries.</p>}<button type="button" className="qs-go" data-storm={level.storm} disabled={loading} onClick={() => void begin(sel)}><b>PLAY LEVEL {sel}</b><span>{level.storm ? "Storm level · " : level.boss ? "Boss · " : ""}{stop.name}{old && old < 1e9 ? ` · best ${clock(old)}` : ""}</span></button>{done === COUNT && <button type="button" className="qs-again" onClick={() => void again()}>START VOYAGE {save.voyage + 1} (HARDER)</button>}{preview && <label>Preview: jump to <select id="qs-skip" value="" onChange={(e) => skipTo(Number(e.target.value))}><option value="" disabled>a place</option>{STOPS.map((q) => <option key={q.from} value={q.from}>{q.from}. {q.name}</option>)}<option value={COUNT}>{COUNT}. The very end</option></select></label>}</div></>}
      <div className="qs-tools"><button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Turn sound on" : "Turn sound off"}>{muted ? <VolumeX /> : <Volume2 />}</button>{(v || onLeave) && <button type="button" onClick={() => (v ? back() : onLeave?.())} aria-label="Leave"><LogOut /></button>}</div>

      {playing && <header className="qs-hud">{level.storm ? <p className="qs-lv" data-storm="true">STORM</p> : <p className="qs-hearts" role="img" aria-label={`${v.hearts} of ${HEARTS} hearts`}>{Array.from({ length: HEARTS }, (_, i) => <Heart key={i} data-on={i < v.hearts} />)}</p>}<p className="qs-lv">LEVEL {sel}</p></header>}
      {v?.banner && <div className="qs-banner" key={v.banner.big + v.banner.small} style={css({ "--tone": v.banner.tone })} role="status"><strong data-long={v.banner.big.length > 11}>{v.banner.big}</strong><span>{v.banner.small}</span></div>}

      {playing && <form ref={deck} className="qs-deck" data-rest={scene === "watch" || undefined} data-storm={level.storm} onKeyDown={(e) => { if (e.key === "Enter" && e.repeat) e.preventDefault(); }} onSubmit={send} autoComplete="off">
        <p className="qs-dots" role="img" aria-label={`${v.right} of ${NEED} right`}>{Array.from({ length: NEED }, (_, i) => <i key={i} data-on={i < v.right} />)}</p>
        <div className="qs-ask"><p>{question || "Get ready…"}</p><s data-low={v.left < 0.25} role="img" aria-label="Time left"><i style={{ width: `${v.left * 100}%` }} /></s>{v.cut > 0 && <b key={v.cut} className="qs-cut" aria-hidden="true">-{WRONG_SECONDS}s</b>}</div>
        <div className="qs-help"><ArenaHint hint={hinted} question={`${question}${scene}`} find={() => game.current?.hint() ?? null} use={(t) => { if (!game.current?.hint()) return "off"; game.current.answer(t); setText(""); return "good"; }} off={scene !== "ask"} />
          <Skip key={question} storm={level.storm} off={scene !== "ask"} last={() => !!game.current?.lastChance()} skip={() => { if (game.current?.skip()) setText(""); }} /></div>
        <div key={v.bad} className="qs-in" data-bad={!!v.note && !text}><input ref={box} autoFocus id="qs-answer" name="answer" value={text} onChange={(e) => setText(e.target.value)} placeholder={v.note || "Type an answer"} aria-label={question || "Your answer"} autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="send" maxLength={60} /><button type="submit" onPointerDown={(e) => e.preventDefault()}>HIT</button></div>
      </form>}

      {v && over && <section className="qs-end" data-won={won}><h2>{!won ? (level.storm ? "THE STORM WON" : "DEFEATED") : sel === COUNT ? "YOU FOUND THE ANCIENT KINGDOM!" : closes ? `${R.name.toUpperCase()} CLEARED!` : `LEVEL ${sel} CLEAR!`}</h2>
        {won ? <><p className="qs-stars" role="img" aria-label={`${stars} of 3 stars`}>{[0, 1, 2].map((i) => <span key={i} data-on={i < stars} style={{ animationDelay: `${0.35 + i * 0.35}s` }}><Star /></span>)}</p><p>Time {clock(time)}{old && old < time ? ` · best ${clock(old)}` : " · new best!"}</p>{closes && <p className="qs-relic"><i style={{ backgroundImage: `url(${art(`r-${level.realm}`)})` }} /><span>Relic found<b>{R.relic}</b></span></p>}</> : <p>You got {v.right} of {NEED}. Next time the questions will be different.</p>}
        {cloud && (paid || trouble) && <p className="qs-paid" role="status">{trouble ? <>{trouble} <button type="button" onClick={() => void report()}>SAVE AGAIN</button></> : paid && (paid.berries > 0 || paid.xp > 0) ? <>Saved{paid.berries > 0 && <b> +{paid.berries} berries</b>}{paid.xp > 0 && <b> +{paid.xp} XP</b>}</> : "Saved to your account."}</p>}
        <div>{!won ? <button type="button" className="is-main" onClick={() => void begin(sel)}>TRY AGAIN</button> : sel < COUNT ? <button type="button" className="is-main" onClick={() => (closes ? back() : void begin(sel + 1))}>{closes ? "SAIL ON" : "NEXT LEVEL"}</button> : <button type="button" className="is-main" onClick={() => void again()}>VOYAGE {save.voyage + 1}</button>}{!(closes && sel < COUNT) && <button type="button" onClick={() => back()}>MAP</button>}</div></section>}
    </div>
  );
}
