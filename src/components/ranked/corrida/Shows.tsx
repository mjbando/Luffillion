"use client";
import ShareButton from "../../share/ShareButton";
import { placeCard } from "../../share/make";
import FruitIcon from "../roulette/FruitIcon";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import BerryMark from "../../BerryMark";
import CharacterPortrait from "../../CharacterPortrait";
import PixelChest from "../../PixelChest";
import { CorridaMedallion } from "../CorridaBadge";
import { BLOCKS, colosseumRewardForPlace, CORRIDA_CAPTAIN, CORRIDA_FRUIT, STAGE_LIVES, type ColosseumView, type ColosseumYou } from "@/lib/colosseum";
import { actTrack, awake, sound, theme, wake } from "./audio";
import CorridaStage from "./CorridaStage";
import { Full, still } from "./Full";
import Clock from "./Clock";
import { useNow } from "./useCorrida";
import "./ticket.css";
import { BlockCrest, Lives } from "./Parts";
import type { Act, Arena } from "./scene";

/** You wait behind the bars. A tap raises them. */
export function Entrance({ act, captain, name, music, done }: { act: Act; captain: string; name: string; music: boolean; done: () => void }) {
  const scene = useRef<Arena | null>(null), [step, setStep] = useState<"wait" | "walk" | "title">("wait"), clocks = useRef<number[]>([]);
  useEffect(() => () => { for (const id of clocks.current) window.clearTimeout(id); }, []);
  function go() {
    if (step !== "wait") return; setStep("walk"); theme(""); void wake(actTrack(act)).then(async () => {
      const s = scene.current; if (!s) return done(); s.you = await s.actor(captain, name, "#ffd35c").catch(() => null); const d = still() ? 4 : s.entrance(name.toUpperCase(), (n, t = 0) => { if (awake()) sound(n, t); }); if (still()) { s.st.tunnel = 0; s.st.dark = 0; sound("title"); }
      clocks.current.push(window.setTimeout(() => setStep("title"), still() ? 300 : 6100), window.setTimeout(() => { if (music) theme(actTrack(act), 1.5); }, still() ? 2000 : 8600), window.setTimeout(done, (d + 1.6) * 1000));
    }).catch(done);
  }
  return <Full label="The Grand Corrida entrance" skip="Skip" onSkip={done}>
    <CorridaStage act={act} show onReady={(s) => { scene.current = s; Object.assign(s.st, { tunnel: 1, bars: 0, dark: 0.25 }); s.onBang = () => { if (awake()) sound("bang", 0, 0.7, 0.85 + Math.random() * 0.3); }; }} />
    {step === "wait" && <button type="button" className="cd-door" onClick={go}><small>COLOSSEUM TOURNAMENT II</small><b>THEY ARE CALLING YOUR NAME</b><span>ENTER THE ARENA</span></button>}
    {step === "title" && <div className="cd-slam" aria-hidden="true"><i>THE GRAND</i><b>CORRIDA</b><small>48 HOURS. FOUR BLOCKS. ONE CROWN.</small></div>}
  </Full>;
}

/** Third, second, first, and then what you won yourself. */
export function Ceremony({ event, done }: { event: ColosseumView; done: () => void }) {
  const scene = useRef<Arena | null>(null), [step, setStep] = useState<"wait" | "show" | "card">("wait"), [call, setCall] = useState(0), clocks = useRef<number[]>([]), top = event.entries.slice(0, 3), mine = event.yourResult ?? null, prize = mine ? mine.reward ?? colosseumRewardForPlace(mine.place) : null;
  useEffect(() => () => { for (const id of clocks.current) window.clearTimeout(id); }, []);
  function go() {
    if (step !== "wait") return; setStep("show"); void wake(actTrack(1)).then(async () => {
      const s = scene.current; if (!s) return done(); theme(""); sound("bell"); const d = await s.ceremony(top.map((e) => ({ id: e.characterId ?? "luffy", name: e.username, wins: e.points })), (n, t = 0) => sound(n, t), (p) => setCall(p));
      clocks.current.push(window.setTimeout(() => { theme(actTrack(3), 1.5); }, (d + 2.2) * 1000), window.setTimeout(() => setStep("card"), (d + 3.4) * 1000));
    }).catch(() => setStep("card"));
  }
  const now = top.find((e) => e.place === call), share = placeCard(event);
  return <Full label="Closing ceremony" skip={step === "card" ? null : "Skip"} onSkip={() => (step === "card" || step === "wait" ? done() : setStep("card"))}>
    <CorridaStage act={3} show inset={step === "card" ? 0 : 60} onReady={(s) => { scene.current = s; s.onBang = () => { if (awake()) sound("bang", 0, 0.6, 0.85 + Math.random() * 0.3); }; }} />
    {step === "wait" && <button type="button" className="cd-door" onClick={go}><small>THE LAST BELL HAS RUNG</small><b>THE GRAND CORRIDA IS OVER</b><span>SEE WHO TOOK THE CROWN</span></button>}
    {step === "show" && now && <div key={call} className={`cd-call is-${call}`} role="status"><small>{call === 1 ? "CHAMPION OF THE GRAND CORRIDA" : call === 2 ? "SECOND PLACE" : "THIRD PLACE"}</small><b>{now.username}</b><i>{now.points.toLocaleString("en-US")} POINTS</i></div>}
    {step === "card" && <div className="cd-card"><small>THE GRAND CORRIDA</small>{mine ? <><h2>YOU FINISHED <b>#{mine.place}</b></h2><p>{mine.points.toLocaleString("en-US")} points in the finals</p></> : <h2>LONG LIVE THE CHAMPIONS</h2>}
      {prize ? <ul>{prize.captain && <><li className="is-wide"><CharacterPortrait characterId={CORRIDA_CAPTAIN} size={96} /><b>Celestial Lucy</b></li>{prize.fruit && <li><FruitIcon id={CORRIDA_FRUIT} size={70} /><b>Flame Fruit</b></li>}<li><CorridaMedallion size={70} /><b>King of the Corrida badge</b></li></>}{prize.chestRarity && <li><PixelChest chest={prize.chestRarity} size={78} /><b>{prize.chestRarity[0].toUpperCase() + prize.chestRarity.slice(1)} chest</b></li>}<li><BerryMark size={58} /><b>{prize.berries.toLocaleString("en-US")} berries</b></li></ul> : mine ? <p>You fought in the final 100. The top 50 took prizes this time.</p> : null}
      <ol>{event.entries.slice(0, 10).map((e) => <li key={e.place} className={e.isYou ? "is-you" : ""}><i>{e.place}</i><CharacterPortrait characterId={e.characterId ?? "luffy"} size={28} /><b>{e.username}</b><span>{e.points}</span></li>)}</ol>
      {share && <ShareButton card={share}>SHARE MY PLACE</ShareButton>}<button type="button" className="cd-gold" onClick={done}>{prize ? "TAKE YOUR PRIZES" : "BACK TO THE SEAS"}</button></div>}
  </Full>;
}

/** The pass every finalist is handed: who they are, how they came through, and how long the finals have left. */
function Ticket({ you, captain, name, finalists, endsAt, offset }: { you: ColosseumYou; captain: string; name: string; finalists: number; endsAt: string; offset: number }) {
  const b = BLOCKS[you.block], now = useNow(offset), tone = { "--b": b.tone, "--d": b.deep } as CSSProperties;
  return <article className="fnt" style={tone} aria-label={`Finalist's ticket for ${name}`}>
    <div className="fnt-who"><span className="fnt-sun" aria-hidden="true" /><CharacterPortrait characterId={captain} size={138} /><BlockCrest block={you.block} size={44} /></div>
    <div className="fnt-what"><small>GRAND CORRIDA · FINALIST</small><h2 title={name} data-long={name.length > 11 || undefined}>{name}</h2>
      <p>{you.blockPlace ? <><b>#{you.blockPlace}</b> in Block {b.name}</> : <>Through from Block {b.name}</>}{you.blockPoints ? <> with <b>{you.blockPoints.toLocaleString("en-US")}</b> points</> : null}. {finalists > 1 ? `One of the last ${finalists}.` : ""}</p>
      <div className="fnt-life"><Lives left={STAGE_LIVES[2]} of={STAGE_LIVES[2]} size={24} /><span>3 lives. Everyone starts from zero.</span></div></div>
    <div className="fnt-time" role="timer" aria-label="Time left in the finals"><small>THE LAST BELL RINGS IN</small><Clock ms={Date.parse(endsAt) - now} /></div>
  </article>;
}
/** The blocks are over. The cage comes down, your captain steps into the light, and you are handed your ticket. */
export function FinalsShow({ you, captain, name, finalists, endsAt, offset = 0, music, go: ahead = "FIGHT FOR THE CROWN", done, later }: { you: ColosseumYou; captain: string; name: string; finalists: number; endsAt: string; offset?: number; music: boolean; /** What the gold button says. */ go?: string; done: () => void; /** Somewhere other than the lobby: a quiet way to carry on with what you were doing. */ later?: () => void }) {
  const scene = useRef<Arena | null>(null), [step, setStep] = useState<"wait" | "fall" | "title" | "ticket">("wait"), [act, setAct] = useState<Act>(1), clocks = useRef<number[]>([]), b = BLOCKS[you.block], card = useRef<HTMLDivElement>(null), [cover, setCover] = useState(0);
  // The arena moves up so the captain stands clear of the ticket.
  useEffect(() => { if (step !== "ticket") return; const f = () => setCover(Math.min(window.innerHeight * 0.56, (card.current?.offsetHeight ?? 300) + 8)); f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, [step]);
  useEffect(() => () => { for (const id of clocks.current) window.clearTimeout(id); }, []);
  function go() {
    if (step !== "wait") return; setStep("fall"); theme(""); void wake(actTrack(2)).then(async () => {
      const s = scene.current, me = s ? await s.actor(captain, name, b.tone).catch(() => null) : null; if (s && me) { me.alpha = 0; s.you = me; }
      sound("bell"); const at = (f: () => void, t: number) => clocks.current.push(window.setTimeout(f, still() ? 50 : t * 1000)); at(() => { setAct(2); sound("cage"); }, 1.1); at(() => scene.current?.shake(9), 2.3);
      at(() => { setStep("title"); sound("title"); sound("roar", 0.1); scene.current?.flash("#ff5a4a", 0.7, 0.8); scene.current?.shake(15); }, 3.5); at(() => { if (music) theme(actTrack(2), 1.5); }, 5);
      at(() => { setStep("ticket"); scene.current?.chosen(); sound("land", 0.45); sound("sting", 0.9); }, 6.1);
    }).catch(() => setStep("ticket"));
  }
  return <Full label="The final 100" skip={step === "ticket" ? null : "Skip"} onSkip={() => (step === "ticket" ? (later ?? done)() : setStep("ticket"))}>
    <CorridaStage act={act} show inset={step === "ticket" ? cover : 0} onReady={(s) => { scene.current = s; s.onBang = () => { if (awake()) sound("bang", 0, 0.5, 0.9 + Math.random() * 0.2); }; }} />
    {step === "wait" && <button type="button" className="cd-door is-finals" onClick={go}><small>THE BLOCKS HAVE BEEN FOUGHT</small><b>YOU MADE THE FINALS</b><span>SEE YOUR TICKET</span></button>}
    {step === "title" && <div className="cd-slam is-finals" aria-hidden="true"><i>THE FINAL</i><b>100</b></div>}
    {step === "ticket" && <div ref={card} className="fnt-wrap" role="status"><Ticket you={you} captain={captain} name={name} finalists={finalists} endsAt={endsAt} offset={offset} /><button type="button" className="cd-gold" onClick={done}>{ahead}</button>{later && <button type="button" className="fnt-later" onClick={later}>Not now</button>}</div>}
  </Full>;
}
