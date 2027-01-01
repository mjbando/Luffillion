"use client";
import FruitIcon from "../roulette/FruitIcon";
import { useEffect, useRef, useState } from "react";
import BerryMark from "../../BerryMark";
import CharacterPortrait from "../../CharacterPortrait";
import PixelChest from "../../PixelChest";
import { CorridaMedallion } from "../CorridaBadge";
import { BLOCKS, colosseumRewardForPlace, CORRIDA_CAPTAIN, CORRIDA_FRUIT, STAGE_LIVES, type ColosseumView, type ColosseumYou } from "@/lib/colosseum";
import { actTrack, awake, sound, theme, wake } from "./audio";
import CorridaStage from "./CorridaStage";
import { Full, still } from "./Full";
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
  const now = top.find((e) => e.place === call);
  return <Full label="Closing ceremony" skip={step === "card" ? null : "Skip"} onSkip={() => (step === "card" || step === "wait" ? done() : setStep("card"))}>
    <CorridaStage act={3} show inset={step === "card" ? 0 : 60} onReady={(s) => { scene.current = s; s.onBang = () => { if (awake()) sound("bang", 0, 0.6, 0.85 + Math.random() * 0.3); }; }} />
    {step === "wait" && <button type="button" className="cd-door" onClick={go}><small>THE LAST BELL HAS RUNG</small><b>THE GRAND CORRIDA IS OVER</b><span>SEE WHO TOOK THE CROWN</span></button>}
    {step === "show" && now && <div key={call} className={`cd-call is-${call}`} role="status"><small>{call === 1 ? "CHAMPION OF THE GRAND CORRIDA" : call === 2 ? "SECOND PLACE" : "THIRD PLACE"}</small><b>{now.username}</b><i>{now.points.toLocaleString("en-US")} POINTS</i></div>}
    {step === "card" && <div className="cd-card"><small>THE GRAND CORRIDA</small>{mine ? <><h2>YOU FINISHED <b>#{mine.place}</b></h2><p>{mine.points.toLocaleString("en-US")} points in the finals</p></> : <h2>LONG LIVE THE CHAMPIONS</h2>}
      {prize ? <ul>{prize.captain && <><li className="is-wide"><CharacterPortrait characterId={CORRIDA_CAPTAIN} size={96} /><b>Celestial Lucy</b></li>{prize.fruit && <li><FruitIcon id={CORRIDA_FRUIT} size={70} /><b>Flame Fruit</b></li>}<li><CorridaMedallion size={70} /><b>King of the Corrida badge</b></li></>}{prize.chestRarity && <li><PixelChest chest={prize.chestRarity} size={78} /><b>{prize.chestRarity[0].toUpperCase() + prize.chestRarity.slice(1)} chest</b></li>}<li><BerryMark size={58} /><b>{prize.berries.toLocaleString("en-US")} berries</b></li></ul> : mine ? <p>You fought in the final 100. The top 50 took prizes this time.</p> : null}
      <ol>{event.entries.slice(0, 10).map((e) => <li key={e.place} className={e.isYou ? "is-you" : ""}><i>{e.place}</i><CharacterPortrait characterId={e.characterId ?? "luffy"} size={28} /><b>{e.username}</b><span>{e.points}</span></li>)}</ol>
      <button type="button" className="cd-gold" onClick={done}>{prize ? "TAKE YOUR PRIZES" : "BACK TO THE SEAS"}</button></div>}
  </Full>;
}

/** The blocks are over. The cage comes down, and the hundred who are left start again from nothing. */
export function FinalsShow({ you, music, done }: { you: ColosseumYou; music: boolean; done: () => void }) {
  const scene = useRef<Arena | null>(null), [step, setStep] = useState<"wait" | "fall" | "title">("wait"), [act, setAct] = useState<Act>(1), clocks = useRef<number[]>([]), b = BLOCKS[you.block];
  useEffect(() => () => { for (const id of clocks.current) window.clearTimeout(id); }, []);
  function go() {
    if (step !== "wait") return; setStep("fall"); theme(""); void wake(actTrack(2)).then(() => {
      sound("bell"); const at = (f: () => void, s: number) => clocks.current.push(window.setTimeout(f, still() ? 50 : s * 1000)); at(() => { setAct(2); sound("cage"); }, 1.1); at(() => scene.current?.shake(9), 2.3); at(() => { setStep("title"); sound("title"); sound("roar", 0.1); scene.current?.flash("#ff5a4a", 0.7, 0.8); scene.current?.shake(15); }, 3.5); at(() => { if (music) theme(actTrack(2), 1.5); }, 5);
    }).catch(done);
  }
  return <Full label="The final 100" skip={step === "title" ? null : "Skip"} onSkip={done}>
    <CorridaStage act={act} show onReady={(s) => { scene.current = s; s.onBang = () => undefined; }} />
    {step === "wait" && <button type="button" className="cd-door" onClick={go}><small>THE BLOCKS HAVE BEEN FOUGHT</small><b>YOU MADE IT OUT OF BLOCK {b.name}</b><span>ENTER THE FINALS</span></button>}
    {step === "title" && <><div className="cd-slam is-finals" aria-hidden="true"><i>THE FINAL</i><b>100</b></div><div className="cw-through" role="status"><div><BlockCrest block={you.block} size={52} /><p><b>{you.blockPlace ? `#${you.blockPlace} in Block ${b.name}` : `Through from Block ${b.name}`}</b><span>Everyone starts from zero.</span></p><Lives left={STAGE_LIVES[2]} of={STAGE_LIVES[2]} size={26} /></div><button type="button" className="cd-gold" onClick={done}>FIGHT FOR THE CROWN</button></div></>}
  </Full>;
}
