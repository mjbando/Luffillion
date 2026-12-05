"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Activity,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Flame,
  Heart,
  RefreshCw,
  Search,
  Swords,
  Trophy,
  Users,
  X,
} from "lucide-react";
import CharacterPortrait from "./CharacterPortrait";
import PlayerLookup from "./PlayerLookup";
import { TIER_CONFIG, type Tier } from "@/data/tiers";
import type { Captain } from "@/lib/voyage";
import { voyageRequest } from "@/lib/voyage-client";
import { playClick } from "@/lib/sound";
import {
  isCreatorUsername,
  type AnalyticsGameFilter,
  type AnalyticsRoundDetail,
  type AnalyticsTimeWindow,
  type MatchAnalyticsResponse,
  type OngoingRankedGame,
  type PastGameEntry,
} from "@/lib/analytics-types";

type AnalyticsTab = "live" | "past" | "times" | "players";

const FILTER_OPTIONS: readonly { id: AnalyticsGameFilter; label: string }[] = [
  { id: "all", label: "ALL GAMES" },
  { id: "ranked-pvp", label: "RANKED PVP" },
  { id: "ranked", label: "ALL RANKED" },
  { id: "ranked-friendly", label: "FRIENDLY" },
  { id: "ranked-bot", label: "VS BOT" },
  { id: "daily", label: "DAILY VOYAGE" },
  { id: "archive", label: "ARCHIVE" },
  { id: "adventure", label: "ADVENTURE" },
];

const WINDOW_OPTIONS: readonly { id: AnalyticsTimeWindow; label: string }[] = [
  { id: "all", label: "ALL TIME" },
  { id: "1h", label: "LAST 1H" },
  { id: "24h", label: "LAST 24H" },
  { id: "7d", label: "LAST 7D" },
];

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatClockOnly(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatHourLabel(hour24: number): string {
  const h = ((hour24 % 24) + 24) % 24;
  if (h === 0) return "12a";
  if (h < 12) return `${h}a`;
  if (h === 12) return "12p";
  return `${h - 12}p`;
}

function formatHourRange(hour24: number): string {
  return `${formatHourLabel(hour24)}–${formatHourLabel((hour24 + 1) % 24)}`;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return `${m}m ${String(rem).padStart(2, "0")}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

function formatRelative(iso: string | null | undefined, nowMs: number): string {
  if (!iso) return "";
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return "";
  const diffSec = Math.max(0, Math.floor((nowMs - ms) / 1000));
  if (diffSec < 5) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ${diffMin % 60}m ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

function ModeBadge({ mode }: { mode: "ranked" | "friendly" | "bot" | "daily" | "archive" | "adventure" }) {
  if (mode === "ranked") {
    return (
      <span className="inline-flex items-center gap-1 border border-rose-400/50 bg-rose-500/20 px-2 py-0.5 text-xs font-bold tracking-wider text-rose-200">
        <Swords size={12} /> PVP RANKED
      </span>
    );
  }
  if (mode === "friendly") {
    return (
      <span className="inline-flex items-center gap-1 border border-cyan-400/50 bg-cyan-500/20 px-2 py-0.5 text-xs font-bold tracking-wider text-cyan-200">
        <Swords size={12} /> FRIENDLY
      </span>
    );
  }
  if (mode === "bot") {
    return (
      <span className="inline-flex items-center gap-1 border border-slate-400/40 bg-slate-500/20 px-2 py-0.5 text-xs font-bold tracking-wider text-slate-200">
        <Swords size={12} /> VS BOT
      </span>
    );
  }
  if (mode === "daily") {
    return (
      <span className="inline-flex items-center gap-1 border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-xs font-bold tracking-wider text-amber-200">
        ☀ DAILY VOYAGE
      </span>
    );
  }
  if (mode === "archive") {
    return (
      <span className="inline-flex items-center gap-1 border border-purple-400/50 bg-purple-500/20 px-2 py-0.5 text-xs font-bold tracking-wider text-purple-200">
        📜 ARCHIVE
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 text-xs font-bold tracking-wider text-emerald-200">
      <Compass size={12} /> ADVENTURE
    </span>
  );
}

function TierPill({ tier }: { tier: Tier | null }) {
  if (!tier || !TIER_CONFIG[tier]) return null;
  return (
    <span className={`inline-block px-1.5 py-0.5 text-[11px] leading-none ring-1 ${TIER_CONFIG[tier].badge}`}>
      {TIER_CONFIG[tier].label}
    </span>
  );
}

function LivesHearts({ lives }: { lives: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" title={`${lives} lives left`}>
      {[0, 1, 2].map((i) => (
        <Heart
          key={i}
          size={12}
          className={i < lives ? "fill-rose-400 text-rose-400" : "text-slate-600"}
        />
      ))}
    </span>
  );
}

function RoundsBreakdown({
  rounds,
  p1Name,
  p2Name,
}: {
  rounds: AnalyticsRoundDetail[];
  p1Name: string;
  p2Name: string;
}) {
  if (!rounds.length) {
    return <p className="px-3 py-2 text-xs text-slate-400">No round details recorded yet.</p>;
  }
  return (
    <div className="divide-y divide-white/10 border-t border-white/10 bg-[#060b17]/90">
      {rounds.map((r) => (
        <div key={r.roundNumber} className="px-3 py-2 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold tracking-wider text-amber-200">
              ROUND {r.roundNumber}
              {r.showdown && (
                <span className="ml-1.5 border border-amber-400/50 bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-200">
                  ⚡ SHOWDOWN{r.decidedBy ? ` · ${r.decidedBy.toUpperCase()}` : ""}
                </span>
              )}
            </span>
            {r.loser && (
              <span className="text-xs text-rose-300">
                {r.loser === "both"
                  ? "Both lost ❤️"
                  : r.loser === "p1"
                    ? `${p1Name} lost ❤️`
                    : `${p2Name} lost ❤️`}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-slate-200">{r.prompt}</p>
          <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
            <div className="flex flex-wrap items-center justify-between gap-1 border border-white/10 bg-white/[0.03] px-2 py-1">
              <span className="truncate text-slate-400">{p1Name}:</span>
              <span className="flex items-center gap-1.5 font-medium text-white">
                {r.p1Answer ? (
                  <>
                    <span>{r.p1Answer}</span>
                    <TierPill tier={r.p1Tier} />
                    {r.p1TimeSec != null && <span className="text-xs text-cyan-300">{r.p1TimeSec}s</span>}
                  </>
                ) : (
                  <span className="text-slate-500">No answer ({r.p1Attempts} tries)</span>
                )}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1 border border-white/10 bg-white/[0.03] px-2 py-1">
              <span className="truncate text-slate-400">{p2Name}:</span>
              <span className="flex items-center gap-1.5 font-medium text-white">
                {r.p2Answer ? (
                  <>
                    <span>{r.p2Answer}</span>
                    <TierPill tier={r.p2Tier} />
                    {r.p2TimeSec != null && <span className="text-xs text-cyan-300">{r.p2TimeSec}s</span>}
                  </>
                ) : (
                  <span className="text-slate-500">No answer ({r.p2Attempts} tries)</span>
                )}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function OngoingRankedCard({
  game,
  nowMs,
  expanded,
  onToggle,
  onSelectPlayer,
}: {
  game: OngoingRankedGame;
  nowMs: number;
  expanded: boolean;
  onToggle: () => void;
  onSelectPlayer: (username: string) => void;
}) {
  const elapsedSec = Math.max(0, Math.floor((nowMs - new Date(game.startedAt).getTime()) / 1000));
  const remSec =
    game.roundEndsAtMs != null ? Math.max(0, Math.ceil((game.roundEndsAtMs - nowMs) / 1000)) : null;

  return (
    <div
      className={`border ${
        game.liveState === "live"
          ? "border-emerald-400/40 bg-[#0d1a30]"
          : "border-white/15 bg-[#0a1324]/80 opacity-85"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/25 px-3 py-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {game.liveState === "live" ? (
            <span className="inline-flex items-center gap-1.5 font-bold tracking-wider text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> LIVE
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-amber-300/80">⏸ IDLE TAB</span>
          )}
          <ModeBadge mode={game.mode} />
          <span className="font-bold text-amber-200">
            ROUND {game.roundNumber}
            {game.showdown ? " · ⚡ SHOWDOWN" : ""}
          </span>
          {game.liveState === "live" && remSec != null && remSec > 0 && (
            <span className="border border-cyan-400/40 bg-cyan-500/15 px-1.5 py-0.5 tabular-nums text-cyan-200">
              ⏱ {remSec}s left
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-slate-300">
          <span className="inline-flex items-center gap-1">
            <Clock size={12} className="text-cyan-300" />
            Started <strong className="text-white">{formatDateTime(game.startedAt)}</strong>
          </span>
          <span className="text-cyan-300 tabular-nums">({formatDuration(elapsedSec)})</span>
        </div>
      </div>

      <div className="p-3">
        <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
          {/* Player 1 */}
          <div className="flex items-center gap-2.5 border border-white/10 bg-white/[0.03] p-2">
            <CharacterPortrait characterId={game.p1.characterId} size={44} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSelectPlayer(game.p1.username)}
                  className="truncate font-pixel-display text-base text-white underline-offset-2 hover:text-amber-300 hover:underline"
                  title="Filter games by this captain"
                >
                  {game.p1.username}
                </button>
                <span className="text-xs text-cyan-300">{game.p1.rankPoints} RP</span>
                {game.p1.winStreak > 1 && (
                  <span className="inline-flex items-center text-xs text-amber-300">
                    <Flame size={12} />
                    {game.p1.winStreak}
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <LivesHearts lives={game.p1.lives} />
                <span
                  className={`text-[11px] font-bold tracking-wider ${
                    game.p1Locked ? "text-emerald-300" : "text-slate-400"
                  }`}
                >
                  {game.p1Locked ? "✓ LOCKED IN" : "THINKING…"}
                </span>
              </div>
            </div>
          </div>

          <div className="text-center font-pixel-display text-sm tracking-widest text-rose-300">VS</div>

          {/* Player 2 */}
          <div className="flex items-center gap-2.5 border border-white/10 bg-white/[0.03] p-2">
            <CharacterPortrait characterId={game.p2.characterId} size={44} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSelectPlayer(game.p2.username)}
                  className="truncate font-pixel-display text-base text-white underline-offset-2 hover:text-amber-300 hover:underline"
                  title="Filter games by this player"
                >
                  {game.p2.username}
                </button>
                {game.p2.isBot ? (
                  <span className="border border-slate-500/40 bg-slate-700/40 px-1 text-[10px] text-slate-300">
                    BOT
                  </span>
                ) : (
                  <span className="text-xs text-cyan-300">{game.p2.rankPoints} RP</span>
                )}
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <LivesHearts lives={game.p2.lives} />
                <span
                  className={`text-[11px] font-bold tracking-wider ${
                    game.p2Locked ? "text-emerald-300" : "text-slate-400"
                  }`}
                >
                  {game.p2Locked ? "✓ LOCKED IN" : "THINKING…"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {game.currentPrompt && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border border-amber-300/20 bg-amber-400/[0.05] px-2.5 py-1.5 text-xs sm:text-sm">
            <span className="text-slate-200">
              <strong className="text-amber-200">Current Prompt:</strong> {game.currentPrompt}
            </span>
            <button
              type="button"
              onClick={onToggle}
              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold tracking-wider text-cyan-300 hover:text-cyan-200"
            >
              {expanded ? (
                <>
                  HIDE ROUNDS <ChevronUp size={14} />
                </>
              ) : (
                <>
                  ROUNDS ({game.rounds.length}) <ChevronDown size={14} />
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {expanded && (
        <RoundsBreakdown rounds={game.rounds} p1Name={game.p1.username} p2Name={game.p2.username} />
      )}
    </div>
  );
}

function PastGameCard({
  item,
  nowMs,
  expanded,
  onToggle,
  onSelectPlayer,
}: {
  item: PastGameEntry;
  nowMs: number;
  expanded: boolean;
  onToggle: () => void;
  onSelectPlayer: (username: string) => void;
}) {
  if (item.kind === "ranked") {
    const winnerName =
      item.outcome === "p1" ? item.p1.username : item.outcome === "p2" ? item.p2.username : null;
    const reasonLabel =
      item.reason === "forfeit" ? "Forfeit" : item.reason === "knockout" ? "Knockout" : "Round Cap";
    const fmtDelta = (d: number | null) =>
      d == null ? "" : d > 0 ? `+${d} RP` : d < 0 ? `${d} RP` : "0 RP";

    return (
      <div className="border border-white/15 bg-[#0c172b] transition-colors hover:border-white/25">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/25 px-3 py-1.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <ModeBadge mode={item.mode} />
            {winnerName ? (
              <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                <Trophy size={12} /> {winnerName} won · {reasonLabel}
              </span>
            ) : (
              <span className="font-bold text-slate-300">Draw · {reasonLabel}</span>
            )}
            <span className="text-slate-400">· {item.roundsPlayed} rds</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-slate-300">
            <span title={`Started ${formatDateTime(item.startedAt)} → Ended ${formatDateTime(item.endedAt)}`}>
              <Clock size={12} className="mr-1 inline text-cyan-300" />
              <strong className="text-white">{formatDateTime(item.startedAt)}</strong>
              {" → "}
              <span className="text-slate-200">{formatClockOnly(item.endedAt)}</span>
            </span>
            <span className="border border-white/15 bg-white/5 px-1.5 py-0.5 tabular-nums text-cyan-200">
              {formatDuration(item.durationSec)}
            </span>
            <span className="text-slate-400">({formatRelative(item.endedAt, nowMs)})</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
          <div className="grid min-w-0 flex-1 items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
            {/* P1 */}
            <div
              className={`flex items-center gap-2 border px-2.5 py-1.5 ${
                item.outcome === "p1"
                  ? "border-amber-300/45 bg-amber-400/[0.08]"
                  : "border-white/10 bg-white/[0.02]"
              }`}
            >
              <CharacterPortrait characterId={item.p1.characterId} size={38} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectPlayer(item.p1.username)}
                    className="truncate font-pixel-display text-base text-white hover:text-amber-300 hover:underline"
                  >
                    {item.p1.username}
                  </button>
                  {item.outcome === "p1" && <Trophy size={13} className="text-amber-300" />}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  <span>{item.p1.rankPoints} RP</span>
                  {item.p1.deltaRp != null && (
                    <span className={item.p1.deltaRp >= 0 ? "text-emerald-300" : "text-rose-300"}>
                      ({fmtDelta(item.p1.deltaRp)})
                    </span>
                  )}
                  <LivesHearts lives={item.p1.lives} />
                </div>
              </div>
            </div>

            <span className="text-center font-pixel-display text-xs tracking-widest text-slate-400">VS</span>

            {/* P2 */}
            <div
              className={`flex items-center gap-2 border px-2.5 py-1.5 ${
                item.outcome === "p2"
                  ? "border-amber-300/45 bg-amber-400/[0.08]"
                  : "border-white/10 bg-white/[0.02]"
              }`}
            >
              <CharacterPortrait characterId={item.p2.characterId} size={38} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectPlayer(item.p2.username)}
                    className="truncate font-pixel-display text-base text-white hover:text-amber-300 hover:underline"
                  >
                    {item.p2.username}
                  </button>
                  {item.p2.isBot && (
                    <span className="border border-slate-500/40 bg-slate-700/40 px-1 text-[10px] text-slate-300">
                      BOT
                    </span>
                  )}
                  {item.outcome === "p2" && <Trophy size={13} className="text-amber-300" />}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  {!item.p2.isBot && <span>{item.p2.rankPoints} RP</span>}
                  {!item.p2.isBot && item.p2.deltaRp != null && (
                    <span className={item.p2.deltaRp >= 0 ? "text-emerald-300" : "text-rose-300"}>
                      ({fmtDelta(item.p2.deltaRp)})
                    </span>
                  )}
                  <LivesHearts lives={item.p2.lives} />
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggle}
            className="px-btn inline-flex h-8 shrink-0 items-center gap-1 border border-cyan-400/35 bg-cyan-500/10 px-2.5 text-xs text-cyan-200 hover:bg-cyan-500/20"
          >
            {expanded ? (
              <>
                HIDE <ChevronUp size={13} />
              </>
            ) : (
              <>
                DETAILS <ChevronDown size={13} />
              </>
            )}
          </button>
        </div>

        {expanded && (
          <RoundsBreakdown rounds={item.rounds} p1Name={item.p1.username} p2Name={item.p2.username} />
        )}
      </div>
    );
  }

  if (item.kind !== "adventure") {
    return (
      <div className="border border-white/15 bg-[#0c172b] transition-colors hover:border-white/25">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/25 px-3 py-1.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <ModeBadge mode={item.kind} />
            <span className="font-bold text-amber-200">Voyage {item.dayKey}</span>
            {item.rank != null && <span className="text-cyan-300">· Rank #{item.rank}</span>}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-slate-300">
            <span>
              <Clock size={12} className="mr-1 inline text-cyan-300" />
              Completed <strong className="text-white">{formatDateTime(item.playedAt)}</strong>
            </span>
            <span className="text-slate-400">({formatRelative(item.playedAt, nowMs)})</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <CharacterPortrait characterId={item.characterId} size={38} dim={item.isGuest} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {item.isGuest ? (
                  <span className="font-pixel-display text-base text-slate-300">{item.username}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectPlayer(item.username)}
                    className="font-pixel-display text-base text-white hover:text-amber-300 hover:underline"
                  >
                    {item.username}
                  </button>
                )}
                {item.isGuest && (
                  <span className="border border-slate-500/40 bg-slate-700/40 px-1.5 py-0.5 text-[10px] text-slate-300">
                    GUEST
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300">
                Score <strong className="text-amber-300">{item.score}</strong> · Solved{" "}
                <strong className="text-emerald-300">{item.solved}/7</strong>
                {item.mistakes != null ? ` · ${item.mistakes} wrong tries` : ""}
              </p>
            </div>
          </div>

          {item.legs.length > 0 && (
            <button
              type="button"
              onClick={onToggle}
              className="px-btn inline-flex h-8 shrink-0 items-center gap-1 border border-cyan-400/35 bg-cyan-500/10 px-2.5 text-xs text-cyan-200 hover:bg-cyan-500/20"
            >
              {expanded ? (
                <>
                  HIDE <ChevronUp size={13} />
                </>
              ) : (
                <>
                  ANSWERS ({item.legs.length}) <ChevronDown size={13} />
                </>
              )}
            </button>
          )}
        </div>

        {expanded && item.legs.length > 0 && (
          <div className="divide-y divide-white/10 border-t border-white/10 bg-[#060b17]/90">
            {item.legs.map((leg) => (
              <div
                key={leg.questionIndex}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-xs sm:text-sm"
              >
                <span className="min-w-0 flex-1 text-slate-300">
                  <strong className="text-amber-200">Q{leg.questionIndex}.</strong> {leg.prompt}
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  {leg.answer ? (
                    <>
                      <strong className="text-white">{leg.answer}</strong>
                      <TierPill tier={leg.tier} />
                      <span className="text-amber-300">+{leg.points}</span>
                    </>
                  ) : (
                    <span className="text-rose-300">Expired (0)</span>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Adventure attempt
  const statusColor =
    item.status === "passed"
      ? "text-emerald-300 border-emerald-400/40 bg-emerald-500/15"
      : item.status === "failed"
        ? "text-rose-300 border-rose-400/40 bg-rose-500/15"
        : "text-amber-300 border-amber-400/40 bg-amber-500/15";

  return (
    <div className="border border-white/15 bg-[#0c172b] transition-colors hover:border-white/25">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/25 px-3 py-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <ModeBadge mode="adventure" />
          <span className="font-bold text-white">
            Level {item.level} · {item.levelName}
          </span>
          <span className={`border px-1.5 py-0.5 text-[10px] font-bold uppercase ${statusColor}`}>
            {item.status}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-slate-300">
          <span>
            <Clock size={12} className="mr-1 inline text-cyan-300" />
            <strong className="text-white">{formatDateTime(item.startedAt)}</strong>
            {" → "}
            <span className="text-slate-200">{formatClockOnly(item.endedAt)}</span>
          </span>
          <span className="border border-white/15 bg-white/5 px-1.5 py-0.5 tabular-nums text-cyan-200">
            {formatDuration(item.durationSec)}
          </span>
          <span className="text-slate-400">({formatRelative(item.endedAt, nowMs)})</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5">
        <div className="flex items-center gap-2.5">
          <CharacterPortrait characterId={item.characterId} size={38} />
          <div>
            <button
              type="button"
              onClick={() => onSelectPlayer(item.username)}
              className="font-pixel-display text-base text-white hover:text-amber-300 hover:underline"
            >
              {item.username}
            </button>
            <p className="text-xs text-slate-300">
              Score <strong className="text-amber-300">{item.score}</strong> · Solved{" "}
              <strong className="text-emerald-300">{item.solved}/7</strong>
            </p>
          </div>
        </div>

        {item.legs.length > 0 && (
          <button
            type="button"
            onClick={onToggle}
            className="px-btn inline-flex h-8 shrink-0 items-center gap-1 border border-cyan-400/35 bg-cyan-500/10 px-2.5 text-xs text-cyan-200 hover:bg-cyan-500/20"
          >
            {expanded ? (
              <>
                HIDE <ChevronUp size={13} />
              </>
            ) : (
              <>
                ANSWERS ({item.legs.length}) <ChevronDown size={13} />
              </>
            )}
          </button>
        )}
      </div>

      {expanded && item.legs.length > 0 && (
        <div className="divide-y divide-white/10 border-t border-white/10 bg-[#060b17]/90">
          {item.legs.map((leg) => (
            <div
              key={leg.questionIndex}
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-xs sm:text-sm"
            >
              <span className="min-w-0 flex-1 text-slate-300">
                <strong className="text-amber-200">Q{leg.questionIndex}.</strong> {leg.prompt}
              </span>
              <span className="flex shrink-0 items-center gap-1.5">
                {leg.correct ? (
                  <span className="text-emerald-300">✓ {leg.answer} (+{leg.points})</span>
                ) : (
                  <span className="text-rose-300">✕ Missed ({leg.attempts} tries)</span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MatchAnalyticsModal({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<AnalyticsTab>("live");
  const [modeFilter, setModeFilter] = useState<AnalyticsGameFilter>("all");
  const [timeWindow, setTimeWindow] = useState<AnalyticsTimeWindow>("all");
  const [playerInput, setPlayerInput] = useState("");
  const [appliedPlayer, setAppliedPlayer] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [showStaleTabs, setShowStaleTabs] = useState(false);

  const [data, setData] = useState<Pick<MatchAnalyticsResponse, "serverNow" | "livePulse" | "ongoing"> | null>(null);
  const [stats, setStats] = useState<Pick<MatchAnalyticsResponse, "summary" | "timeline"> | null>(null);
  const [history, setHistory] = useState<MatchAnalyticsResponse["pastGames"] | null>(null);
  const [pastItems, setPastItems] = useState<PastGameEntry[]>([]);
  const [loadingParts, setLoadingParts] = useState<Record<string, boolean>>({});
  const [loadingMore, setLoadingMore] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [nowTick, setNowTick] = useState(() => Date.now());
  const requests = useRef<Record<string, AbortController | undefined>>({});
  const currentPart = tab === "past" ? "history" : tab === "times" ? "stats" : "live";
  const loading = Boolean(loadingParts[currentPart]);
  const error = errors[currentPart] ?? "";

  // Debounce player search input
  useEffect(() => {
    const t = setTimeout(() => setAppliedPlayer(playerInput.trim()), 280);
    return () => clearTimeout(t);
  }, [playerInput]);

  const fetchAnalytics = useCallback(
    async (opts?: { forceFresh?: boolean; appendOffset?: number; background?: boolean }) => {
      if (tab === "players") return;
      const part = tab === "past" ? "history" : tab === "times" ? "stats" : "live";
      if (opts?.background && requests.current[part]) return;
      requests.current[part]?.abort();
      const controller = new AbortController();
      requests.current[part] = controller;
      const isAppend = part === "history" && typeof opts?.appendOffset === "number" && opts.appendOffset > 0;
      let timedOut = false;
      const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 20_000);
      if (isAppend) setLoadingMore(true);
      else {
        setLoadingParts(prev => ({ ...prev, [part]: true }));
        if (part === "history") setHistory(null);
      }
      setErrors(prev => ({ ...prev, [part]: "" }));
      try {
        const sp = new URLSearchParams({ part, mode: modeFilter, window: timeWindow });
        if (appliedPlayer) sp.set("player", appliedPlayer);
        if (isAppend && opts?.appendOffset) sp.set("offset", String(opts.appendOffset));
        if (opts?.forceFresh) sp.set("fresh", "1");
        const res = await voyageRequest<unknown>(`/api/analytics?${sp.toString()}`, "GET", undefined, controller.signal);
        if (requests.current[part] !== controller) return;
        if (part === "live") {
          const live = res as Pick<MatchAnalyticsResponse, "serverNow" | "livePulse" | "ongoing">;
          setData(live);
          setNowTick(live.serverNow);
        } else if (part === "history") {
          const page = res as MatchAnalyticsResponse["pastGames"];
          setHistory(page);
          if (isAppend) setPastItems(prev => {
            const seen = new Set(prev.map(p => p.id));
            return [...prev, ...page.items.filter(p => !seen.has(p.id))];
          });
          else setPastItems(page.items);
        } else setStats(res as Pick<MatchAnalyticsResponse, "summary" | "timeline">);
      } catch (e) {
        if (requests.current[part] !== controller) return;
        setErrors(prev => ({ ...prev, [part]: timedOut ? "This section is taking too long. Please try again." : e instanceof Error ? e.message : "Could not load match analytics." }));
        if (part === "live") setAutoRefresh(false);
      } finally {
        clearTimeout(timeout);
        if (requests.current[part] === controller) {
          delete requests.current[part];
          setLoadingParts(prev => ({ ...prev, [part]: false }));
          setLoadingMore(false);
        }
      }
    }, [tab, modeFilter, timeWindow, appliedPlayer],
  );

  // Each tab loads only what it needs. Slow all-time stats or history no longer
  // prevent the live view or player lookup from opening.
  useEffect(() => {
    const frame = requestAnimationFrame(() => { void fetchAnalytics(); });
    return () => cancelAnimationFrame(frame);
  }, [fetchAnalytics]);

  useEffect(() => {
    if (!autoRefresh || tab !== "live") return;
    const id = setInterval(() => {
      if (document.visibilityState !== "hidden") void fetchAnalytics({ background: true });
    }, 10_000);
    return () => clearInterval(id);
  }, [autoRefresh, fetchAnalytics, tab]);

  useEffect(() => () => {
    for (const controller of Object.values(requests.current)) controller?.abort();
    requests.current = {};
  }, []);

  // 1-second UI clock tick for live elapsed timers
  useEffect(() => {
    const id = setInterval(() => setNowTick((t) => t + 1000), 1000);
    return () => clearInterval(id);
  }, []);

  // Escape key closes modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        playClick();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function toggleExpand(id: string) {
    playClick();
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function jumpToPlayer(username: string) {
    playClick();
    setPlayerInput(username);
    setAppliedPlayer(username);
    setTab("past");
  }

  // Convert all-time UTC hour-of-day buckets into viewer's local clock hours (0..23)
  const localHoursOfDay = useMemo(() => {
    if (!stats) return [];
    const offsetMin = new Date().getTimezoneOffset(); // minutes behind UTC
    const map = new Map<number, { localHour: number; ranked: number; daily: number; adventure: number; total: number }>();
    for (let h = 0; h < 24; h++) {
      map.set(h, { localHour: h, ranked: 0, daily: 0, adventure: 0, total: 0 });
    }
    for (const b of stats.timeline.utcHoursOfDay) {
      const shiftedHours = Math.round(b.utcHour - offsetMin / 60);
      const localH = ((shiftedHours % 24) + 24) % 24;
      const cur = map.get(localH)!;
      cur.ranked += b.ranked;
      cur.daily += b.daily;
      cur.adventure += b.adventure;
      cur.total += b.total;
    }
    return Array.from(map.values()).sort((a, b) => a.localHour - b.localHour);
  }, [stats]);

  const peakLocalHour = useMemo(() => {
    if (!localHoursOfDay.length) return null;
    return localHoursOfDay.reduce((best, cur) => (cur.total > best.total ? cur : best), localHoursOfDay[0]);
  }, [localHoursOfDay]);

  const tzLabel = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "Local Time";
    } catch {
      return "Local Time";
    }
  }, []);

  const liveRanked = data?.ongoing.ranked.filter((m) => m.liveState === "live") ?? [];
  const staleRanked = data?.ongoing.ranked.filter((m) => m.liveState === "stale") ?? [];
  const liveOngoingTotal =
    (liveRanked.length) +
    (data?.ongoing.daily.length ?? 0) +
    (data?.ongoing.adventure.length ?? 0) +
    (data?.livePulse.inQueueCount ?? 0);

  return createPortal(
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-[#030712]/80 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          playClick();
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Match Stats and Analytics"
        className="px-box px-scan flex h-[92dvh] w-full max-w-5xl flex-col overflow-hidden border-2 border-amber-300/45 bg-[#091224] text-slate-100 shadow-2xl"
      >
        {/* Top Command Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/15 bg-[#0f1d38] px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center border border-amber-300/50 bg-amber-400/15 text-amber-300">
              <BarChart3 size={20} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-pixel-display text-lg tracking-wider text-amber-200 sm:text-xl">
                  MATCH STATS &amp; ANALYTICS
                </h2>
                <span className="border border-amber-400/40 bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-bold tracking-widest text-amber-200">
                  CAPTAIN LUFFY ONLY
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Live ongoing matches, full game history, player lookup &amp; play-time analytics ({tzLabel})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playClick();
                setAutoRefresh((v) => !v);
              }}
              className={`px-btn inline-flex h-8 items-center gap-1.5 border px-2.5 text-xs font-bold tracking-wider ${
                autoRefresh
                  ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                  : "border-white/20 bg-white/5 text-slate-300"
              }`}
              title="Toggle 10-second live auto-refresh"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  autoRefresh ? "animate-pulse bg-emerald-400" : "bg-slate-500"
                }`}
              />
              {autoRefresh ? "LIVE 10s" : "PAUSED"}
            </button>
            <button
              type="button"
              onClick={() => {
                playClick();
                void fetchAnalytics({ forceFresh: true });
              }}
              aria-label="Refresh analytics now"
              title="Refresh now"
              className="px-btn grid h-8 w-8 place-items-center border border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            </button>
            <button
              type="button"
              onClick={() => {
                playClick();
                onClose();
              }}
              aria-label="Close Match Stats and Analytics"
              className="px-btn grid h-8 w-8 place-items-center border border-white/20 bg-white/5 text-slate-200 hover:bg-rose-500/25 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Live Pulse Strip */}
        {data && (
          <div className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-white/10 bg-[#070e1d] px-3 py-2 text-xs sm:grid-cols-5 sm:px-4">
            <div className="border border-emerald-400/25 bg-emerald-500/[0.07] px-2.5 py-1.5">
              <p className="text-[10px] tracking-widest text-emerald-300/80">ONLINE NOW</p>
              <p className="font-pixel-display text-lg text-emerald-300">
                {data.livePulse.onlineTotal}{" "}
                <span className="font-sans text-xs text-slate-400">
                  ({data.livePulse.onlineCaptainsCount} cap · {data.livePulse.onlineGuestsCount} guest)
                </span>
              </p>
            </div>
            <div className="border border-rose-400/25 bg-rose-500/[0.07] px-2.5 py-1.5">
              <p className="text-[10px] tracking-widest text-rose-300/80">LIVE RANKED BATTLES</p>
              <p className="font-pixel-display text-lg text-rose-200">
                {data.livePulse.activeRankedLiveCount}{" "}
                <span className="font-sans text-xs text-slate-400">
                  ({data.livePulse.inQueueCount} in queue)
                </span>
              </p>
            </div>
            <div className="border border-amber-400/25 bg-amber-500/[0.07] px-2.5 py-1.5">
              <p className="text-[10px] tracking-widest text-amber-300/80">ACTIVE SOLO RUNS</p>
              <p className="font-pixel-display text-lg text-amber-200">
                {data.livePulse.activeDailyCount + data.livePulse.activeAdventureCount}{" "}
                <span className="font-sans text-xs text-slate-400">
                  ({data.livePulse.activeDailyCount} daily · {data.livePulse.activeAdventureCount} adv)
                </span>
              </p>
            </div>
            <div className="border border-cyan-400/25 bg-cyan-500/[0.07] px-2.5 py-1.5">
              <p className="text-[10px] tracking-widest text-cyan-300/80">LAST 24H GAMES</p>
              <p className="font-pixel-display text-lg text-cyan-200">
                {stats ? stats.summary.gamesLast24h.toLocaleString() : <button type="button" onClick={() => setTab("times")} className="text-sm underline">View stats</button>}{" "}
                <span className="font-sans text-xs text-slate-400">
                  {stats && `(${stats.summary.rankedLast24h} rk · ${stats.summary.dailyRunsLast24h + stats.summary.archiveRunsLast24h} dy)`}
                </span>
              </p>
            </div>
            <div className="col-span-2 border border-purple-400/25 bg-purple-500/[0.07] px-2.5 py-1.5 sm:col-span-1">
              <p className="text-[10px] tracking-widest text-purple-300/80">COMPLETED GAMES</p>
              <p className="font-pixel-display text-lg text-purple-200">
                {stats ? stats.summary.completedGamesTotal.toLocaleString() : <button type="button" onClick={() => setTab("times")} className="text-sm underline">View stats</button>}
              </p>
            </div>
          </div>
        )}

        {/* Navigation Tabs + Global Player Search */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0d182e] px-3 py-2 sm:px-4">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Analytics views">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "live"}
              onClick={() => {
                playClick();
                setTab("live");
              }}
              className={`px-btn inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-bold tracking-wider sm:text-sm ${
                tab === "live"
                  ? "border-amber-300 bg-amber-400/20 text-amber-200"
                  : "border-white/15 bg-white/5 text-slate-300 hover:text-white"
              }`}
            >
              <Activity size={15} /> ONGOING GAMES
              <span className="rounded-xs bg-emerald-500/30 px-1.5 py-0.5 text-xs text-emerald-200">
                {liveOngoingTotal}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "past"}
              onClick={() => {
                playClick();
                setTab("past");
              }}
              className={`px-btn inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-bold tracking-wider sm:text-sm ${
                tab === "past"
                  ? "border-amber-300 bg-amber-400/20 text-amber-200"
                  : "border-white/15 bg-white/5 text-slate-300 hover:text-white"
              }`}
            >
              <Clock size={15} /> PAST GAMES
              {history && (
                <span className="rounded-xs bg-white/15 px-1.5 py-0.5 text-xs text-slate-200">
                  {history.totalMatching.toLocaleString()}
                </span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "times"}
              onClick={() => {
                playClick();
                setTab("times");
              }}
              className={`px-btn inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-bold tracking-wider sm:text-sm ${
                tab === "times"
                  ? "border-amber-300 bg-amber-400/20 text-amber-200"
                  : "border-white/15 bg-white/5 text-slate-300 hover:text-white"
              }`}
            >
              <BarChart3 size={15} /> TIMES &amp; STATS
            </button>
            <button type="button" role="tab" aria-selected={tab === "players"} onClick={() => { playClick(); setTab("players"); }}
              className={`px-btn inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-bold tracking-wider sm:text-sm ${tab === "players" ? "border-amber-300 bg-amber-400/20 text-amber-200" : "border-white/15 bg-white/5 text-slate-300 hover:text-white"}`}>
              <Users size={15} /> PLAYER LOOKUP
            </button>
          </div>

          <div className={`relative min-w-[200px] flex-1 items-center sm:max-w-xs ${tab === "players" ? "hidden" : "flex"}`}>
            <Search size={14} className="pointer-events-none absolute left-2.5 text-slate-400" />
            <input
              type="search"
              value={playerInput}
              onChange={(e) => setPlayerInput(e.target.value)}
              placeholder="Filter by player username…"
              aria-label="Filter games by player username"
              className="h-9 w-full border border-white/20 bg-[#060c18] pl-8 pr-7 text-sm text-white placeholder:text-slate-500 focus:border-cyan-300 focus:outline-none"
            />
            {playerInput && (
              <button
                type="button"
                onClick={() => {
                  setPlayerInput("");
                  setAppliedPlayer("");
                }}
                aria-label="Clear player filter"
                className="absolute right-2 text-xs text-slate-400 hover:text-white"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Main Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
          {error && tab !== "players" && (
            <div role="alert" className="mb-3 border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-sm text-rose-200">
              {error} <button type="button" onClick={() => void fetchAnalytics({ forceFresh: true })} className="ml-2 underline underline-offset-2 hover:text-white">Try again</button>
            </div>
          )}

          {tab === "players" ? <PlayerLookup onViewGames={jumpToPlayer} /> : tab === "live" && !data ? (
            loading || !error ? <div className="py-16 text-center text-slate-300">Loading live match telemetry…</div> : null
          ) : tab === "past" && (!history || loading) ? (
            loading || !error ? <div className="py-16 text-center text-slate-300">Loading game history…</div> : null
          ) : tab === "times" && !stats ? (
            loading || !error ? <div className="py-16 text-center text-slate-300">Loading activity statistics…</div> : null
          ) : tab === "live" && data ? (
            <div className="space-y-5">
              {/* Online Captains & Matchmaking Queue */}
              <section className="border border-white/15 bg-[#0c172b] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-pixel-display text-base tracking-wider text-cyan-200">
                    <Users size={16} /> WHO IS ONLINE &amp; IN QUEUE RIGHT NOW
                  </h3>
                  <span className="text-xs text-slate-400">
                    Click any captain to view all their games
                  </span>
                </div>

                {data.livePulse.queuedPlayers.length > 0 && (
                  <div className="mt-2.5 border border-amber-300/35 bg-amber-400/[0.07] p-2.5">
                    <p className="text-xs font-bold tracking-wider text-amber-200">
                      🔍 SEARCHING IN RANKED QUEUE ({data.livePulse.queuedPlayers.length})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {data.livePulse.queuedPlayers.map((q) => (
                        <button
                          key={q.accountId}
                          type="button"
                          onClick={() => jumpToPlayer(q.username)}
                          className="flex items-center gap-2 border border-amber-300/40 bg-[#091224] px-2.5 py-1 text-left text-xs hover:border-amber-200"
                        >
                          <CharacterPortrait characterId={q.characterId} size={26} />
                          <div>
                            <span className="font-bold text-white">{q.username}</span>{" "}
                            <span className="text-cyan-300">{q.rankPoints} RP</span>
                            <div className="text-[11px] text-amber-200/90">
                              Queued {formatClockOnly(q.queuedAt)} ({formatRelative(q.queuedAt, nowTick)})
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {data.livePulse.onlineCaptains.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-400">No signed-in captains active in the last 3 minutes.</p>
                ) : (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {data.livePulse.onlineCaptains.map((c) => (
                      <button
                        key={c.accountId}
                        type="button"
                        onClick={() => jumpToPlayer(c.username)}
                        className={`inline-flex items-center gap-1.5 border px-2 py-1 text-xs transition hover:border-cyan-300 ${
                          c.inMatch
                            ? "border-rose-400/45 bg-rose-500/15 text-white"
                            : c.inQueue
                              ? "border-amber-400/45 bg-amber-500/15 text-white"
                              : "border-white/15 bg-white/[0.04] text-slate-200"
                        }`}
                        title={`Last active ${formatClockOnly(c.lastSeenAt)}`}
                      >
                        <CharacterPortrait characterId={c.characterId} size={22} />
                        <span className="font-medium">{c.username}</span>
                        <span className="text-[11px] text-cyan-300">{c.rankPoints} RP</span>
                        {c.inMatch && <span className="text-[10px] font-bold text-rose-300">⚔ IN BATTLE</span>}
                        {!c.inMatch && c.inQueue && (
                          <span className="text-[10px] font-bold text-amber-300">🔍 QUEUE</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Ongoing Ranked Battles */}
              <section>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-pixel-display text-base tracking-wider text-rose-200">
                    <Swords size={16} /> ONGOING RANKED BATTLES ({liveRanked.length})
                  </h3>
                  {staleRanked.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowStaleTabs((v) => !v)}
                      className="text-xs text-slate-400 underline hover:text-slate-200"
                    >
                      {showStaleTabs ? "Hide" : "Show"} {staleRanked.length} idle/unclosed match{" "}
                      {staleRanked.length === 1 ? "tab" : "tabs"}
                    </button>
                  )}
                </div>

                {liveRanked.length === 0 ? (
                  <div className="border border-white/10 bg-[#0c172b]/60 px-4 py-5 text-center text-sm text-slate-400">
                    No active Ranked battles right this second. Any new battle appears here automatically within 5s.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {liveRanked.map((g) => (
                      <OngoingRankedCard
                        key={g.id}
                        game={g}
                        nowMs={nowTick}
                        expanded={Boolean(expandedIds[g.id])}
                        onToggle={() => toggleExpand(g.id)}
                        onSelectPlayer={jumpToPlayer}
                      />
                    ))}
                  </div>
                )}

                {showStaleTabs && staleRanked.length > 0 && (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs tracking-wider text-amber-300/80">
                      IDLE / UNCLOSED BATTLE TABS (waiting for next client ping to settle):
                    </p>
                    {staleRanked.map((g) => (
                      <OngoingRankedCard
                        key={g.id}
                        game={g}
                        nowMs={nowTick}
                        expanded={Boolean(expandedIds[g.id])}
                        onToggle={() => toggleExpand(g.id)}
                        onSelectPlayer={jumpToPlayer}
                      />
                    ))}
                  </div>
                )}
              </section>

              {/* Ongoing Solo Runs (Daily Voyages + Adventure) */}
              <section className="grid gap-4 lg:grid-cols-2">
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-pixel-display text-base tracking-wider text-amber-200">
                      ☀ ONGOING DAILY VOYAGES ({data.ongoing.daily.length})
                    </h3>
                    <span className="text-xs text-slate-400">
                      {data.livePulse.solvesLast5m} voyage answers in last 5m (incl. guests)
                    </span>
                  </div>
                  {data.ongoing.daily.length === 0 ? (
                    <div className="border border-white/10 bg-[#0c172b]/60 px-3 py-4 text-center text-xs text-slate-400">
                      No signed-in captains mid-Daily Voyage right now.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {data.ongoing.daily.map((d) => (
                        <div
                          key={`${d.accountId}:${d.dayKey}`}
                          className="flex flex-wrap items-center justify-between gap-2 border border-amber-300/30 bg-[#0c172b] px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <CharacterPortrait characterId={d.characterId} size={34} />
                            <div>
                              <button
                                type="button"
                                onClick={() => jumpToPlayer(d.username)}
                                className="font-pixel-display text-sm text-white hover:text-amber-300 hover:underline"
                              >
                                {d.username}
                              </button>
                              <p className="text-slate-300">
                                Q{d.currentQuestion}/7 · Score <strong className="text-amber-300">{d.runningScore}</strong> ·{" "}
                                {d.solvedCount} solved
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            {d.timerActive && (
                              <span className="mb-0.5 inline-block border border-emerald-400/50 bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">
                                ⏱ ANSWERING NOW
                              </span>
                            )}
                            <p className="text-slate-300">Started {formatClockOnly(d.startedAt)}</p>
                            <p className="text-slate-400">{formatRelative(d.lastActivityAt, nowTick)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 font-pixel-display text-base tracking-wider text-emerald-200">
                    <Compass size={15} /> ONGOING ADVENTURE RUNS ({data.ongoing.adventure.length})
                  </h3>
                  {data.ongoing.adventure.length === 0 ? (
                    <div className="border border-white/10 bg-[#0c172b]/60 px-3 py-4 text-center text-xs text-slate-400">
                      No captains mid-Adventure level right now.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {data.ongoing.adventure.map((a) => (
                        <div
                          key={a.id}
                          className="flex flex-wrap items-center justify-between gap-2 border border-emerald-300/30 bg-[#0c172b] px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <CharacterPortrait characterId={a.characterId} size={34} />
                            <div>
                              <button
                                type="button"
                                onClick={() => jumpToPlayer(a.username)}
                                className="font-pixel-display text-sm text-white hover:text-amber-300 hover:underline"
                              >
                                {a.username}
                              </button>
                              <p className="text-slate-300">
                                Lv.{a.level} {a.levelName} · Q{a.cursor}/7 ·{" "}
                                <strong className="text-amber-300">{a.score} pts</strong>
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            {a.timerActive && (
                              <span className="mb-0.5 inline-block border border-emerald-400/50 bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">
                                ⏱ ANSWERING NOW
                              </span>
                            )}
                            <p className="text-slate-300">Started {formatClockOnly(a.startedAt)}</p>
                            <p className="text-slate-400">{formatRelative(a.updatedAt, nowTick)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </div>
          ) : tab === "past" && history ? (
            <div className="space-y-3">
              {/* Filter Controls */}
              <div className="space-y-2 border border-white/15 bg-[#0c172b] p-2.5">
                <div className="flex flex-wrap gap-1">
                  {FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        setModeFilter(opt.id);
                      }}
                      className={`px-2 py-1 text-xs font-bold tracking-wider transition ${
                        modeFilter === opt.id
                          ? "border border-cyan-300 bg-cyan-400/20 text-cyan-100"
                          : "border border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="mr-1 text-slate-400">WHEN:</span>
                    {WINDOW_OPTIONS.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          playClick();
                          setTimeWindow(w.id);
                        }}
                        className={`px-2 py-0.5 font-bold tracking-wider ${
                          timeWindow === w.id
                            ? "border border-amber-300 bg-amber-400/20 text-amber-200"
                            : "border border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-slate-300">
                    Showing <strong className="text-white">{pastItems.length}</strong> of{" "}
                    <strong className="text-amber-200">{history.totalMatching.toLocaleString()}</strong> games
                    {appliedPlayer ? (
                      <>
                        {" "}
                        matching <strong className="text-cyan-300">&ldquo;{appliedPlayer}&rdquo;</strong>
                      </>
                    ) : null}
                  </span>
                </div>
              </div>

              {pastItems.length === 0 ? (
                <div className="border border-white/10 bg-[#0c172b]/60 px-4 py-10 text-center text-sm text-slate-400">
                  No completed games match the current filter.
                </div>
              ) : (
                <div className="space-y-2">
                  {pastItems.map((item) => (
                    <PastGameCard
                      key={item.id}
                      item={item}
                      nowMs={nowTick}
                      expanded={Boolean(expandedIds[item.id])}
                      onToggle={() => toggleExpand(item.id)}
                      onSelectPlayer={jumpToPlayer}
                    />
                  ))}
                </div>
              )}

              {history.hasMore && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => {
                      playClick();
                      void fetchAnalytics({ appendOffset: pastItems.length });
                    }}
                    className="px-btn h-10 border border-amber-300/50 bg-amber-400/20 px-6 font-pixel-display text-sm tracking-wider text-amber-200 hover:bg-amber-400/30 disabled:opacity-50"
                  >
                    {loadingMore ? "LOADING MORE…" : "LOAD MORE GAMES ▸"}
                  </button>
                </div>
              )}
            </div>
          ) : stats ? (
            /* TIMES & STATS TAB */
            <div className="space-y-5">
              {/* Detailed Breakdown Cards */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="border border-rose-400/30 bg-[#0c172b] p-3">
                  <h3 className="font-pixel-display text-sm tracking-wider text-rose-200">⚔ RANKED BATTLES</h3>
                  <p className="mt-1 font-pixel-display text-2xl text-white">
                    {stats.summary.rankedFinishedTotal.toLocaleString()}{" "}
                    <span className="font-sans text-xs text-slate-400">completed</span>
                  </p>
                  <div className="mt-2 space-y-1 text-xs text-slate-300">
                    <div className="flex justify-between">
                      <span>PvP Ranked Finished:</span>
                      <strong className="text-white">{stats.summary.rankedPvpFinished.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Friendly Duels:</span>
                      <strong className="text-white">{stats.summary.rankedFriendlyFinished.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Marine Bot Battles:</span>
                      <strong className="text-white">{stats.summary.rankedBotFinished.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Unique Ranked Captains:</span>
                      <strong className="text-cyan-300">{stats.summary.rankedUniquePlayers.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Avg Match Duration:</span>
                      <strong className="text-amber-200">{formatDuration(stats.summary.rankedAvgDurationSec)}</strong>
                    </div>
                  </div>
                </div>

                <div className="border border-amber-400/30 bg-[#0c172b] p-3">
                  <h3 className="font-pixel-display text-sm tracking-wider text-amber-200">☀ DAILY &amp; ARCHIVE</h3>
                  <p className="mt-1 font-pixel-display text-2xl text-white">
                    {(stats.summary.dailyRunsTotal + stats.summary.archiveRunsTotal).toLocaleString()}
                  </p>
                  <div className="mt-2 space-y-1 text-xs text-slate-300">
                    <div className="flex justify-between">
                      <span>Daily Voyages (All):</span>
                      <strong className="text-white">{stats.summary.dailyRunsTotal.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Signed-in Captains:</span>
                      <strong className="text-emerald-300">{stats.summary.dailyRunsSignedIn.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Guest Voyages:</span>
                      <strong className="text-slate-200">{stats.summary.dailyRunsGuest.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Archive Replays:</span>
                      <strong className="text-purple-300">{stats.summary.archiveRunsTotal.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Last 24 Hours:</span>
                      <strong className="text-cyan-300">{stats.summary.dailyRunsLast24h.toLocaleString()}</strong>
                    </div>
                  </div>
                </div>

                <div className="border border-emerald-400/30 bg-[#0c172b] p-3">
                  <h3 className="font-pixel-display text-sm tracking-wider text-emerald-200">🧭 ADVENTURE &amp; CREW</h3>
                  <p className="mt-1 font-pixel-display text-2xl text-white">
                    {stats.summary.captainsTotal.toLocaleString()}{" "}
                    <span className="font-sans text-xs text-slate-400">registered captains</span>
                  </p>
                  <div className="mt-2 space-y-1 text-xs text-slate-300">
                    <div className="flex justify-between">
                      <span>Adventure Attempts:</span>
                      <strong className="text-white">{stats.summary.adventureAttemptsTotal.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Adventure Passed:</span>
                      <strong className="text-emerald-300">{stats.summary.adventurePassedTotal.toLocaleString()}</strong>
                    </div>
                    {peakLocalHour && peakLocalHour.total > 0 && (
                      <div className="flex justify-between pt-1 text-amber-200">
                        <span>Peak Play Window:</span>
                        <strong>{formatHourRange(peakLocalHour.localHour)}</strong>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Last 24 Hours Hour-by-Hour Chart */}
              <section className="border border-white/15 bg-[#0c172b] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-pixel-display text-base tracking-wider text-cyan-200">
                      LAST 24 HOURS · HOUR-BY-HOUR GAME ACTIVITY
                    </h3>
                    <p className="text-xs text-slate-400">
                      Exact local hours ({tzLabel}) showing when Ranked Battles, Voyages &amp; Adventure runs occurred
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1 text-rose-300">
                      <i className="inline-block h-2.5 w-2.5 bg-rose-400" /> Ranked
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <i className="inline-block h-2.5 w-2.5 bg-amber-400" /> Daily/Archive
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <i className="inline-block h-2.5 w-2.5 bg-emerald-400" /> Adventure
                    </span>
                  </div>
                </div>

                {(() => {
                  const max24 = Math.max(1, ...stats.timeline.last24Hours.map((b) => b.total));
                  return (
                    <div className="mt-3 grid grid-cols-12 gap-1 sm:grid-cols-24">
                      {stats.timeline.last24Hours.map((b) => {
                        const d = new Date(b.hourStartIso);
                        const lbl = formatHourLabel(d.getHours());
                        const rkH = Math.round((b.ranked / max24) * 96);
                        const dyH = Math.round((b.daily / max24) * 96);
                        const adH = Math.round((b.adventure / max24) * 96);
                        return (
                          <div
                            key={b.hourStartIso}
                            title={`${d.toLocaleString([], { month: "short", day: "numeric", hour: "numeric" })}: ${b.total} total (${b.ranked} Ranked, ${b.daily} Daily, ${b.adventure} Adv)`}
                            className="flex flex-col items-center"
                          >
                            <span className="mb-1 text-[10px] tabular-nums text-slate-300">
                              {b.total > 0 ? b.total : ""}
                            </span>
                            <div className="flex h-24 w-full flex-col justify-end border border-white/10 bg-[#070d19] p-0.5">
                              {adH > 0 && <div style={{ height: adH }} className="w-full bg-emerald-400" />}
                              {dyH > 0 && <div style={{ height: dyH }} className="w-full bg-amber-400" />}
                              {rkH > 0 && <div style={{ height: rkH }} className="w-full bg-rose-400" />}
                            </div>
                            <span className="mt-1 text-[10px] text-slate-400">{lbl}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </section>

              {/* All-Time Peak Hours of Day */}
              <section className="border border-white/15 bg-[#0c172b] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-pixel-display text-base tracking-wider text-amber-200">
                      ALL-TIME GAMES BY HOUR OF DAY ({tzLabel})
                    </h3>
                    <p className="text-xs text-slate-400">
                      Shows what clock times players are most active across all days
                    </p>
                  </div>
                  {peakLocalHour && peakLocalHour.total > 0 && (
                    <span className="border border-amber-300/40 bg-amber-400/15 px-2 py-0.5 text-xs font-bold text-amber-200">
                      Peak: {formatHourRange(peakLocalHour.localHour)} ({peakLocalHour.total.toLocaleString()} games)
                    </span>
                  )}
                </div>

                {(() => {
                  const maxHr = Math.max(1, ...localHoursOfDay.map((b) => b.total));
                  return (
                    <div className="mt-3 grid grid-cols-12 gap-1 sm:grid-cols-24">
                      {localHoursOfDay.map((b) => {
                        const rkH = Math.round((b.ranked / maxHr) * 88);
                        const dyH = Math.round((b.daily / maxHr) * 88);
                        const adH = Math.round((b.adventure / maxHr) * 88);
                        return (
                          <div
                            key={b.localHour}
                            title={`${formatHourRange(b.localHour)}: ${b.total} total (${b.ranked} Ranked, ${b.daily} Daily, ${b.adventure} Adv)`}
                            className="flex flex-col items-center"
                          >
                            <span className="mb-1 text-[10px] tabular-nums text-slate-300">
                              {b.total > 0 ? b.total : ""}
                            </span>
                            <div className="flex h-22 w-full flex-col justify-end border border-white/10 bg-[#070d19] p-0.5">
                              {adH > 0 && <div style={{ height: adH }} className="w-full bg-emerald-400" />}
                              {dyH > 0 && <div style={{ height: dyH }} className="w-full bg-amber-400" />}
                              {rkH > 0 && <div style={{ height: rkH }} className="w-full bg-rose-400" />}
                            </div>
                            <span className="mt-1 text-[10px] text-slate-400">{formatHourLabel(b.localHour)}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </section>

              {/* Last 14 Days Daily Breakdown */}
              <section className="border border-white/15 bg-[#0c172b] p-3">
                <h3 className="font-pixel-display text-base tracking-wider text-slate-100">
                  LAST 14 DAYS · DAILY GAME VOLUME (ET)
                </h3>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="border-b border-white/15 text-slate-400">
                      <tr>
                        <th className="py-1.5 pr-3">Date</th>
                        <th className="py-1.5 px-3 text-right text-rose-300">Ranked Battles</th>
                        <th className="py-1.5 px-3 text-right text-amber-300">Daily + Archive</th>
                        <th className="py-1.5 px-3 text-right text-emerald-300">Adventure</th>
                        <th className="py-1.5 pl-3 text-right text-white">Total Games</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {[...stats.timeline.last14Days].reverse().map((d) => (
                        <tr key={d.day} className="hover:bg-white/[0.03]">
                          <td className="py-1.5 pr-3 font-medium text-slate-200">{d.day}</td>
                          <td className="py-1.5 px-3 text-right tabular-nums text-rose-200">
                            {d.ranked.toLocaleString()}
                          </td>
                          <td className="py-1.5 px-3 text-right tabular-nums text-amber-200">
                            {d.daily.toLocaleString()}
                          </td>
                          <td className="py-1.5 px-3 text-right tabular-nums text-emerald-200">
                            {d.adventure.toLocaleString()}
                          </td>
                          <td className="py-1.5 pl-3 text-right font-bold tabular-nums text-white">
                            {d.total.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Creator-only button: strictly invisible (`null`) for every guest and every captain except `"luffy"`.
 */
export default function MatchAnalyticsButton({
  captain,
  variant = "ranked",
}: {
  captain: Captain | null | undefined;
  variant?: "ranked" | "daily-desktop" | "daily-mobile" | "adventure";
}) {
  const [open, setOpen] = useState(false);

  if (!isCreatorUsername(captain?.username)) {
    return null;
  }

  const openModal = () => {
    playClick();
    setOpen(true);
  };

  return (
    <>
      {variant === "ranked" && (
        <button
          type="button"
          onClick={openModal}
          aria-haspopup="dialog"
          aria-expanded={open}
          title="Creator Match Stats & Analytics"
          className="px-btn inline-flex h-9 items-center gap-1.5 border border-amber-300/55 bg-amber-400/15 px-2.5 font-pixel-display text-xs tracking-wider text-amber-200 hover:border-amber-200 hover:bg-amber-400/25 sm:px-3 sm:text-sm"
        >
          <BarChart3 size={15} className="text-amber-300" />
          <span className="hidden sm:inline">MATCH STATS</span>
          <span className="sm:hidden">STATS</span>
        </button>
      )}

      {variant === "daily-desktop" && (
        <button
          type="button"
          onClick={openModal}
          aria-haspopup="dialog"
          aria-expanded={open}
          title="Creator Match Stats & Analytics"
          className="px-btn inline-flex h-7 items-center gap-1.5 border border-amber-300/60 bg-[#1c2842] px-2.5 text-xs font-bold tracking-wider text-amber-200 hover:border-amber-200 hover:bg-[#263659]"
        >
          <BarChart3 size={13} className="text-amber-300" />
          <span>MATCH STATS</span>
        </button>
      )}

      {variant === "daily-mobile" && (
        <button
          type="button"
          onClick={openModal}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label="Match Stats and Analytics"
          title="Creator Match Stats & Analytics"
          className="px-btn inline-flex h-9 shrink-0 items-center gap-1 border-2 border-amber-300/55 bg-[#122039]/95 px-2 text-xs font-bold text-amber-200"
        >
          <BarChart3 size={15} className="text-amber-300" />
          <span>STATS</span>
        </button>
      )}

      {variant === "adventure" && (
        <button
          type="button"
          onClick={openModal}
          aria-haspopup="dialog"
          aria-expanded={open}
          title="Creator Match Stats & Analytics"
          className="px-btn inline-flex h-9 items-center gap-1.5 border border-amber-300/55 bg-amber-400/15 px-2.5 font-pixel-display text-xs tracking-wider text-amber-200 hover:border-amber-200 hover:bg-amber-400/25"
        >
          <BarChart3 size={15} className="text-amber-300" />
          <span>MATCH STATS</span>
        </button>
      )}

      {open && <MatchAnalyticsModal onClose={() => setOpen(false)} />}
    </>
  );
}
