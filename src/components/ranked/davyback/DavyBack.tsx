"use client";
import { countIn } from "../count-in";
import ArenaHint, { useArenaHint, type ArenaHintState } from "../ArenaHint";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Bomb, ChevronsDown, ChevronsUp, Droplet, Flag, HelpCircle, Lock, LogOut, RefreshCw, Sailboat, Snowflake, Sparkles, Swords, Target, Volume2, VolumeX, X } from "lucide-react";
import { RaidSound, type SoundInfo, type SoundSource } from "../raid/sound";
import { loadSprite } from "../raid/scene";
import { arenaRival, type Arena } from "../arena";
import * as D from "./data";
import type { EventId, Role, Trick } from "./data";
import { Fest, type Side } from "./fest";
import { Match, type Card, type View } from "./match";

const LEVEL: Record<string, number> = { spin: 0.4, tick: 0.3, pick: 0.32, good: 0.5, rare: 0.55, epic: 0.6, bad: 0.42, oar: 0.55, coin: 0.45, count: 0.7, whistle: 0.4, bell: 0.55, pass: 0.7, mystery: 0.5, reveal: 0.55, gasp: 0.6, cheer: 0.75, cannon: 0.7, hit: 0.75, splash: 0.6, beam: 0.65, double: 0.6, ready: 0.5, free: 0.6, join: 0.65, firework: 0.6, heave: 0.75, surge: 0.8, land: 0.75, lose: 0.7, gull: 0.18 };
const ROLE_ICON: Record<Role, ReactNode> = { racer: <Sailboat />, shooter: <Target />, brawler: <Swords />, gunner: <Bomb />, trickster: <Sparkles /> };
const EVENT_ICON: Record<EventId, ReactNode> = { race: <Sailboat />, ball: <Target />, box: <Swords />, cannon: <Bomb /> };
const TRICK_ICON: Record<Trick, ReactNode> = { beam: <Snowflake />, ink: <Droplet />, double: <b>x2</b> };
const EVENT_COLOR: Record<EventId, string> = { race: "#1d8fd0", ball: "#3f9c3e", box: "#d8402e", cannon: "#e39a12" }, WHEEL: EventId[] = ["race", "ball", "box", "cannon"];
const css = (o: Record<string, string | number>) => o as CSSProperties;

export interface DavyBackProps { username: string; sound: SoundSource; soundInfo: SoundInfo; onLeave?: () => void; /** Shows the event picker. */ preview?: boolean; onMatch?: (m: Match, s: Fest) => void; /** A real match: opens straight on the fight. */ arena?: Arena }

export default function DavyBack({ username, sound, soundInfo, onLeave, preview = false, onMatch, arena }: DavyBackProps) {
  const root = useRef<HTMLDivElement>(null), wrap = useRef<HTMLDivElement>(null), bg = useRef<HTMLCanvasElement>(null), fg = useRef<HTMLCanvasElement>(null), deck = useRef<HTMLDivElement>(null);
  const fest = useRef<Fest | null>(null), match = useRef<Match | null>(null), audio = useRef<RaidSound | null>(null);
  const [view, setView] = useState<View | null>(null), [, bump] = useState(0), [muted, setMuted] = useState(!!arena?.muted), [loading, setLoading] = useState(false), [help, setHelp] = useState(false), [quit, setQuit] = useState(false), [rival, setRival] = useState(0), [only, setOnly] = useState(0), [run, setRun] = useState(0), [tight, setTight] = useState(false);
  const hint = useArenaHint(arena?.hint, run);

  const [foe] = useState(() => arena && arenaRival(arena.foe)), solo = useRef(arena), YOU = arena?.you.character ?? "luffy";
  const idle = useCallback(async () => { const s = fest.current; if (!s || solo.current) return; s.clear(); const L = [...D.ROSTER].sort(() => Math.random() - 0.5).slice(0, 10), M = await Promise.all(L.map((r, i) => s.mate(r[0], r[1], i < 5 ? "you" : "foe"))); if (match.current || fest.current !== s) return; s.crew = M; s.muster(0.01); }, []);
  useEffect(() => {
    const s = new Fest(wrap.current!, bg.current!, fg.current!); fest.current = s; if (!s.sky) wrap.current!.classList.add("no-gl"); void idle();
    let raf = 0, last = performance.now(); const loop = (n: number) => { const dt = Math.max(0, (n - last) / 1000); last = n; match.current?.tick(dt); s.frame(dt, n / 1000); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
    const fit = () => { const v = window.visualViewport, h = v?.height ?? window.innerHeight, el = root.current; if (!el) return; el.style.height = `${h}px`; el.style.top = `${v?.offsetTop ?? 0}px`; setTight(h < 540 && window.innerWidth < 900); s.size(); };
    fit(); window.visualViewport?.addEventListener("resize", fit); window.visualViewport?.addEventListener("scroll", fit); window.addEventListener("resize", fit); document.body.style.overflow = "hidden";
    return () => { cancelAnimationFrame(raf); window.visualViewport?.removeEventListener("resize", fit); window.visualViewport?.removeEventListener("scroll", fit); window.removeEventListener("resize", fit); document.body.style.overflow = ""; match.current?.stop(); audio.current?.stop(); s.stop(); fest.current = null; };
  }, [idle]);
  const stage = view?.stage ?? "title";
  useEffect(() => { const s = fest.current, d = deck.current; if (!s) return; const set = () => { const H = root.current?.clientHeight ?? 700, want = d ? Math.max(0, d.offsetHeight - 6) : stage === "title" ? Math.round(H * 0.5) : stage === "end" ? Math.round(H * 0.52) : Math.round(H * 0.14); if (Math.abs(want - s.inset) > 6) { s.inset = want; s.size(); } }; set(); if (!d) return; const o = new ResizeObserver(set); o.observe(d); return () => o.disconnect(); }, [stage, tight]);
  useEffect(() => { audio.current?.mute(muted); }, [muted]);

  const begin = useCallback(async () => {
    const s = fest.current!; setLoading(true); audio.current ??= new RaidSound(sound, soundInfo, LEVEL); audio.current.mute(muted); const loud = audio.current.start().catch(() => undefined); if (solo.current) await countIn("davy", Promise.all([loud, solo.current.open, document.fonts.ready]), () => !!audio.current?.muted, () => !!fest.current); else await loud; if (!fest.current) return;
    match.current?.stop(); s.clear(); const m = new Match(s, audio.current, { rival: foe ?? D.RIVALS[rival], events: only > 0 && only < 5 ? [WHEEL[only - 1]] : null, from: only === 5 ? "final" : "start", link: solo.current?.link }, () => bump((n) => n + 1)); match.current = m; onMatch?.(m, s); setView(m.v); setLoading(false); setRun((n) => n + 1); void m.run();
  }, [rival, only, sound, soundInfo, muted, onMatch, foe]);
  const go = useRef(begin); useEffect(() => { go.current = begin; }, [begin]);
  useEffect(() => { if (!solo.current) return; const id = window.setTimeout(() => void go.current(), 60), wake = () => void audio.current?.ctx?.resume(); window.addEventListener("pointerdown", wake); window.addEventListener("keydown", wake); return () => { window.clearTimeout(id); window.removeEventListener("pointerdown", wake); window.removeEventListener("keydown", wake); }; }, []);
  const leave = () => { if (arena) { match.current?.stop(); arena.onQuit(); return; } match.current?.stop(); match.current = null; audio.current?.music("", 0.4); setView(null); setQuit(false); void idle(); };
  const act = useCallback((f: (m: Match) => void) => { if (match.current) f(match.current); }, []), needle = useCallback(() => match.current?.needle() ?? 0, []), answer = useCallback((t: string) => match.current?.answer(t) ?? "off", []);
  // Keys for people at a desk: numbers pick, arrows call, space shoots, anything breaks a freeze.
  useEffect(() => { const f = (e: KeyboardEvent) => { const m = match.current; if (!m) return; const v = m.v; if (v.frozen > 0) { e.preventDefault(); if (!e.repeat) m.tap(); return; } if (v.stage === "ball" && "1234".includes(e.key)) m.pick(Number(e.key) - 1); else if (v.stage === "shot" && (e.key === " " || e.key === "Enter")) { e.preventDefault(); m.shoot(); } else if (v.stage === "cannon" && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); m.call(e.key === "ArrowUp" ? 1 : -1); } else if (v.stage === "how" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); m.skip(); } }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, []);

  const v = view, R = foe ?? D.RIVALS[rival], mine = v?.cards.filter((c) => c.side === "you") ?? [], theirs = v?.cards.filter((c) => c.side === "foe") ?? [], typing = stage === "race" || stage === "final" || stage === "box", playing = typing || stage === "ball" || stage === "cannon", hasDeck = !!v && !["watch", "wheel", "end"].includes(stage);
  return (
    <div ref={root} className={`db ${tight ? "is-tight" : ""}`} data-stage={stage}>
      <div ref={wrap} className="db-world" aria-hidden="true"><canvas ref={bg} /><canvas ref={fg} /></div>

      {!v && arena && <p className="db-say" role="status">Raising the sails…</p>}
      {!v && !arena && <section className="db-title">
        <h1><span>DAVY BACK</span><b>FIGHT</b></h1><p className="db-sub">Three wild events. Steal their crew. Winner takes everyone.</p>
        <div className="db-rivals" role="group" aria-label="Choose your rival">{D.RIVALS.map((r, i) => <button key={r.id} type="button" aria-pressed={i === rival} onClick={() => setRival(i)} style={css({ "--c": r.color })}><Face id={r.id} /><b>{r.name}</b><span>{r.tag}</span></button>)}</div>
        <button type="button" className="db-go" disabled={loading} onClick={() => void begin()}>{loading ? "RAISING THE SAILS…" : "CHALLENGE THEM"}</button>
        {preview && <details className="db-prev"><summary>Preview options</summary><div role="group" aria-label="Play">{["Full match", "Race", "Ball", "Boxing", "Cannons", "Final"].map((t, i) => <button key={t} type="button" aria-pressed={only === i} onClick={() => setOnly(i)}>{t}</button>)}</div></details>}
      </section>}

      {v && stage !== "end" && <header className="db-hud">
        <div className="db-cap" style={css({ "--c": "#ff5a48" })}><Face id={YOU} /><p title={username}><b>YOU</b><strong aria-label="Your crew">{mine.length}</strong></p></div>
        <ol className="db-pips" aria-label="Events won">{[0, 1, 2].map((i) => <li key={i} data-win={v.results[i] ?? ""} />)}<li className="is-flag" data-on={stage === "final"}><Flag /></li></ol>
        <div className="db-cap is-foe" style={css({ "--c": "#2cd0c8" })}><Face id={R.id} /><p><b>{R.name}</b><strong aria-label={`${R.name}'s crew`}>{theirs.length}</strong></p></div>
        <Score v={v} />
      </header>}
      <div className="db-tools"><button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Turn sound on" : "Turn sound off"}>{muted ? <VolumeX /> : <Volume2 />}</button><button type="button" onClick={() => setHelp(true)} aria-label="How to play"><HelpCircle /></button>{(v || onLeave) && <button type="button" onClick={() => (v && stage !== "end" ? setQuit(true) : v ? leave() : onLeave?.())} aria-label="Leave"><LogOut /></button>}</div>
      {v?.say && <p className="db-say" key={v.say.text} role="status">{v.say.text}</p>}
      {v?.banner && <div className="db-banner" key={v.banner.big + v.banner.small} style={css({ "--tone": v.banner.tone })} role="status"><strong>{v.banner.big}</strong>{v.banner.small && <span>{v.banner.small}</span>}</div>}
      {!!v?.count && <p className="db-count" key={v.count}>{v.count}</p>}
      {v && stage === "wheel" && <Wheel v={v} />}

      {v && hasDeck && <div ref={deck} className={`db-deck ${playing ? "is-play" : ""}`}><div className="db-panel">
        {stage === "draft" && <><Head text={v.turn === "you" ? "Pick a crewmate" : `${R.name} is picking…`} v={v} timer={v.turn === "you"} /><Cards L={v.cards} pick={(id) => act((m) => m.choose(id))} off={(c) => !!c.side || v.turn !== "you"} /></>}
        {stage === "champ" && v.event && <><Head text={`Who fights in the ${title(D.EVENTS[v.event].name)}?`} v={v} timer /><Cards L={mine} pick={(id) => act((m) => m.choose(id))} off={(c) => c.tired && mine.some((x) => !x.tired)} star={D.EVENTS[v.event].role} /><p className="db-fine">{ROLE_ICON[D.EVENTS[v.event].role]} {D.ROLES[D.EVENTS[v.event].role].name}: {D.ROLES[D.EVENTS[v.event].role].perk.toLowerCase()}. Rarer pirates do a little better in every event.</p></>}
        {stage === "how" && <How event={v.event} go={() => act((m) => m.skip())} />}
        {typing && <Type key={`${run}-${v.results.length}-${stage}`} v={v} stage={stage} answer={answer} swap={() => act((m) => m.swap())} hint={hint} find={() => match.current?.hint() ?? null} />}
        {stage === "ball" && <><p className="db-q">{v.question}</p><div className="db-opts">{v.options.map((o, i) => <button key={o} type="button" onClick={() => act((m) => m.pick(i))} data-s={v.right === i ? "right" : v.picked === i && (v.right >= 0 || v.right === -1) ? (v.right === -1 ? "wait" : "wrong") : v.foePick === i ? "foe" : ""} disabled={v.picked >= 0 || v.right >= 0}><small>{i + 1}</small>{o}</button>)}</div></>}
        {stage === "shot" && v.shot && <Shot shot={v.shot} needle={needle} shoot={() => act((m) => m.shoot())} />}
        {stage === "cannon" && v.pair && <Bounty v={v} call={(n) => act((m) => m.call(n))} />}
        {playing && <Tricks v={v} use={(k) => act((m) => m.trick(k))} />}
        {stage === "hide" && <><Head text="Hide one crewmate from them" v={v} timer /><Cards L={mine} pick={(id) => act((m) => m.choose(id))} aim={(id) => act((m) => m.aim(id))} off={() => false} /></>}
        {stage === "steal" && <><Head text="Who are you taking?" v={v} timer /><Cards L={theirs} pick={(id) => act((m) => m.choose(id))} aim={(id) => act((m) => m.aim(id))} off={(c) => c.id === v.hidden} hidden={v.hidden} /></>}
        {playing && v.ink > 0 && <Ink done={() => act((m) => m.wiped())} />}
        {playing && v.frozen > 0 && <button type="button" className="db-frozen" onPointerDown={(e) => { e.preventDefault(); act((m) => m.tap()); }}><b>SLOW BEAM!</b><span>Tap fast to break free</span><i>{Array.from({ length: 7 }, (_, i) => <u key={i} data-on={i < Math.ceil(v.frozen)} />)}</i></button>}
      </div></div>}

      {v && stage === "end" && <section className="db-end" data-won={v.won}><h2>{v.won ? "YOU TOOK THEM ALL" : `${R.name.toUpperCase()} TOOK THEM ALL`}</h2><p>{v.won ? `Ten pirates fly your flag now. ${R.name} rows home alone.` : "Your crew waves goodbye from the other ship."}</p>
        <ul>{v.cards.filter((c) => c.side).map((c, i) => <li key={c.id} style={css({ "--i": i })}><Face id={c.id} mask={c.stolen} /></li>)}</ul>
        <dl><div><dt>Right answers</dt><dd>{v.stats.answers}</dd></div><div><dt>Best streak</dt><dd>{v.stats.streak}</dd></div><div><dt>Crew stolen</dt><dd>{v.stats.stolen}</dd></div>{v.stats.best && <div className="is-wide"><dt>Rarest answer</dt><dd style={{ color: D.TIER_COLOR[v.stats.best.tier] }}>{v.stats.best.name}</dd></div>}</dl>
        <div className="db-two">{arena ? <button type="button" className="db-btn is-gold" autoFocus onClick={() => arena.onEnd({ won: v.won, lives: v.won ? 1 : 0, stolen: v.stats.stolen, lost: v.stats.lost })}>{arena.next}</button> : <><button type="button" className="db-btn is-gold" onClick={() => void begin()}>REMATCH</button><button type="button" className="db-btn" onClick={leave}>LEAVE</button></>}</div></section>}

      {help && <Sheet close={() => setHelp(false)}><h2>How to play</h2><ol className="db-rules"><li><b>Draft five pirates.</b> Each is good at something, and rarer ones are a little stronger.</li><li><b>Play three events.</b> The wheel picks them. Choose who to send. Each pirate can go once.</li><li><b>Win an event, steal a crewmate.</b> Lose, and they steal yours. You can hide one first.</li><li><b>The last fight is a tug of war.</b> Every pirate you have pulls the rope. The winner takes both crews.</li></ol>
        <ul className="db-roles">{(Object.keys(D.ROLES) as Role[]).map((r) => <li key={r} style={css({ "--c": D.ROLES[r].color })}><i>{ROLE_ICON[r]}</i><p><b>{D.ROLES[r].name}</b><span>{D.ROLES[r].perk}</span></p></li>)}</ul><h3>Rarity</h3><p>Rarer pirates row, shoot, hit and pull a little harder.</p><ul className="db-rar">{D.RARITIES.map((r) => <li key={r} style={css({ "--r": D.RARITY_COLOR[r] })}><b>{r}</b><span>{D.EDGE[r] ? `+${Math.round(D.EDGE[r] * 100)}%` : "No bonus"}</span></li>)}</ul><h3>Tricks</h3><p>Right answers fill your trick bar. When it is full, pick one.</p><ul className="db-roles">{(Object.keys(D.TRICKS) as Trick[]).map((t) => <li key={t} style={css({ "--c": "#d08cff" })}><i>{TRICK_ICON[t]}</i><p><b>{title(D.TRICKS[t].name)}</b><span>{D.TRICKS[t].does}</span></p></li>)}</ul></Sheet>}
      {quit && <Sheet close={() => setQuit(false)}><h2>Leave the fight?</h2><p>{R.name} keeps your crew.</p><div className="db-two"><button type="button" className="db-btn is-gold" onClick={() => setQuit(false)}>STAY</button><button type="button" className="db-btn" onClick={leave}>LEAVE</button></div></Sheet>}
    </div>
  );
}

const title = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/ (.)/g, (_, c: string) => " " + c.toUpperCase());
const faces = new Map<string, string>();
function Face({ id, mask }: { id: string; mask?: boolean }) {
  const [src, setSrc] = useState(faces.get(id) ?? "");
  useEffect(() => { let live = true; void loadSprite(id).then(({ img, frames }) => { if (!faces.has(id)) { const w = img.width / frames, c = document.createElement("canvas"); c.width = w; c.height = img.height; c.getContext("2d")!.drawImage(img, 0, 0, w, img.height, 0, 0, w, img.height); faces.set(id, c.toDataURL()); } if (live) setSrc(faces.get(id)!); }); return () => { live = false; }; }, [id]);
  return <i className="db-face" data-mask={mask || undefined} style={src ? { backgroundImage: `url(${src})` } : undefined} />;
}
function Head({ text, v, timer }: { text: string; v: View; timer?: boolean }) { const p = v.left / v.total; return <div className="db-head"><b>{text}</b>{timer && <span data-low={p < 0.3} aria-label={`${Math.ceil(v.left)} seconds left`}>{Math.ceil(v.left)}</span>}{timer && <i style={{ width: `${p * 100}%` }} />}</div>; }
function Cards({ L, pick, off, aim, star, hidden }: { L: Card[]; pick: (id: string) => void; off: (c: Card) => boolean; aim?: (id: string) => void; star?: Role; hidden?: string }) {
  return <div className="db-cards" style={css({ "--n": Math.min(6, Math.max(3, L.length > 9 ? 6 : L.length > 6 ? 4 : L.length)) })}>{L.map((c) => { const r = D.ROLES[c.role], best = star && (c.role === star || c.role === "trickster") && !c.tired; return <button key={c.id} type="button" disabled={off(c)} data-side={L.length > 9 && !aim ? c.side ?? "" : ""} data-best={best || undefined} data-rarity={c.rarity} style={css({ "--c": r.color, "--r": D.RARITY_COLOR[c.rarity] })} onPointerEnter={aim ? () => aim(c.id) : undefined} onClick={() => pick(c.id)} aria-label={`${c.name}, ${c.rarity} ${r.name}${c.tired ? ", already played" : ""}`}><s>{c.rarity}{D.EDGE[c.rarity] > 0 && <q>+{Math.round(D.EDGE[c.rarity] * 100)}%</q>}</s><Face id={c.id} mask={c.stolen} /><b>{c.name}</b><span>{ROLE_ICON[c.role]}<em>{c.id === hidden ? "Hidden" : c.tired && star ? "Resting" : r.name}</em></span>{c.id === hidden && <u><Lock /></u>}</button>; })}</div>;
}
function How({ event, go }: { event: EventId | null; go: () => void }) { const E = event ? D.EVENTS[event] : null; return <div className="db-how"><h2>{E ? E.name : "THE LAST FIGHT"}</h2><p>{E ? E.how[0] : "Tug of war over the whirlpool. Every right answer is a pull."}</p><p>{E ? E.how[1] : "Rare answers pull harder. The bigger crew starts ahead."}</p><button type="button" className="db-btn is-gold" onClick={go}>READY</button></div>; }
function Score({ v }: { v: View }) {
  const e = v.stage === "final" ? "final" : v.event && ["race", "ball", "shot", "box", "cannon"].includes(v.stage) ? v.event : null; if (!e) return null;
  if (e === "final") return <div className="db-rope" role="img" aria-label="Rope"><i style={{ width: `${v.a * 100}%` }} /><u style={{ left: `${(1 - v.a) * 100}%` }}><Flag /></u>{v.grow > 1 && <em>PULL x{v.grow}</em>}</div>;
  if (e === "race") return <div className="db-track" role="img" aria-label="Race progress"><u className="is-foe" style={{ left: `${v.b * 100}%` }} /><u style={{ left: `${v.a * 100}%` }} /></div>;
  if (e === "ball") return <div className="db-goals" role="img" aria-label={`${v.a} to ${v.b}`}><span>{[0, 1].map((i) => <i key={i} data-on={i < v.a} />)}</span><b>{v.a} - {v.b}</b><span>{[0, 1].map((i) => <i key={i} className="is-foe" data-on={i < v.b} />)}</span></div>;
  const max = e === "box" ? 100 : 12; return <div className="db-hps" role="img" aria-label={`${v.a} to ${v.b}`}><span><i style={{ width: `${(v.a / max) * 100}%` }} /></span><b>VS</b><span className="is-foe"><i style={{ width: `${(v.b / max) * 100}%` }} /></span></div>;
}
function Wheel({ v }: { v: View }) { return <div className="db-wheel" role="status" aria-label={v.event ? D.EVENTS[v.event].name : "The wheel is spinning"}><div style={{ transform: `rotate(${v.wheel}deg)`, transition: v.spin ? `transform ${v.spin}s cubic-bezier(.12,.74,.16,1)` : "none" }}>{[...WHEEL, ...WHEEL].map((e, i) => <i key={i} style={css({ "--a": `${i * 45 + 22.5}deg` })}><span>{EVENT_ICON[e]}</span></i>)}</div><u /></div>; }
function Type({ v, stage, answer, swap, hint, find }: { v: View; stage: string; answer: (t: string) => "good" | "bad" | "old" | "off"; swap: () => void; hint: ArenaHintState | null; find: () => string | null }) {
  const [text, setText] = useState(""), [note, setNote] = useState(""), [bad, setBad] = useState(0), box = useRef<HTMLInputElement>(null), ring = stage === "box"; useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  const send = (e: FormEvent) => { e.preventDefault(); const t = text.trim(); if (!t && !v.near) return; const r = answer(t); if (r === "off") return; setText(""); setNote(r === "old" ? "Already used" : r === "bad" ? "Not on the list" : ""); if (r !== "good") setBad((n) => n + 1); };
  return <form className="db-type" onKeyDown={(e) => { if (e.key === "Enter" && e.repeat) e.preventDefault(); }} onSubmit={send} autoComplete="off"><div className="db-ask"><p className="db-q">{ring && v.shown ? v.shadow : v.question}</p>{!ring && <button type="button" className="db-swap" onPointerDown={(e) => e.preventDefault()} onClick={() => { setText(""); swap(); box.current?.focus({ preventScroll: true }); }} aria-label="Get a different question"><RefreshCw /></button>}</div>
    {ring ? <p className="db-hint" aria-live="polite" data-on={(!!v.hint && !v.shown) || undefined}>{v.shown ? "" : v.near ? `Did you mean ${v.near}? Press Enter` : v.hint || "Type the name as soon as you know it"}</p> : <ul className="db-feed" aria-hidden="true">{note ? <li className="is-note" key={bad}>{v.near && note !== "Already used" ? `Did you mean ${v.near}? Press Enter` : note}</li> : v.feed.length ? v.feed.slice(0, 3).map((f) => <li key={f.n + f.t} className={f.who === "foe" ? "is-foe" : ""} style={css({ "--c": D.TIER_COLOR[f.tier] ?? "#fff" })}>{f.t}</li>) : <li className="is-note">Type as many as you can</li>}</ul>}
    <ArenaHint hint={hint} question={ring ? `box${v.shown}${v.b}${v.a}` : v.question} find={find} use={(t) => { const r = answer(t); if (r === "good") setText(""); return r; }} off={v.frozen > 0} />
    <div className="db-in" key={`b${bad}`} data-bad={bad > 0 && !!note}><input ref={(n) => { box.current = n; }} value={text} autoFocus onChange={(e) => { setText(e.target.value); setNote(""); }} placeholder={v.near ? `${v.near}?` : ring ? "Who is it?" : "Your answer"} aria-label={v.question} autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="send" name="answer" /><button type="submit" className="db-btn is-gold" onPointerDown={(e) => e.preventDefault()}>{ring ? "PUNCH" : stage === "final" ? "PULL" : "ROW"}</button></div></form>;
}
function Shot({ shot, needle, shoot }: { shot: NonNullable<View["shot"]>; needle: () => number; shoot: () => void }) {
  const u = useRef<HTMLElement>(null); useEffect(() => { let r = 0; const f = () => { if (u.current) u.current.style.left = `${needle() * 100}%`; r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, [needle]);
  const done = shot.stop !== null; return <button type="button" className="db-shot" data-ok={done ? shot.ok : undefined} onPointerDown={(e) => { e.preventDefault(); shoot(); }}><b>{shot.mode === "shoot" ? "SHOOT!" : "BLOCK IT!"}</b><span className="db-bar"><i style={{ left: `${(shot.at - shot.width / 2) * 100}%`, width: `${shot.width * 100}%` }} /><u ref={u as never} /></span><small>Tap when the needle is in the gold</small></button>;
}
function Bounty({ v, call }: { v: View; call: (n: 1 | -1) => void }) {
  const [a, an, av, b, bn, bv] = v.pair!, up = bv > av ? 1 : -1; const P = (id: string, n: string, val: string, q = false) => <div className="db-poster" data-q={q || undefined} data-shown={v.shown || undefined}><small>WANTED</small><Face id={id} /><b>{n}</b><span>{val}</span></div>;
  return <div className="db-cannon">{P(a, an, D.berries(av))}<div><p>{v.streak > 1 ? `${v.streak} in a row!` : "Next bounty is"}</p>{([1, -1] as const).map((n) => <button key={n} type="button" disabled={!!v.call || v.shown} data-s={v.shown ? (n === up ? "right" : v.call === n ? "wrong" : "") : v.call === n ? "wait" : ""} onClick={() => call(n)}>{n > 0 ? <ChevronsUp /> : <ChevronsDown />}{n > 0 ? "HIGHER" : "LOWER"}</button>)}<i className="db-fuse"><u style={{ width: `${(v.left / v.total) * 100}%` }} /></i></div>{P(b, bn, v.shown ? D.berries(bv) : "? ? ?", true)}</div>;
}
function Tricks({ v, use }: { v: View; use: (k: Trick) => void }) { const full = v.meter >= 1; return <div className="db-tricks" data-full={full}><div className="db-meter" role="progressbar" aria-label="Trick bar" aria-valuenow={Math.round(v.meter * 100)}><i style={{ width: `${v.meter * 100}%` }} /><b>{v.foeStall > 0 ? "RIVAL STUCK!" : v.doubles > 0 ? `DOUBLE x${v.doubles}` : full ? "USE A TRICK" : "TRICK BAR"}</b></div>{(["beam", "ink", "double"] as Trick[]).map((k) => <button key={k} type="button" disabled={!full} onPointerDown={(e) => e.preventDefault()} onClick={() => use(k)} aria-label={`${D.TRICKS[k].name}: ${D.TRICKS[k].does}`} title={`${title(D.TRICKS[k].name)}: ${D.TRICKS[k].does}`}>{TRICK_ICON[k]}</button>)}</div>; }
/** Ink you really have to wipe away. */
function Ink({ done }: { done: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null), way = useRef({ x: -1, y: -1, d: 0 }); useEffect(() => { const c = ref.current!, w = (c.width = Math.round(c.clientWidth / 3)), h = (c.height = Math.round(c.clientHeight / 3)), g = c.getContext("2d")!; g.fillStyle = "#0c0818"; for (let i = 0; i < 26; i++) { const x = Math.random() * w, y = Math.random() * h * 0.8, r = 9 + Math.random() * 17; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); for (let j = 0; j < 4; j++) { const a = Math.random() * 6.3; g.beginPath(); g.arc(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4, 1 + Math.random() * 3, 0, 7); g.fill(); } if (Math.random() < 0.5) g.fillRect(x, y, 3, r + 12 + Math.random() * 14); } g.fillStyle = "#4a3a80"; for (let i = 0; i < 14; i++) g.fillRect(Math.random() * w, Math.random() * h * 0.7, 5, 2); }, []);
  const rub = (x0: number, y0: number) => { const c = ref.current!, b = c.getBoundingClientRect(), x = (x0 - b.left) / 3, y = (y0 - b.top) / 3, g = c.getContext("2d")!, q = way.current; g.globalCompositeOperation = "destination-out"; g.lineCap = "round"; g.lineWidth = 26; g.beginPath(); g.moveTo(q.x < 0 ? x : q.x, q.y < 0 ? y : q.y); g.lineTo(x + 0.1, y); g.stroke(); if (q.x >= 0) q.d += Math.hypot(x - q.x, y - q.y); q.x = x; q.y = y; if (q.d > c.width * 2.2) done(); };
  return <div className="db-ink"><canvas ref={ref} onPointerDown={(e) => { e.preventDefault(); way.current.x = way.current.y = -1; rub(e.clientX, e.clientY); }} onPointerMove={(e) => { if (e.pointerType === "mouse" || e.buttons) rub(e.clientX, e.clientY); }} /><b>INK! WIPE IT OFF</b></div>;
}
function Sheet({ close, children }: { close: () => void; children: ReactNode }) { useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape") close(); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [close]); return <div className="db-sheet" onClick={close}><div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}><button type="button" className="db-x" onClick={close} aria-label="Close"><X /></button>{children}</div></div>; }
export type { Side };
