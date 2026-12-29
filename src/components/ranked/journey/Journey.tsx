"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PixelChest from "../../PixelChest";
import CharacterPortrait from "../../CharacterPortrait";
import type { OpenedReward } from "../../ChestOpening";
import FruitIcon from "../roulette/FruitIcon";
import Reward from "./Reward";
import { H, Road, STOPS, W, at, signAt, type RoadState } from "./road";
import { setQuest } from "../creator-store";
import { characterById, type CharacterId } from "@/data/playable-characters";
import { CREATOR_FILMS, CREATOR_FRUITS } from "@/lib/celestial-fruits";
import { QUEST_MODES, RAID_STOP, QUEST_STOPS, questWaiting, type CreatorPart, type CreatorQuest } from "@/lib/creator-quest";
import { modeInfo } from "@/lib/ranked-vote";
import { loadScore, playScore } from "@/lib/score";
import { playClick } from "@/lib/sound";
import { voyageRequest } from "@/lib/voyage-client";
import "./journey.css";

/** The bus stops just short of the sign. */
const park = (i: number) => STOPS[i][2] - (i === STOPS.length - 1 ? 0 : 36);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1), LAST = STOPS.length - 1, CONFETTI = ["#ffd24a", "#ffffff", "#5a78e8", "#ff7a5a", "#7ae89a"], quiet = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const rewardName = (i: number) => { const r = QUEST_STOPS[i].reward; return "chest" in r ? `${cap(r.chest)} Chest` : r.part === "fruit" ? "Your devil fruit" : r.part === "skin" ? "Your skin" : "Your victory animation"; };
/** A stop's reward, small. The three made for them are black shapes until they are collected. */
function Prize({ i, skin, own, size }: { i: number; skin: string; own: boolean; size: number }) {
  const r = QUEST_STOPS[i].reward; if ("chest" in r) return <span className="jr-prize"><PixelChest chest={r.chest} size={size} still={size < 72} /></span>;
  const film = CREATOR_FILMS.find((f) => f.skin === skin), fruit = CREATOR_FRUITS.find((f) => f.skin === skin);
  return <span className="jr-prize is-mine" data-own={own || undefined}>{r.part === "fruit" && fruit ? <FruitIcon id={fruit.id} size={size * 0.86} /> : r.part === "skin" ? <CharacterPortrait characterId={skin as CharacterId} size={size * 0.9} /> : <i className="jr-film" style={{ width: size * 0.95, height: size * 0.56, ...(own && film ? { backgroundImage: `url(/ranked/finishers/${film.film}.webp)` } : {}) }} />}{!own && <b>?</b>}</span>;
}

/** The creator's road: a painted map to scroll, their bus on it, and the stop they are parked at in full below. */
export default function Journey({ quest, from, intro, onClose }: { quest: CreatorQuest; /** Where the bus was the last time it was seen. */ from: number; intro: boolean; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), root = useRef<HTMLDivElement>(null), x = useRef<HTMLButtonElement>(null), step = Math.min(quest.step, LAST), all = quest.step > LAST, waiting = questWaiting(quest);
  const [pick, setPick] = useState(() => questWaiting(quest)[0] ?? Math.min(quest.step, LAST)), [busy, setBusy] = useState(false), [error, setError] = useState(""), [hello, setHello] = useState(intro), [moving, setMoving] = useState(false), [opened, setOpened] = useState<{ part?: CreatorPart; result?: OpenedReward; coins?: number } | null>(null), [k, setK] = useState(1);
  const start = Math.min(from, step), st = useRef<RoadState>({ d: park(start), step: start === step ? quest.step : start, driving: false, gate: 0, sight: start, waiting, claimed: quest.claimed, picked: pick }), road = useRef<Road | null>(null), cam = useRef<{ to: number; until: number } | null>(null), stop = useRef(false);
  useEffect(() => { Object.assign(st.current, { waiting, claimed: quest.claimed, picked: pick }); if (!st.current.driving && stop.current) Object.assign(st.current, { step: quest.step }); });
  const toRow = useCallback((row: number, soft = true) => { const b = box.current; if (!b) return; const s = b.clientWidth / W, y = row * s - b.clientHeight * 0.62; b.scrollTo({ top: Math.max(0, y), behavior: soft && !quiet() ? "smooth" : "auto" }); }, []);
  const look = useCallback((i: number, soft = true) => toRow(i === LAST ? 190 : STOPS[i][1], soft), [toRow]);

  // The picture.
  useEffect(() => {
    const b = box.current!, cv = canvas.current!, c = cv.getContext("2d")!, r = new Road(); road.current = r; let raf = 0, last = 0; const still = quiet();
    const fit = () => { const s = b.clientWidth / W; cv.width = W; cv.height = Math.ceil(b.clientHeight / s) + 1; setK(s); }; fit(); const ro = new ResizeObserver(fit); ro.observe(b);
    const frame = (n: number) => { raf = requestAnimationFrame(frame); if (n - last < 30) return; last = n; const s = b.clientWidth / W, top = b.scrollTop / s, whole = Math.floor(top); cv.style.transform = `translateY(${-(top - whole) * s}px)`; c.setTransform(1, 0, 0, 1, 0, 0); r.draw(c, whole, cv.height, n / 1000, st.current, still); }; raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  // The camera comes down the whole road the first time, and the bus drives on whenever a stop was finished since.
  useEffect(() => {
    let dead = false; const rest = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms)), b = box.current!, r = road.current!, calmly = quiet(), tween = (ms: number, f: (k: number) => void) => new Promise<void>((ok) => { const t0 = performance.now(), go = () => { if (dead) return ok(); const q = Math.min(1, (performance.now() - t0) / ms); f(q); if (q < 1) requestAnimationFrame(go); else ok(); }; go(); }), ez = (q: number) => q * q * (3 - 2 * q);
    let free = false; const let_go = () => { free = true; }; b.addEventListener("pointerdown", let_go); b.addEventListener("wheel", let_go, { passive: true });
    for (const n of ["road-gate", "road-drive", "road-arrive"]) void loadScore(n)?.catch(() => undefined); x.current?.focus({ preventScroll: true }); look(start, false);
    void (async () => {
      await r.ready.catch(() => undefined); if (dead) return;
      if (intro && !calmly) { b.scrollTop = 0; await rest(1500); const s = b.clientWidth / W, y1 = Math.max(0, STOPS[start][1] * s - b.clientHeight * 0.62); await tween(6200, (q) => { if (!free) b.scrollTop = y1 * ez(q); }); }
      for (let i = start; i < step && !dead; i++) {
        setMoving(true); setPick(i); const S = st.current; if (!free) look(i); await rest(calmly ? 0 : 500); if (dead) return; playScore("road-gate"); await tween(calmly ? 1 : 900, (q) => { S.gate = q; }); if (dead) return;
        Object.assign(S, { driving: true, step: i + 1 }); playScore("road-drive"); const a = park(i), z = park(i + 1); await tween(calmly ? 1 : 2900, (q) => { S.d = a + (z - a) * ez(q); S.sight = i + ez(q); if (!free) b.scrollTop = Math.max(0, (at(S.d)[1] - (i + 1 === LAST ? 90 * ez(q) : 0)) * (b.clientWidth / W) - b.clientHeight * 0.62); });
        if (dead) return; Object.assign(S, { driving: false, gate: 0 }); playScore("road-arrive"); r.burst(STOPS[i + 1][0], STOPS[i + 1][1] - 24, 60, CONFETTI, 90); setPick(i + 1); await rest(500);
      }
      if (dead) return; stop.current = true; Object.assign(st.current, { step: quest.step, d: park(step), sight: step }); setMoving(false); const w = questWaiting(quest)[0]; setPick(w ?? step); if (start < step && w !== undefined && !free) { await rest(500); look(w); }
    })();
    return () => { dead = true; b.removeEventListener("pointerdown", let_go); b.removeEventListener("wheel", let_go); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it runs once for each time the road is opened
  }, []);
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = was; }; }, []);
  const go = (i: number) => { playClick(); setError(""); setPick(i); look(i); };
  const claim = async () => {
    if (busy) return; playClick(); setBusy(true); setError(""); const r = QUEST_STOPS[pick].reward;
    try { const d = await voyageRequest<{ quest: CreatorQuest; coins?: number; result?: OpenedReward }>("/api/creator", "POST", { claim: pick }); setOpened("part" in r ? { part: r.part } : { result: d.result, coins: d.coins }); setQuest(d.quest); window.dispatchEvent(new Event("luffillion:pass-updated")); }
    catch (e) { setError(e instanceof Error ? e.message : "That didn’t go through. Try again."); } finally { setBusy(false); }
  };
  const got = () => { setOpened(null); const [px, py] = STOPS[pick]; road.current?.burst(px, py - 40, 50, CONFETTI, 80); const w = questWaiting(quest)[0] ?? step; if (w !== pick) { setPick(w); look(w); } window.setTimeout(() => root.current?.querySelector<HTMLElement>(".jr-card .jr-go, .jr-x")?.focus({ preventScroll: true }), 50); };
  const q = QUEST_STOPS[pick], done = pick < quest.step, now = pick === quest.step, claimed = quest.claimed.includes(pick), can = done && !claimed, n = done ? q.need : now ? quest.n : 0, who = characterById(quest.skin as CharacterId).shortName;
  return createPortal(<div ref={root} className="jr" role="dialog" aria-modal="true" aria-label="Your road to the Last Stop" onKeyDown={(e) => { if (opened) return; if (e.key === "Escape") onClose(); else if (e.key === "Tab") { const L = [...root.current!.querySelectorAll<HTMLElement>("button:not(:disabled)")], a = L[0], z = L.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z?.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a?.focus(); } } }}>
    <header className="jr-top"><div><h2>Road to the Last Stop</h2><p><b>{quest.step}</b> of {STOPS.length} stops finished</p></div><button ref={x} type="button" className="jr-x" onClick={onClose} aria-label="Close">×</button><ol className="jr-pips" aria-hidden="true">{QUEST_STOPS.map((_, i) => <li key={i} data-s={i < quest.step ? "done" : i === quest.step ? "now" : i === RAID_STOP && quest.boss ? "done" : ""} />)}</ol></header>
    <div className="jr-map">
      <div ref={box} className="jr-scroll"><div className="jr-tall" style={{ height: H * k }}><div className="jr-stick"><canvas ref={canvas} aria-hidden="true" /></div>
        <ol className="jr-stops">{STOPS.map((_, i) => { const [sx, sy] = signAt(i); const s = i < quest.step ? "done" : i === quest.step ? "now" : "lock", w = waiting.includes(i), has = quest.claimed.includes(i); return <li key={i} style={{ left: `${(sx / W) * 100}%`, top: (sy - 36) * k }}><button type="button" data-s={s} data-wait={w || undefined} aria-pressed={pick === i} onClick={() => go(i)} aria-label={`Stop ${i + 1}, ${QUEST_STOPS[i].ask}. ${has ? "Finished, reward collected" : w ? "Finished, reward waiting" : s === "now" ? "You are here" : "Locked"}`}>{!has && <span className="jr-float" style={{ scale: String(Math.min(1.35, k)) }}><Prize i={i} skin={quest.skin} own={false} size={50} /></span>}{w && <em>COLLECT!</em>}</button></li>; })}</ol>
      </div></div>
      {hello && <button type="button" className="jr-hello" onClick={() => { playClick(); setHello(false); }}><span><small>WELCOME BACK</small><strong>{who}</strong><em>This road was built for you, and nobody else can see it. Finish each stop to open the way to the next. Three things that exist only for you are waiting further on.</em><b>START THE BUS</b></span></button>}
    </div>
    <section className="jr-card" data-s={can ? "claim" : done ? "done" : now ? "now" : "lock"} aria-live="polite">
      <div className="jr-art"><Prize i={pick} skin={quest.skin} own={claimed} size={96} /><small>{rewardName(pick)}</small></div>
      <div className="jr-say"><p className="jr-kick">STOP {pick + 1} · {q.place}</p><h3>{q.ask}</h3>
        {!done && !now && pick === RAID_STOP ? <p className="jr-lock"><span>{quest.boss ? "✓ BOSS DEFEATED" : "OPEN EARLY"}</span>{quest.boss ? <>It&apos;s waiting for you here. Finish the other {RAID_STOP} stops to collect it.</> : <>You can beat a raid boss <b>any time</b>. Collect it here after the other {RAID_STOP} stops.</>}</p> : !done && !now ? <p className="jr-lock"><span>LOCKED</span>Finish stop {quest.step + 1} first: <b>{QUEST_STOPS[quest.step]?.ask}</b></p> : <p className="jr-how">{claimed ? "Finished and collected." : can ? "You finished this one!" : q.how}</p>}
        {(now || can) && <div className="jr-bar" role="progressbar" aria-label={`${q.ask}`} aria-valuemin={0} aria-valuemax={q.need} aria-valuenow={n} style={{ "--n": q.need } as React.CSSProperties}>{Array.from({ length: q.need }, (_, i) => <i key={i} data-on={i < n || undefined} />)}<span>{n} / {q.need}</span></div>}
        {now && pick === 6 && <ul className="jr-modes">{QUEST_MODES.map((m) => <li key={m} data-won={quest.won.includes(m) || undefined}>{quest.won.includes(m) ? "✓ " : ""}{modeInfo(m).name}</li>)}</ul>}
        {error && <p className="jr-error" role="alert">{error}</p>}</div>
      <nav className="jr-nav" aria-label="Stops"><button type="button" disabled={pick === 0} onClick={() => go(pick - 1)} aria-label="Previous stop">◂</button>
        {can ? <button type="button" className="jr-go" disabled={busy || moving} onClick={() => void claim()}>{busy ? "OPENING…" : "COLLECT REWARD"}</button> : now ? <button type="button" className="jr-go is-play" onClick={onClose}>{pick === 8 ? "GO TO RANKED" : "GO PLAY"}</button> : <button type="button" className="jr-go is-back" onClick={() => go(waiting[0] ?? step)}>{waiting.length ? "TO MY REWARD" : all ? "ALL FINISHED" : "BACK TO MY BUS"}</button>}
        <button type="button" disabled={pick === LAST} onClick={() => go(pick + 1)} aria-label="Next stop">▸</button></nav>
    </section>
    {opened && <Reward quest={quest} part={opened.part} result={opened.result} coins={opened.coins} onDone={got} />}
  </div>, document.querySelector(".ranked-shell") ?? document.body); /* chests open inside the lobby's own layer, so the road lives there too */
}
