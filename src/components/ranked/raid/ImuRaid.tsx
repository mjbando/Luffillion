"use client";
import { countIn } from "../count-in";
import ArenaHint, { useArenaHint, type ArenaHintState, type HintPurse } from "../ArenaHint";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { ChevronsDown, ChevronsUp, Eye, Heart, HelpCircle, LogOut, Shield, Swords, Volume2, VolumeX } from "lucide-react";
import { IMU_RAID_ENDS_AT, RAID_BOSS_ACHIEVEMENT } from "@/lib/raid-boss";
import { CREW_MAX, CREW_SECONDS } from "@/lib/raid-crew";
import FruitIcon from "../roulette/FruitIcon";
import { RaidBossMedallion } from "../RaidBossBadge";
import * as R from "./rules";
import type { Form, Move, Special } from "./rules";
import { Fight, type Fighter, type View } from "./fight";
import type { CrewLink } from "./crew";
import { Scene } from "./scene";
import { typed, type Typed } from "../tally";
import { RaidSound, type SoundInfo, type SoundSource } from "./sound";

const ICON: Record<Move, ReactNode> = { jump: <ChevronsUp />, dodge: <ChevronsDown />, guard: <Shield />, strike: <Eye /> };
const CUE: Record<Move, string> = { jump: "#ff4a5e", dodge: "#b45cff", guard: "#e6f2ff", strike: "#ffc02e" };
const CAPTAINS = [["beast-luffy", "Beast Luffy", "#d9a8ff"], ["emet", "Emet", "#ff9a5c"], ["shanks", "Shanks", "#ef8491"], ["law", "Law", "#e0c254"], ["roger", "Roger", "#f6c45a"], ["davy-jones", "Davy Jones", "#2dd4bf"]] as const;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export interface RaidServer { /** Opens the lobby where other captains can join. */ crew: () => Promise<CrewLink>; start: () => Promise<void>; finish: (won: boolean, told: Typed) => Promise<void>; /** What the title screen says about tries. */ note: () => string }
export interface ImuRaidProps { username: string; sound: SoundSource; soundInfo: SoundInfo; /** The gates are opening, or have opened. */ onBusy?: (busy: boolean) => void; onLeave?: () => void; /** Shows the form and practice switches. */ preview?: boolean; onFight?: (f: Fight, s: Scene) => void; /** The captain you have equipped. You go in as them. */ captain?: string; /** Opens on the crew lobby. */ direct?: boolean; /** The captain's hint tokens. One can be spent in each raid. */ hint?: HintPurse; /** Counts the fight on the captain's account. */ server?: RaidServer }

export default function ImuRaid({ username, sound, soundInfo, onBusy, onLeave, preview = false, onFight, captain, direct = false, hint, server }: ImuRaidProps) {
  const root = useRef<HTMLDivElement>(null), wrap = useRef<HTMLDivElement>(null), bg = useRef<HTMLCanvasElement>(null), fg = useRef<HTMLCanvasElement>(null), deck = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null), fight = useRef<Fight | null>(null), audio = useRef<RaidSound | null>(null);
  const [view, setView] = useState<View | null>(null), [, bump] = useState(0), [muted, setMuted] = useState(false), [loading, setLoading] = useState(false), [help, setHelp] = useState(false), [quit, setQuit] = useState(false);
  const [cap, setCap] = useState(0), [form, setForm] = useState<Form>(0), [safe, setSafe] = useState(false), [run, setRun] = useState(0), [tight, setTight] = useState(false);
  const hinted = useArenaHint(hint, run), [trouble, setTrouble] = useState(""), [saved, setSaved] = useState(""), going = useRef(false), crew = useRef<CrewLink | null>(null);
  const settle = useCallback(async (won: boolean) => { if (!server || !going.current) return; setTrouble(""); try { await server.finish(won, typed(fight.current?.told ?? {})); going.current = false; if (won) setSaved("Saved to your account."); } catch (e) { setTrouble(e instanceof Error ? e.message : "Your win isn't saved yet."); } }, [server]);

  // One arena for the whole visit; a new fight only swaps who stands in it.
  useEffect(() => {
    const s = new Scene(wrap.current!, bg.current!, fg.current!); scene.current = s; s.lights(0); if (!s.stage) wrap.current!.classList.add("no-gl");
    let raf = 0, last = performance.now(); const loop = (n: number) => { const dt = Math.max(0, (n - last) / 1000); last = n; fight.current?.tick(dt); s.frame(dt, n / 1000); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
    // The keyboard takes half a phone, so the arena is fitted to whatever is left.
    const fit = () => { const v = window.visualViewport, h = v?.height ?? window.innerHeight, el = root.current; if (!el) return; el.style.height = `${h}px`; el.style.top = `${v?.offsetTop ?? 0}px`; setTight(h < 520 && window.innerWidth < 900); s.size(); };
    fit(); window.visualViewport?.addEventListener("resize", fit); window.visualViewport?.addEventListener("scroll", fit); window.addEventListener("resize", fit);
    return () => { cancelAnimationFrame(raf); window.visualViewport?.removeEventListener("resize", fit); window.visualViewport?.removeEventListener("scroll", fit); window.removeEventListener("resize", fit); fight.current?.stop(); void crew.current?.leave(); audio.current?.stop(); s.stop(); };
  }, []);
  const stage = view?.stage ?? "title", cine = !!view?.cine;
  useEffect(() => { const s = scene.current, d = deck.current; if (!s) return; const set = () => { const h = d ? d.offsetHeight : 0, want = s.actors.length && (cine || stage === "lost") ? s.cineInset : d ? Math.max(0, h - 6) : stage === "title" ? Math.round((root.current?.clientHeight ?? 700) * (window.innerWidth < 900 ? 0.5 : 0.42)) : 40; if (Math.abs(want - s.inset) > 6) { s.inset = want; s.size(); } }; set(); if (!d) return; const o = new ResizeObserver(set); o.observe(d); return () => o.disconnect(); }, [stage, tight, cine]);
  useEffect(() => { if (stage !== "won" && stage !== "lost") return; const id = window.setTimeout(() => void settle(stage === "won"), 0); return () => window.clearTimeout(id); }, [stage, settle]);
  useEffect(() => { audio.current?.mute(muted); }, [muted]);
  useEffect(() => { document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, []);

  const begin = useCallback(async (watch?: "taken" | "lost") => {
    const s = scene.current!; setTrouble(""); setSaved(""); void crew.current?.leave(); crew.current = null; if (server) { setLoading(true); if (going.current) await settle(false); try { crew.current = await server.crew(); } catch (e) { setTrouble(e instanceof Error ? e.message : "The raid couldn't open. Try again."); setLoading(false); setView(null); return; } } setLoading(true); audio.current ??= new RaidSound(sound, soundInfo); audio.current.mute(muted); try { await audio.current.start(); } catch { /* the raid still works in silence */ }
    fight.current?.stop(); s.actors = []; s.fx = []; s.tw = []; s.motes.p = []; Object.assign(s.cam, { x: 0, y: 0, z: 1 }); s.slow = 1; s.lights(0);
    const c = captain ? [captain, "", CAPTAINS.find((x) => x[0] === captain)?.[2] ?? "#ffd84a"] as const : CAPTAINS[cap], f = new Fight(s, audio.current, { startForm: form, immortal: safe, captain: { id: c[0], name: username, color: c[2] }, watch, crew: crew.current ?? undefined, begin: server ? async () => { await server.start(); going.current = true; } : undefined, cut: (why) => { void settle(false); void crew.current?.leave(); crew.current = null; fight.current = null; s.actors = []; s.fx = []; s.tw = []; s.lights(0); audio.current?.music("", 0.4); setQuit(false); setView(null); setTrouble(why); }, count: () => countIn("raid", undefined, () => !!audio.current?.muted, () => !!fight.current), done: () => { fight.current = null; s.actors = []; s.fx = []; s.tw = []; s.lights(0); audio.current?.music("", 0.4); setView(null); } }, () => bump((n) => n + 1)); fight.current = f; onFight?.(f, s); setView(f.v); setLoading(false); setRun((n) => n + 1); void f.run();
  }, [cap, form, safe, username, sound, soundInfo, muted, onFight, captain, server, settle]);
  useEffect(() => { onBusy?.(loading); }, [loading, onBusy]);
  const go = useRef(begin); useEffect(() => { go.current = begin; }, [begin]);
  useEffect(() => { if (!direct) return; const id = window.setTimeout(() => void go.current(), 60), wake = () => void audio.current?.ctx?.resume(); window.addEventListener("pointerdown", wake); window.addEventListener("keydown", wake); return () => { window.clearTimeout(id); window.removeEventListener("pointerdown", wake); window.removeEventListener("keydown", wake); }; }, [direct]);
  const tap = useCallback(() => fight.current?.tap(), []), hold = useCallback((on: boolean) => { if (fight.current) fight.current.holding = on; }, []);
  const leave = () => { void settle(false); void crew.current?.leave(); crew.current = null; fight.current?.stop(); fight.current = null; audio.current?.music("", 0.4); const s = scene.current!; s.actors = []; s.fx = []; s.tw = []; s.lights(0); setView(null); setQuit(false); };

  const me = view?.fighters.find((f) => f.you), v = view, over = useOver();
  return (
    <div ref={root} className={`ir ${tight ? "is-tight" : ""} ${cine ? "is-cine" : ""}`} data-stage={stage} data-form={v?.form ?? 0}>
      <div ref={wrap} className="ir-world" aria-hidden="true"><canvas ref={bg} /><canvas ref={fg} /></div>
      <div className="ir-tools"><button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Turn sound on" : "Turn sound off"}>{muted ? <VolumeX /> : <Volume2 />}</button><button type="button" onClick={() => setHelp(true)} aria-label="How the raid works"><HelpCircle /></button>{(v || onLeave) && <button type="button" onClick={() => (v && stage !== "won" && stage !== "lost" ? setQuit(true) : v ? leave() : onLeave?.())} aria-label="Leave the raid"><LogOut /></button>}</div>

      {!v && <section className="ir-title">
        <p className="ir-kick">WEEKLY RAID</p><h1>IMU</h1><Leaves /><p className="ir-sub">The Empty Throne <b>NEAR IMPOSSIBLE</b></p>
        <div className="ir-loot"><i className="ir-loot-imu" /><SealMark /><FruitIcon id="akuma" size={56} /><p><b>Defeat Imu and win all three</b><span>His character skin, his victory animation and his devil fruit</span></p></div>
        {!captain && <div className="ir-caps" role="group" aria-label="Choose your captain">{CAPTAINS.map(([id, name], i) => <Cap key={id} id={id} name={name} on={i === cap} pick={() => setCap(i)} />)}</div>}
        <button type="button" className="ir-go" disabled={loading || over} onClick={() => void begin()}>{over ? "THE RAID HAS ENDED" : loading ? "OPENING THE GATES…" : "ENTER THE RAID"}</button>
        <p className="ir-fine">Other captains get {CREW_SECONDS} seconds to join you, up to {CREW_MAX} in a crew.{server ? ` ${server.note()}` : ""}</p>{trouble && <p className="ir-trouble" role="alert">{trouble}</p>}
        {preview && <details className="ir-prev"><summary>Preview options</summary>
          <Row label="Start at" value={form} set={(n) => setForm(n as Form)} items={[[0, "Form 1"], [1, "2"], [2, "3"], [3, "4"]]} />
          <div className="ir-row"><span>Watch</span><div role="group" aria-label="Watch"><button type="button" disabled={loading} onClick={() => void begin("taken")}>Being taken</button><button type="button" disabled={loading} onClick={() => void begin("lost")}>Defeat</button></div></div>
          <Row label="Can't lose" value={safe ? 1 : 0} set={(n) => setSafe(n === 1)} items={[[0, "Off"], [1, "On"]]} />
        </details>}
      </section>}

      {v && !cine && stage !== "intro" && stage !== "won" && stage !== "lost" && stage !== "lobby" && <Boss v={v} />}
      {v?.banner && <div className="ir-banner" key={v.banner.big + v.banner.small} style={{ "--tone": v.banner.tone } as CSSProperties} role="status"><strong>{v.banner.big}</strong>{v.banner.small && <span>{v.banner.small}</span>}</div>}
      {v?.waiting && <p className="ir-hold" role="status">{v.waiting}</p>}
      {v && me && stage === "read" && !me.thrall && <Tell v={v} me={me} />}

      {v && me && !cine && !["won", "lost", "intro"].includes(stage) && <div ref={deck} className="ir-deck">
        {stage !== "lobby" && <Crew L={v.fighters} />}
        <div className="ir-panel">
          {stage === "lobby" && <Lobby v={v} me={me} ready={(on) => fight.current?.ready(on)} more={() => crew.current?.more()} />}
          {stage === "question" && <Ask key={`${run}-${v.round}`} v={v} me={me} answer={(t) => fight.current?.answer(t) ?? "off"} hint={hinted} find={() => fight.current?.hint() ?? null} />}
          {stage === "pick" && <Pick v={v} me={me} choose={(p) => fight.current?.choose(p)} />}
          {stage === "read" && <Moves v={v} me={me} move={(m) => fight.current?.move(m)} />}
          {stage === "clash" && <Clash v={v} me={me} tap={tap} hold={hold} />}
          {(stage === "resolve" || stage === "cinema") && <div className="ir-wait">{stage === "resolve" && v.question ? <p className="ir-q is-past">{v.question}</p> : <p className="ir-dots" aria-label="The fight goes on"><i /><i /><i /></p>}</div>}
        </div>
      </div>}

      {v && stage === "won" && <End v={v} won again={() => void begin()} leave={leave} saved={saved} trouble={trouble} retry={() => void settle(true)} />}
      {v && stage === "lost" && <End v={v} again={() => void begin()} leave={leave} />}
      {help && <Sheet close={() => setHelp(false)}><h2>How to beat him</h2><ul className="ir-rules"><li><b>Answer.</b> The rarer your answer, the harder you hit. No answer costs you a heart.</li><li><b>Think differently.</b> In a crew everyone gets the same question. Two captains with the same answer deal half. If everyone answers and nobody matches, you all hit 20% harder.</li><li><b>Keep it going.</b> Every right answer in a row makes the next one stronger.</li><li><b>Read him.</b> After every second question he attacks. His body tells you the right move.</li></ul>
        <ul className="ir-cues">{R.MOVES.map((m) => <li key={m.id} style={{ "--c": CUE[m.id] } as CSSProperties}><i>{ICON[m.id]}</i><b>{m.name}</b><span>{m.rule}</span></li>)}</ul>
        <ul className="ir-rules"><li><b>Every 5th round</b> is a special: hit harder, or block his next attack. Getting a heart back is very rare.</li><li><b>You have 4 hearts.</b> Lose them all and he takes you. Alone, the raid is over.</li><li><b>In a crew you’re not out.</b> Keep answering to fill your bar. Once it is full, a special round may give your crew the chance to bring you back, up to twice, with 2 hearts.</li><li><b>More captains, more health.</b> He gets stronger with every captain in the crew, but less than each one adds. If someone leaves, he weakens again.</li><li><b>He changes</b> three times, and from the third form he fakes his tells.</li></ul></Sheet>}
      {quit && <Sheet close={() => setQuit(false)}><h2>Leave the raid?</h2><p>{stage === "lobby" ? "You haven't used your attempt yet." : v && v.fighters.length > 1 ? "This counts as your attempt, and your crew fights on without you." : "This counts as your attempt."}</p><div className="ir-two"><button type="button" className="ir-btn" onClick={() => setQuit(false)}>STAY</button><button type="button" className="ir-btn is-red" onClick={leave}>LEAVE</button></div></Sheet>}
    </div>
  );
}

/** How long he can still be fought. */
function useOver() { const [now, setNow] = useState(() => Date.now()); useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(id); }, []); return now >= IMU_RAID_ENDS_AT; }
function Leaves() { const [now, setNow] = useState(() => Date.now()); useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(id); }, []); const s = Math.max(0, Math.floor((IMU_RAID_ENDS_AT - now) / 1000)), p = (n: number) => String(n).padStart(2, "0"); return <p className="ir-leaves" role="timer">{s ? <>Leaves in <b>{Math.floor(s / 86400)}d {p(Math.floor(s / 3600) % 24)}h {p(Math.floor(s / 60) % 60)}m {p(s % 60)}s</b><span>December 31, 6:00 PM ET</span></> : <b>He is gone</b>}</p>; }
/** Four places on the field. It starts when everyone is ready, or when the clock runs out. Nobody goes in alone by accident. */
function Lobby({ v, me, ready, more }: { v: View; me: Fighter; ready: (on: boolean) => void; more: () => void }) {
  const [sure, setSure] = useState(false), n = v.fighters.length, alone = n < 2, crew = v.lobbyLeft !== null, set = v.fighters.filter((f) => f.ready).length, ask = sure && alone && !me.ready, late = crew && alone && v.lobbyLeft === 0 && !me.ready;
  return <div className="ir-lobby"><p className="ir-big" role="timer" aria-label={`${v.lobbyLeft ?? 0} seconds left`}>{v.lobbyLeft ?? "–"}</p>
    <ul className="ir-slots">{Array.from({ length: CREW_MAX }, (_, i) => { const f = v.fighters[i]; return <li key={f ? f.seat : `open${i}`} data-ready={f?.ready} data-empty={!f} style={{ "--c": f?.color ?? "#3a4a86" } as CSSProperties}>{f ? <><i style={{ backgroundImage: `url(${f.face})` }} /><b>{f.you ? "YOU" : f.name}</b><span>{f.ready ? "READY" : "Not ready"}</span></> : <><i /><b>Open</b><span>Waiting…</span></>}</li>; })}</ul>
    {ask ? <div className="ir-sure" role="alertdialog" aria-label="Go in alone?"><p><b>Are you sure?</b> Imu is very hard to beat alone. If he takes you, nobody can bring you back.</p><div className="ir-two"><button type="button" className="ir-btn" autoFocus onClick={() => { setSure(false); if (v.lobbyLeft === 0) more(); }}>WAIT FOR OTHERS</button><button type="button" className="ir-btn is-red" onClick={() => ready(true)}>GO ALONE</button></div></div>
      : late ? <div className="ir-sure" role="alertdialog" aria-label="Nobody joined"><p><b>Nobody joined this time.</b> Imu is very hard to beat alone.</p><div className="ir-two"><button type="button" className="ir-btn is-gold" autoFocus onClick={more}>WAIT {CREW_SECONDS} MORE</button><button type="button" className="ir-btn is-red" onClick={() => setSure(true)}>GO ALONE</button></div></div>
      : <div className="ir-readyrow"><p aria-live="polite">{alone ? "Wait for others to join, or go in by yourself." : `${set} of ${n} ready. It starts when everyone is, or when the time is up.`}</p>{me.ready && !alone ? <button type="button" className="ir-btn" onClick={() => ready(false)}>NOT READY</button> : <button type="button" className="ir-btn is-gold" disabled={me.ready} onClick={() => (alone ? setSure(true) : ready(true))}>READY UP</button>}</div>}
  </div>;
}
function Cap({ id, name, on, pick }: { id: string; name: string; on: boolean; pick: () => void }) {
  const [src, setSrc] = useState("");
  useEffect(() => { let live = true; void import("./scene").then(async ({ loadSprite }) => { const { img, frames } = await loadSprite(id), w = img.width / frames, c = document.createElement("canvas"); c.width = w; c.height = img.height; c.getContext("2d")!.drawImage(img, 0, 0, w, img.height, 0, 0, w, img.height); if (live) setSrc(c.toDataURL()); }); return () => { live = false; }; }, [id]);
  return <button type="button" aria-pressed={on} aria-label={name} title={name} onClick={pick}>{src && <i style={{ backgroundImage: `url(${src})` }} />}</button>;
}
function Row({ label, value, set, items }: { label: string; value: number; set: (n: number) => void; items: readonly (readonly [number, string])[] }) { return <div className="ir-row"><span>{label}</span><div role="group" aria-label={label}>{items.map(([n, t]) => <button key={n} type="button" aria-pressed={value === n} onClick={() => set(n)}>{t}</button>)}</div></div>; }
function Boss({ v }: { v: View }) {
  const p = v.hp / v.maxHp; return <header className="ir-boss"><div><b>{R.FORMS[v.form].name}</b><span>ROUND {Math.max(1, v.round)}<small> / {R.ROUND_LIMIT}</small></span></div>
    <div className="ir-hp" role="progressbar" aria-label="Imu's health" aria-valuemin={0} aria-valuemax={v.maxHp} aria-valuenow={v.hp}><i className="is-late" style={{ width: `${p * 100}%` }} /><i style={{ width: `${p * 100}%` }} />{R.FORM_AT.slice(1).map((x) => <u key={x} style={{ left: `${x * 100}%` }} data-past={p <= x + 0.001} />)}<em>{v.hp.toLocaleString("en-US")}</em></div></header>;
}
function Crew({ L }: { L: Fighter[] }) {
  return <ul className="ir-crew" style={{ "--n": L.length } as CSSProperties}>{L.map((f) => <li key={f.name} className={`${f.you ? "is-you" : ""} ${f.thrall ? "is-hers" : ""} is-${f.status || "idle"}`} style={{ "--c": f.color } as CSSProperties}><i style={{ backgroundImage: f.face ? `url(${f.face})` : undefined }} /><div><b>{f.you ? "YOU" : f.name}</b>{f.thrall ? <span className="ir-will" aria-label={f.returns >= R.MAX_RETURNS ? "Taken for good" : `Bar ${f.will} of ${R.WILL_NEEDED}`} data-full={f.will >= R.WILL_NEEDED}>{f.returns >= R.MAX_RETURNS ? "TAKEN" : Array.from({ length: R.WILL_NEEDED }, (_, i) => <u key={i} data-on={i < f.will} />)}</span> : <span className="ir-hearts" aria-label={`${f.hearts} hearts`}>{Array.from({ length: f.max }, (_, i) => <Heart key={i} data-on={i < f.hearts} />)}</span>}</div>{f.status === "locked" && <em aria-label="Ready">✓</em>}{f.status === "miss" && <em className="is-x" aria-label="Missed">✕</em>}</li>)}</ul>;
}
function Timer({ v }: { v: View }) { const p = v.left / v.total; return <div className={`ir-time ${p < 0.3 ? "is-low" : ""}`} aria-hidden="true"><i style={{ width: `${p * 100}%` }} /></div>; }
function Ask({ v, me, answer, hint, find }: { v: View; me: Fighter; answer: (t: string) => "good" | "bad" | "off"; hint: ArenaHintState | null; find: () => string | null }) {
  const [text, setText] = useState(""), [bad, setBad] = useState(0), box = useRef<HTMLInputElement>(null); useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  const locked = me.answer, lost = me.thrall && me.returns >= R.MAX_RETURNS, full = me.thrall && !lost && me.will >= R.WILL_NEEDED, gone = lost || full;
  const send = (e: FormEvent) => { e.preventDefault(); const t = text.trim(); if (!t && !v.near) return; const r = answer(t); if (r === "bad") { setBad((n) => n + 1); setText(""); } };
  return <form className="ir-ask" onKeyDown={(e) => { if (e.key === "Enter" && e.repeat) e.preventDefault(); }} onSubmit={send}><Timer v={v} />
    {me.thrall && <p className="ir-hers">{lost ? "He has you for good. Your crew fights on." : full ? "Your bar is full! Your crew may get the chance to bring you back on a special round." : `You're not out! Fill your bar so your crew can bring you back. ${me.will} of ${R.WILL_NEEDED}`}</p>}
    <p className="ir-q">{v.question}</p>
    {locked ? <p className="ir-lock" style={{ "--c": R.TIER_COLOR[locked.tier as R.Tier] } as CSSProperties}><b>{locked.name}</b><span>{R.TIER_NAME[locked.tier as R.Tier]}</span></p>
      : !gone && <div key={bad} className={bad ? "is-bad" : ""}><input ref={box} autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={v.near ? `${v.near}? Press Enter` : bad ? "Not on the list. Try another" : "Type your answer"} aria-label="Your answer" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send" maxLength={60} /><button type="submit" className="ir-btn is-gold" onPointerDown={(e) => e.preventDefault()}><Swords size={20} /><span>HIT</span></button></div>}
    {!locked && !gone && <ArenaHint hint={hint} asked={v.round} find={find} use={answer} />}
  </form>;
}
function Pick({ v, me, choose }: { v: View; me: Fighter; choose: (p: Special) => void }) {
  return <div className="ir-pick"><Timer v={v} />{me.thrall ? <p className="ir-hers">{me.returns >= R.MAX_RETURNS ? "He has you for good. Your crew fights on." : v.picks.includes("liberate") ? "Your crew can bring you back right now!" : "You're not out! Hang on."}</p> : <div>{v.picks.map((p) => <button key={p} type="button" className={`ir-sp is-${p}`} aria-pressed={me.pick === p} onClick={() => choose(p)}><b>{R.SPECIALS[p].name}</b><span>{R.SPECIALS[p].what}</span></button>)}</div>}<p className="ir-fine">Your next answer powers it.</p></div>;
}
function Tell({ v, me }: { v: View; me: Fighter }) { return <div className={`ir-tell ${v.feint ? "is-feint" : ""}`} aria-live="assertive">{v.feint ? <b>FEINT! LOOK AGAIN</b> : v.cue ? <b>{v.cue}</b> : null}{v.combos > 1 && v.combo > 0 && <span>{Array.from({ length: v.combos }, (_, i) => <u key={i} data-on={i < v.combo} />)}</span>}<i hidden>{me.move}</i></div>; }
function Moves({ v, me, move }: { v: View; me: Fighter; move: (m: Move) => void }) {
  useEffect(() => { const k = (e: KeyboardEvent) => { const i = ["1", "2", "3", "4"].indexOf(e.key), j = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.key), n = i >= 0 ? i : j; if (n >= 0) { e.preventDefault(); move(R.MOVES[n].id); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [move]);
  if (me.thrall) return <div className="ir-moves"><Timer v={v} /><p className="ir-hers">{me.returns >= R.MAX_RETURNS ? "He has you for good. Your crew fights on." : "You're not out! Hang on until the next question."}</p></div>;
  return <div className="ir-moves"><Timer v={v} /><div>{R.MOVES.map((m) => <button key={m.id} type="button" aria-pressed={me.move === m.id} data-hint={v.cueMove === m.id} style={{ "--c": CUE[m.id] } as CSSProperties} disabled={!v.combo} onPointerDown={() => move(m.id)} onClick={(e) => { if (!e.detail) move(m.id); }}><i>{ICON[m.id]}</i><b>{m.name}</b><span>{m.rule}</span></button>)}</div></div>;
}
function Clash({ v, me, tap, hold }: { v: View; me: Fighter; tap: () => void; hold: (on: boolean) => void }) {
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.repeat) return; if (e.key === " " || e.key === "Enter") { e.preventDefault(); tap(); } }; window.addEventListener("keydown", k); return () => { window.removeEventListener("keydown", k); hold(false); }; }, [tap, hold]);
  return <div className="ir-clash"><div className="ir-tug" role="progressbar" aria-label="Clash" aria-valuenow={Math.round(v.clash * 100)}><i style={{ width: `${v.clash * 100}%` }} /><span>YOU</span><span>IMU</span></div>{me.thrall ? <p className="ir-hers">Their will against his.</p> : <button type="button" className="ir-tap" onPointerDown={(e) => { e.preventDefault(); tap(); hold(true); }} onPointerUp={() => { hold(false); }} onPointerLeave={() => { hold(false); }} onPointerCancel={() => { hold(false); }}>TAP!<small>tap fast, or hold</small></button>}</div>;
}
function SealMark() { const p = Array.from({ length: 5 }, (_, i) => { const a = (i * 4 * Math.PI) / 5; return `${50 + 37 * Math.sin(a)},${50 - 37 * Math.cos(a)}`; }).join(" "); return <svg className="ir-seal" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" /><circle cx="50" cy="50" r="37" /><polygon points={p} /><path d="M36 50Q50 38 64 50Q50 62 36 50Z" /><circle cx="50" cy="50" r="4" /></svg>; }
function Sheet({ children, close }: { children: ReactNode; close: () => void }) { useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [close]); return <div className="ir-sheet" role="dialog" aria-modal="true" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}><section>{children}<button type="button" className="ir-btn is-gold" autoFocus onClick={close}>GOT IT</button></section></div>; }
function End({ v, won = false, again, leave, saved = "", trouble = "", retry }: { v: View; won?: boolean; saved?: string; trouble?: string; retry?: () => void; again: () => void; leave: () => void }) {
  const L = [...v.fighters].sort((a, b) => b.dealt - a.dealt), left = Math.max(0, Math.round((v.hp / v.maxHp) * 100));
  return <section className={`ir-end ${won ? "is-won" : ""}`}><p className="ir-kick">{won ? "THE THRONE IS EMPTY AGAIN" : "ERASED FROM HISTORY"}</p><h1>{won ? "RAID CLEARED" : "DEFEAT"}</h1>
    {won ? <div className="ir-prize"><i className="is-imu" /><SealMark /><FruitIcon id="akuma" size={84} /><p><small>YOU WON ALL THREE</small><b>Celestial Imu</b><span>his finisher Domi Reversi, and the Akuma no Mi for your roulette wheel</span></p></div> : <p className="ir-why">{v.note} <b>He had {left}% left.</b></p>}
    {(saved || trouble) && <p className="ir-fine" role="status">{trouble || saved}{trouble && <> <button type="button" className="ir-btn" onClick={retry}>SAVE AGAIN</button></>}</p>}{won && <div className="ir-honor"><RaidBossMedallion size={76} /><p><small>ACHIEVEMENT UNLOCKED</small><b>{RAID_BOSS_ACHIEVEMENT.title}</b><span>It now shows next to your name</span></p></div>}
    <ol className="ir-stats">{L.map((f, i) => <li key={f.name} className={f.you ? "is-you" : ""}><i style={{ backgroundImage: `url(${f.face})` }} /><b>{f.you ? "You" : f.name}{i === 0 && L.length > 1 && <em>MVP</em>}</b><span>{f.dealt.toLocaleString("en-US")} damage</span>{f.best && <small style={{ color: R.TIER_COLOR[f.best] }}>{f.bestName}</small>}</li>)}</ol>
    <p className="ir-fine">{v.ended?.rounds} {v.ended?.rounds === 1 ? "round" : "rounds"} in {mmss(v.ended?.seconds ?? 0)}</p><div className="ir-two"><button type="button" className="ir-btn" onClick={leave}>LEAVE</button><button type="button" className="ir-btn is-gold" onClick={again}>{won ? "FIGHT AGAIN" : "TRY AGAIN"}</button></div></section>;
}
