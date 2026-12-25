"use client";
import { useEffect } from "react";
import { CannonBackFx, CannonFrontFx, DrownSeaFx, Fighter, KrakenBackFx, KrakenDevourFx, PlankBoardFx, PlankSeaSplashFx, type Pose } from "../RankedBattle";
import { BoxingArenaBack, BoxingArenaFront, BoxingImpactFx } from "../BoxingFinisherFx";
import { ChinjaoDrillImpactFx, ChinjaoDrillStageBack } from "../ChinjaoDrillFinisherFx";
import { ColosseumBossImpactFx, ColosseumBossStageBack } from "../ColosseumBossFinisherFx";
import { isNewColosseumBossFinisher } from "@/data/colosseum-gladiators";
import { CHINJAO_DRILL_FINISHER, effectiveDeathAnimation, effectiveVictoryAnimation } from "@/lib/colosseum";
import type { RankedPlayerCard } from "@/lib/ranked-types";
import { playBoxingFinish, playCannonFinish, playChinjaoDrillFinish, playColosseumBossFinish, playDrownFinish, playKO, playKrakenFinish, playPlankFinish } from "@/lib/sound";
import "./finish.css";

/**
 * Every Classic finisher, exactly as Classic plays it, on any mode's stage. Classic draws its own sky;
 * `open` leaves the sky out so the mode's own scene shows behind the sea and the deck.
 */
export type Finisher = "default" | "drown" | "plank" | "cannon" | "summon-kraken" | "colosseum-boxing" | (string & {});
export const FINISH_SECONDS = (fx: Finisher) => (fx === "summon-kraken" ? 4.6 : fx === "drown" ? 2.9 : fx === "plank" ? 3 : fx === "cannon" ? 3 : fx === "default" ? 1.6 : 5);
/** What a winner's gear plays on the last blow: a victory animation first, then a round animation. */
export function finisherFor(w: { characterId: string; victory?: string; death?: string }): Finisher {
  const v = effectiveVictoryAnimation(w.victory, w.characterId); if (v !== "default") return v; return effectiveDeathAnimation(w.death, w.characterId);
}
type Side = "left" | "right";
type Who = Pick<RankedPlayerCard, "characterId" | "username">;

export default function FinishStage({ left, right, loser, fx, open = false, silent = false }: { left: Who; right: Who; loser: Side; fx: Finisher; open?: boolean; silent?: boolean }) {
  useEffect(() => {
    if (silent) return; if (fx === "drown") playDrownFinish(); else if (fx === "plank") playPlankFinish(); else if (fx === "cannon") playCannonFinish(); else if (fx === "summon-kraken") playKrakenFinish(); else if (fx === "colosseum-boxing") playBoxingFinish(); else if (fx === CHINJAO_DRILL_FINISHER) playChinjaoDrillFinish(loser); else if (isNewColosseumBossFinisher(fx)) playColosseumBossFinish(fx, loser); else playKO();
  }, [fx, loser, silent]);
  const is = (x: string) => fx === x, round: "drown" | "plank" | "cannon" | null = is("drown") ? "drown" : is("plank") ? "plank" : is("cannon") ? "cannon" : null;
  const kraken = fx === "summon-kraken", boxing = fx === "colosseum-boxing", chinjao = fx === CHINJAO_DRILL_FINISHER, boss = isNewColosseumBossFinisher(fx) ? fx : null, custom = kraken || boxing || chinjao || !!boss || !!round;
  const down: Pose = kraken ? "devoured" : boxing ? "colosseum-boxing" : chinjao ? "chinjao-drill-victim" : boss ? "colboss-victim" : round ?? "ko", up: Pose = boxing ? "boxing-attacker" : chinjao ? "chinjao-attacker" : boss ? "colboss-attacker" : fx === "plank" ? "plank-enforcer" : "winner";
  const man = (side: Side) => { const lost = loser === side, p = side === "left" ? left : right; return <Fighter player={p as RankedPlayerCard} side={side} pose={lost ? down : up} poseKey={`${fx}:${loser}`} deathFx={lost ? round : null} krakenPrey={lost && kraken} boxingPrey={lost && boxing} chinjaoPrey={lost && chinjao} colBossPrey={lost && !!boss} colBossFinisher={lost ? null : boss} matchWinner={!lost} />; };
  return (
    <div className={`rk-battle fin ${open ? "is-open" : ""}`} aria-hidden="true">
      <section className={`rk-stage is-over ${custom ? "has-custom-finisher" : ""} ${kraken ? `is-kraken-storm is-kraken-${loser}` : ""} ${boxing ? `has-boxing-finisher is-boxing-arena is-boxing-${loser}` : ""} ${chinjao ? `has-chinjao-finisher is-chinjao-arena is-chinjao-${loser}` : ""} ${boss ? `has-colboss-finisher is-colboss-arena is-colboss-${loser}` : ""}`}>
        <div className={`rk-stage-inner ${kraken ? "is-kraken-quake" : boxing ? `is-boxing-impact is-boxing-target-${loser}` : chinjao ? `is-chinjao-impact is-chinjao-target-${loser}` : boss ? `is-colboss-impact is-colboss-target-${loser}` : fx === "cannon" ? "is-cannon-blast" : custom ? "is-shake" : "is-quake"}`}>
          {!open && <><div className="rk-sky" /><div className="rk-sun" /><div className="rk-cloud c1" /><div className="rk-cloud c2" /><div className="rk-cloud c3" /></>}
          <div className="rk-sea" />
          {kraken && <KrakenBackFx side={loser} />}
          <div className="rk-deck" />
          {boxing && <BoxingArenaBack />}{chinjao && <ChinjaoDrillStageBack side={loser} />}{boss && <ColosseumBossStageBack finisher={boss} side={loser} />}
          {fx === "plank" && <PlankBoardFx side={loser} />}{fx === "cannon" && <CannonBackFx side={loser} />}
          {man("left")}{man("right")}
          {boxing && <><BoxingArenaFront /><BoxingImpactFx side={loser} /></>}{chinjao && <ChinjaoDrillImpactFx side={loser} />}{boss && <ColosseumBossImpactFx finisher={boss} side={loser} />}
          {fx === "drown" && <DrownSeaFx side={loser} />}{fx === "plank" && <PlankSeaSplashFx side={loser} />}{fx === "cannon" && <CannonFrontFx side={loser} />}{kraken && <KrakenDevourFx side={loser} />}
          {(!custom || round) && <div className={`rk-callout is-${fx === "cannon" ? "cannon" : "ko"}`}>{fx === "cannon" ? "FIRE IN THE HOLE!" : "K.O.!"}</div>}
        </div>
      </section>
    </div>
  );
}
