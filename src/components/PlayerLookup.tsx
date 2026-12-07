"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { TIER_CONFIG } from "@/data/tiers";
import type { inspectPlayer } from "@/lib/player-lookup-server";
import { voyageRequest } from "@/lib/voyage-client";

type Json<T> = T extends Date ? string : T extends (infer U)[] ? Json<U>[] : T extends object ? { [K in keyof T]: Json<T[K]> } : T;
type Player = Json<Awaited<ReturnType<typeof inspectPlayer>>>;
type Match = { id: string; username: string };
type ModAction = "banRanked" | "unbanRanked" | "resetRanked" | "banAndResetRanked";

const date = (value: string | null | undefined) => (value ? new Date(value).toLocaleString() : "—");
const fmtMs = (ms: number | null | undefined) =>
  ms == null ? "—" : `${ms}ms (${(ms / 1000).toFixed(2)}s)`;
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
    <ul className="space-y-1 text-sm text-slate-300">{children}</ul>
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
  const [banReason, setBanReason] = useState("You thought I wouldn't notice? 😂");
  const [confirmMod, setConfirmMod] = useState<ModAction | null>(null);
  const [auditTab, setAuditTab] = useState<"recent" | "fastest">("recent");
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
    }, 12_000);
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

  const audit = player?.rankedAudit;
  const auditSamples = audit ? (auditTab === "fastest" ? audit.fastestRounds : audit.recentRounds) : [];

  return (
    <div className="space-y-3">
      <div className={panel}>
        <h3 className="font-pixel-display text-lg text-amber-200">PLAYER LOOKUP</h3>
        <p className="mt-1 text-sm text-slate-300">Search any captain by username to inspect their account and game progress.</p>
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

      {player && audit && (
        <>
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
                    ⚠ FLAGGED: SUB-SECOND EXPLOIT
                  </span>
                )}
                {!audit.ban.banned && audit.verdict === "suspicious" && (
                  <span className="inline-flex items-center gap-1 border border-amber-300/70 bg-amber-950/60 px-2 py-0.5 font-pixel-display text-xs tracking-wider text-amber-200">
                    ⚠ SUSPICIOUS SPEED
                  </span>
                )}
                {player.achievements.some((a) => a.id === "colosseum-champion") && (
                  <span className="inline-flex items-center gap-1 border border-amber-200/90 bg-gradient-to-r from-[#6d0d1d] via-[#be1b36] to-[#92400e] px-2 py-0.5 font-pixel-display text-xs tracking-wider text-amber-100">
                    ✦ COLOSSEUM TOURNAMENT WINNER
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
            <p className="mt-1 text-sm text-slate-400">
              Joined {date(player.account.createdAt)} · Equipped {player.account.character}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              <div>
                Berries: <strong className="text-white">{player.account.berries.toLocaleString()}</strong>
              </div>
              <div>
                Pass: <strong className="text-white">{player.progression?.premiumS1 ? "Unlocked" : "Not unlocked"}</strong>
              </div>
              <div>
                Pass level: <strong className="text-white">{player.levels.passLevel}</strong>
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
                Ranked points: <strong className="text-white">{player.ranked?.points ?? 0}</strong>
              </div>
              <div>
                Ranked W/L/D:{" "}
                <strong className="text-white">
                  {player.ranked?.wins ?? 0}/{player.ranked?.losses ?? 0}/{player.ranked?.draws ?? 0}
                </strong>
              </div>
              <div>
                Ranked bounty: <strong className="text-white">{player.ranked?.bounty ?? 0}</strong>
              </div>
              <div>
                Win streak:{" "}
                <strong className="text-white">
                  {player.ranked?.winStreak ?? 0} (best {player.ranked?.bestStreak ?? 0})
                </strong>
              </div>
              <div>
                Pass unlocked: <strong className="text-white">{date(player.progression?.premiumUnlockedAt)}</strong>
              </div>
              <div>
                Ranked last seen: <strong className="text-white">{date(player.ranked?.lastSeenAt)}</strong>
              </div>
            </div>
          </section>

          <section className={panel} aria-label="Ranked response-time and cheat audit">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-pixel-display text-base tracking-wide text-amber-200">
                RANKED RESPONSE-TIME &amp; CHEAT AUDIT (LAST {audit.matchesScanned} MATCHES)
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
                  ? "FLAGGED — LIKELY EXPLOIT / SCRIPT"
                  : audit.verdict === "suspicious"
                    ? "SUSPICIOUS TIMING"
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
                          </span>
                          <span className="text-xs text-slate-400">
                            R{s.roundNumber} · {s.mode} · {date(s.createdAt)}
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

          <div className="grid gap-3 md:grid-cols-2">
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
            <Section title="TOKENS & EQUIPPED COSMETICS">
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
                    {c.kind} · {c.id}
                  </li>
                ))}
              </Items>
            </Section>
            <Section title="UNOPENED REWARD CHESTS (UP TO 50)">
              <Items empty="No unopened reward chests.">
                {player.unopenedChests.map((c, i) => (
                  <li key={i}>
                    {c.rarity} · {c.source} · {date(c.createdAt)}
                  </li>
                ))}
              </Items>
            </Section>
            <Section title="RECENT CHEST OPENINGS (20)">
              <Items empty="No recorded openings.">
                {player.recentChestOpenings.map((c, i) => (
                  <li key={i}>
                    {c.chest} → {c.reward} {c.character} · {date(c.createdAt)}
                  </li>
                ))}
              </Items>
            </Section>
            <Section title="RECENT DAILY VOYAGES (20)">
              <Items empty="No daily voyages.">
                {player.recentDaily.map((d) => (
                  <li key={d.day}>
                    {d.day} · {d.score} points · {d.solved} solved
                  </li>
                ))}
              </Items>
            </Section>
            <Section title="RECENT ARCHIVE VOYAGES (20)">
              <Items empty="No archive voyages.">
                {player.recentArchive.map((d) => (
                  <li key={d.day}>
                    {d.day} · {d.score} points · {d.solved} solved
                  </li>
                ))}
              </Items>
            </Section>
            <Section title="ADVENTURE CLEARS (LATEST 20 LEVELS)">
              <Items empty="No adventure clears.">
                {player.recentAdventureClears.map((d) => (
                  <li key={d.level}>
                    Level {d.level} · {d.score} points · {date(d.clearedAt)}
                  </li>
                ))}
              </Items>
            </Section>
            <Section title="RECENT RANKED MATCHES (20)">
              <Items empty="No ranked matches.">
                {player.recentRanked.map((m, i) => (
                  <li key={i}>
                    {m.outcome} · {m.status} · {date(m.createdAt)}
                  </li>
                ))}
              </Items>
            </Section>
          </div>
          <p className="text-xs text-slate-400">
            Password hashes, sessions and payment details are never shown. Use View Game History for detailed matches.
          </p>
        </>
      )}
    </div>
  );
}
