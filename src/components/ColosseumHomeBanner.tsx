"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Swords } from "lucide-react";
import CharacterPortrait from "./CharacterPortrait";
import { COLOSSEUM_SCHEDULED_END_ISO, COLOSSEUM_SCHEDULED_START_ISO } from "@/lib/colosseum";
import { RANKED_MAINTENANCE, UPDATE_LIVE } from "@/lib/release";
import { playClick } from "@/lib/sound";

const START_MS = Date.parse(COLOSSEUM_SCHEDULED_START_ISO);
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
        ? END_MS - now
        : START_MS - now;
  const formatted = formatClock(remainingMs);

  if (!isLive) {
    return (
      <Link
        href={previewPhase ? "/preview-colosseum?upcoming=1" : "/ranked"}
        onClick={playClick}
        aria-label={`Upcoming Colosseum Tournament begins December 7 at 6:00 PM EST in ${formatted.aria}`}
        className={`group relative flex flex-wrap items-center justify-between gap-2.5 overflow-hidden border-2 border-[#d49d56] bg-[radial-gradient(ellipse_at_20%_0%,rgba(176,66,52,0.42),rgba(24,14,24,0.96)_72%)] px-3.5 py-2.5 text-left shadow-[0_0_0_2px_rgba(20,10,16,0.9),0_8px_22px_rgba(0,0,0,0.45)] transition hover:border-[#ffe29b] hover:shadow-[0_0_24px_rgba(245,180,92,0.3)] ${className}`}
      >
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-pixel-display text-[10px] font-bold tracking-[0.16em] text-[#f5ca86] sm:text-[11px]">
            <span className="inline-block h-2 w-2 animate-pulse bg-[#ff6352] shadow-[0_0_8px_#ff6e5e]" />
            UPCOMING 24H EVENT · DEC 7 · 6:00 PM EST
          </p>
          <p className="mt-0.5 truncate font-pixel-display text-base font-bold tracking-[0.06em] text-[#fff4d4] drop-shadow-[2px_2px_0_#6f1e2c] sm:text-lg">
            ⚔ COLOSSEUM TOURNAMENT
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="border border-[#e2b675]/80 bg-[#241319]/95 px-2.5 py-1 text-center shadow-inner">
            <span className="block font-pixel-display text-[9px] font-bold tracking-[0.16em] text-[#e8b878]">
              BEGINS IN
            </span>
            <span className="font-mono text-sm font-extrabold tabular-nums tracking-[0.06em] text-[#fff8e3] sm:text-base">
              {formatted.text}
            </span>
          </div>
          <span
            aria-hidden="true"
            className="font-pixel-display text-sm font-bold text-[#ffda8a] transition-transform group-hover:translate-x-0.5"
          >
            ▸
          </span>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={previewPhase ? "/preview-colosseum" : "/ranked"}
      onClick={playClick}
      aria-label={`Dressrosa Colosseum Tournament live now, ends in ${formatted.aria}`}
      className={`group relative flex flex-wrap items-center justify-between gap-3 overflow-hidden border-2 border-[#f2c46d] bg-[radial-gradient(ellipse_at_18%_50%,rgba(204,68,52,0.48),rgba(32,16,24,0.97)_74%)] px-3 py-2.5 text-left shadow-[0_0_0_2px_rgba(32,14,20,0.95),0_0_26px_rgba(244,179,80,0.28)] transition hover:border-[#fff0b3] hover:shadow-[0_0_32px_rgba(255,204,102,0.42)] ${className}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <div className="hidden shrink-0 border border-[#e3b065]/60 bg-[#1a0f16] p-0.5 sm:block">
          <CharacterPortrait characterId="afro-luffy" size={44} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 whitespace-nowrap font-pixel-display text-[10px] font-bold tracking-[0.14em] text-[#ffcf7d] sm:text-[11px]">
            <span className="inline-block h-2 w-2 shrink-0 animate-ping bg-[#ff5b4c]" />
            <span className="text-[#ff9c8f]">LIVE NOW</span>
            <span>· 24H EVENT</span>
          </p>
          <p className="truncate font-pixel-display text-base font-bold tracking-[0.05em] text-[#fff6dc] drop-shadow-[2px_2px_0_#7a2030] sm:text-lg">
            DRESSROSA COLOSSEUM
          </p>
          <p className="truncate text-xs text-[#f3d5b5] sm:text-sm">
            Win Mythic Afro Luffy, K.O. &amp; Chests
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <div className="border border-[#f0c57b]/80 bg-[#27141a]/95 px-2.5 py-1 text-center">
          <span className="block font-pixel-display text-[9px] font-bold tracking-[0.15em] text-[#f0be80]">
            ENDS IN
          </span>
          <span className="font-mono text-sm font-extrabold tabular-nums tracking-[0.06em] text-[#fff8e3] sm:text-base">
            {formatted.text}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 border border-[#ffe4a0] bg-gradient-to-b from-[#ffe29a] to-[#da9947] px-2.5 py-1.5 font-pixel-display text-xs font-bold tracking-[0.1em] text-[#2c1216] shadow-sm transition group-hover:brightness-110">
          <Swords size={13} /> FIGHT ▸
        </span>
      </div>
    </Link>
  );
}
