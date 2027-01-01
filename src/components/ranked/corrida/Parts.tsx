"use client";
/** The pieces every part of the Corrida shares: block crests, lives, and what a battle paid. */
import type { CSSProperties } from "react";
import { BLOCKS, POINT_RULES, STAGE_LIVES, type BlockId, type CorridaBout, type PointReason } from "@/lib/colosseum";
import "./parts.css";

/** A horned shield in the block's colour with its letter on it. */
export function BlockCrest({ block, size = 44 }: { block: BlockId; size?: number }) {
  const b = BLOCKS[block];
  return <svg viewBox="0 0 24 24" width={size} height={size} shapeRendering="crispEdges" role="img" aria-label={`Block ${b.name}`} className="cp-crest">
    <path d="M1 2h2v3h2v2h14V5h2V2h2v6h-2v2h-1v6h-2v2h-2v2h-2v2h-6v-2H7v-2H5v-2H4v-6H3V8H1z" fill="#14070b" /><path d="M2 3h1v3h2v2h14V6h2V3h1v4h-2v2H4V7H2z" fill="#fff3d6" /><path d="M5 9h14v7h-2v2h-2v2H9v-2H7v-2H5z" fill={b.tone} /><path d="M12 9h7v7h-2v2h-2v2h-3z" fill="#14070b" opacity=".22" /><path d="M5 9h14v1H5z" fill="#fff" opacity=".55" />
    <text x="12" y="17.4" textAnchor="middle" fontFamily='"Pixelify Sans", monospace' fontWeight="700" fontSize="9.5" fill="#14070b">{b.name}</text>
  </svg>;
}
const HEART = "M2 1h3v1h1v1h1V2h1V1h3v1h1v4h-1v1h-1v1H9v1H8v1H7v1H6v-1H5V9H4V8H3V7H2V6H1V2h1z";
/** One heart for each life. The ones that are gone stay, cracked and dark. */
export function Lives({ left, of, size = 22, lost = false }: { left: number; of: number; size?: number; /** The last one to go has only just gone. */ lost?: boolean }) {
  return <span className="cp-lives" role="img" aria-label={`${left} of ${of} lives left`}>{Array.from({ length: of }, (_, i) => <svg key={i} viewBox="0 0 13 12" width={size} height={size * 0.92} shapeRendering="crispEdges" className={i < left ? (left === 1 ? "is-last" : "is-on") : lost && i === left ? "is-lost" : ""}><path d={HEART} fill="#14070b" stroke="#14070b" strokeWidth="2" /><path d={HEART} fill={i < left ? "#ff3b50" : "#4a2a30"} /><path d="M3 2h2v1H3v2H2V3h1z" fill={i < left ? "#ffd0d0" : "#6a4448"} />{i >= left && <path d="M7 3v2H6v2h1v2" fill="none" stroke="#14070b" strokeWidth="1" />}</svg>)}</span>;
}
const WHY: Record<PointReason, string> = { mode: "Win", rank: "Higher-ranked rival", streak: "Win streak", leader: "Beat a leader", last: "On your last life", bot: "Bot win, half points", again: `Beat them ${POINT_RULES.sameRival} times already, half points`, spent: `Only ${POINT_RULES.bots} bot wins count in each half` };
/** What this battle did in the tournament, on the result screen. */
export function BoutCard({ bout }: { bout: CorridaBout }) {
  const b = BLOCKS[bout.block], of = STAGE_LIVES[bout.stage], gone = !bout.won && !bout.out;
  return <div className={`cp-bout ${bout.won ? "is-won" : ""}`} style={{ "--b": b.tone, "--d": b.deep } as CSSProperties}>
    <header><BlockCrest block={bout.block} size={40} /><div><small>THE GRAND CORRIDA</small><b>{bout.stage === 1 ? `BLOCK ${b.name}` : "THE FINAL 100"}</b></div><Lives left={bout.lives} of={of} lost={gone} /></header>
    {bout.out ? <p>Your lives are gone, so this one only counted for your rank. Your {bout.total} points still stand.</p>
      : bout.won ? <><ul>{bout.parts.map((p, i) => <li key={p.why} style={{ "--i": i } as CSSProperties}><span>{p.why === "streak" ? `${bout.streak}-win streak` : WHY[p.why]}</span><b>+{p.points}</b></li>)}</ul><footer><strong>+{bout.points}</strong><span>{bout.total.toLocaleString("en-US")} points in all</span></footer></>
      : <p>{bout.lives ? <><b>You lost a life.</b> {bout.lives} left. Your {bout.total} points are safe.</> : <><b>That was your last life.</b> Your {bout.total} points stand until the bell, and you can still climb the ranks.</>}</p>}
  </div>;
}
