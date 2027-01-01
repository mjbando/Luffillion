"use client";
import { When } from "../../LocalTime";
import { useEffect, useState } from "react";
import { COLOSSEUM_CEREMONY_MS, type ColosseumView } from "@/lib/colosseum";
import { playClick } from "@/lib/sound";
import VoidWindow from "../void/VoidWindow";
import Clock from "./Clock";
import { CorridaTeaser } from "./Corrida";

/** Whether the tournament still has the weekly raid's place in the menu: from the day it is announced until its ceremony is over. */
export const corridaInMenu = (e: ColosseumView | null, now: number): e is ColosseumView => !!e && (e.status === "waiting" ? !!e.startsAt : e.status === "active" || (e.status === "finished" && !!e.endsAt && now - Date.parse(e.endsAt) < COLOSSEUM_CEREMONY_MS));
/** How long until the gate opens. */
function Until({ to, offset }: { to: string; offset: number }) {
  const [now, tick] = useState<number | null>(null); useEffect(() => { const go = () => tick(Date.now() + offset), f = requestAnimationFrame(go), t = setInterval(go, 1000); return () => { cancelAnimationFrame(f); clearInterval(t); }; }, [offset]);
  if (now === null) return <small><When at={to} caps /></small>; const ms = Date.parse(to) - now; return ms > 0 ? <span className="cb-clock"><em>OPENS IN</em><Clock ms={ms} slim /></span> : <small>The gate is opening!</small>;
}
/** The tournament's card in the lobby menu. */
export default function CorridaBanner({ event, offset, open }: { event: ColosseumView; offset: number; open: () => void }) {
  const live = event.status === "active"; return <button type="button" className="cb-banner" data-live={live || undefined} aria-haspopup={live || event.status === "finished" ? undefined : "dialog"} onClick={() => { playClick(); if (event.status === "waiting") open(); else document.querySelector(".cd-page, .cd-over")?.scrollIntoView({ behavior: "smooth" }); }}>
    <span className="vc-mode-art" aria-hidden="true" /><span className="vc-mode-copy"><strong>THE GRAND CORRIDA</strong>{event.status === "waiting" ? <Until to={event.startsAt!} offset={offset} /> : <small>{live ? event.stage === 2 ? "LIVE: the final 100" : "LIVE: the four blocks" : "See the champions"}</small>}</span>
  </button>;
}
/** What the card opens: the countdown, how it works and every prize. */
export function CorridaWindow({ event, offset, onClose }: { event: ColosseumView; offset: number; onClose: () => void }) { return <VoidWindow label="The Grand Corrida" room="corrida" onClose={onClose}><CorridaTeaser event={event} offset={offset} /></VoidWindow>; }
