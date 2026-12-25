"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { TIER_CONFIG } from "@/data/tiers";
import type { inspectPlayer } from "@/lib/player-lookup-server";
import { voyageRequest } from "@/lib/voyage-client";

type Json<T> = T extends Date ? string : T extends (infer U)[] ? Json<U>[] : T extends object ? { [K in keyof T]: Json<T[K]> } : T;
type Player = Json<Awaited<ReturnType<typeof inspectPlayer>>>;
type Match = { id: string; username: string };
type ModAction = "banRanked" | "unbanRanked" | "resetRanked" | "banAndResetRanked";
type MatchFilter = "all" | "ranked" | "bot" | "friendly" | "forfeit";

const date = (value: string | null | undefined) => (value ? new Date(value).toLocaleString() : "—");
const fmtMs = (ms: number | null | undefined) =>
  ms == null ? "—" : `${ms}ms (${(ms / 1000).toFixed(2)}s)`;
const signed = (n: number) => (n > 0 ? `+${n.toLocaleString()}` : n.toLocaleString());
const panel = "border border-white/15 bg-[#0c172b] p-3";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={panel}>
      <h3 className="mb-2 font-pixel-display text-base tracking-wide text-amber-200">{title}</h3>
      {children}
    </section>
  );
}

function Items({ children, empty }: { children: ReactNode[]; empty: string }) {
  return children.length ? (
    <ul className="max-h-56 space-y-1 overflow-y-auto pr-1 text-sm text-slate-300">{children}</ul>
  ) : (
    <p className="text-sm text-slate-400">{empty}</p>
  );
}

export default function PlayerLookup({ onViewGames }: { onViewGames: (username: string) => void }) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [searched, setSearched] = useState(false);
  const [player, setPlayer] = useState<Player | null>(null);
  const [busy, setBusy] = useState(false);
  const [modBusy, setModBusy] = useState(false);
  const [error, setError] = useState("");
  const [modNotice, setModNotice] = useState("");
  const [banReason, setBanReason] = useState("Caught you cheating. Did you really think I wouldn't notice? :)");
  const [confirmMod, setConfirmMod] = useState<ModAction | null>(null);
  const [auditTab, setAuditTab] = useState<"recent" | "fastest">("recent");
  const [matchFilter, setMatchFilter] = useState<MatchFilter>("all");
  const [oppSearch, setOppSearch] = useState("");
  const [expandedMatchIds, setExpandedMatchIds] = useState<Record<string, boolean>>({});
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [issuedResetCode, setIssuedResetCode] = useState<{ code: string; expiresAt: string } | null>(null);
  const [copiedResetKind, setCopiedResetKind] = useState<"code" | "instructions" | null>(null);
  const seq = useRef(0);
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      seq.current++;
      activeRequest.current?.abort();
    },
    [],
  );

  async function read<T>(path: string): Promise<T> {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15_000);
    try {
      return await voyageRequest<T>(path, "GET", undefined, controller.signal);
    } catch (error) {
      if (timedOut) throw new Error("Player lookup is taking too long. Please try again.");
      throw error;
    } finally {
      clearTimeout(timeout);
      if (activeRequest.current === controller) activeRequest.current = null;
    }
  }

  async function search(e: FormEvent) {
    e.preventDefault();
    const request = ++seq.current;
    setBusy(true);
    setError("");
    setModNotice("");
    setConfirmMod(null);
    setIssuedResetCode(null);
    setCopiedResetKind(null);
    setPlayer(null);
    setMatches([]);
    setSearched(false);
    try {
      const data = await read<{ players: Match[]; hasMore: boolean }>(`/api/analytics/players?q=${encodeURIComponent(query.trim())}`);
      if (seq.current !== request) return;
      setMatches(data.players);
      setHasMore(data.hasMore);
      setSearched(true);
    } catch (e) {
      if (seq.current === request) setError(e instanceof Error ? e.message : "Search failed.");
    } finally {
      if (seq.current === request) setBusy(false);
    }
  }

  async function select(id: string) {
    const request = ++seq.current;
    setBusy(true);
    setError("");
    setModNotice("");
    setConfirmMod(null);
    setIssuedResetCode(null);
    setCopiedResetKind(null);
    setExpandedMatchIds({});
    setMatchFilter("all");
    setOppSearch("");
    setPlayer(null);
    try {
      const data = await read<{ player: Player }>(`/api/analytics/players?id=${encodeURIComponent(id)}`);
      if (seq.current === request) {
        setPlayer(data.player);
        if (data.player.rankedAudit.ban.reason) {
          setBanReason(data.player.rankedAudit.ban.reason);
        }
      }
    } catch (e) {
      if (seq.current === request) setError(e instanceof Error ? e.message : "Player lookup failed.");
    } finally {
      if (seq.current === request) setBusy(false);
    }
  }

  async function moderate(action: ModAction) {
    if (!player || modBusy) return;
    setModBusy(true);
    setError("");
    setModNotice("");
    try {
      const data = await voyageRequest<{ player: Player }>("/api/analytics/players", "POST", {
        targetId: player.account.id,
        action,
        reason: banReason.trim(),
      });
      setPlayer(data.player);
      setConfirmMod(null);
      window.dispatchEvent(new Event("luffillion:moderation-changed"));
      setModNotice(
        action === "banRanked"
          ? `${data.player.account.username} is now suspended from Ranked play and hidden from leaderboards.`
          : action === "unbanRanked"
            ? `${data.player.account.username}'s Ranked suspension was lifted.`
            : action === "banAndResetRanked"
              ? `${data.player.account.username} was suspended from Ranked and their Ranked RP, bounty, and Colosseum wins were wiped.`
              : `${data.player.account.username}'s Ranked RP, bounty, and Colosseum wins were wiped.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Moderation action failed.");
    } finally {
      setModBusy(false);
    }
  }

  function toggleMatchRounds(matchId: string) {
    setExpandedMatchIds((prev) => ({ ...prev, [matchId]: !prev[matchId] }));
  }

  async function issueRecoveryCodeForPlayer() {
    if (!player || recoveryBusy) return;
    setRecoveryBusy(true);
    setError("");
    setModNotice("");
    setCopiedResetKind(null);
    try {
      const data = await voyageRequest<{
        player: Player;
        issuedRecoveryCode: { code: string; codeHint: string; expiresAt: string };
      }>("/api/analytics/players", "POST", {
        targetId: player.account.id,
        action: "issueRecoveryCode",
      });
      setPlayer(data.player);
      setIssuedResetCode({
        code: data.issuedRecoveryCode.code,
        expiresAt: data.issuedRecoveryCode.expiresAt,
      });
      setModNotice(`Generated a single-use 24-hour password reset code for ${data.player.account.username}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate recovery code.");
    } finally {
      setRecoveryBusy(false);
    }
  }

  async function revokeRecoveryCodeForPlayer() {
    if (!player || recoveryBusy) return;
    setRecoveryBusy(true);
    setError("");
    setModNotice("");
    try {
      const data = await voyageRequest<{ player: Player }>("/api/analytics/players", "POST", {
        targetId: player.account.id,
        action: "revokeRecoveryCode",
      });
      setPlayer(data.player);
      setIssuedResetCode(null);
      setCopiedResetKind(null);
      setModNotice(`Revoked active recovery code for ${data.player.account.username}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to revoke recovery code.");
    } finally {
      setRecoveryBusy(false);
    }
  }

  async function copyResetValue(kind: "code" | "instructions", text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedResetKind(kind);
      window.setTimeout(() => setCopiedResetKind((prev) => (prev === kind ? null : prev)), 2200);
    } catch {
      setError("Clipboard copy failed — select and copy the code manually.");
    }
  }

  const audit = player?.rankedAudit;
  const telemetry = player?.rankedTelemetry;
  const auditSamples = audit ? (auditTab === "fastest" ? audit.fastestRounds : audit.recentRounds) : [];

  const filteredMatches = (telemetry?.matchHistory ?? []).filter((m) => {
    if (matchFilter === "ranked" && m.mode !== "ranked") return false;
    if (matchFilter === "bot" && m.mode !== "bot") return false;
    if (matchFilter === "friendly" && m.mode !== "friendly") return false;
    if (matchFilter === "forfeit" && m.reason !== "forfeit") return false;
    if (oppSearch.trim()) {
      const q = oppSearch.trim().toLowerCase();
      if (
        !m.opponentUsername.toLowerCase().includes(q) &&
        !m.opponentCardName.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="space-y-3">
      <div className={panel}>
        <h3 className="font-pixel-display text-lg text-amber-200">PLAYER LOOKUP</h3>
        <p className="mt-1 text-sm text-slate-300">
          Search any captain by username to inspect their complete opponent history, RP sources, response-time audit, ledgers, and account progress.
        </p>
        <form onSubmit={search} className="mt-3 flex gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={24}
            aria-label="Search captain username"
            placeholder="Enter username…"
            className="h-10 min-w-0 flex-1 border border-white/20 bg-[#060c18] px-3 text-base text-white focus:border-cyan-300 focus:outline-none"
          />
          <button type="submit" disabled={busy} className="px-btn h-10 border border-amber-300/50 bg-amber-400/20 px-4 text-sm text-amber-200 disabled:opacity-50">
            SEARCH
          </button>
        </form>
        {error && (
          <p role="alert" className="mt-2 text-sm text-rose-300">
            {error}
          </p>
        )}
        {modNotice && (
          <p role="status" className="mt-2 text-sm text-emerald-300">
            {modNotice}
          </p>
        )}
        {busy && (
          <p role="status" className="mt-2 text-sm text-slate-300">
            Loading…
          </p>
        )}
        {searched && !busy && (
          <div className="mt-3 flex flex-wrap gap-2" aria-label="Search results">
            {matches.length === 0 ? (
              <p className="text-sm text-slate-400">No captains found.</p>
            ) : (
              matches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => void select(m.id)}
                  className="border border-cyan-500/40 bg-cyan-900/20 px-3 py-1 text-sm text-cyan-100 hover:bg-cyan-800/40"
                >
                  {m.username}
                </button>
              ))
            )}
            {hasMore && <p className="w-full text-sm text-slate-400">Showing the first 20 matches. Refine your search for more.</p>}
          </div>
        )}
      </div>

      {player && audit && telemetry && (
        <>
          {/* 1. Account Overview */}
          <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-pixel-display text-xl text-white">{player.account.username}</h3>
                {audit.ban.banned && (
                  <span className="inline-flex items-center gap-1 border border-rose-400/80 bg-rose-950/70 px-2 py-0.5 font-pixel-display text-xs tracking-wider text-rose-200">
                    ⛔ SUSPENDED FROM RANKED
                  </span>
                )}
                {!audit.ban.banned && audit.verdict === "flagged" && (
                  <span className="inline-flex items-center gap-1 border border-rose-400/80 bg-rose-950/60 px-2 py-0.5 font-pixel-display text-xs tracking-wider text-rose-200">
                    ⚠ FLAGGED FAIR-PLAY ALERT
                  </span>
                )}
                {!audit.ban.banned && audit.verdict === "suspicious" && (
                  <span className="inline-flex items-center gap-1 border border-amber-300/70 bg-amber-950/60 px-2 py-0.5 font-pixel-display text-xs tracking-wider text-amber-200">
                    ⚠ SUSPICIOUS TELEMETRY
                  </span>
                )}
                {player.achievements.some((a) => a.id === "colosseum-champion") && (
                  <span className="inline-flex items-center gap-1 border border-amber-200/90 bg-gradient-to-r from-[#6d0d1d] via-[#be1b36] to-[#92400e] px-2 py-0.5 font-pixel-display text-xs tracking-wider text-amber-100">
                    ✦ COLOSSEUM TOURNAMENT WINNER
                  </span>
                )}
                {player.adventureCompleted >= 100 && (
                  <span className="inline-flex items-center gap-1 border border-cyan-200/70 bg-cyan-950/60 px-2 py-0.5 font-pixel-display text-xs tracking-wider text-cyan-100">
                    ✦ REACHED LAUGH TALE
                  </span>
                )}
                {player.streaksAndHonors.dailyTop1Count > 0 && (
                  <span className="inline-flex items-center gap-1 border border-amber-300/60 bg-amber-950/50 px-2 py-0.5 font-pixel-display text-xs tracking-wider text-amber-200">
                    👑 {player.streaksAndHonors.dailyTop1Count}× MOST WANTED #1
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onViewGames(player.account.username)}
                className="border border-cyan-400/40 bg-cyan-900/30 px-3 py-1 text-sm text-cyan-100"
              >
                VIEW GAME HISTORY ▸
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              ID: <code className="text-slate-300">{player.account.id}</code> · Joined {date(player.account.createdAt)} · Equipped{" "}
              <strong className="text-slate-200">{player.account.character}</strong> · Active sessions:{" "}
              <strong className="text-slate-200">{player.account.activeSessionsCount}</strong>
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              <div>
                Ranked points: <strong className="text-amber-200">{(player.ranked?.points ?? 0).toLocaleString()} RP</strong>
              </div>
              <div>
                Ranked W/L/D:{" "}
                <strong className="text-white">
                  {player.ranked?.wins ?? 0}/{player.ranked?.losses ?? 0}/{player.ranked?.draws ?? 0}
                </strong>
              </div>
              <div>
                Win streak:{" "}
                <strong className="text-white">
                  {player.ranked?.winStreak ?? 0} (best {player.ranked?.bestStreak ?? 0})
                </strong>
              </div>
              <div>
                Ranked bounty: <strong className="text-white">{(player.ranked?.bounty ?? 0).toLocaleString()}</strong>
              </div>
              <div>
                Answer / Showdown streak:{" "}
                <strong className="text-white">
                  {player.streaksAndHonors.answerStreak} / {player.streaksAndHonors.showdownStreak}
                </strong>
              </div>
              <div>
                Colosseum wins: <strong className="text-white">{player.streaksAndHonors.colosseumWins}</strong>
              </div>
              <div>
                Daily #1 / Top-3 finishes:{" "}
                <strong className="text-white">
                  {player.streaksAndHonors.dailyTop1Count} / {player.streaksAndHonors.dailyTop3Count}
                </strong>
              </div>
              <div>
                Ranked last seen: <strong className="text-white">{date(player.ranked?.lastSeenAt)}</strong>
              </div>
              <div>
                Berries: <strong className="text-white">{player.account.berries.toLocaleString()}</strong>
              </div>
              <div>
                Pass:{" "}
                <strong className="text-white">
                  {player.progression?.premiumS1 ? `Unlocked (Lv ${player.levels.passLevel})` : `Free (Lv ${player.levels.passLevel})`}
                </strong>
              </div>
              <div>
                Captain XP: <strong className="text-white">{player.levels.totalXp.toLocaleString()}</strong>
              </div>
              <div>
                Daily bounty: <strong className="text-white">{player.dailyBounty.toLocaleString()}</strong>
              </div>
              <div>
                Adventure cleared: <strong className="text-white">{player.adventureCompleted}</strong>
              </div>
              <div>
                Pass unlocked: <strong className="text-white">{date(player.progression?.premiumUnlockedAt)}</strong>
              </div>
              <div>
                Queued at: <strong className="text-white">{date(player.ranked?.queuedAt)}</strong>
              </div>
              <div>
                Ongoing battles: <strong className="text-white">{telemetry.ongoingCount}</strong>
              </div>
            </div>

            <div className="mt-3 border-t border-white/10 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-pixel-display text-sm tracking-wider text-cyan-200">
                    ACCOUNT RECOVERY · FORGOT PASSWORD SUPPORT
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Personal key:{" "}
                    <strong className={player.recovery.hasPersonalKey ? "text-emerald-300" : "text-slate-300"}>
                      {player.recovery.hasPersonalKey
                        ? `${player.recovery.personalKeyHint ?? "Configured"} (updated ${date(player.recovery.personalKeyUpdatedAt)})`
                        : "Not set up yet"}
                    </strong>{" "}
                    · Active 1-time reset code:{" "}
                    <strong className={player.recovery.activeAdminCodeHint ? "text-amber-200" : "text-slate-300"}>
                      {player.recovery.activeAdminCodeHint
                        ? `${player.recovery.activeAdminCodeHint} (expires ${date(player.recovery.activeAdminCodeExpiresAt)})`
                        : "None"}
                    </strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={recoveryBusy}
                    onClick={() => void issueRecoveryCodeForPlayer()}
                    className="border border-cyan-400/60 bg-cyan-900/35 px-3 py-1.5 text-xs font-semibold text-cyan-100 hover:bg-cyan-800/50 disabled:opacity-50"
                  >
                    {recoveryBusy ? "WORKING…" : "GENERATE 1-TIME RESET CODE (24H)"}
                  </button>
                  {player.recovery.activeAdminCodeHint && (
                    <button
                      type="button"
                      disabled={recoveryBusy}
                      onClick={() => void revokeRecoveryCodeForPlayer()}
                      className="border border-rose-400/50 bg-rose-950/50 px-3 py-1.5 text-xs text-rose-200 hover:bg-rose-900/50 disabled:opacity-50"
                    >
                      REVOKE CODE
                    </button>
                  )}
                </div>
              </div>

              {issuedResetCode && (
                <div className="mt-2.5 border border-emerald-400/50 bg-[#071526] p-2.5 text-sm">
                  <p className="text-xs text-emerald-300">
                    Single-use reset code for <strong>{player.account.username}</strong> (shown once · valid until {date(issuedResetCode.expiresAt)}):
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                    <code className="select-all border border-emerald-300/40 bg-[#040b16] px-3 py-1.5 font-mono text-base tracking-wider text-amber-200">
                      {issuedResetCode.code}
                    </code>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void copyResetValue("code", issuedResetCode.code)}
                        className="border border-cyan-300/60 bg-cyan-900/40 px-2.5 py-1 text-xs font-semibold text-cyan-100 hover:bg-cyan-800/50"
                      >
                        {copiedResetKind === "code" ? "COPIED CODE ✓" : "COPY CODE"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void copyResetValue(
                            "instructions",
                            `Open Luffillion -> Captain's Log -> Sign in -> click "Forgot password?" -> enter username "${player.account.username}" and reset code: ${issuedResetCode.code} (single-use, expires in 24 hours).`,
                          )
                        }
                        className="border border-amber-300/60 bg-amber-900/35 px-2.5 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-800/45"
                      >
                        {copiedResetKind === "instructions" ? "COPIED MESSAGE ✓" : "COPY INSTRUCTIONS FOR PLAYER"}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 2. Ranked RP Sources & Mode Breakdown */}
          <section className={panel} aria-label="Ranked RP sources and mode breakdown">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-pixel-display text-base tracking-wide text-amber-200">
                RANKED RP ACCOUNTING &amp; MODE BREAKDOWN ({telemetry.matchesScanned} MATCHES TRACKED)
              </h3>
              <span className="text-xs text-slate-400">
                Shows exactly where RP was earned: Real PvP vs Marine Bots, streak bonuses, 2× RP boosts, and forfeits
              </span>
            </div>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              <div className="border border-cyan-400/30 bg-[#071022] p-2.5 text-sm">
                <div className="font-pixel-display text-xs tracking-wider text-cyan-200">PVP RANKED MATCHES</div>
                <div className="mt-1 text-lg font-bold text-white">
                  {signed(telemetry.pvp.netRp)} RP
                </div>
                <div className="text-xs text-slate-300">
                  {telemetry.pvp.matches} games · {telemetry.pvp.wins}W–{telemetry.pvp.losses}L–{telemetry.pvp.draws}D
                </div>
                <div className="mt-0.5 text-xs text-slate-400">
                  Gained +{telemetry.pvp.rpGained.toLocaleString()} · Lost -{telemetry.pvp.rpLost.toLocaleString()}
                </div>
              </div>

              <div className="border border-amber-400/30 bg-[#071022] p-2.5 text-sm">
                <div className="font-pixel-display text-xs tracking-wider text-amber-200">MARINE BOT MATCHES</div>
                <div className="mt-1 text-lg font-bold text-white">
                  {signed(telemetry.bot.netRp)} RP
                </div>
                <div className="text-xs text-slate-300">
                  {telemetry.bot.matches} games · {telemetry.bot.wins}W–{telemetry.bot.losses}L–{telemetry.bot.draws}D
                </div>
                <div className="mt-0.5 text-xs text-slate-400">
                  Gained +{telemetry.bot.rpGained.toLocaleString()} · Lost -{telemetry.bot.rpLost.toLocaleString()}
                </div>
              </div>

              <div className="border border-fuchsia-400/25 bg-[#071022] p-2.5 text-sm">
                <div className="font-pixel-display text-xs tracking-wider text-fuchsia-200">FRIENDLY MATCHES</div>
                <div className="mt-1 text-lg font-bold text-white">
                  {telemetry.friendly.matches} games
                </div>
                <div className="text-xs text-slate-300">
                  {telemetry.friendly.wins}W–{telemetry.friendly.losses}L–{telemetry.friendly.draws}D (0 RP)
                </div>
                <div className="mt-0.5 text-xs text-slate-400">
                  Friends linked: {player.friends.length} · Invites logged: {player.challenges.length}
                </div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3 text-sm sm:grid-cols-4">
              <div>
                Base match net RP: <strong className="text-white">{signed(telemetry.rpSources.baseNetRp)}</strong>
              </div>
              <div>
                Win-streak bonus RP:{" "}
                <strong className="text-emerald-300">+{telemetry.rpSources.streakBonusRp.toLocaleString()}</strong>
              </div>
              <div>
                2× RP boost bonus:{" "}
                <strong className="text-cyan-200">
                  +{telemetry.rpSources.rpBoostBonusRp.toLocaleString()} ({telemetry.rpSources.boostedWins} wins)
                </strong>
              </div>
              <div>
                #1 Most Wanted bonus:{" "}
                <strong className="text-amber-200">
                  +{telemetry.rpSources.topRankBonusRp.toLocaleString()} ({telemetry.rpSources.topRankWins} wins)
                </strong>
              </div>
              <div>
                Rank-floor protected losses:{" "}
                <strong className="text-white">{telemetry.rpSources.rankProtectedLosses}</strong>
              </div>
              <div>
                Streak shields consumed:{" "}
                <strong className="text-white">{telemetry.rpSources.streakProtectedLosses}</strong>
              </div>
              <div>
                Opponent forfeits won:{" "}
                <strong className={telemetry.forfeits.instantOpponentForfeitWins >= 3 ? "text-rose-300" : "text-white"}>
                  {telemetry.forfeits.opponentForfeitWins} ({telemetry.forfeits.instantOpponentForfeitWins} in ≤1R · +{telemetry.forfeits.forfeitRpGained} RP)
                </strong>
              </div>
              <div>
                Self forfeits:{" "}
                <strong className="text-white">
                  {telemetry.forfeits.selfForfeitLosses} ({telemetry.forfeits.instantSelfForfeits} in ≤1R)
                </strong>
              </div>
            </div>
          </section>

          {/* 3. Opponent Head-to-Head History */}
          <section className={panel} aria-label="Opponent head-to-head history">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-pixel-display text-base tracking-wide text-amber-200">
                OPPONENT HEAD-TO-HEAD HISTORY ({telemetry.opponents.length} DISTINCT OPPONENTS)
              </h3>
              <span className="text-xs text-slate-400">
                Click any human opponent to jump straight to their account
              </span>
            </div>

            {telemetry.opponents.length === 0 ? (
              <p className="mt-2 text-sm text-slate-400">No Ranked, Bot, or Friendly opponents recorded yet.</p>
            ) : (
              <div className="mt-2 max-h-80 overflow-x-auto overflow-y-auto border border-white/10">
                <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-sm">
                  <thead className="sticky top-0 bg-[#060c18] text-xs uppercase text-slate-400">
                    <tr>
                      <th className="px-2.5 py-2">Opponent</th>
                      <th className="px-2 py-2">Games</th>
                      <th className="px-2 py-2">W–L–D</th>
                      <th className="px-2 py-2">Net RP</th>
                      <th className="px-2 py-2">+Gained / -Lost</th>
                      <th className="px-2 py-2">Forfeits (Opp / ≤1R / Self)</th>
                      <th className="px-2 py-2">Avg Len</th>
                      <th className="px-2.5 py-2">Last Played</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 bg-[#091326]">
                    {telemetry.opponents.map((opp) => {
                      const suspiciousOpp =
                        !opp.isBot && (opp.instantOppForfeits >= 3 || (opp.oppForfeits >= 4 && opp.netRp >= 150));
                      return (
                        <tr
                          key={opp.isBot ? "~marine_bot" : opp.opponentId}
                          className={suspiciousOpp ? "bg-rose-950/35" : "hover:bg-white/[0.03]"}
                        >
                          <td className="px-2.5 py-1.5 font-medium">
                            {opp.isBot ? (
                              <span className="inline-flex items-center gap-1.5 text-amber-200">
                                🤖 Marine Bot
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void select(opp.opponentId)}
                                className="text-cyan-200 underline decoration-cyan-400/50 underline-offset-2 hover:text-white"
                              >
                                {opp.opponentUsername}
                              </button>
                            )}
                            {opp.friendlyMatches > 0 && (
                              <span className="ml-1.5 text-[11px] text-fuchsia-300">
                                ({opp.friendlyMatches} friendly)
                              </span>
                            )}
                          </td>
                          <td className="px-2 py-1.5 tabular-nums text-white">{opp.matches}</td>
                          <td className="px-2 py-1.5 tabular-nums text-slate-200">
                            {opp.wins}–{opp.losses}–{opp.draws}
                          </td>
                          <td
                            className={`px-2 py-1.5 font-semibold tabular-nums ${
                              opp.netRp > 0 ? "text-emerald-300" : opp.netRp < 0 ? "text-rose-300" : "text-slate-300"
                            }`}
                          >
                            {signed(opp.netRp)}
                          </td>
                          <td className="px-2 py-1.5 tabular-nums text-xs text-slate-400">
                            +{opp.rpGained.toLocaleString()} / -{opp.rpLost.toLocaleString()}
                          </td>
                          <td
                            className={`px-2 py-1.5 tabular-nums text-xs ${
                              suspiciousOpp ? "font-bold text-rose-300" : "text-slate-300"
                            }`}
                          >
                            {opp.oppForfeits} / {opp.instantOppForfeits} / {opp.selfForfeits}
                          </td>
                          <td className="px-2 py-1.5 tabular-nums text-xs text-slate-400">{opp.avgDurationSec}s</td>
                          <td className="px-2.5 py-1.5 text-xs text-slate-400">{date(opp.lastPlayedAt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 4. Detailed Match-by-Match Log with Expandable Rounds */}
          <section className={panel} aria-label="Detailed ranked match history">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-pixel-display text-base tracking-wide text-amber-200">
                DETAILED RANKED MATCH LOG ({filteredMatches.length} OF {telemetry.matchHistory.length} SHOWN)
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ["all", "ALL"],
                    ["ranked", "PVP"],
                    ["bot", "BOT"],
                    ["friendly", "FRIENDLY"],
                    ["forfeit", "FORFEITS"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMatchFilter(key)}
                    className={`border px-2 py-0.5 text-xs ${
                      matchFilter === key
                        ? "border-cyan-300/70 bg-cyan-900/40 text-cyan-100"
                        : "border-white/15 bg-[#060c18] text-slate-300"
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <input
                  type="search"
                  value={oppSearch}
                  onChange={(e) => setOppSearch(e.target.value)}
                  placeholder="Filter opponent…"
                  aria-label="Filter match log by opponent"
                  className="h-7 w-36 border border-white/20 bg-[#060c18] px-2 text-xs text-white focus:border-cyan-300 focus:outline-none"
                />
              </div>
            </div>

            {filteredMatches.length === 0 ? (
              <p className="mt-2 text-sm text-slate-400">No matches match the current filter.</p>
            ) : (
              <div className="mt-2 max-h-96 space-y-1.5 overflow-y-auto pr-1">
                {filteredMatches.map((m) => {
                  const expanded = Boolean(expandedMatchIds[m.id]);
                  const outcomeStyle =
                    m.outcome === "win"
                      ? "border-emerald-400/50 bg-emerald-950/30 text-emerald-200"
                      : m.outcome === "loss"
                        ? "border-rose-400/50 bg-rose-950/30 text-rose-200"
                        : m.outcome === "ongoing"
                          ? "border-cyan-400/50 bg-cyan-950/30 text-cyan-200"
                          : "border-slate-400/40 bg-slate-900/40 text-slate-200";

                  const modeBadge =
                    m.mode === "bot"
                      ? `BOT${m.botLevel != null ? ` (${m.botLevel.toFixed(2)})` : ""}`
                      : m.mode === "friendly"
                        ? "FRIENDLY"
                        : "PVP";

                  return (
                    <div key={m.id} className="border border-white/12 bg-[#071022] p-2.5 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`border px-1.5 py-0.5 font-pixel-display text-xs uppercase ${outcomeStyle}`}>
                            {m.outcome}
                          </span>
                          <span className="border border-white/15 bg-[#0c172b] px-1.5 py-0.5 text-xs text-slate-300">
                            {modeBadge}
                          </span>
                          {m.reason && (
                            <span
                              className={`border px-1.5 py-0.5 text-xs uppercase ${
                                m.reason === "forfeit"
                                  ? "border-amber-300/60 bg-amber-950/40 text-amber-200"
                                  : "border-white/10 text-slate-400"
                              }`}
                            >
                              {m.reason}
                            </span>
                          )}
                          <span className="text-slate-300">
                            vs{" "}
                            {m.isBot ? (
                              <strong className="text-amber-200">{m.opponentCardName}</strong>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void select(m.opponentId)}
                                className="font-semibold text-cyan-200 underline decoration-cyan-400/50 underline-offset-2 hover:text-white"
                              >
                                {m.opponentUsername}
                              </button>
                            )}
                            {m.oppPoints != null && (
                              <span className="ml-1 text-xs text-slate-400">
                                ({m.oppRankName ?? "Rank"} · {m.oppPoints.toLocaleString()} RP)
                              </span>
                            )}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {m.deltaRp != null && m.mode !== "friendly" && (
                            <span
                              className={`font-bold tabular-nums ${
                                m.deltaRp > 0 ? "text-emerald-300" : m.deltaRp < 0 ? "text-rose-300" : "text-slate-300"
                              }`}
                            >
                              {signed(m.deltaRp)} RP
                              {m.oldPoints != null && m.newPoints != null && (
                                <span className="ml-1 font-normal text-slate-400">
                                  ({m.oldPoints.toLocaleString()}→{m.newPoints.toLocaleString()})
                                </span>
                              )}
                            </span>
                          )}
                          <span className="tabular-nums text-slate-400">
                            {m.roundsPlayed}R · {m.durationSec}s
                            {m.youLives != null && m.oppLives != null ? ` · ${m.youLives}♥–${m.oppLives}♥` : ""}
                          </span>
                          <span className="text-slate-400">{date(m.createdAt)}</span>
                          {m.rounds.length > 0 && (
                            <button
                              type="button"
                              onClick={() => toggleMatchRounds(m.id)}
                              className="border border-cyan-400/40 bg-cyan-950/40 px-2 py-0.5 text-cyan-100 hover:bg-cyan-900/50"
                            >
                              {expanded ? "HIDE ROUNDS ▴" : `ROUNDS (${m.rounds.length}) ▾`}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* RP / Streak / Bonus Pills */}
                      {(m.streakBonus || m.rpBoostBonus || m.topRankBonus || m.rankProtected || m.streakProtected || m.bountyGain || m.xpEarned || m.colosseumWin) ? (
                        <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] text-slate-300">
                          {m.baseDelta != null && m.mode !== "friendly" && (
                            <span className="border border-white/10 bg-[#0c172b] px-1.5 py-0.5">
                              base {signed(m.baseDelta)}
                            </span>
                          )}
                          {(m.streakBonus ?? 0) > 0 && (
                            <span className="border border-emerald-400/30 bg-emerald-950/30 px-1.5 py-0.5 text-emerald-200">
                              streak +{m.streakBonus} (streak {m.oldStreak ?? 0}→{m.newStreak ?? 0})
                            </span>
                          )}
                          {(m.rpBoostBonus ?? 0) > 0 && (
                            <span className="border border-cyan-400/40 bg-cyan-950/40 px-1.5 py-0.5 text-cyan-200">
                              2× RP boost +{m.rpBoostBonus}
                            </span>
                          )}
                          {(m.topRankBonus ?? 0) > 0 && (
                            <span className="border border-amber-300/50 bg-amber-950/40 px-1.5 py-0.5 text-amber-200">
                              #1 Most Wanted +{m.topRankBonus}
                            </span>
                          )}
                          {m.rankProtected && (
                            <span className="border border-sky-400/40 bg-sky-950/40 px-1.5 py-0.5 text-sky-200">
                              rank-floor saved
                            </span>
                          )}
                          {m.streakProtected && (
                            <span className="border border-amber-300/40 bg-amber-950/40 px-1.5 py-0.5 text-amber-200">
                              streak shield used
                            </span>
                          )}
                          {(m.bountyGain ?? 0) > 0 && (
                            <span className="border border-white/10 bg-[#0c172b] px-1.5 py-0.5">
                              +{m.bountyGain?.toLocaleString()} bounty
                            </span>
                          )}
                          {(m.xpEarned ?? 0) > 0 && (
                            <span className="border border-white/10 bg-[#0c172b] px-1.5 py-0.5">
                              +{m.xpEarned} XP
                            </span>
                          )}
                          {m.colosseumWin && (
                            <span className="border border-rose-300/50 bg-rose-950/40 px-1.5 py-0.5 text-rose-200">
                              Colosseum +1 win
                            </span>
                          )}
                        </div>
                      ) : null}

                      {/* Expandable Round-by-Round Table */}
                      {expanded && m.rounds.length > 0 && (
                        <div className="mt-2 space-y-1 border-t border-white/10 pt-2 text-xs">
                          {m.rounds.map((r) => (
                            <div key={r.roundNumber} className="border border-white/10 bg-[#050b16] px-2.5 py-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-1 text-slate-300">
                                <span>
                                  <strong>R{r.roundNumber}</strong>
                                  {r.showdown && (
                                    <span className="ml-1.5 border border-amber-300/50 bg-amber-950/40 px-1 py-0.2 text-[10px] text-amber-200">
                                      SHOWDOWN{r.decidedBy ? ` · ${r.decidedBy}` : ""}
                                    </span>
                                  )}{" "}
                                  · {r.prompt}
                                </span>
                                {r.loser && (
                                  <span className="text-[11px] text-slate-400">
                                    Life lost:{" "}
                                    <strong className={r.loser === "you" ? "text-rose-300" : r.loser === "opponent" ? "text-emerald-300" : "text-amber-200"}>
                                      {r.loser === "you" ? player.account.username : r.loser === "opponent" ? m.opponentCardName : "Both"}
                                    </strong>
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 grid gap-1 sm:grid-cols-2">
                                <div className="text-slate-200">
                                  <span className="text-slate-400">{player.account.username}: </span>
                                  {r.yourAnswer ? (
                                    <>
                                      <span className={r.yourTier ? (TIER_CONFIG[r.yourTier]?.text ?? "text-white") : "text-white"}>
                                        {r.yourAnswer}
                                      </span>{" "}
                                      <span className="uppercase text-slate-400">({r.yourTier})</span> ·{" "}
                                      <strong className={r.yourMs != null && r.yourMs < 500 ? "text-rose-300" : "text-white"}>
                                        {fmtMs(r.yourMs)}
                                      </strong>{" "}
                                      <span className="text-slate-400">({r.yourAttempts} tries)</span>
                                    </>
                                  ) : (
                                    <span className="text-slate-500">No answer ({r.yourAttempts} tries)</span>
                                  )}
                                </div>
                                <div className="text-slate-200">
                                  <span className="text-slate-400">{m.opponentCardName}: </span>
                                  {r.oppAnswer ? (
                                    <>
                                      <span className={r.oppTier ? (TIER_CONFIG[r.oppTier]?.text ?? "text-white") : "text-white"}>
                                        {r.oppAnswer}
                                      </span>{" "}
                                      <span className="uppercase text-slate-400">({r.oppTier})</span> ·{" "}
                                      <strong>{fmtMs(r.oppMs)}</strong>{" "}
                                      <span className="text-slate-400">({r.oppAttempts} tries)</span>
                                    </>
                                  ) : (
                                    <span className="text-slate-500">No answer ({r.oppAttempts} tries)</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 5. Ranked Response-Time & Cheat Audit + Enforcement */}
          <section className={panel} aria-label="Ranked response-time and cheat audit">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-pixel-display text-base tracking-wide text-amber-200">
                RANKED RESPONSE-TIME &amp; CHEAT AUDIT ({audit.matchesScanned} MATCHES SCANNED)
              </h3>
              <span
                className={`border px-2.5 py-0.5 font-pixel-display text-xs tracking-wider ${
                  audit.verdict === "flagged"
                    ? "border-rose-400/80 bg-rose-950/70 text-rose-200"
                    : audit.verdict === "suspicious"
                      ? "border-amber-300/70 bg-amber-950/60 text-amber-200"
                      : "border-emerald-400/50 bg-emerald-950/50 text-emerald-200"
                }`}
              >
                {audit.verdict === "flagged"
                  ? "FLAGGED — LIKELY EXPLOIT / BOOSTING"
                  : audit.verdict === "suspicious"
                    ? "SUSPICIOUS TELEMETRY"
                    : "CLEAN TIMING"}
              </span>
            </div>

            {audit.ban.banned && (
              <div className="mt-2 border border-rose-400/50 bg-rose-950/40 px-3 py-2 text-sm text-rose-100">
                <strong>Currently suspended from Ranked:</strong> {audit.ban.reason ?? "Fair-play violation"} · Since {date(audit.ban.bannedAt)}
              </div>
            )}

            {audit.reasons.length > 0 && (
              <ul className="mt-2 list-inside list-disc space-y-0.5 border border-amber-400/30 bg-amber-950/20 px-3 py-2 text-sm text-amber-100">
                {audit.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              <div>
                Answered rounds: <strong className="text-white">{audit.answeredRounds}</strong>
              </div>
              <div>
                Fastest pull:{" "}
                <strong className={audit.fastestMs != null && audit.fastestMs < 500 ? "text-rose-300" : audit.fastestMs != null && audit.fastestMs < 1000 ? "text-amber-200" : "text-white"}>
                  {fmtMs(audit.fastestMs)}
                </strong>
              </div>
              <div>
                Median speed:{" "}
                <strong className={audit.medianMs != null && audit.medianMs < 1100 ? "text-rose-300" : "text-white"}>
                  {fmtMs(audit.medianMs)}
                </strong>
              </div>
              <div>
                Average speed: <strong className="text-white">{fmtMs(audit.averageMs)}</strong>
              </div>
              <div>
                Under 1.00s:{" "}
                <strong className={audit.under1000MsCount > 0 ? "text-amber-200" : "text-white"}>
                  {audit.under1000MsCount} ({audit.under1000Pct}%)
                </strong>
              </div>
              <div>
                Under 0.50s:{" "}
                <strong className={audit.under500MsCount > 0 ? "text-rose-300" : "text-white"}>
                  {audit.under500MsCount}
                </strong>
              </div>
              <div>
                0ms pre-start locks:{" "}
                <strong className={audit.zeroMsCount > 0 ? "text-rose-300" : "text-white"}>
                  {audit.zeroMsCount}
                </strong>
              </div>
              <div>
                Under 1.50s: <strong className="text-white">{audit.under1500MsCount}</strong>
              </div>
            </div>

            {audit.answeredRounds > 0 && (
              <div className="mt-3 border-t border-white/10 pt-3">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAuditTab("recent")}
                    className={`border px-2.5 py-1 text-xs ${
                      auditTab === "recent"
                        ? "border-cyan-300/70 bg-cyan-900/40 text-cyan-100"
                        : "border-white/15 bg-[#060c18] text-slate-300"
                    }`}
                  >
                    LATEST {audit.recentRounds.length} ROUNDS
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuditTab("fastest")}
                    className={`border px-2.5 py-1 text-xs ${
                      auditTab === "fastest"
                        ? "border-cyan-300/70 bg-cyan-900/40 text-cyan-100"
                        : "border-white/15 bg-[#060c18] text-slate-300"
                    }`}
                  >
                    FASTEST {audit.fastestRounds.length} ROUNDS
                  </button>
                </div>
                <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1 text-sm">
                  {auditSamples.map((s, idx) => {
                    const speedTone =
                      s.responseMs < 500
                        ? "border-rose-400/60 bg-rose-950/35 text-rose-200"
                        : s.responseMs < 1000
                          ? "border-amber-300/50 bg-amber-950/25 text-amber-200"
                          : "border-white/10 bg-[#060c18]/80 text-slate-200";
                    return (
                      <div key={`${s.matchId}:${s.roundNumber}:${idx}`} className={`border px-2.5 py-1.5 ${speedTone}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            <strong className="tabular-nums">{s.responseMs}ms</strong> ({(s.responseMs / 1000).toFixed(2)}s) ·{" "}
                            <span className={TIER_CONFIG[s.tier]?.text ?? "text-white"}>{s.answer}</span>{" "}
                            <span className="text-xs uppercase text-slate-400">({s.tier})</span>
                            <span className="ml-1.5 text-xs text-slate-400">
                              ({s.attempts} {s.attempts === 1 ? "try" : "tries"})
                            </span>
                          </span>
                          <span className="text-xs text-slate-400">
                            vs <strong className="text-slate-200">{s.opponentUsername}</strong> · R{s.roundNumber} · {s.mode} · {date(s.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-400">{s.prompt}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-3 border-t border-white/10 pt-3">
              <p className="mb-2 text-xs text-slate-300">
                RANKED FAIR-PLAY ENFORCEMENT · Suspends matchmaking, forfeits any active match, removes the captain from Ranked &amp; Colosseum leaderboards, and displays this pop-up message when they visit the site.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  maxLength={160}
                  aria-label="Ranked suspension reason"
                  placeholder="Pop-up message shown to banned player…"
                  className="h-9 min-w-0 flex-1 border border-white/20 bg-[#060c18] px-2.5 text-sm text-white focus:border-cyan-300 focus:outline-none"
                />
                <div className="flex flex-wrap gap-2">
                  {audit.ban.banned ? (
                    <button
                      type="button"
                      disabled={modBusy}
                      onClick={() => void moderate("unbanRanked")}
                      className="border border-emerald-400/60 bg-emerald-900/30 px-3 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-800/40 disabled:opacity-50"
                    >
                      UNBAN FROM RANKED
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={modBusy}
                      onClick={() => void moderate("banRanked")}
                      className="border border-rose-400/60 bg-rose-900/35 px-3 py-1.5 text-xs font-semibold text-rose-100 hover:bg-rose-800/50 disabled:opacity-50"
                    >
                      BAN FROM RANKED
                    </button>
                  )}

                  {!audit.ban.banned && confirmMod !== "banAndResetRanked" && (
                    <button
                      type="button"
                      disabled={modBusy}
                      onClick={() => setConfirmMod("banAndResetRanked")}
                      className="border border-rose-300/70 bg-rose-950/70 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-900/70 disabled:opacity-50"
                    >
                      BAN + WIPE RANKED &amp; COLOSSEUM
                    </button>
                  )}
                  {confirmMod === "banAndResetRanked" && (
                    <>
                      <button
                        type="button"
                        disabled={modBusy}
                        onClick={() => void moderate("banAndResetRanked")}
                        className="border border-rose-200 bg-rose-700 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                      >
                        CONFIRM BAN + WIPE
                      </button>
                      <button
                        type="button"
                        disabled={modBusy}
                        onClick={() => setConfirmMod(null)}
                        className="border border-white/25 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200"
                      >
                        CANCEL
                      </button>
                    </>
                  )}

                  {confirmMod !== "resetRanked" && confirmMod !== "banAndResetRanked" && (
                    <button
                      type="button"
                      disabled={modBusy}
                      onClick={() => setConfirmMod("resetRanked")}
                      className="border border-amber-400/50 bg-amber-950/50 px-3 py-1.5 text-xs text-amber-200 hover:bg-amber-900/50 disabled:opacity-50"
                    >
                      WIPE RANKED RP &amp; BOUNTY
                    </button>
                  )}
                  {confirmMod === "resetRanked" && (
                    <>
                      <button
                        type="button"
                        disabled={modBusy}
                        onClick={() => void moderate("resetRanked")}
                        className="border border-amber-200 bg-amber-700 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                      >
                        CONFIRM WIPE
                      </button>
                      <button
                        type="button"
                        disabled={modBusy}
                        onClick={() => setConfirmMod(null)}
                        className="border border-white/25 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200"
                      >
                        CANCEL
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 6. Complete Account Ledgers & Activity */}
          <div className="grid gap-3 md:grid-cols-2">
            <Section title={`FRIENDS (${player.friends.length}) & CHALLENGES (${player.challenges.length})`}>
              <p className="mb-1 text-xs text-slate-400">Friends connections (click to inspect):</p>
              {player.friends.length === 0 ? (
                <p className="text-sm text-slate-400">No friends added.</p>
              ) : (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {player.friends.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => void select(f.id)}
                      className="border border-cyan-500/40 bg-cyan-950/30 px-2 py-0.5 text-xs text-cyan-100 hover:bg-cyan-900/40"
                    >
                      {f.username} <span className="text-slate-400">({f.direction})</span>
                    </button>
                  ))}
                </div>
              )}
              <p className="mb-1 mt-2 text-xs text-slate-400">Recent friendly battle invites (up to 40):</p>
              <Items empty="No friendly battle invites.">
                {player.challenges.map((c) => (
                  <li key={c.id}>
                    {c.direction === "sent" ? "Sent to" : "From"}{" "}
                    <button
                      type="button"
                      onClick={() => void select(c.otherId)}
                      className="text-cyan-200 underline decoration-cyan-400/50 underline-offset-2 hover:text-white"
                    >
                      {c.otherUsername}
                    </button>{" "}
                    · {c.status} · {date(c.createdAt)}
                  </li>
                ))}
              </Items>
            </Section>

            <Section title="TOKENS, HONORS & EQUIPPED COSMETICS">
              <p className="text-sm text-slate-300">
                Hints: {player.progression?.hintTokens ?? 0} · 2× XP: {player.progression?.doubleXpTokens ?? 0} · 2× RP:{" "}
                {player.progression?.doubleRpTokens ?? 0} · Streak protectors: {player.progression?.streakProtectors ?? 0}
              </p>
              <p className="mt-1 text-sm text-slate-300">
                XP boost until: {date(player.progression?.doubleXpUntil)} · RP boost until: {date(player.progression?.doubleRpUntil)}
              </p>
              <p className="mt-2 text-sm text-slate-300">
                Name color: {player.progression?.nameColor ?? "default"} · Frame: {player.progression?.frame ?? "default"} · Banner:{" "}
                {player.progression?.banner ?? "default"} · Victory: {player.progression?.victory ?? "default"} · Death:{" "}
                {player.progression?.death ?? "default"}
              </p>
              {player.streaksAndHonors.recentHonors.length > 0 && (
                <p className="mt-2 text-xs text-amber-200">
                  Daily Top-3 Honors:{" "}
                  {player.streaksAndHonors.recentHonors.map((h) => `${h.dayKey} (#${h.placement})`).join(", ")}
                </p>
              )}
            </Section>

            <Section title="BERRY LEDGER (SOURCES & LATEST 40)">
              {player.berryLedger.bySource.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5 text-xs">
                  {player.berryLedger.bySource.map((s) => (
                    <span key={s.source} className="border border-white/15 bg-[#060c18] px-2 py-0.5 text-slate-200">
                      {s.source}: <strong className="text-amber-200">{s.totalAmount.toLocaleString()}</strong> ({s.entries})
                    </span>
                  ))}
                </div>
              )}
              <Items empty="No berry ledger entries.">
                {player.berryLedger.recent.map((b, i) => (
                  <li key={i}>
                    <strong className="text-amber-200">{signed(b.amount)}</strong> · {b.source} ({b.ref}) · {date(b.createdAt)}
                  </li>
                ))}
              </Items>
            </Section>

            <Section title="XP LEDGER (SOURCES & LATEST 40)">
              {player.xpLedger.bySource.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5 text-xs">
                  {player.xpLedger.bySource.map((s) => (
                    <span key={s.source} className="border border-white/15 bg-[#060c18] px-2 py-0.5 text-slate-200">
                      {s.source}: <strong className="text-cyan-200">+{s.totalAmount.toLocaleString()} XP</strong> ({s.entries})
                    </span>
                  ))}
                </div>
              )}
              <Items empty="No XP ledger entries.">
                {player.xpLedger.recent.map((x, i) => (
                  <li key={i}>
                    <strong className="text-cyan-200">+{x.amount} XP</strong> · {x.source} ({x.ref}) · {date(x.createdAt)}
                  </li>
                ))}
              </Items>
            </Section>

            <Section title="PASS & PURCHASES">
              <p className="mb-2 text-xs text-slate-400">
                Recorded orders, newest 20; pending is not a completed payment. Check PayPal for refunds.
              </p>
              <Items empty="No recorded pass orders.">
                {player.purchases.map((p, i) => (
                  <li key={i}>
                    {p.provider} · {p.status} · ${(p.amountCents / 100).toFixed(2)} · order started {date(p.createdAt)}
                  </li>
                ))}
              </Items>
              <p className="mt-3 text-sm text-slate-300">
                Claims: {player.claims.length ? player.claims.map((c) => `S${c.season} ${c.track} ${c.level}`).join(", ") : "None"}
              </p>
            </Section>

            <Section title={`CODES (${player.codeRedemptions.length}) & HINT USAGES (${player.hintUsages.length})`}>
              <p className="mb-1 text-xs text-slate-400">Redeemed promo codes:</p>
              <Items empty="No promo codes redeemed.">
                {player.codeRedemptions.map((r) => (
                  <li key={r.code}>
                    <strong className="text-amber-200">{r.code}</strong> · {date(r.redeemedAt)}
                  </li>
                ))}
              </Items>
              <p className="mb-1 mt-2 text-xs text-slate-400">Recent Hint Token usages:</p>
              <Items empty="No hint tokens used.">
                {player.hintUsages.map((h, i) => (
                  <li key={i}>
                    [{h.mode}] {h.contextKey} → &ldquo;{h.revealedClue}&rdquo; · {date(h.usedAt)}
                  </li>
                ))}
              </Items>
            </Section>

            <Section title={`CHARACTER UNLOCKS (${player.characters.length})`}>
              <Items empty="No recorded character unlocks (Luffy is the default).">
                {player.characters.map((c) => (
                  <li key={c.id}>
                    {c.id} · {c.source} · {date(c.unlockedAt)}
                  </li>
                ))}
              </Items>
            </Section>

            <Section title={`ACHIEVEMENTS (${player.achievements.length})`}>
              <Items empty="No recorded achievements.">
                {player.achievements.map((a) => (
                  <li key={a.id}>
                    {a.id} · {date(a.unlockedAt)}
                  </li>
                ))}
              </Items>
            </Section>

            <Section title={`COSMETIC UNLOCKS (${player.cosmetics.length})`}>
              <Items empty="No recorded cosmetic unlocks.">
                {player.cosmetics.map((c) => (
                  <li key={`${c.kind}:${c.id}`}>
                    {c.kind} · {c.id} · {date(c.unlockedAt)}
                  </li>
                ))}
              </Items>
            </Section>

            <Section title={`REWARD CHESTS (${player.unopenedChests.length} UNOPENED / ${player.allRewardChests.length} TOTAL)`}>
              <Items empty="No reward chests earned.">
                {player.allRewardChests.map((c, i) => (
                  <li key={i}>
                    {c.rarity} · {c.source} ({c.ref}) · {c.openedAt ? `opened ${date(c.openedAt)}` : "UNOPENED"} · earned {date(c.createdAt)}
                  </li>
                ))}
              </Items>
            </Section>

            <Section title="RECENT CHEST OPENINGS (40)">
              <Items empty="No recorded openings.">
                {player.recentChestOpenings.map((c, i) => (
                  <li key={i}>
                    {c.chest} → {c.reward} <strong>{c.character}</strong>
                    {c.duplicateCoins > 0 ? ` (+${c.duplicateCoins} dup berries)` : ""} · cost {c.cost} · {date(c.createdAt)}
                  </li>
                ))}
              </Items>
            </Section>

            <Section title="RECENT DAILY VOYAGES (30) & LIVE CHECKPOINTS">
              {player.liveCheckpoints.length > 0 && (
                <p className="mb-2 text-xs text-cyan-200">
                  Checkpoints:{" "}
                  {player.liveCheckpoints
                    .map((cp) => `${cp.dayKey} (${cp.solvedCount} solved, ${cp.expiredCount} expired, ${cp.completed ? "done" : "in progress"})`)
                    .join(" · ")}
                </p>
              )}
              <Items empty="No daily voyages.">
                {player.recentDaily.map((d) => (
                  <li key={d.day}>
                    <strong>{d.day}</strong> · {d.score} pts · {d.solved}/7 solved
                    {d.rank != null ? ` · rank #${d.rank}` : ""}
                    {d.mistakes != null ? ` · ${d.mistakes} mistakes` : ""} · {date(d.createdAt)}
                  </li>
                ))}
              </Items>
            </Section>

            <Section title="RECENT ARCHIVE VOYAGES (30)">
              <Items empty="No archive voyages.">
                {player.recentArchive.map((d) => (
                  <li key={d.day}>
                    <strong>{d.day}</strong> · {d.score} pts · {d.solved}/7 solved
                    {d.mistakes != null ? ` · ${d.mistakes} mistakes` : ""} · {date(d.createdAt)}
                  </li>
                ))}
              </Items>
            </Section>

            <Section title="ADVENTURE CLEARS & RECENT ATTEMPTS">
              <Items empty="No adventure clears.">
                {player.recentAdventureClears.map((d) => (
                  <li key={d.level}>
                    Level {d.level} · {d.score} points · {date(d.clearedAt)}
                  </li>
                ))}
              </Items>
              {player.recentAdventureAttempts.length > 0 && (
                <>
                  <p className="mb-1 mt-2 text-xs text-slate-400">Latest Adventure attempts:</p>
                  <Items empty="">
                    {player.recentAdventureAttempts.map((a) => (
                      <li key={a.id}>
                        Level {a.level} · {a.status} · updated {date(a.updatedAt)}
                      </li>
                    ))}
                  </Items>
                </>
              )}
            </Section>
          </div>
          <p className="text-xs text-slate-400">
            Password hashes, session tokens, and raw payment secrets are never exposed. Click any opponent or friend username to inspect their account directly.
          </p>
        </>
      )}
    </div>
  );
}
