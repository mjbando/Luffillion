"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, ChevronsDown, ChevronsUp, Heart, HelpCircle, LogOut, Shield, Sparkles, Swords, Volume2, VolumeX, Zap } from "lucide-react";
import { countIn } from "../count-in";
import ArenaHint, { useArenaHint, type ArenaHintState, type HintPurse } from "../ArenaHint";
import { LOKI_RAID, RAID_BOSS_ACHIEVEMENT, raidPhase } from "@/lib/raid-boss";
import { RaidBossMedallion } from "../RaidBossBadge";
import { RaidSound, type SoundInfo, type SoundSource } from "../raid/sound";
import { CUE } from "./engine";
import { Fight, type Options, type Report, type View } from "./fight";
import * as R from "./rules";
import type { Form, Move, Special } from "./rules";
import { Scene } from "./scene";

const ICON: Record<Move, ReactNode> = { jump: <ChevronsUp />, dodge: <ChevronsDown />, guard: <Shield />, parry: <Swords />, strike: <Sparkles /> };
/** Four runes, as strokes in a 24 by 24 box. */
const RUNE = ["M8 3v18M8 7l9 5M8 13l9 5", "M12 3v18M12 4l7 7M12 4l-7 7", "M6 4l12 16M18 4L6 20", "M7 3v18M17 3v18M7 8l10 8"], RUNE_TONE = ["#7fe0ff", "#ffc02e", "#ff7ad8", "#46f0a4"];
const LEVEL: Record<string, number> = { tick: 0.24, pick: 0.3, good: 0.42, bad: 0.38, perfect: 0.42, jump: 0.42, dodge: 0.45, low: 0.62, above: 0.45, all: 0.55, straight: 0.62, eye: 0.5, round: 0.36, warn: 0.6, join: 0.6, guard: 0.62, hurt: 0.8, feint: 0.7, swap: 0.5, mark: 0.32, ring: 0.45, crack: 0.6, cut1: 0.75, cut2: 0.8, tempest: 0.7 };
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export interface LokiServer { start: () => Promise<void>; finish: (won: boolean, report: Report) => Promise<void>; note: () => string }
export interface LokiRaidProps { username: string; captain: string; color?: string; sound: SoundSource; soundInfo: SoundInfo; onBusy?: (busy: boolean) => void; onLeave?: () => void; hint?: HintPurse; server?: LokiServer; /** Shows the switches that jump to any part of the fight. */ preview?: boolean; onFight?: (f: Fight) => void }

export default function LokiRaid({ username, captain, color = "#ffd84a", sound, soundInfo, onBusy, onLeave, hint, server, preview = false, onFight }: LokiRaidProps) {
  const root = useRef<HTMLDivElement>(null), wrap = useRef<HTMLDivElement>(null), bg = useRef<HTMLCanvasElement>(null), fg = useRef<HTMLCanvasElement>(null), deck = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null), fight = useRef<Fight | null>(null), audio = useRef<RaidSound | null>(null), going = useRef(false);
  const [view, setView] = useState<View | null>(null), [, bump] = useState(0), [muted, setMuted] = useState(false), [loading, setLoading] = useState(false), [help, setHelp] = useState(false), [quit, setQuit] = useState(false), [tight, setTight] = useState(false), [run, setRun] = useState(0), [trouble, setTrouble] = useState(""), [saved, setSaved] = useState(""), [form, setForm] = useState<Form>(0), [safe, setSafe] = useState(false);
  const hinted = useArenaHint(hint, run);
  const settle = useCallback(async (won: boolean) => { if (!server || !going.current) return; setTrouble(""); try { await server.finish(won, fight.current?.report ?? { log: [], finish: null, rounds: 0 }); going.current = false; if (won) setSaved("Saved to your account."); } catch (e) { setTrouble(e instanceof Error ? e.message : "Your win isn't saved yet."); } }, [server]);

  useEffect(() => {
    const s = new Scene(wrap.current!, bg.current!, fg.current!); scene.current = s; if (!s.stage) wrap.current!.classList.add("no-gl"); Object.assign(s.lk, { face: 0.6 });
    let raf = 0, last = performance.now(); const loop = (n: number) => { const dt = Math.max(0, (n - last) / 1000); last = n; fight.current?.tick(dt); s.frame(dt, n / 1000); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
    // The keyboard takes half a phone, so the arena is fitted to whatever is left.
    const fit = () => { const v = window.visualViewport, h = v?.height ?? window.innerHeight, el = root.current; if (!el) return; el.style.height = `${h}px`; el.style.top = `${v?.offsetTop ?? 0}px`; setTight(h < 520 && window.innerWidth < 900); s.size(); };
    fit(); window.visualViewport?.addEventListener("resize", fit); window.visualViewport?.addEventListener("scroll", fit); window.addEventListener("resize", fit);
    return () => { cancelAnimationFrame(raf); window.visualViewport?.removeEventListener("resize", fit); window.visualViewport?.removeEventListener("scroll", fit); window.removeEventListener("resize", fit); fight.current?.stop(); audio.current?.stop(); s.stop(); };
  }, []);
  const stage = view?.stage ?? "title", cine = !!view?.cine;
  useEffect(() => { const s = scene.current, d = deck.current; if (!s) return; const set = () => { const h = d ? d.offsetHeight : 0, want = view && (cine || stage === "lost") ? s.cineInset : d ? Math.max(0, h - 6) : stage === "title" ? Math.round((root.current?.clientHeight ?? 700) * (window.innerWidth < 900 ? 0.5 : 0.42)) : 40; if (Math.abs(want - s.inset) > 6) { s.inset = want; s.size(); } }; set(); if (!d) return; const o = new ResizeObserver(set); o.observe(d); return () => o.disconnect(); }, [stage, tight, cine, view]);
  useEffect(() => { if (stage !== "won" && stage !== "lost") return; const id = window.setTimeout(() => void settle(stage === "won"), 0); return () => window.clearTimeout(id); }, [stage, settle]);
  useEffect(() => { audio.current?.mute(muted); }, [muted]);
  useEffect(() => { document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, []);
  useEffect(() => { onBusy?.(loading); }, [loading, onBusy]);
  useEffect(() => { const wake = () => { if (document.visibilityState === "visible") void audio.current?.ctx?.resume(); }; document.addEventListener("visibilitychange", wake); return () => document.removeEventListener("visibilitychange", wake); }, []);

  const clear = useCallback(() => { fight.current?.stop(); fight.current = null; const s = scene.current!; s.reset(); s.you = null; Object.assign(s.lk, { face: 0.6 }); audio.current?.music("", 0.4); setView(null); }, []);
  const begin = useCallback(async (watch?: Options["watch"]) => {
    const s = scene.current!; setTrouble(""); setSaved(""); setLoading(true); audio.current ??= new RaidSound(sound, soundInfo, LEVEL); audio.current.mute(muted); const ready = audio.current.start().catch(() => undefined);
    if (server) { if (going.current) await settle(false); try { await server.start(); going.current = true; } catch (e) { setTrouble(e instanceof Error ? e.message : "The raid couldn't open. Try again."); setLoading(false); clear(); return; } } await ready;
    fight.current?.stop(); const f = new Fight(s, audio.current, { startForm: form, immortal: safe, captain: { id: captain, name: username, color }, watch, count: () => countIn("raid", undefined, () => !!audio.current?.muted, () => !!fight.current), done: clear }, () => bump((n) => n + 1)); fight.current = f; onFight?.(f); setView(f.v); setLoading(false); setRun((n) => n + 1); void f.run();
  }, [form, safe, captain, color, username, sound, soundInfo, muted, server, settle, clear, onFight]);
  const leave = () => { void settle(false); clear(); setQuit(false); };

  const v = view, phase = usePhase(), shut = !preview && phase !== "open", fighting = v && !cine && !["won", "lost", "intro"].includes(stage);
  return (
    <div ref={root} className={`ir lk ${tight ? "is-tight" : ""} ${cine ? "is-cine" : ""}`} data-stage={stage} data-form={v?.form ?? 0} data-hurt={v ? v.hearts === 1 : false}>
      <div ref={wrap} className="ir-world" aria-hidden="true"><canvas ref={bg} /><canvas ref={fg} /></div>
      <div className="ir-tools"><button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Turn sound on" : "Turn sound off"}>{muted ? <VolumeX /> : <Volume2 />}</button><button type="button" onClick={() => setHelp(true)} aria-label="How the raid works"><HelpCircle /></button>{(v || onLeave) && <button type="button" onClick={() => (v && stage !== "won" && stage !== "lost" ? setQuit(true) : v ? leave() : onLeave?.())} aria-label="Leave the raid"><LogOut /></button>}</div>

      {!v && <section className="ir-title">
        <p className="ir-kick">WEEKLY RAID</p><h1>LOKI</h1>{!preview && <Leaves phase={phase} />}<p className="ir-sub">The Accursed Prince <b>VERY HARD</b></p>
        <div className="ir-loot"><Prize size={78} /><Burst /><p><b>Defeat Loki and win all three</b><span>Celestial Loki, and his victory animations Ragnarök and Worldbreaker</span></p></div>
        <button type="button" className="ir-go" disabled={loading || shut} onClick={() => void begin()}>{phase === "over" && !preview ? "THE RAID HAS ENDED" : shut ? "HE IS STILL IN CHAINS" : loading ? "THE STORM GATHERS…" : "ENTER THE RAID"}</button>
        <p className="ir-fine">One captain against him.{server ? ` ${server.note()}` : ""}</p>{trouble && <p className="ir-trouble" role="alert">{trouble}</p>}
        {preview && <details className="ir-prev"><summary>Skip to a part of the fight</summary>
          <Row label="Start at" value={form} set={(n) => setForm(n as Form)} items={[[0, "Form 1"], [1, "2"], [2, "3"], [3, "Dragon"]]} /><Row label="Can't lose" value={safe ? 1 : 0} set={(n) => setSafe(n === 1)} items={[[0, "Off"], [1, "On"]]} />
          <div className="ir-row"><span>Try</span><div role="group" aria-label="Try one part">{([["storm", "Storm"], ["mirror", "Trick"], ["freeze", "Frozen"], ["clash", "Clash"]] as const).map(([w, n]) => <button key={w} type="button" disabled={loading} onClick={() => void begin(w)}>{n}</button>)}</div></div><div className="ir-row"><span>Watch</span><div role="group" aria-label="Watch an ending">{([["finish", "Final blow"], ["victory", "Victory"], ["defeat", "Defeat"]] as const).map(([w, n]) => <button key={w} type="button" disabled={loading} onClick={() => void begin(w)}>{n}</button>)}</div></div>
        </details>}
      </section>}

      {v && fighting && stage !== "lobby" && <Boss v={v} />}
      {v?.banner && <div className="ir-banner" key={v.banner.big + v.banner.small} style={{ "--tone": v.banner.tone } as CSSProperties} role="status"><strong>{v.banner.big}</strong>{v.banner.small && <span>{v.banner.small}</span>}</div>}
      {v && !v.banner && ["read", "storm"].includes(stage) && <Tell v={v} />}

      {v && fighting && <div ref={deck} className="ir-deck">
        {stage !== "lobby" && <Status v={v} name={username} color={color} />}
        <div className="ir-panel">
          {stage === "lobby" && <Lobby v={v} color={color} ready={() => fight.current?.ready()} />}
          {stage === "question" && <Ask key={`${run}-${v.question}`} v={v} answer={(t) => fight.current?.answer(t) ?? "off"} hint={v.finish ? null : hinted} find={() => fight.current?.hint() ?? null} />}
          {stage === "pick" && <Pick v={v} choose={(p) => fight.current?.choose(p)} />}
          {stage === "read" && <Moves v={v} move={(m) => fight.current?.move(m)} />}
          {stage === "mirror" && <Mirror v={v} point={(i) => fight.current?.point(i)} />}
          {stage === "storm" && <Lanes v={v} go={(i) => fight.current?.point(i)} shift={(n) => fight.current?.shift(n)} />}
          {stage === "freeze" && <Runes v={v} hit={(i) => fight.current?.crack(i)} />}
          {stage === "clash" && <Clash v={v} tap={() => fight.current?.tap()} />}
          {(stage === "resolve" || stage === "cinema") && <div className="ir-wait">{stage === "resolve" && v.question ? <p className="ir-q is-past">{v.question}</p> : <p className="ir-dots" aria-label="The fight goes on"><i /><i /><i /></p>}</div>}
        </div>
      </div>}

      {v && (stage === "won" || stage === "lost") && <End v={v} name={username} won={stage === "won"} again={() => void begin()} leave={leave} saved={saved} trouble={trouble} retry={() => void settle(true)} />}
      {help && <Sheet close={() => setHelp(false)}><h2>How to beat him</h2><ul className="ir-rules"><li><b>Answer fast.</b> The rarer your answer, the harder you hit. No answer costs you a heart.</li><li><b>Watch his storm.</b> Common answers feed it. When it is full, lightning falls and you have to run.</li><li><b>Read him.</b> Every tell has a colour and a place. It shows you the best move.</li></ul><p style={{ opacity: 0.6, fontSize: 14 }}>Music played with the FluidR3 GM instruments by Frank Wen, <a href="https://creativecommons.org/licenses/by/3.0/us/" target="_blank" rel="noreferrer">CC BY 3.0</a>.</p>
        <ul className="ir-cues">{R.MOVES.map((m) => <li key={m.id} style={{ "--c": CUE[m.id] } as CSSProperties}><i>{ICON[m.id]}</i><b>{m.name}</b><span>{m.rule}</span></li>)}</ul>
        <ul className="ir-rules"><li><b>Second best</b> keeps you standing, but feeds the storm.</li><li><b>He lies.</b> The longer it goes, the more he fakes. Look again when he laughs.</li><li><b>Every 5th round</b> is a special attack of your choice.</li><li><b>The last blow</b> has to be a rare answer or better, or he gets up again.</li></ul></Sheet>}
      {quit && <Sheet close={() => setQuit(false)}><h2>Leave the raid?</h2><p>This counts as your attempt.</p><div className="ir-two"><button type="button" className="ir-btn" onClick={() => setQuit(false)}>STAY</button><button type="button" className="ir-btn is-red" onClick={leave}>LEAVE</button></div></Sheet>}
    </div>
  );
}

function useNow() { const [now, setNow] = useState(() => Date.now()); useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(id); }, []); return now; }
const usePhase = () => raidPhase(LOKI_RAID, useNow());
function Leaves({ phase }: { phase: ReturnType<typeof raidPhase> }) { const now = useNow(), s = Math.max(0, Math.floor(((phase === "soon" ? LOKI_RAID.opens : LOKI_RAID.ends) - now) / 1000)), p = (n: number) => String(n).padStart(2, "0"); return <p className="ir-leaves" role="timer">{phase === "soon" && !Number.isFinite(LOKI_RAID.opens) ? <b>Still in chains</b> : phase === "over" ? <b>He is gone</b> : <>{phase === "soon" ? "Breaks free in" : "Leaves in"} <b>{Math.floor(s / 86400)}d {p(Math.floor(s / 3600) % 24)}h {p(Math.floor(s / 60) % 60)}m {p(s % 60)}s</b><span>{phase === "soon" ? LOKI_RAID.opensText : LOKI_RAID.endsText}</span></>}</p>; }
/** The very sprite you win, not the armour he fights in. */
function Prize({ size }: { size: number }) { return <i className="vc-sprite is-sky" data-portrait="celestial-loki" style={{ width: Math.round((size * 104) / 92), height: size, background: "var(--a-c-loki) 0 0 / 3200% 100% no-repeat", flex: "none" }} />; }
/** The mark of Ragnarök: a burning tree split by lightning. */
function Burst() { return <svg className="lk-burst" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" /><path d="M32 54V30M32 40L20 28M32 36l13-11M32 30l-7-13M32 30l8-14" /><path className="is-bolt" d="M39 6L25 31h9l-8 27 17-32h-9z" /></svg>; }
function Lobby({ v, color, ready }: { v: View; color: string; ready: () => void }) { return <div className="ir-lobby"><ul className="ir-slots is-solo"><li data-ready={v.ready} style={{ "--c": color } as CSSProperties}><i style={{ backgroundImage: v.face ? `url(${v.face})` : undefined }} /><b>YOU</b><span>{v.ready ? "READY" : "Not ready"}</span></li></ul><div className="ir-readyrow"><p>His chains won&apos;t hold for long.</p><button type="button" className="ir-btn is-gold" autoFocus disabled={v.ready || !v.face} onClick={ready}>READY UP</button></div></div>; }
function Row({ label, value, set, items }: { label: string; value: number; set: (n: number) => void; items: readonly (readonly [number, string])[] }) { return <div className="ir-row"><span>{label}</span><div role="group" aria-label={label}>{items.map(([n, t]) => <button key={n} type="button" aria-pressed={value === n} onClick={() => set(n)}>{t}</button>)}</div></div>; }
function Boss({ v }: { v: View }) {
  const p = v.hp / v.maxHp; return <header className="ir-boss"><div><b>{R.FORMS[v.form].name}</b></div>
    <div className="ir-hp" role="progressbar" aria-label="Loki's health" aria-valuemin={0} aria-valuemax={v.maxHp} aria-valuenow={v.hp}><i className="is-late" style={{ width: `${p * 100}%` }} /><i style={{ width: `${p * 100}%` }} />{R.FORM_AT.slice(1).map((x) => <u key={x} style={{ left: `${x * 100}%` }} data-past={p <= x + 0.001} />)}<em>{v.hp.toLocaleString("en-US")}</em></div>
    <div className="lk-under"><div className="lk-storm" data-full={v.storm >= R.STORM_FULL} role="meter" aria-label="His storm" aria-valuemin={0} aria-valuemax={R.STORM_FULL} aria-valuenow={v.storm}><span>STORM</span>{Array.from({ length: R.STORM_FULL }, (_, i) => <Zap key={i} data-on={i < v.storm} />)}</div><span>ROUND {Math.max(1, v.round)}<small> / {R.ROUND_LIMIT}</small></span></div></header>;
}
function Status({ v, name, color }: { v: View; name: string; color: string }) { return <div className="lk-you" style={{ "--c": color } as CSSProperties}><i style={{ backgroundImage: v.face ? `url(${v.face})` : undefined }} /><b>{name}</b><span className="ir-hearts" aria-label={`${v.hearts} hearts`}>{Array.from({ length: R.HEARTS }, (_, i) => <Heart key={i} data-on={i < v.hearts} />)}</span><em>{v.ward && <span className="is-ward"><Shield />WARD</span>}{v.shatter > 0 && <span className="is-shatter">+40% x{v.shatter}</span>}{v.streak > 1 && <span className="is-streak">{v.streak} IN A ROW</span>}</em></div>; }
function Timer({ v }: { v: View }) { const p = v.left / v.total; return <div className={`ir-time ${p < 0.3 ? "is-low" : ""}`} aria-hidden="true"><i style={{ width: `${p * 100}%` }} /></div>; }
function Ask({ v, answer, hint, find }: { v: View; answer: (t: string) => "good" | "bad" | "old" | "off"; hint: ArenaHintState | null; find: () => string | null }) {
  const [text, setText] = useState(""), [bad, setBad] = useState<{ n: number; why: string }>({ n: 0, why: "" }), box = useRef<HTMLInputElement>(null); useEffect(() => { box.current?.focus({ preventScroll: true }); }, [bad.n]);
  const locked = v.answer, send = (e: FormEvent) => { e.preventDefault(); const t = text.trim(); if (!t && !v.near) return; const r = answer(t); if (r === "bad" || r === "old") setBad((b) => ({ n: b.n + 1, why: r })); if (r !== "off") setText(""); };
  return <form className={`ir-ask ${v.finish ? "is-finish" : ""}`} onKeyDown={(e) => { if (e.key === "Enter" && e.repeat) e.preventDefault(); }} onSubmit={send}><Timer v={v} />
    {v.finish && <p className="lk-finish">RARE or better ends him</p>}<p className="ir-q">{v.question}</p>
    {v.tempest && <p className="lk-chain" aria-label={`${v.chain.length} of ${R.TEMPEST_MAX} answers`}>{Array.from({ length: R.TEMPEST_MAX }, (_, i) => { const e = v.chain[i]; return <span key={i} data-on={!!e} style={e ? { "--c": R.TIER_COLOR[e.tier as R.Tier] } as CSSProperties : undefined}>{e ? e.name : "?"}</span>; })}</p>}
    {locked ? <p className="ir-lock" style={{ "--c": R.TIER_COLOR[locked.tier as R.Tier] } as CSSProperties}><b>{locked.name}</b><span>{R.TIER_NAME[locked.tier as R.Tier]}</span></p>
      : <div key={bad.n} className={bad.n ? "is-bad" : ""}><input ref={box} autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={v.near ? `${v.near}? Press Enter` : bad.why === "old" ? "You already used that" : bad.n ? "Not on the list. Try another" : v.tempest ? "Keep them coming!" : "Type your answer"} aria-label="Your answer" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send" maxLength={60} /><button type="submit" className="ir-btn is-gold" onPointerDown={(e) => e.preventDefault()}><Swords size={20} /><span>HIT</span></button></div>}
    {!locked && <ArenaHint hint={hint} question={v.question} find={find} use={answer} />}
  </form>;
}
function Pick({ v, choose }: { v: View; choose: (p: Special) => void }) { return <div className="ir-pick"><Timer v={v} /><div>{v.picks.map((p) => <button key={p} type="button" className={`ir-sp is-${p}`} aria-pressed={v.pick === p} onClick={() => choose(p)}><b>{R.SPECIALS[p].name}</b><span>{R.SPECIALS[p].what}</span></button>)}</div><p className="ir-fine">Your next answer powers it.</p></div>; }
function Tell({ v }: { v: View }) { return <div className={`ir-tell ${v.feint ? "is-feint" : ""}`} aria-live="assertive">{v.stage === "storm" ? <b>MOVE!</b> : v.blow ? <b className="is-blow">{v.blow}</b> : v.feint ? <b>HE LIED! LOOK AGAIN</b> : v.cue ? <b>{v.cue}</b> : null}{v.combos > 1 && v.combo > 0 && <span>{Array.from({ length: v.combos }, (_, i) => <u key={i} data-on={i < v.combo} />)}</span>}</div>; }
/** Runs `f` with the number of the key pressed: 1 to `n`, or the matching arrow. */
function useKeys(f: (i: number) => void, n: number, arrows: readonly string[] = []) { const now = useRef(f); useEffect(() => { now.current = f; }); const list = arrows.join(); useEffect(() => { const k = (e: KeyboardEvent) => { if (e.repeat) return; const a = list.split(",").indexOf(e.key), i = Number(e.key) - 1, j = a >= 0 ? a : i >= 0 && i < n ? i : -1; if (j < 0) return; e.preventDefault(); now.current(j); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [n, list]); }
/** A button that answers the moment a finger lands, and to the keyboard. */
function Fast({ act, children, ...rest }: { act: () => void; children: ReactNode } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "onPointerDown">) { return <button type="button" {...rest} onPointerDown={(e) => { e.preventDefault(); act(); }} onClick={(e) => { if (!e.detail) act(); }}>{children}</button>; }
function Moves({ v, move }: { v: View; move: (m: Move) => void }) { useKeys((i) => move(R.MOVES[i].id), 5, ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "]); return <div className="ir-moves lk-moves"><Timer v={v} /><div>{R.MOVES.map((m) => <Fast key={m.id} act={() => move(m.id)} aria-pressed={v.move === m.id} data-hint={v.cueMove === m.id} style={{ "--c": CUE[m.id] } as CSSProperties} disabled={!v.combo}><i>{ICON[m.id]}</i><b>{m.name}</b><span>{m.rule}</span></Fast>)}</div></div>; }
function Mirror({ v, point }: { v: View; point: (i: number) => void }) { useKeys(point, 3, ["ArrowLeft", "ArrowUp", "ArrowRight"]); return <div className="ir-moves lk-three">{!v.watching && <Timer v={v} />}<p className="lk-say">{v.watching ? "Follow the real one…" : "Which one is he? Strike!"}</p><div>{["LEFT", "MIDDLE", "RIGHT"].map((n, i) => <Fast key={n} act={() => point(i)} disabled={v.watching || v.mark !== null} aria-pressed={v.mark === i} style={{ "--c": "#5fe0a0" } as CSSProperties}><i><Swords /></i><b>{n}</b></Fast>)}</div></div>; }
function Lanes({ v, go, shift }: { v: View; go: (i: number) => void; shift: (n: number) => void }) { useKeys((i) => (i < 3 ? go(i) : shift(i === 3 ? -1 : 1)), 3, ["1", "2", "3", "ArrowLeft", "ArrowRight"]); return <div className="ir-moves lk-three"><p className="lk-say">Stay out of the red lanes</p><div>{[<ChevronLeft key="l" />, <ChevronsUp key="m" />, <ChevronRight key="r" />].map((icon, i) => <Fast key={i} act={() => go(i)} aria-label={["Left lane", "Middle lane", "Right lane"][i]} aria-pressed={v.lane === i} style={{ "--c": "#8f9cff" } as CSSProperties}><i>{icon}</i><b>{["LEFT", "MIDDLE", "RIGHT"][i]}</b></Fast>)}</div></div>; }
const Glyph = ({ i }: { i: number }) => <svg viewBox="0 0 24 24" aria-hidden="true" style={{ color: RUNE_TONE[i] }}><path d={RUNE[i]} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="square" /></svg>;
function Runes({ v, hit }: { v: View; hit: (i: number) => void }) { useKeys(hit, 4, ["ArrowLeft", "ArrowUp", "ArrowDown", "ArrowRight"]); return <div className="lk-runes"><Timer v={v} /><ol key={v.slip} data-slip={v.slip > 0} aria-label={`${v.broken} of ${v.runes.length} runes broken`}>{v.runes.map((r, i) => <li key={i} data-done={i < v.broken} data-now={i === v.broken}><Glyph i={r} /></li>)}</ol><div>{RUNE.map((_, i) => <Fast key={i} act={() => hit(i)} aria-label={`Rune ${i + 1}`} style={{ "--c": RUNE_TONE[i] } as CSSProperties}><Glyph i={i} /></Fast>)}</div></div>; }
function Clash({ v, tap }: { v: View; tap: () => void }) { useKeys(tap, 0, [" ", "Enter"]); return <div className="ir-clash"><p className="lk-beats" aria-label="Your hits">{v.beats.map((b, i) => <i key={i} data-g={b || "wait"} />)}</p><Fast act={tap} className="ir-tap">STRIKE<small>as the ring meets the circle</small></Fast></div>; }
function Sheet({ children, close }: { children: ReactNode; close: () => void }) { useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [close]); return <div className="ir-sheet" role="dialog" aria-modal="true" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}><section>{children}<button type="button" className="ir-btn is-gold" autoFocus onClick={close}>GOT IT</button></section></div>; }
function End({ v, name, won, again, leave, saved, trouble, retry }: { v: View; name: string; won: boolean; saved: string; trouble: string; retry: () => void; again: () => void; leave: () => void }) {
  const left = Math.max(1, Math.round((v.hp / v.maxHp) * 100));
  return <section className={`ir-end ${won ? "is-won" : ""}`}><p className="ir-kick">{won ? "THE WORLD TREE WAKES" : "FROZEN IN NIFLHEIM"}</p><h1>{won ? "RAID CLEARED" : "DEFEAT"}</h1>
    {won ? <div className="ir-prize"><Prize size={118} /><Burst /><p><small>YOU WON ALL THREE</small><b>Celestial Loki</b><span>and his victory animations, Ragnarök and Worldbreaker</span></p></div> : <p className="ir-why">{v.note} <b>He had {left}% left.</b></p>}
    {(saved || trouble) && <p className="ir-fine" role="status">{trouble || saved}{trouble && won && <> <button type="button" className="ir-btn" onClick={retry}>SAVE AGAIN</button></>}</p>}{won && <div className="ir-honor"><RaidBossMedallion size={76} /><p><small>ACHIEVEMENT</small><b>{RAID_BOSS_ACHIEVEMENT.title}</b><span>It shows next to your name</span></p></div>}
    <ol className="ir-stats"><li className="is-you"><i style={{ backgroundImage: `url(${v.face})` }} /><b>{name}</b><span>{v.dealt.toLocaleString("en-US")} damage</span>{v.best && <small style={{ color: R.TIER_COLOR[v.best] }}>Best answer: {v.bestName}</small>}</li></ol>
    <p className="ir-fine">{v.ended?.rounds} {v.ended?.rounds === 1 ? "round" : "rounds"} in {mmss(v.ended?.seconds ?? 0)}</p><div className="ir-two"><button type="button" className="ir-btn" onClick={leave}>LEAVE</button><button type="button" className="ir-btn is-gold" onClick={again}>{won ? "FIGHT AGAIN" : "TRY AGAIN"}</button></div></section>;
}
