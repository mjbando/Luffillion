"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import BerryMark from "../../BerryMark";
import CharacterPortrait from "../../CharacterPortrait";
import PixelChest from "../../PixelChest";
import { ColosseumChampionMedallion } from "../ColosseumChampionBadge";
import { colosseumRewardForPlace, CORRIDA_SKIN, type ColosseumView } from "@/lib/colosseum";
import { actTrack, awake, sound, theme, wake } from "./audio";
import CorridaStage from "./CorridaStage";
import type { Act, Arena } from "./scene";

const still = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
/** The whole screen, whatever the page behind it is doing. */
function Full({ label, children, onSkip, skip }: { label: string; children: React.ReactNode; onSkip: () => void; skip: string | null }) {
  const box = useRef<HTMLDivElement>(null); useEffect(() => { const was = document.body.style.overflow, from = document.activeElement as HTMLElement | null; document.body.style.overflow = "hidden"; box.current?.focus(); return () => { document.body.style.overflow = was; from?.focus?.(); }; }, []);
  return createPortal(<div ref={box} className="cd-full" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onKeyDown={(e) => { if (e.key === "Escape") onSkip(); }}>{children}{skip && <button type="button" className="cd-skip" onClick={onSkip}>{skip}</button>}</div>, document.body);
}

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
    {step === "title" && <div className="cd-slam" aria-hidden="true"><i>THE GRAND</i><b>CORRIDA</b><small>24 HOURS. ONE CROWN.</small></div>}
  </Full>;
}

/** Third, second, first, and then what you won yourself. */
export function Ceremony({ event, done }: { event: ColosseumView; done: () => void }) {
  const scene = useRef<Arena | null>(null), [step, setStep] = useState<"wait" | "show" | "card">("wait"), [call, setCall] = useState(0), clocks = useRef<number[]>([]), top = event.entries.slice(0, 3), mine = event.yourResult ?? null, prize = mine ? mine.reward ?? colosseumRewardForPlace(mine.place) : null;
  useEffect(() => () => { for (const id of clocks.current) window.clearTimeout(id); }, []);
  function go() {
    if (step !== "wait") return; setStep("show"); void wake(actTrack(1)).then(async () => {
      const s = scene.current; if (!s) return done(); theme(""); sound("bell"); const d = await s.ceremony(top.map((e) => ({ id: e.characterId ?? "luffy", name: e.username, wins: e.wins })), (n, t = 0) => sound(n, t), (p) => setCall(p));
      clocks.current.push(window.setTimeout(() => { theme(actTrack(3), 1.5); }, (d + 2.2) * 1000), window.setTimeout(() => setStep("card"), (d + 3.4) * 1000));
    }).catch(() => setStep("card"));
  }
  const now = top.find((e) => e.place === call);
  return <Full label="Closing ceremony" skip={step === "card" ? null : "Skip"} onSkip={() => (step === "card" || step === "wait" ? done() : setStep("card"))}>
    <CorridaStage act={3} show inset={step === "card" ? 0 : 60} onReady={(s) => { scene.current = s; s.onBang = () => { if (awake()) sound("bang", 0, 0.6, 0.85 + Math.random() * 0.3); }; }} />
    {step === "wait" && <button type="button" className="cd-door" onClick={go}><small>THE LAST BELL HAS RUNG</small><b>THE GRAND CORRIDA IS OVER</b><span>SEE WHO TOOK THE CROWN</span></button>}
    {step === "show" && now && <div key={call} className={`cd-call is-${call}`} role="status"><small>{call === 1 ? "CHAMPION OF THE GRAND CORRIDA" : call === 2 ? "SECOND PLACE" : "THIRD PLACE"}</small><b>{now.username}</b><i>{now.wins} WINS</i></div>}
    {step === "card" && <div className="cd-card"><small>THE GRAND CORRIDA</small>{mine ? <><h2>YOU FINISHED <b>#{mine.place}</b></h2><p>{mine.wins} {mine.wins === 1 ? "win" : "wins"} in 24 hours</p></> : <h2>LONG LIVE THE CHAMPIONS</h2>}
      {prize ? <ul>{prize.skin && <><li><CharacterPortrait characterId={CORRIDA_SKIN} size={78} /><b>Gladiator Lucy</b></li><li><CharacterPortrait characterId={CORRIDA_SKIN} size={78} bossFinisher={prize.victoryAnimation} /><b>Thor Elephant</b></li><li><ColosseumChampionMedallion size={64} /><b>Champion badge</b></li></>}{prize.chestRarity && <li><PixelChest chest={prize.chestRarity} size={78} /><b>{prize.chestRarity === "legendary" ? "Legendary" : "Epic"} chest</b></li>}<li><BerryMark size={58} /><b>{prize.berries.toLocaleString("en-US")} berries</b></li></ul> : mine ? <p>The top 25 took prizes this time. The sand remembers you.</p> : null}
      <ol>{event.entries.slice(0, 10).map((e) => <li key={e.place} className={e.isYou ? "is-you" : ""}><i>{e.place}</i><CharacterPortrait characterId={e.characterId ?? "luffy"} size={28} /><b>{e.username}</b><span>{e.wins}</span></li>)}</ol>
      <button type="button" className="cd-gold" onClick={done}>{prize ? "TAKE YOUR PRIZES" : "BACK TO THE SEAS"}</button></div>}
  </Full>;
}
