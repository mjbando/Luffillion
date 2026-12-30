"use client";
import { useEffect, useState, type CSSProperties } from "react";
import type { RankedMatchView } from "@/lib/ranked-types";
import type { SunView } from "@/lib/fruit-tree";
import { voyageRequest } from "@/lib/voyage-client";
import { playScore } from "@/lib/score";
import { playClick } from "@/lib/sound";
import { FART } from "./FruitPage";
import Rebirth from "./Rebirth";
import { useTree } from "./useTree";
import "./fruits.css";

/** After a ranked Roulette match: how much sunlight it gave, and the fruit itself if that made it ripe. */
export default function AfterSpin({ match, accountId }: { match: RankedMatchView; accountId: string }) {
  const { state, act } = useTree(accountId), [sun, setSun] = useState<SunView | null>(null), [full, setFull] = useState(false), [shut, setShut] = useState(false), [opening, setOpening] = useState<number | null>(null), id = match.id, off = match.mode === "friendly" || !match.bags;
  useEffect(() => { if (off) return; let live = true; const T: number[] = []; void voyageRequest<{ sun: SunView | null }>(`/api/ranked/fruits?match=${id}`).then((d) => { if (!live || !d.sun) return; setSun(d.sun); T.push(window.setTimeout(() => { setFull(true); if (d.sun!.gained) playScore("fruit-sun"); }, 700)); }).catch(() => undefined); return () => { live = false; T.forEach(window.clearTimeout); }; }, [id, off]);
  if (off || shut || !sun || (!sun.gained && !match.bags?.you.borrowed)) return null; const before = Math.max(0, sun.sun - sun.gained), pct = (n: number) => `${Math.min(100, (n / Math.max(1, sun.need)) * 100)}%`, ripe = state?.ripe ?? false;
  // Claiming updates state.grown. Keep this reveal mounted until the player
  // explicitly opens another ripe fruit, so the claim screen can finish.
  const start = () => {
    if (state?.ripe) setOpening(state.grown);
  };
  const close = () => {
    setOpening(null);
    if (!state?.ripe) setShut(true);
  };
  return <><aside className="dk-after ft-after">{sun.next && <i className="ft-bud" data-ripe={ripe || undefined} style={{ backgroundImage: `url(${FART}bud-${sun.next}.png)` }} aria-hidden="true" />}
    <div><p>{sun.gained ? <><b>+{sun.gained} sunlight</b> for your Devil Fruit Tree{sun.starting ? ". Wake your first eight fruits to use it." : ""}</> : "You spun borrowed fruits. Wake your own on the Devil Fruit Tree."}</p>{sun.need > 0 && !sun.starting && <span className="ft-sun" role="progressbar" aria-label="Sunlight" aria-valuemax={sun.need} aria-valuenow={Math.min(sun.sun, sun.need)}><i style={{ width: pct(full ? sun.sun : before) } as CSSProperties} /><em>{ripe ? "RIPE!" : `${full ? sun.sun : before} / ${sun.need}`}</em></span>}</div>
    {ripe && <button type="button" className="vr-btn is-gold" onClick={() => { playClick(); start(); }}>WAKE IT</button>}<button type="button" className="dk-shut" aria-label="Hide" onClick={() => { playClick(); setShut(true); }}>×</button></aside>
    {opening !== null && state && <Rebirth key={opening} state={state} slot={null} act={act} onNext={start} onClose={close} />}</>;
}
