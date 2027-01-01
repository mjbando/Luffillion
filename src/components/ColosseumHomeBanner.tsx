"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CharacterPortrait from "./CharacterPortrait";
import { COLOSSEUM_SCHEDULED_END_ISO, COLOSSEUM_SCHEDULED_FINALS_ISO, COLOSSEUM_SCHEDULED_START_ISO, COLOSSEUM_WHEN, CORRIDA_CAPTAIN } from "@/lib/colosseum";
import { RANKED_MAINTENANCE, UPDATE_LIVE } from "@/lib/release";
import { playClick } from "@/lib/sound";
import "./colosseum-home.css";

const START_MS = Date.parse(COLOSSEUM_SCHEDULED_START_ISO);
const FINALS_MS = Date.parse(COLOSSEUM_SCHEDULED_FINALS_ISO);
const END_MS = Date.parse(COLOSSEUM_SCHEDULED_END_ISO);

function formatClock(remainingMs: number): { text: string; aria: string } {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  if (totalSec >= 86400) {
    const days = Math.floor(totalSec / 86400);
    const hrs = String(Math.floor((totalSec % 86400) / 3600)).padStart(2, "0");
    const min = String(Math.floor(totalSec / 60) % 60).padStart(2, "0");
    const sec = String(totalSec % 60).padStart(2, "0");
    return {
      text: `${days}d ${hrs}:${min}:${sec}`,
      aria: `${days} days, ${hrs} hours, ${min} minutes, ${sec} seconds`,
    };
  }
  const hrs = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const min = String(Math.floor(totalSec / 60) % 60).padStart(2, "0");
  const sec = String(totalSec % 60).padStart(2, "0");
  return {
    text: `${hrs}:${min}:${sec}`,
    aria: `${hrs} hours, ${min} minutes, ${sec} seconds`,
  };
}

export default function ColosseumHomeBanner({
  className = "",
  previewPhase,
}: {
  className?: string;
  previewPhase?: "upcoming" | "live";
}) {
  const [clock, setClock] = useState<{ mountMs: number; now: number } | null>(null);

  useEffect(() => {
    if (!previewPhase && (!UPDATE_LIVE || RANKED_MAINTENANCE)) return;
    const initial = Date.now();
    const frame = requestAnimationFrame(() => setClock({ mountMs: initial, now: initial }));
    const id = window.setInterval(
      () => setClock((prev) => ({ mountMs: prev?.mountMs ?? initial, now: Date.now() })),
      1000,
    );
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(id);
    };
  }, [previewPhase]);

  if (!previewPhase && (!UPDATE_LIVE || RANKED_MAINTENANCE || clock === null || clock.now >= END_MS)) return null;
  if (clock === null) return null;

  const { mountMs, now } = clock;
  const elapsedMs = Math.max(0, now - mountMs);
  const isLive = previewPhase ? previewPhase === "live" : now >= START_MS;
  const remainingMs = previewPhase === "live"
    ? Math.max(0, 24 * 3600 * 1000 - 1000 - elapsedMs)
    : previewPhase === "upcoming"
      ? Math.max(0, (3 * 3600 + 15 * 60) * 1000 - elapsedMs)
      : isLive
        ? (now < FINALS_MS ? FINALS_MS : END_MS) - now
        : START_MS - now;
  const finals = isLive && now >= FINALS_MS;
  const formatted = formatClock(remainingMs);

  return (
    <Link href={"/ranked"} onClick={playClick} className={`cd-home ${isLive ? "is-live" : ""} ${className}`}
      aria-label={isLive ? `The Grand Corrida, the 48-hour Colosseum tournament, is live. ${finals ? "The finals end" : "The blocks close"} in ${formatted.aria}` : `The Grand Corrida, the 48-hour Colosseum tournament, begins ${COLOSSEUM_WHEN}, in ${formatted.aria}`}>
      <span className="cd-home-bowl" aria-hidden="true" /><span className="cd-home-gate" aria-hidden="true" />{isLive && <span className="cd-home-who" aria-hidden="true"><CharacterPortrait characterId={CORRIDA_CAPTAIN} size={72} /></span>}
      <span className="cd-home-copy"><small>{isLive ? <><i /> LIVE NOW · {finals ? "THE FINAL 100" : "THE FOUR BLOCKS"}</> : <>COLOSSEUM II · {COLOSSEUM_WHEN}</>}</small><b>THE GRAND CORRIDA</b><em>{isLive ? finals ? "100 captains left. Top 3 win Celestial Lucy." : "Draw your block. Win your way to the finals." : "48 hours, four blocks, 100 finalists. Win Celestial Lucy."}</em></span>
      <span className="cd-home-clock"><small>{isLive ? finals ? "ENDS IN" : "BLOCKS CLOSE" : "OPENS IN"}</small><b>{formatted.text}</b></span>
    </Link>
  );
}
