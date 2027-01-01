"use client";
import LiveStrip from "../../watch/LiveStrip";
import type { WatchCard } from "@/lib/watch";
import ReminderButton from "../../remind/ReminderButton";
import ShareButton from "../../share/ShareButton";
import { placeCard } from "../../share/make";
import Link from "next/link";
import Halls from "../../hall/Hall";
import type { HallRoom } from "@/lib/hall";
import { When } from "../../LocalTime";
import FruitIcon from "../roulette/FruitIcon";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import BerryMark from "../../BerryMark";
import CharacterPortrait from "../../CharacterPortrait";
import PixelChest from "../../PixelChest";
import { CorridaMedallion } from "../CorridaBadge";
import { ADVANCE, BLOCKS, COLOSSEUM_ACTS, COLOSSEUM_CEREMONY_MS, COLOSSEUM_DURATION_MS, COLOSSEUM_HOURS, colosseumRewardForPlace, CORRIDA_CAPTAIN, CORRIDA_FRUIT, modePoints, POINT_RULES, STAGE_LIVES, type BlockId, type ColosseumBlock, type ColosseumEntry, type ColosseumView } from "@/lib/colosseum";
import { playClick } from "@/lib/sound";
import { voyageRequest } from "@/lib/voyage-client";
import { actTrack, awake, onBeat, setMute, sleep, sound, theme, wake } from "./audio";
import CorridaStage from "./CorridaStage";
import BlockDraw from "./Draw";
import { BlockCrest, Lives } from "./Parts";
import type { Arena } from "./scene";
import { Ceremony, Entrance, FinalsShow } from "./Shows";
import { clock, KEY, save, saved, useAct, useNow } from "./useCorrida";
import "./corrida.css";
import "./blocks.css";

const who = (e?: Pick<ColosseumEntry, "characterId"> | null) => e?.characterId ?? "luffy", n = (x: number) => x.toLocaleString("en-US"), pts = (x: number) => `${n(x)} ${x === 1 ? "point" : "points"}`;
const TIERS = [{ to: 3, tone: "gold", line: "CELESTIAL LUCY + FLAME FRUIT" }, { to: 10, tone: "rose", line: "MYTHIC CHEST" }, { to: 25, tone: "fire", line: "LEGENDARY CHEST" }, { to: 50, tone: "violet", line: "EPIC CHEST" }] as const;
const tierOf = (place: number) => TIERS.find((t) => place <= t.to) ?? null, toneOf = (b: BlockId) => ({ "--b": BLOCKS[b].tone, "--d": BLOCKS[b].deep }) as CSSProperties;
const ORDINAL = ["", "1ST", "2ND", "3RD"];

export function Countdown({ to, offset = 0, label }: { to: string | number; offset?: number; label: string }) {
  const c = clock((typeof to === "number" ? to : Date.parse(to)) - useNow(offset));
  const parts = [...(c.d ? [[String(c.d), c.d === 1 ? "DAY" : "DAYS"]] : []), [c.h, "HRS"], [c.m, "MIN"], [c.s, "SEC"]];
  return <div className="cd-clock" role="timer" aria-label={`${label} ${parts.map(([q, u]) => `${Number(q)} ${u.toLowerCase()}`).join(" ")}`}><small>{label}</small><div>{parts.map(([q, u]) => <span key={u}><b>{q}</b><i>{u}</i></span>)}</div></div>;
}

/** What it takes to climb from here, worked out from the standings. */
function chase(event: ColosseumView): { goal: string; need: number; k: number } {
  const you = event.you!, L = event.stage === 1 ? event.blocks?.find((b) => b.id === you.block)?.entries ?? [] : event.entries, at = (p: number) => L.find((e) => e.place === p)?.points ?? 0, p = you.place;
  if (p === 1) { const lead = you.points - at(2); return { goal: L.length > 1 ? (lead ? `${pts(lead)} clear of 2nd` : "Level with 2nd") : "Nobody has caught you yet", need: 0, k: 1 }; }
  if (event.stage === 1) { const edge = at(ADVANCE); if (!p || p > ADVANCE) { const t = Math.max(1, edge + 1), need = Math.max(1, t - you.points); return { goal: "to reach the top 25", need, k: Math.min(1, you.points / t) }; } const next = at(ADVANCE + 1); void next; return { goal: p <= 3 ? "You are leading the pack" : "You are going through. Keep it that way", need: 0, k: 1 }; }
  const next = !p || p > 50 ? 50 : p > 25 ? 25 : p > 10 ? 10 : p > 3 ? 3 : 1, t = Math.max(1, at(next) + 1), need = Math.max(1, t - you.points);
  return { goal: next === 50 ? "for an epic chest" : next === 25 ? "for a legendary chest" : next === 10 ? "for a mythic chest" : next === 3 ? "for Celestial Lucy" : "for the crown", need, k: Math.min(1, you.points / t) };
}
function Standing({ event, draw }: { event: ColosseumView; draw: () => void }) {
  const you = event.you, one = event.stage === 1;
  if (!event.signedIn) return <div className="cd-you is-out"><small>YOUR STANDING</small><p>Sign in to draw a block and fight for the finals.</p></div>;
  if (!you) return one ? <div className="cd-you is-out"><small>YOUR BLOCK</small><p>You haven&apos;t drawn yet. Your block is picked at random.</p><button type="button" className="cd-gold is-small" onClick={draw}>DRAW YOUR BLOCK</button></div> : <div className="cd-you is-out"><small>THE FINALS ARE ON</small><p>The blocks closed before you drew. Ranked plays on as normal.</p></div>;
  const b = BLOCKS[you.block], of = STAGE_LIVES[one ? 1 : 2];
  if (!one && !you.finalist) return <div className="cd-you is-out" style={toneOf(you.block)}><div className="cw-id"><BlockCrest block={you.block} size={42} /><small>YOUR RUN</small></div><p>{you.blockPlace ? `You finished #${you.blockPlace} in Block ${b.name} with ${pts(you.blockPoints ?? 0)}. Only the top ${ADVANCE} went through.` : `You fought in Block ${b.name}.`} Ranked plays on as normal.</p></div>;
  const share = placeCard(event), c = chase(event), t = !one && you.place ? tierOf(you.place) : null, r = event.rivals, out = you.lives <= 0, safe = one && !!you.place && you.place <= ADVANCE;
  const near = (e: ColosseumEntry | null | undefined, say: string) => e && <p className="cd-near"><CharacterPortrait characterId={who(e)} size={30} /><span><b>{e.username}</b><small>#{e.place} · {say}</small></span></p>;
  return <div className={`cd-you ${t ? `is-${t.tone}` : ""} ${one ? "is-block" : ""}`} style={toneOf(you.block)} aria-label="Your standing">
    <div className="cw-id"><BlockCrest block={you.block} size={42} /><small>{one ? `BLOCK ${b.name}` : "THE FINAL 100"}</small><Lives left={you.lives} of={of} size={one ? 19 : 24} /></div>
    <div className="cd-you-top"><strong>{you.place ? `#${you.place}` : "–"}</strong><span><b>{n(you.points)}</b>{you.points === 1 ? "POINT" : "POINTS"}</span></div>
    <div className="cd-meter" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} className={i < Math.round(c.k * 14) ? "on" : ""} />)}</div>
    <p className="cd-goal">{out ? <><b>Out of lives.</b> {you.points ? (safe ? "You hold your place unless someone passes you." : "Your points stand, but you can't add more.") : "No more points this half."}</> : c.need ? <><b>{n(c.need)} more</b> {c.goal}</> : c.goal}</p>
    {you.streak > 1 && !out && <p className="cw-streak"><b>{you.streak} in a row</b> Next win pays +{Math.min(POINT_RULES.streakMax, you.streak * POINT_RULES.streak)} extra</p>}
    {near(r?.ahead, r?.ahead ? (r.ahead.points > you.points ? `${pts(r.ahead.points - you.points)} ahead` : "level, got there first") : "")}
    {near(r?.behind, r?.behind ? (r.behind.points < you.points ? `${pts(you.points - r.behind.points)} behind you` : "level with you") : "")}
    {share && <ShareButton className="is-wide" card={share}>SHARE MY PLACE</ShareButton>}
  </div>;
}

/** The four acts, and how far the 48 hours have come. */
function Acts({ act, k, nextAt, offset }: { act: number; k: number; nextAt: number; offset: number }) {
  const left = clock(nextAt - useNow(offset, 1000)), next = COLOSSEUM_ACTS[act + 1];
  return <ol className="cd-acts" aria-label="The tournament's acts">{COLOSSEUM_ACTS.map((a, i) => <li key={a.id} className={i < act ? "is-past" : i === act ? "is-now" : ""} style={{ "--k": i < act ? 1 : i === act ? k : 0, "--w": (COLOSSEUM_ACTS[i + 1]?.at ?? COLOSSEUM_HOURS) - a.at } as CSSProperties} aria-current={i === act ? "step" : undefined}><i /><b>{a.name}</b><small>{i === act ? (next ? `${i === 1 ? "finals" : next.name.toLowerCase()} in ${Number(left.h) + left.d * 24}:${left.m}:${left.s}` : `ends in ${left.m}:${left.s}`) : i < act ? "over" : `hour ${a.at}`}</small></li>)}</ol>;
}

const drawnBlock = () => voyageRequest<ColosseumView>("/api/ranked/colosseum", "POST", { action: "draw" });
/** The arena itself: it takes the lobby's hero over for two days. The matchmaking buttons are handed in. */
export function CorridaHero({ event, offset, captain, characterId, searching, muted, music, id, onEvent, draw = drawnBlock, children }: { /** Which tournament this is, for what the browser remembers. */ id?: string; event: ColosseumView; offset: number; captain: string | null; characterId: string; searching: boolean; muted: boolean; music: boolean; /** The draw brings fresh standings with it. */ onEvent?: (v: ColosseumView) => void; draw?: () => Promise<ColosseumView>; children: ReactNode }) {
  const startsAt = event.startsAt ?? new Date(Date.parse(event.endsAt ?? "") - COLOSSEUM_DURATION_MS).toISOString(), { act, k, nextAtMs } = useAct(startsAt, offset), edition = `${id ?? startsAt}|${captain ?? ""}`, you = event.you ?? null, stage = event.stage ?? 1;
  const [wide, setWide] = useState(true), scene = useRef<Arena | null>(null), [show, setShow] = useState<"" | "door" | "draw" | "finals">(""), [climb, setClimb] = useState<{ from: number | null; to: number | null; points: number; more: number } | null>(null);
  useEffect(() => { const q = window.matchMedia("(min-width: 1000px)"), f = () => setWide(q.matches); f(); q.addEventListener("change", f); return () => q.removeEventListener("change", f); }, []);
  const mayDraw = stage === 1 && !!event.signedIn && !you, finalist = stage === 2 && !!you?.finalist;
  // The door, the draw and the finals each open by themselves once. After that they are a button away.
  useEffect(() => { const f = requestAnimationFrame(() => setShow((s) => s || (saved(KEY.door) !== edition && stage === 1 ? "door" : mayDraw && saved(KEY.draw) !== edition ? "draw" : finalist && saved(KEY.finals) !== edition ? "finals" : ""))); return () => cancelAnimationFrame(f); }, [edition, stage, mayDraw, finalist]);
  useEffect(() => { setMute(muted); }, [muted]);
  useEffect(() => { theme(music ? actTrack(act) : "", 2.4); }, [act, music]);
  useEffect(() => { const go = () => { void wake(actTrack(act)); }; window.addEventListener("pointerdown", go, { once: true }); return () => window.removeEventListener("pointerdown", go); }, [act]);
  useEffect(() => () => { onBeat(() => undefined); sleep(); }, []);
  // Back from a win: the board moves in front of the whole crowd.
  const key = you ? `${edition}|${stage}` : "";
  useEffect(() => {
    if (!you || show) return; let was: { key: string; place: number | null; points: number } | null = null; try { was = JSON.parse(saved(KEY.last) ?? "null"); } catch { /* an old note */ } const same = was?.key === key; save(KEY.last, JSON.stringify({ key, place: you.place, points: you.points }));
    if (!same || you.points <= was!.points) return; const at = window.setTimeout(() => { setClimb({ from: was!.place, to: you.place, points: you.points, more: you.points - was!.points }); scene.current?.won(); sound("win"); window.setTimeout(() => sound("climb"), 900); }, 500), off = window.setTimeout(() => setClimb(null), 6500); return () => { window.clearTimeout(at); window.clearTimeout(off); };
  }, [you?.points, you?.place, key, show]); // eslint-disable-line react-hooks/exhaustive-deps
  const lead = useMemo(() => (stage === 2 ? event.entries : [...(event.blocks ?? []).flatMap((b) => b.entries.slice(0, 1))].sort((a, b) => b.points - a.points)).slice(0, 2).map((e) => ({ id: who(e), name: e.username, wins: e.points })), [event.entries, event.blocks, stage]);
  return <section className={`cd-hero is-act${act}`} aria-label="The Grand Corrida">
    {!show && <CorridaStage act={act} captain={characterId} name={captain ?? ""} leaders={lead} searching={searching} inset={wide ? 66 : 0} side={wide ? 340 : 0} onReady={(a) => { scene.current = a; a.onBang = () => { if (awake()) sound("bang", 0, 0.5 + Math.random() * 0.4, 0.85 + Math.random() * 0.3); }; }} />}
    <div className="cd-shade" aria-hidden="true" />
    <header className="cd-title"><p>COLOSSEUM TOURNAMENT II</p><h1>THE GRAND<span>CORRIDA</span></h1><em key={act}><b>{COLOSSEUM_ACTS[act].name}</b> {COLOSSEUM_ACTS[act].line}</em></header>
    <aside className="cd-side"><Standing event={event} draw={() => setShow("draw")} /><button type="button" className="cd-replay" onClick={() => { void wake(actTrack(act)); setShow(finalist ? "finals" : "door"); }}>▶ Replay the entrance</button></aside>
    <div className="cd-deck"><div className="cd-deck-in">{event.endsAt && <Countdown to={stage === 1 && event.finalsAt ? event.finalsAt : event.endsAt} offset={offset} label={stage === 1 ? "THE BLOCKS CLOSE IN" : "THE LAST BELL RINGS IN"} />}<div className="cd-fight">{children}</div></div><Acts act={act} k={k} nextAt={nextAtMs} offset={offset} /></div>
    {climb && <div className="cd-climb" role="status"><small>+{pts(climb.more).toUpperCase()}</small><div>{climb.from && climb.from !== climb.to ? <><s>#{climb.from}</s><i>▸</i></> : null}<b>#{climb.to ?? "–"}</b></div><p>{climb.from && climb.to && climb.from > climb.to ? `You passed ${climb.from - climb.to} ${climb.from - climb.to === 1 ? "gladiator" : "gladiators"}.` : `${pts(climb.points)} and counting.`}</p></div>}
    {show === "door" && <Entrance act={act} captain={characterId} name={captain ?? "GLADIATOR"} music={music} done={() => { save(KEY.door, edition); setShow(mayDraw ? "draw" : ""); }} />}
    {show === "draw" && <BlockDraw act={act} music={music} draw={draw} done={(v) => { save(KEY.draw, edition); if (v) onEvent?.(v); setShow(""); theme(music ? actTrack(act) : "", 1.5); }} />}
    {show === "finals" && you && <FinalsShow you={you} captain={characterId} name={captain ?? "GLADIATOR"} finalists={event.gladiators ?? 100} endsAt={event.endsAt ?? startsAt} offset={offset} music={music} done={() => { save(KEY.finals, edition); save(KEY.door, edition); setShow(""); }} />}
  </section>;
}

function Podium({ entries }: { entries: readonly ColosseumEntry[] }) {
  return <div className="cd-podium">{[2, 1, 3].map((p) => { const e = entries.find((q) => q.place === p); return <figure key={p} className={`is-${p} ${e?.isYou ? "is-you" : ""} ${e ? "" : "is-open"}`}>
    <div className="cd-pod-who">{p === 1 && <span className="cd-rays" aria-hidden="true" />}{e ? <CharacterPortrait characterId={who(e)} size={p === 1 ? 128 : 100} /> : <span className="cd-ghost" aria-hidden="true">?</span>}</div>
    <figcaption><i>{ORDINAL[p]}</i><strong title={e?.username}>{e?.username ?? "Open spot"}</strong><b>{e ? n(e.points) : "–"}<small>PTS</small></b>{e?.isYou && <em>YOU</em>}</figcaption></figure>; })}</div>;
}
/** The finals' ladder: a line wherever the prize changes, and a crest for the block each captain came out of. */
function Ladder({ entries }: { entries: readonly ColosseumEntry[] }) {
  const [all, setAll] = useState(false), mine = entries.find((e) => e.isYou)?.place ?? 0, top = entries[0]?.points ?? 1, rest = entries.filter((e) => e.place > 3), shown = rest.filter((e) => all || e.place <= 10 || Math.abs(e.place - mine) <= 1); if (!rest.length) return <p className="cd-empty">Places 4 to 50 are open, and every one of them pays.</p>;
  return <><ol className="cd-ladder">{shown.map((e, i) => { const t = tierOf(e.place), line = TIERS.find((q) => q.to === e.place); return <li key={e.place} value={e.place} className={`is-${t?.tone ?? "none"} ${e.isYou ? "is-you" : ""} ${e.lives === 0 ? "is-down" : ""}`} data-gap={i > 0 && shown[i - 1].place !== e.place - 1 ? "" : undefined} data-last={line ? `${line.line} LINE` : undefined}><i>{e.place}</i><CharacterPortrait characterId={who(e)} size={34} /><span><b>{e.username}{e.isYou && <em>YOU</em>}</b><u style={{ width: `${Math.max(4, (e.points / top) * 100)}%` }} /></span>{e.block !== undefined && <BlockCrest block={e.block} size={22} />}<strong>{n(e.points)}</strong></li>; })}</ol>{rest.length > shown.length || all ? <button type="button" className="cd-more is-always" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${entries.length}`}</button> : null}</>;
}
/** One block: its leader in lights, and the line that only 25 stand above. */
function Lane({ b, yours }: { b: ColosseumBlock; yours: boolean }) {
  const [all, setAll] = useState(false), d = BLOCKS[b.id], first = b.entries[0], rest = b.entries.slice(1), mine = b.entries.find((e) => e.isYou)?.place ?? 0, shown = rest.filter((e) => all || e.place <= 8 || e.place === mine);
  return <section className={`cw-lane ${yours ? "is-yours" : ""}`} style={toneOf(b.id)} aria-label={`Block ${d.name}`}>
    <header><BlockCrest block={b.id} size={50} /><div><h3>BLOCK {d.name}</h3><small>{d.word} · {n(b.size)} {b.size === 1 ? "captain" : "captains"}</small></div>{yours && <em>YOURS</em>}</header>
    <div className="cw-lead">{first ? <><span className="cw-shine" aria-hidden="true" /><CharacterPortrait characterId={who(first)} size={92} /><p><small>LEADER</small><b title={first.username}>{first.username}</b><strong>{n(first.points)}<i>PTS</i></strong></p></> : <p className="is-empty"><b>Nobody yet</b><span>One win takes the lead.</span></p>}</div>
    {shown.length > 0 && <ol>{shown.map((e) => <li key={e.place} value={e.place} className={`${e.isYou ? "is-you" : ""} ${e.lives === 0 ? "is-down" : ""}`}><i>{e.place}</i><CharacterPortrait characterId={who(e)} size={26} /><b>{e.username}</b><strong>{n(e.points)}</strong></li>)}</ol>}
    <footer>{b.entries.length < ADVANCE ? <span>{ADVANCE - b.entries.length} of {ADVANCE} places open</span> : <span>Cut line: <b>{pts(b.entries[ADVANCE - 1].points)}</b></span>}{rest.length > 7 && <button type="button" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Fewer" : `All ${b.entries.length}`}</button>}</footer>
  </section>;
}
function Blocks({ event }: { event: ColosseumView }) {
  const mine = event.you?.block, [pick, setPick] = useState<BlockId | null>(null), on = pick ?? mine ?? 0, L = event.blocks ?? [];
  return <section className="cw-blocks" aria-label="The four blocks"><header><h2>THE FOUR BLOCKS</h2><span className="cw-live"><i /> LIVE</span><p>The top {ADVANCE} of each block go through. You can be matched with anyone, whatever block they are in.</p></header>
    <div className="cw-tabs" role="tablist" aria-label="Choose a block">{BLOCKS.map((b) => <button key={b.id} type="button" role="tab" aria-selected={on === b.id} style={toneOf(b.id)} onClick={() => setPick(b.id)}><BlockCrest block={b.id} size={34} />{mine === b.id && <small>YOU</small>}</button>)}</div>
    <div className="cw-lanes" data-on={on}>{BLOCKS.map((b) => <Lane key={b.id} b={L.find((x) => x.id === b.id) ?? { id: b.id, size: 0, entries: [] }} yours={mine === b.id} />)}</div></section>;
}
const ago = (iso: string, now: number) => { const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000)); return s < 60 ? "just now" : s < 3600 ? `${Math.floor(s / 60)}m ago` : `${Math.floor(s / 3600)}h ago`; };
function Crier({ event, offset }: { event: ColosseumView; offset: number }) {
  const now = useNow(offset, 15_000), L = event.feed ?? []; return <section className="cd-crier" aria-label="Latest wins"><h3>THE CRIER <i /></h3>{(event.battles ?? 0) > 0 && <p className="cd-count"><b>{n(event.battles!)}</b> {event.battles === 1 ? "battle" : "battles"} won by <b>{n(event.gladiators!)}</b> {event.stage === 2 ? "finalists" : event.gladiators === 1 ? "captain" : "captains"}</p>}
    {L.length ? <ul>{L.slice(0, 7).map((f) => <li key={f.id} style={toneOf(f.block)}><CharacterPortrait characterId={who(f)} size={32} /><span><b>{f.username}</b> {f.total === f.points ? "is on the board with" : f.streak >= 3 ? `won ${f.streak} in a row:` : "took"} <strong>+{f.points}</strong><small>{event.stage === 1 ? `Block ${BLOCKS[f.block].name} · ` : ""}{pts(f.total)} · {ago(f.at, now)}</small></span></li>)}</ul> : <p className="cd-empty">The crier is waiting for the first win.</p>}</section>;
}
/** How a win is scored, in full. */
function Rules({ stage }: { stage: 1 | 2 }) {
  const M = [["Classic", "classic"], ["Execution Grounds", "showdown"], ["Devil Fruit Roulette", "roulette"], ["Davy Back Fight", "davyback"]] as const;
  return <section className="cw-rules" aria-label="How points work"><h3>HOW POINTS WORK</h3>
    <ul className="cw-modes">{M.map(([name, id]) => <li key={id}><span>{name}</span><b>{modePoints(id)}</b></li>)}</ul>
    <ul className="cw-extra"><li><b>+{POINT_RULES.rank}</b><span>for each rank your rival is above you, up to +{POINT_RULES.rankMax}</span></li><li><b>+{POINT_RULES.streak}</b><span>for every win in a row after the first, up to +{POINT_RULES.streakMax}</span></li><li><b>+{POINT_RULES.leader}</b><span>for beating a captain who leads {stage === 1 ? "a block" : "the finals"}</span></li><li><b>+{POINT_RULES.lastLife}</b><span>for a win on your last life</span></li></ul>
    <p>A loss costs a life: {STAGE_LIVES[1]} in the blocks, {STAGE_LIVES[2]} in the finals. Draws cost nothing. With no lives left you keep your points and can still play Ranked, and whoever beats you still scores.</p>
    <p>Bots pay half, for your first {POINT_RULES.bots} bot wins in each half. The same captain pays in full {POINT_RULES.sameRival} times, then half. Friendly battles don&apos;t count. A battle has to start and finish before the bell. Level on points, whoever got there first is ahead.</p></section>;
}
/** What the finalists take home. */
export function Vault() {
  const low = [[4, "mythic", "PLACES 4 TO 10", "rose"], [11, "legendary", "PLACES 11 TO 25", "fire"], [26, "epic", "PLACES 26 TO 50", "violet"]] as const;
  return <section className="cd-vault" aria-label="Prizes"><header><h2>THE PRIZES</h2><p>The top 3 of the finals each take everything in this case. None of it is ever sold or found in a chest.</p></header>
    <div className="cd-vault-top">
      <article className="cd-prize is-skin"><span className="cd-rays" aria-hidden="true" /><CharacterPortrait characterId={CORRIDA_CAPTAIN} size={196} /><div><small>CELESTIAL CAPTAIN</small><h4>Celestial Lucy</h4><p>The Gladiator of Flame, with a very convincing beard.</p></div></article>
      <article className="cd-prize is-small is-fruit"><FruitIcon id={CORRIDA_FRUIT} size={74} /><div><small>MYTHIC DEVIL FRUIT</small><h4>Flame Fruit</h4><p>Yours in Devil Fruit Roulette, with its own special: Fire Fist.</p></div></article>
      <article className="cd-prize is-small is-badge"><CorridaMedallion size={112} /><div><small>BADGE</small><h4>King of the Corrida</h4><p>Only for the top 3. Next to your name, everywhere.</p></div></article>
      <article className="cd-prize is-small"><BerryMark size={54} /><div><small>TREASURE</small><h4>5,000 berries</h4><p>For each of the three.</p></div></article>
    </div>
    <div className="cd-vault-low">{low.map(([p, chest, places, tone]) => <article key={p} className={`is-${tone}`}><PixelChest chest={chest} size={64} /><div><small>{places}</small><h4>{chest[0].toUpperCase() + chest.slice(1)} chest</h4><p>+ {n(colosseumRewardForPlace(p)!.berries)} berries</p></div></article>)}</div></section>;
}
function Hall({ champions }: { champions?: readonly ColosseumEntry[] }) { return champions?.length ? <section className="cd-hall" aria-label="Last tournament's champions"><h3>THE NAMES TO BEAT</h3><p>December&apos;s champions stand in stone by the gate.</p><div>{champions.map((e) => <figure key={e.place}><CharacterPortrait characterId={who(e)} size={76} /><figcaption><i>{ORDINAL[e.place]}</i><b>{e.username}</b><small>{e.wins} {e.wins === 1 ? "win" : "wins"}</small></figcaption></figure>)}</div><Link className="cd-hall-go" href="/champions" onClick={playClick}>Hall of Champions</Link></section> : null; }

/** Under the arena while the tournament is on. */
export function CorridaBoard({ event, offset, live, watch }: { event: ColosseumView; offset: number; /** The preview brings its own battles. */ live?: WatchCard[]; watch?: (c: WatchCard) => void }) {
  const two = event.stage === 2; return <div className="cd-page"><LiveStrip given={live} open={watch} />{two ? <div className="cd-cols"><section className="cd-board" aria-label="Standings"><header><h2>THE FINAL 100</h2><span><i /> LIVE</span></header><Podium entries={event.entries} /><Ladder entries={event.entries} /></section><div className="cd-rail"><Crier event={event} offset={offset} /><Rules stage={2} /><Hall champions={event.champions} /></div></div> : <><Blocks event={event} /><div className="cw-under"><Rules stage={1} /><Crier event={event} offset={offset} /><Hall champions={event.champions} /></div></>}<Vault /><p className="cd-credit">Music made with FluidR3 GM instruments by Frank Wen, CC BY 3.0.</p></div>;
}
/** Before the doors open: the whole of the window behind its card in the menu. What there is to win comes first; how it works has a tab of its own. */
export function CorridaTeaser({ event, offset, halls }: { event: ColosseumView; offset: number; /** The preview brings its own champions. */ halls?: HallRoom[] }) {
  const [tab, setTab] = useState<"prizes" | "rules" | "hall">("prizes"), id = useId(), T = [["prizes", "PRIZES"], ["rules", "RULES"], ["hall", "CHAMPIONS"]] as const;
  const move = (e: KeyboardEvent<HTMLDivElement>) => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; e.preventDefault(); const to = T[(T.findIndex(([k]) => k === tab) + (e.key === "ArrowRight" ? 1 : T.length - 1)) % T.length][0]; setTab(to); document.getElementById(`${id}-${to}`)?.focus(); };
  return <section className="cd-teaser" aria-label="Upcoming Colosseum tournament"><div className="cd-teaser-pic"><CorridaStage act={0} plain /><div className="cd-shade" /><div className="cd-teaser-in"><p>COLOSSEUM TOURNAMENT II · <When at={event.startsAt!} caps /></p><h2>THE GRAND <span>CORRIDA</span></h2><Countdown to={event.startsAt!} offset={offset} label="THE GATE OPENS IN" /></div></div>
    <div className="cd-remind"><ReminderButton label="REMIND ME WHEN IT OPENS" /></div>
    <div className="cd-tabs" role="tablist" aria-label="About the tournament" onKeyDown={move}>{T.map(([k, name]) => <button key={k} id={`${id}-${k}`} type="button" role="tab" aria-selected={tab === k} aria-controls={`${id}-panel`} tabIndex={tab === k ? 0 : -1} onClick={() => { playClick(); setTab(k); }}>{name}</button>)}</div>
    <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${tab}`}>{tab === "prizes" ? <Vault /> : tab === "hall" ? <Halls rooms={halls} /> : <><ol className="cw-plan"><li><div className="cw-four">{BLOCKS.map((b) => <BlockCrest key={b.id} block={b.id} size={34} />)}</div><p><small>FIRST 24 HOURS</small><b>The four blocks</b><span>Draw a block at random. 5 lives. The top 25 of each go through.</span><em><When at={event.startsAt!} /></em></p></li><li><strong aria-hidden="true">100</strong><p><small>NEXT 24 HOURS</small><b>The finals</b><span>Everyone starts from zero with 3 lives. The top 50 take prizes.</span><em><When at={event.finalsAt ?? Date.parse(event.startsAt!) + COLOSSEUM_DURATION_MS / 2} /></em></p></li></ol><Rules stage={1} /></>}</div></section>;
}
/** After the last bell: the ceremony once, then the champions for a few days. */
export function CorridaOver({ event, offset, muted }: { event: ColosseumView; offset: number; muted: boolean }) {
  const [show, setShow] = useState(false), now = useNow(offset, 60_000), end = event.endsAt ?? "", fresh = !!end && now - Date.parse(end) < COLOSSEUM_CEREMONY_MS && event.entries.length > 0;
  useEffect(() => { setMute(muted); }, [muted]); useEffect(() => () => sleep(), []);
  useEffect(() => { if (!fresh || saved(KEY.end) === end) return; const id = requestAnimationFrame(() => setShow(true)); return () => cancelAnimationFrame(id); }, [fresh, end]);
  if (!fresh) return null; const mine = event.yourResult, you = event.you, share = placeCard(event);
  return <section className="cd-over" aria-label="Colosseum champions"><header><h2>CHAMPIONS OF THE GRAND CORRIDA</h2><button type="button" onClick={() => setShow(true)}>▶ Watch the ceremony</button><Link className="cd-hall-go" href="/champions" onClick={playClick}>Hall of Champions</Link></header><Podium entries={event.entries} /><Ladder entries={event.entries} />{mine ? <p className="cd-mine">You finished <b>#{mine.place}</b> with {pts(mine.points)}.{mine.reward ? " Your prizes are in your account." : ""}{share && <ShareButton card={share}>SHARE MY PLACE</ShareButton>}</p> : you?.blockPlace ? <p className="cd-mine">You finished <b>#{you.blockPlace}</b> in Block {BLOCKS[you.block].name}.</p> : null}
    {show && <Ceremony event={event} done={() => { save(KEY.end, end); setShow(false); sleep(); }} />}</section>;
}
/** Everything the tournament puts under the lobby's hero. */
export default function Corrida({ event, active, offset, muted, live, watch }: { event: ColosseumView; active: boolean; offset: number; muted: boolean; live?: WatchCard[]; watch?: (c: WatchCard) => void }) {
  if (event.status === "active" && active) return <CorridaBoard event={event} offset={offset} live={live} watch={watch} />; if (event.status === "finished") return <CorridaOver event={event} offset={offset} muted={muted} />; return null;
}
