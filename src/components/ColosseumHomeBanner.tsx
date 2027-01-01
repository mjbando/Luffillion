"use client";

import { useWhen } from "@/lib/local-time";
import { useEffect, useState } from "react";
import Link from "next/link";
import Clock from "./ranked/corrida/Clock";
import { COLOSSEUM_SCHEDULED_END_ISO, COLOSSEUM_SCHEDULED_FINALS_ISO, COLOSSEUM_SCHEDULED_START_ISO } from "@/lib/colosseum";
import { RANKED_MAINTENANCE, UPDATE_LIVE } from "@/lib/release";
import { playClick } from "@/lib/sound";
import "./colosseum-home.css";

const START_MS = Date.parse(COLOSSEUM_SCHEDULED_START_ISO);
const FINALS_MS = Date.parse(COLOSSEUM_SCHEDULED_FINALS_ISO);
const END_MS = Date.parse(COLOSSEUM_SCHEDULED_END_ISO);

function spoken(remainingMs: number): string {
  const s = Math.max(0, Math.ceil(remainingMs / 1000)), d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
  return [d && `${d} day${d === 1 ? "" : "s"}`, `${h} hours`, `${m} minutes`].filter(Boolean).join(", ");
}

export default function ColosseumHomeBanner({
  className = "",
  previewPhase,
}: {
  className?: string;
  previewPhase?: "upcoming" | "live";
}) {
  const when = useWhen(COLOSSEUM_SCHEDULED_START_ISO), [clock, setClock] = useState<{ mountMs: number; now: number } | null>(null);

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
  const left = spoken(remainingMs);

  return (
    <Link href={"/ranked"} onClick={playClick} className={`cd-home ${isLive ? "is-live" : ""} ${className}`}
      aria-label={isLive ? `The Grand Corrida, the 48-hour Colosseum tournament, is live. ${finals ? "The finals end" : "The blocks close"} in ${left}` : `The Grand Corrida, the 48-hour Colosseum tournament, begins ${when.text}, in ${left}`}>
      <span className="cd-home-art" aria-hidden="true" />
      <span className="cd-home-copy"><small>{isLive ? <><i /> LIVE NOW · {finals ? "THE FINAL 100" : "THE FOUR BLOCKS"}</> : when.text.toUpperCase()}</small><b><span>THE GRAND</span> <span>CORRIDA</span></b></span>
      <span className="cd-home-clock"><small>{isLive ? finals ? "THE FINALS END IN" : "THE BLOCKS CLOSE IN" : "THE GATE OPENS IN"}</small><Clock ms={remainingMs} /></span>
    </Link>
  );
}
