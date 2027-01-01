"use client";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import BerryMark from "../../BerryMark";
import CharacterPortrait from "../../CharacterPortrait";
import PixelChest from "../../PixelChest";
import { ColosseumChampionMedallion } from "../ColosseumChampionBadge";
import { StageFit } from "../finish/Finale";
import { COLOSSEUM_ACTS, COLOSSEUM_CEREMONY_MS, COLOSSEUM_WHEN, colosseumRewardForPlace, CORRIDA_FINISHER, CORRIDA_SKIN, type ColosseumEntry, type ColosseumView } from "@/lib/colosseum";
import { actTrack, awake, onBeat, setMute, sleep, sound, theme, wake } from "./audio";
import CorridaStage from "./CorridaStage";
import type { Arena } from "./scene";
import { Ceremony, Entrance } from "./Shows";
import { clock, KEY, save, saved, useAct, useNow } from "./useCorrida";
import "./corrida.css";

const who = (e?: Pick<ColosseumEntry, "characterId"> | null) => e?.characterId ?? "luffy";
const wins = (n: number) => `${n} ${n === 1 ? "win" : "wins"}`;
const TIERS = [{ to: 3, name: "CHAMPION", tone: "gold" }, { to: 10, name: "LEGENDARY CHEST", tone: "fire" }, { to: 25, name: "EPIC CHEST", tone: "violet" }] as const;
const tierOf = (place: number) => TIERS.find((t) => place <= t.to) ?? null;
const ORDINAL = ["", "1ST", "2ND", "3RD"];

export function Countdown({ to, offset = 0, label }: { to: string | number; offset?: number; label: string }) {
  const c = clock((typeof to === "number" ? to : Date.parse(to)) - useNow(offset));
  const parts = [...(c.d ? [[String(c.d), c.d === 1 ? "DAY" : "DAYS"]] : []), [c.h, "HRS"], [c.m, "MIN"], [c.s, "SEC"]];
  return <div className="cd-clock" role="timer" aria-label={`${label} ${parts.map(([n, u]) => `${Number(n)} ${u.toLowerCase()}`).join(" ")}`}><small>{label}</small><div>{parts.map(([n, u]) => <span key={u}><b>{n}</b><i>{u}</i></span>)}</div></div>;
}

/** What it takes to climb from here, worked out from the standings. */
function chase(event: ColosseumView): { place: number | null; wins: number; goal: string; need: number; k: number } {
  const you = event.yourResult ?? event.entries.find((e) => e.isYou) ?? null, at = (p: number) => event.entries.find((e) => e.place === p)?.wins ?? 0, n = you?.wins ?? 0, p = you?.place ?? null;
  const next = !p || p > 25 ? 25 : p > 10 ? 10 : p > 3 ? 3 : 1; if (p === 1) { const lead = n - at(2); return { place: 1, wins: n, goal: event.entries.length > 1 ? `${lead ? `${wins(lead)} clear of` : "Level with"} 2nd` : "Nobody has caught you yet", need: 0, k: 1 }; }
  const target = Math.max(1, at(next) + 1), need = Math.max(1, target - n), goal = next === 25 ? "for the top 25 and an epic chest" : next === 10 ? "for the top 10 and a legendary chest" : next === 3 ? "for the top 3 and Gladiator Lucy" : "for the crown"; return { place: p, wins: n, goal, need, k: Math.min(1, n / target) };
}
function Standing({ event }: { event: ColosseumView }) {
  const c = chase(event), t = c.place ? tierOf(c.place) : null, r = event.rivals;
  if (!event.signedIn && !event.yourResult) return <div className="cd-you is-out"><small>YOUR STANDING</small><p>Sign in and win a Ranked match to put your name on the board.</p></div>;
  const near = (e: ColosseumEntry | null | undefined, say: string) => e && <p className="cd-near"><CharacterPortrait characterId={who(e)} size={30} /><span><b>{e.username}</b><small>#{e.place} · {say}</small></span></p>;
  return <div className={`cd-you ${t ? `is-${t.tone}` : ""}`} aria-label="Your standing">
    <small>YOUR STANDING</small>
    <div className="cd-you-top"><strong>{c.place ? `#${c.place}` : "–"}</strong><span><b>{c.wins}</b>{c.wins === 1 ? "WIN" : "WINS"}</span></div>
    <div className="cd-meter" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} className={i < Math.round(c.k * 14) ? "on" : ""} />)}</div>
    <p className="cd-goal">{c.need ? <><b>{c.need} more {c.need === 1 ? "win" : "wins"}</b> {c.goal}</> : c.goal}</p>
    <p className="cd-double"><b>+3</b> Davy Back Fight <b>+2</b> Roulette</p>
    {near(r?.ahead, r?.ahead ? (r.ahead.wins > c.wins ? `${wins(r.ahead.wins - c.wins)} ahead` : "level, got there first") : "")}
    {near(r?.behind, r?.behind ? (r.behind.wins < c.wins ? `${wins(c.wins - r.behind.wins)} behind you` : "level with you") : "")}
  </div>;
}

/** The four acts of the day, and how far it has come. */
function Acts({ act, k, nextAt, offset }: { act: number; k: number; nextAt: number; offset: number }) {
  const left = clock(nextAt - useNow(offset, 1000)), next = COLOSSEUM_ACTS[act + 1];
  return <ol className="cd-acts" aria-label="The day's acts">{COLOSSEUM_ACTS.map((a, i) => <li key={a.id} className={i < act ? "is-past" : i === act ? "is-now" : ""} style={{ "--k": i < act ? 1 : i === act ? k : 0, "--w": (COLOSSEUM_ACTS[i + 1]?.at ?? 24) - a.at } as CSSProperties} aria-current={i === act ? "step" : undefined}><i /><b>{a.name}</b><small>{i === act ? (next ? `${next.name.toLowerCase()} in ${left.h}:${left.m}:${left.s}` : `ends in ${left.m}:${left.s}`) : i < act ? "over" : `hour ${a.at}`}</small></li>)}</ol>;
}

/** The arena itself: it takes the lobby's hero over for a day. The matchmaking buttons are handed in. */
export function CorridaHero({ event, offset, captain, characterId, searching, muted, music, id, children }: { /** Which tournament this is, for what the browser remembers. */ id?: string; event: ColosseumView; offset: number; captain: string | null; characterId: string; searching: boolean; muted: boolean; music: boolean; children: ReactNode }) {
  const startsAt = event.startsAt ?? new Date(Date.parse(event.endsAt ?? "") - 86_400_000).toISOString(), { act, k, nextAtMs } = useAct(startsAt, offset), edition = id ?? startsAt;
  const [wide, setWide] = useState(true), scene = useRef<Arena | null>(null), [door, setDoor] = useState(false), [climb, setClimb] = useState<{ from: number | null; to: number; wins: number; more: number } | null>(null);
  useEffect(() => { const q = window.matchMedia("(min-width: 1000px)"), f = () => setWide(q.matches); f(); q.addEventListener("change", f); return () => q.removeEventListener("change", f); }, []);
  // The door only opens for you once a tournament; after that it is a button away.
  useEffect(() => { const id = requestAnimationFrame(() => { if (saved(KEY.door) !== edition) setDoor(true); }); return () => cancelAnimationFrame(id); }, [edition]);
  useEffect(() => { setMute(muted); }, [muted]);
  useEffect(() => { theme(music ? actTrack(act) : "", 2.4); }, [act, music]);
  useEffect(() => { const go = () => { void wake(actTrack(act)); }; window.addEventListener("pointerdown", go, { once: true }); return () => window.removeEventListener("pointerdown", go); }, [act]);
  useEffect(() => () => { onBeat(() => undefined); sleep(); }, []);
  // Back from a win: the board moves in front of the whole crowd.
  const me = event.yourResult ?? null, key = me ? `${edition}|${me.username}` : "";
  useEffect(() => {
    if (!me || door) return; let was: { key: string; place: number; wins: number } | null = null; try { was = JSON.parse(saved(KEY.last) ?? "null"); } catch { /* an old note */ } const same = was?.key === key; save(KEY.last, JSON.stringify({ key, place: me.place, wins: me.wins }));
    if (!same || me.wins <= was!.wins) return; const id = window.setTimeout(() => { setClimb({ from: was!.place, to: me.place, wins: me.wins, more: me.wins - was!.wins }); scene.current?.won(); sound("win"); window.setTimeout(() => sound("climb"), 900); }, 500), off = window.setTimeout(() => setClimb(null), 6500); return () => { window.clearTimeout(id); window.clearTimeout(off); };
  }, [me?.wins, me?.place, key, door]); // eslint-disable-line react-hooks/exhaustive-deps
  const leaders = useMemo(() => event.entries.slice(0, 2).map((e) => ({ id: who(e), name: e.username, wins: e.wins })), [event.entries]);
  return <section className={`cd-hero is-act${act}`} aria-label="The Grand Corrida">
    {!door && <CorridaStage act={act} captain={characterId} name={captain ?? ""} leaders={leaders} searching={searching} inset={wide ? 66 : 0} side={wide ? 340 : 0} onReady={(a) => { scene.current = a; a.onBang = () => { if (awake()) sound("bang", 0, 0.5 + Math.random() * 0.4, 0.85 + Math.random() * 0.3); }; }} />}
    <div className="cd-shade" aria-hidden="true" />
    <header className="cd-title"><p>COLOSSEUM TOURNAMENT II</p><h1>THE GRAND<span>CORRIDA</span></h1><em key={act}><b>{COLOSSEUM_ACTS[act].name}</b> {COLOSSEUM_ACTS[act].line}</em></header>
    <aside className="cd-side"><Standing event={event} /><button type="button" className="cd-replay" onClick={() => { void wake(actTrack(act)); setDoor(true); }}>▶ Replay the entrance</button></aside>
    <div className="cd-deck"><div className="cd-deck-in">{event.endsAt && <Countdown to={event.endsAt} offset={offset} label="THE LAST BELL RINGS IN" />}<div className="cd-fight">{children}</div></div><Acts act={act} k={k} nextAt={nextAtMs} offset={offset} /></div>
    {climb && <div className="cd-climb" role="status"><small>+{climb.more} COLOSSEUM {climb.more === 1 ? "WIN" : "WINS"}</small><div>{climb.from && climb.from !== climb.to ? <><s>#{climb.from}</s><i>▸</i></> : null}<b>#{climb.to}</b></div><p>{climb.from && climb.from > climb.to ? `You passed ${climb.from - climb.to} ${climb.from - climb.to === 1 ? "gladiator" : "gladiators"}.` : `${wins(climb.wins)} and counting.`}</p></div>}
    {door && <Entrance act={act} captain={characterId} name={captain ?? "GLADIATOR"} music={music} done={() => { save(KEY.door, edition); setDoor(false); }} />}
  </section>;
}

function Podium({ entries }: { entries: readonly ColosseumEntry[] }) {
  return <div className="cd-podium">{[2, 1, 3].map((p) => { const e = entries.find((q) => q.place === p); return <figure key={p} className={`is-${p} ${e?.isYou ? "is-you" : ""} ${e ? "" : "is-open"}`}>
    <div className="cd-pod-who">{p === 1 && <span className="cd-rays" aria-hidden="true" />}{e ? <CharacterPortrait characterId={who(e)} size={p === 1 ? 128 : 100} /> : <span className="cd-ghost" aria-hidden="true">?</span>}</div>
    <figcaption><i>{ORDINAL[p]}</i><strong title={e?.username}>{e?.username ?? "Open spot"}</strong><b>{e ? e.wins : "–"}<small>{e?.wins === 1 ? "WIN" : "WINS"}</small></b>{e?.isYou && <em>YOU</em>}</figcaption></figure>; })}</div>;
}
function Ladder({ entries }: { entries: readonly ColosseumEntry[] }) {
  const [all, setAll] = useState(false), mine = entries.find((e) => e.isYou)?.place ?? 0, top = entries[0]?.wins ?? 1, rest = entries.filter((e) => e.place > 3); if (!rest.length) return <p className="cd-empty">Places 4 to 25 are open. One win puts a name here.</p>;
  return <><ol className={`cd-ladder ${all ? "is-all" : ""}`} start={4}>{rest.map((e) => <li key={e.place} className={`is-${tierOf(e.place)?.tone} ${e.isYou ? "is-you" : ""} ${e.place > 10 && Math.abs(e.place - mine) > 1 ? "is-far" : ""}`} data-last={e.place === 10 ? "LEGENDARY CHEST LINE" : undefined}><i>{e.place}</i><CharacterPortrait characterId={who(e)} size={34} /><span><b>{e.username}{e.isYou && <em>YOU</em>}</b><u style={{ width: `${Math.max(4, (e.wins / top) * 100)}%` }} /></span><strong>{e.wins}</strong></li>)}</ol>{rest.length > 7 && <button type="button" className="cd-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${entries.length}`}</button>}</>;
}
const ago = (iso: string, now: number) => { const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000)); return s < 60 ? "just now" : s < 3600 ? `${Math.floor(s / 60)}m ago` : `${Math.floor(s / 3600)}h ago`; };
function Crier({ event, offset }: { event: ColosseumView; offset: number }) {
  const now = useNow(offset, 15_000), L = event.feed ?? []; return <section className="cd-crier" aria-label="Latest wins"><h3>THE CRIER <i /></h3>{(event.battles ?? 0) > 0 && <p className="cd-count"><b>{event.battles!.toLocaleString("en-US")}</b> matches won by <b>{event.gladiators!.toLocaleString("en-US")}</b> {event.gladiators === 1 ? "gladiator" : "gladiators"}</p>}
    {L.length ? <ul>{L.slice(0, 9).map((f) => <li key={f.id}><CharacterPortrait characterId={who(f)} size={32} /><span><b>{f.username}</b> {f.nth === f.worth ? (f.worth > 1 ? `started with a +${f.worth} win` : "took their first win") : Math.floor(f.nth / 10) > Math.floor((f.nth - f.worth) / 10) ? `reached ${f.nth} wins!` : f.worth > 1 ? `won +${f.worth}: ${f.nth} wins now` : `has ${f.nth} wins now`}<small>{ago(f.at, now)}</small></span></li>)}</ul> : <p className="cd-empty">The crier is waiting for the first win.</p>}</section>;
}
/** What the winners take home, with the finisher ready to be tried. */
export function Vault() {
  const [run, setRun] = useState(0); useEffect(() => { if (!run) return; const id = window.setTimeout(() => setRun(0), 5400); return () => window.clearTimeout(id); }, [run]);
  return <section className="cd-vault" aria-label="Prizes"><header><h2>THE PRIZES</h2><p>Each of the top 3 takes all four. Lucy and Thor Elephant are never sold and never in a chest.</p></header>
    <div className="cd-vault-top">
      <article className="cd-prize is-skin"><span className="cd-rays" aria-hidden="true" /><CharacterPortrait characterId={CORRIDA_SKIN} size={172} /><div><small>MYTHIC CAPTAIN</small><h4>Gladiator Lucy</h4><p>Horned helmet, crimson cape, and a very convincing beard.</p></div></article>
      <article className="cd-prize is-fx"><div className="cd-screen">{run ? <StageFit key={run} left={CORRIDA_SKIN} right="colosseum-spartan" loser="right" fx={CORRIDA_FINISHER} /> : <button type="button" onClick={() => setRun(Date.now())} aria-label="Watch Thor Elephant"><CharacterPortrait characterId={CORRIDA_SKIN} size={104} bossFinisher={CORRIDA_FINISHER} /><b>▶ WATCH IT LAND</b></button>}</div><div><small>MYTHIC FINISHER</small><h4>Thor Elephant</h4><p>Lucy leaps and brings down one giant fist. Plays when he wins a match.</p></div></article>
      <article className="cd-prize is-small"><ColosseumChampionMedallion size={62} /><div><small>BADGE</small><h4>Colosseum Champion</h4><p>Next to your name, everywhere.</p></div></article>
      <article className="cd-prize is-small"><BerryMark size={54} /><div><small>TREASURE</small><h4>1,000 berries</h4><p>For each of the three.</p></div></article>
    </div>
    <div className="cd-vault-low"><article className="is-fire"><PixelChest chest="legendary" size={64} /><div><small>PLACES 4 TO 10</small><h4>Legendary chest</h4><p>+ 500 berries</p></div></article><article className="is-violet"><PixelChest chest="epic" size={64} /><div><small>PLACES 11 TO 25</small><h4>Epic chest</h4><p>+ 500 berries</p></div></article></div></section>;
}
function Hall({ champions }: { champions?: readonly ColosseumEntry[] }) { return champions?.length ? <section className="cd-hall" aria-label="Last tournament's champions"><h3>THE NAMES TO BEAT</h3><p>December&apos;s champions stand in stone by the gate.</p><div>{champions.map((e) => <figure key={e.place}><CharacterPortrait characterId={who(e)} size={76} /><figcaption><i>{ORDINAL[e.place]}</i><b>{e.username}</b><small>{wins(e.wins)}</small></figcaption></figure>)}</div></section> : null; }

/** Under the arena while the tournament is on. */
export function CorridaBoard({ event, offset }: { event: ColosseumView; offset: number }) {
  return <div className="cd-page"><div className="cd-cols"><section className="cd-board" aria-label="Standings"><header><h2>THE STANDINGS</h2><span><i /> LIVE</span></header><Podium entries={event.entries} /><Ladder entries={event.entries} /><p className="cd-rules">Davy Back Fight counts as 3 wins and Devil Fruit Roulette as 2. Classic and Execution Grounds count as 1. Bots count too. Friendly battles don&apos;t. If two captains are level, whoever got there first is ahead.</p></section><div className="cd-rail"><Crier event={event} offset={offset} /><Hall champions={event.champions} /></div></div><Vault /><p className="cd-credit">Music made with FluidR3 GM instruments by Frank Wen, CC BY 3.0.</p></div>;
}
/** Before the doors open. */
export function CorridaTeaser({ event, offset }: { event: ColosseumView; offset: number }) {
  const [open, setOpen] = useState(false); return <section className="cd-teaser" aria-label="Upcoming Colosseum tournament"><div className="cd-teaser-pic"><CorridaStage act={0} plain /><div className="cd-shade" /><div className="cd-teaser-in"><p>COLOSSEUM TOURNAMENT II · {COLOSSEUM_WHEN}</p><h2>THE GRAND <span>CORRIDA</span></h2><Countdown to={event.startsAt!} offset={offset} label="THE GATE OPENS IN" /><button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide the prizes" : "See the prizes"}</button></div></div>{open && <Vault />}</section>;
}
/** After the last bell: the ceremony once, then the champions for a few days. */
export function CorridaOver({ event, offset, muted }: { event: ColosseumView; offset: number; muted: boolean }) {
  const [show, setShow] = useState(false), now = useNow(offset, 60_000), end = event.endsAt ?? "", fresh = !!end && now - Date.parse(end) < COLOSSEUM_CEREMONY_MS && event.entries.length > 0;
  useEffect(() => { setMute(muted); }, [muted]); useEffect(() => () => sleep(), []);
  useEffect(() => { if (!fresh || saved(KEY.end) === end) return; const id = requestAnimationFrame(() => setShow(true)); return () => cancelAnimationFrame(id); }, [fresh, end]);
  if (!fresh) return null; const mine = event.yourResult;
  return <section className="cd-over" aria-label="Colosseum champions"><header><h2>CHAMPIONS OF THE GRAND CORRIDA</h2><button type="button" onClick={() => setShow(true)}>▶ Watch the ceremony</button></header><Podium entries={event.entries} />{mine && <p className="cd-mine">You finished <b>#{mine.place}</b> with {wins(mine.wins)}.{(mine.reward ?? colosseumRewardForPlace(mine.place)) ? " Your prizes are in your account." : ""}</p>}
    {show && <Ceremony event={event} done={() => { save(KEY.end, end); setShow(false); sleep(); }} />}</section>;
}
/** Everything the tournament puts under the lobby's hero. */
export default function Corrida({ event, active, offset, muted }: { event: ColosseumView; active: boolean; offset: number; muted: boolean }) {
  if (event.status === "active" && active) return <CorridaBoard event={event} offset={offset} />; if (event.status === "waiting" && event.startsAt) return <CorridaTeaser event={event} offset={offset} />; if (event.status === "finished") return <CorridaOver event={event} offset={offset} muted={muted} />; return null;
}
