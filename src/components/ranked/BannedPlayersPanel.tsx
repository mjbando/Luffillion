"use client";

import { useCallback, useEffect, useState } from "react";
import CharacterPortrait from "../CharacterPortrait";
import type { CharacterId } from "@/data/playable-characters";
import { voyageRequest } from "@/lib/voyage-client";

interface BannedEntry {
  username: string;
  characterId: CharacterId;
  bannedAt: string | null;
}

function formatBanDate(iso: string | null): string {
  if (!iso) return "PERMANENT BAN";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "PERMANENT BAN";
  return `BANNED ${d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }).toUpperCase()}`;
}

export default function BannedPlayersPanel() {
  const [bans, setBans] = useState<BannedEntry[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  const load = useCallback((signal?: AbortSignal) => {
    return voyageRequest<{ bans: BannedEntry[] }>("/api/ranked/bans", "GET", undefined, signal)
      .then((res) => {
        if (!signal?.aborted) {
          setError("");
          setBans(res.bans ?? []);
        }
      })
      .catch((err) => {
        if (!signal?.aborted) {
          setError(err instanceof Error ? err.message : "Could not load banned players.");
        }
      });
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    void load(ctrl.signal);
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void load(ctrl.signal);
    }, 15_000);
    const onModChanged = () => void load(ctrl.signal);
    window.addEventListener("luffillion:moderation-changed", onModChanged);
    return () => {
      ctrl.abort();
      window.clearInterval(interval);
      window.removeEventListener("luffillion:moderation-changed", onModChanged);
    };
  }, [load]);

  const trimmed = query.trim().toLowerCase();
  const filtered = (bans ?? []).filter((entry) =>
    trimmed ? entry.username.toLowerCase().includes(trimmed) : true,
  );

  return (
    <section className="p-4" aria-labelledby="banned-players-title" data-banned-panel="true">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-rose-400/25 pb-3">
        <div>
          <p className="text-xs tracking-[.22em] text-rose-300">✦ MARINE HQ · IMPEL DOWN LEVEL 6</p>
          <h2 id="banned-players-title" className="mt-0.5 font-pixel-display text-xl text-white">
            Banned for Cheating
          </h2>
          <p className="mt-1 max-w-md text-base leading-snug text-slate-300">
            Captains caught cheating in Ranked have their RP, streaks, bounty, and tournament wins permanently wiped. Updates automatically whenever another cheater is caught.
          </p>
        </div>
        {bans && (
          <div className="shrink-0 border border-rose-400/60 bg-rose-950/70 px-3 py-1.5 text-center">
            <span className="block font-pixel-display text-lg leading-none text-rose-200">{bans.length}</span>
            <span className="text-[11px] tracking-[.16em] text-rose-300/90">BANNED</span>
          </div>
        )}
      </div>

      {bans && bans.length > 4 && (
        <div className="mt-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter banned players…"
            aria-label="Filter banned players"
            className="h-9 w-full border border-white/15 bg-[#071020] px-3 text-base text-slate-100 placeholder:text-slate-400 focus:border-rose-400 focus:outline-none"
          />
        </div>
      )}

      {error && (
        <div className="mt-3 border border-rose-400/50 bg-rose-950/40 p-3 text-base text-rose-200">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="px-btn mt-2 h-8 bg-rose-700 px-4 text-sm text-white hover:bg-rose-600"
          >
            RETRY ▸
          </button>
        </div>
      )}

      {!bans && !error && (
        <p className="py-8 text-center text-base text-slate-300">Loading Impel Down prisoner ledger…</p>
      )}

      {bans && filtered.length === 0 && (
        <p className="py-6 text-center text-base text-slate-400">
          {trimmed ? `No banned player matching "${query.trim()}".` : "No players banned yet."}
        </p>
      )}

      {bans && filtered.length > 0 && (
        <ol className="mt-3 flex flex-col gap-2" aria-label="Players banned for cheating">
          {filtered.map((entry) => (
            <li
              key={entry.username.toLowerCase()}
              data-banned-username={entry.username}
              className="flex items-center justify-between gap-3 border border-rose-400/30 bg-gradient-to-r from-[#1f0b16] via-[#131122] to-[#0c1628] px-3 py-2"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative grid h-12 w-12 shrink-0 place-items-center border border-rose-400/45 bg-[#090d1a] pb-2.5">
                  <CharacterPortrait characterId={entry.characterId} size={34} className="grayscale opacity-75" />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 bg-rose-700/95 text-center font-pixel-display text-[8px] leading-tight tracking-wider text-white"
                  >
                    JAILED
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="truncate font-pixel-display text-base text-white">{entry.username}</p>
                  <p className="text-sm leading-tight text-rose-300/90">Caught cheating · Ranked &amp; Colosseum wiped</p>
                </div>
              </div>
              <span className="shrink-0 border border-rose-400/50 bg-rose-950/80 px-2 py-0.5 font-pixel-display text-[10px] tracking-wider text-rose-200">
                {formatBanDate(entry.bannedAt)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
