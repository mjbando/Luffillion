"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { inspectPlayer } from "@/lib/player-lookup-server";
import { voyageRequest } from "@/lib/voyage-client";

type Json<T> = T extends Date ? string : T extends (infer U)[] ? Json<U>[] : T extends object ? { [K in keyof T]: Json<T[K]> } : T;
type Player = Json<Awaited<ReturnType<typeof inspectPlayer>>>;
type Match = { id: string; username: string };
const date = (value: string | null | undefined) => value ? new Date(value).toLocaleString() : "—";
const panel = "border border-white/15 bg-[#0c172b] p-3";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className={panel}><h3 className="mb-2 font-pixel-display text-base tracking-wide text-amber-200">{title}</h3>{children}</section>;
}
function Items({ children, empty }: { children: ReactNode[]; empty: string }) {
  return children.length ? <ul className="space-y-1 text-sm text-slate-300">{children}</ul> : <p className="text-sm text-slate-400">{empty}</p>;
}

export default function PlayerLookup({ onViewGames }: { onViewGames: (username: string) => void }) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [searched, setSearched] = useState(false);
  const [player, setPlayer] = useState<Player | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const seq = useRef(0);
  const activeRequest = useRef<AbortController | null>(null);
  useEffect(() => () => { seq.current++; activeRequest.current?.abort(); }, []);
  async function read<T>(path: string): Promise<T> {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    let timedOut = false;
    const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 12_000);
    try { return await voyageRequest<T>(path, "GET", undefined, controller.signal); }
    catch (error) { if (timedOut) throw new Error("Player lookup is taking too long. Please try again."); throw error; }
    finally { clearTimeout(timeout); if (activeRequest.current === controller) activeRequest.current = null; }
  }
  async function search(e: FormEvent) {
    e.preventDefault(); const request = ++seq.current;
    setBusy(true); setError(""); setPlayer(null); setMatches([]); setSearched(false);
    try {
      const data = await read<{ players: Match[]; hasMore: boolean }>(`/api/analytics/players?q=${encodeURIComponent(query.trim())}`);
      if (seq.current !== request) return;
      setMatches(data.players); setHasMore(data.hasMore); setSearched(true);
    } catch (e) { if (seq.current === request) setError(e instanceof Error ? e.message : "Search failed."); }
    finally { if (seq.current === request) setBusy(false); }
  }
  async function select(id: string) {
    const request = ++seq.current; setBusy(true); setError(""); setPlayer(null);
    try {
      const data = await read<{ player: Player }>(`/api/analytics/players?id=${encodeURIComponent(id)}`);
      if (seq.current === request) setPlayer(data.player);
    } catch (e) { if (seq.current === request) setError(e instanceof Error ? e.message : "Player lookup failed."); }
    finally { if (seq.current === request) setBusy(false); }
  }
  return <div className="space-y-3">
    <div className={panel}>
      <h3 className="font-pixel-display text-lg text-amber-200">PLAYER LOOKUP</h3>
      <p className="mt-1 text-sm text-slate-300">Search any captain by username to inspect their account and game progress.</p>
      <form onSubmit={search} className="mt-3 flex gap-2">
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} maxLength={24} aria-label="Search captain username" placeholder="Enter username…"
          className="h-10 min-w-0 flex-1 border border-white/20 bg-[#060c18] px-3 text-base text-white focus:border-cyan-300 focus:outline-none" />
        <button type="submit" disabled={busy} className="px-btn h-10 border border-amber-300/50 bg-amber-400/20 px-4 text-sm text-amber-200 disabled:opacity-50">SEARCH</button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-rose-300">{error}</p>}
      {busy && <p role="status" className="mt-2 text-sm text-slate-300">Loading…</p>}
      {searched && !busy && <div className="mt-3 flex flex-wrap gap-2" aria-label="Search results">
        {matches.length === 0 ? <p className="text-sm text-slate-400">No captains found.</p> : matches.map(m =>
          <button key={m.id} type="button" onClick={() => void select(m.id)} className="border border-cyan-500/40 bg-cyan-900/20 px-3 py-1 text-sm text-cyan-100 hover:bg-cyan-800/40">{m.username}</button>)}
        {hasMore && <p className="w-full text-sm text-slate-400">Showing the first 20 matches. Refine your search for more.</p>}
      </div>}
    </div>
    {player && <>
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-pixel-display text-xl text-white">{player.account.username}</h3>
            {player.achievements.some((a) => a.id === "colosseum-champion") && (
              <span className="inline-flex items-center gap-1 border border-amber-200/90 bg-gradient-to-r from-[#6d0d1d] via-[#be1b36] to-[#92400e] px-2 py-0.5 font-pixel-display text-xs tracking-wider text-amber-100">
                ✦ COLOSSEUM TOURNAMENT WINNER
              </span>
            )}
          </div>
          <button type="button" onClick={() => onViewGames(player.account.username)} className="border border-cyan-400/40 bg-cyan-900/30 px-3 py-1 text-sm text-cyan-100">VIEW GAME HISTORY ▸</button>
        </div>
        <p className="mt-1 text-sm text-slate-400">Joined {date(player.account.createdAt)} · Equipped {player.account.character}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <div>Berries: <strong className="text-white">{player.account.berries.toLocaleString()}</strong></div>
          <div>Pass: <strong className="text-white">{player.progression?.premiumS1 ? "Unlocked" : "Not unlocked"}</strong></div>
          <div>Pass level: <strong className="text-white">{player.levels.passLevel}</strong></div>
          <div>Captain XP: <strong className="text-white">{player.levels.totalXp.toLocaleString()}</strong></div>
          <div>Daily bounty: <strong className="text-white">{player.dailyBounty.toLocaleString()}</strong></div>
          <div>Adventure cleared: <strong className="text-white">{player.adventureCompleted}</strong></div>
          <div>Ranked points: <strong className="text-white">{player.ranked?.points ?? 0}</strong></div>
          <div>Ranked W/L/D: <strong className="text-white">{player.ranked?.wins ?? 0}/{player.ranked?.losses ?? 0}/{player.ranked?.draws ?? 0}</strong></div>
          <div>Ranked bounty: <strong className="text-white">{player.ranked?.bounty ?? 0}</strong></div>
          <div>Win streak: <strong className="text-white">{player.ranked?.winStreak ?? 0} (best {player.ranked?.bestStreak ?? 0})</strong></div>
          <div>Pass unlocked: <strong className="text-white">{date(player.progression?.premiumUnlockedAt)}</strong></div>
          <div>Ranked last seen: <strong className="text-white">{date(player.ranked?.lastSeenAt)}</strong></div>
        </div>
      </section>
      <div className="grid gap-3 md:grid-cols-2">
        <Section title="PASS & PURCHASES">
          <p className="mb-2 text-xs text-slate-400">Recorded orders, newest 20; pending is not a completed payment. Check PayPal for refunds.</p>
          <Items empty="No recorded pass orders.">{player.purchases.map((p, i) => <li key={i}>{p.provider} · {p.status} · ${(p.amountCents / 100).toFixed(2)} · order started {date(p.createdAt)}</li>)}</Items>
          <p className="mt-3 text-sm text-slate-300">Claims: {player.claims.length ? player.claims.map(c => `S${c.season} ${c.track} ${c.level}`).join(", ") : "None"}</p>
        </Section>
        <Section title="TOKENS & EQUIPPED COSMETICS">
          <p className="text-sm text-slate-300">Hints: {player.progression?.hintTokens ?? 0} · 2× XP: {player.progression?.doubleXpTokens ?? 0} · 2× RP: {player.progression?.doubleRpTokens ?? 0} · Streak protectors: {player.progression?.streakProtectors ?? 0}</p>
          <p className="mt-1 text-sm text-slate-300">XP boost until: {date(player.progression?.doubleXpUntil)} · RP boost until: {date(player.progression?.doubleRpUntil)}</p>
          <p className="mt-2 text-sm text-slate-300">Name color: {player.progression?.nameColor ?? "default"} · Frame: {player.progression?.frame ?? "default"} · Banner: {player.progression?.banner ?? "default"} · Victory: {player.progression?.victory ?? "default"} · Death: {player.progression?.death ?? "default"}</p>
        </Section>
        <Section title={`CHARACTER UNLOCKS (${player.characters.length})`}><Items empty="No recorded character unlocks (Luffy is the default).">{player.characters.map(c => <li key={c.id}>{c.id} · {c.source} · {date(c.unlockedAt)}</li>)}</Items></Section>
        <Section title={`ACHIEVEMENTS (${player.achievements.length})`}><Items empty="No recorded achievements.">{player.achievements.map(a => <li key={a.id}>{a.id} · {date(a.unlockedAt)}</li>)}</Items></Section>
        <Section title={`COSMETIC UNLOCKS (${player.cosmetics.length})`}><Items empty="No recorded cosmetic unlocks.">{player.cosmetics.map(c => <li key={`${c.kind}:${c.id}`}>{c.kind} · {c.id}</li>)}</Items></Section>
        <Section title="UNOPENED REWARD CHESTS (UP TO 50)"><Items empty="No unopened reward chests.">{player.unopenedChests.map((c, i) => <li key={i}>{c.rarity} · {c.source} · {date(c.createdAt)}</li>)}</Items></Section>
        <Section title="RECENT CHEST OPENINGS (20)"><Items empty="No recorded openings.">{player.recentChestOpenings.map((c, i) => <li key={i}>{c.chest} → {c.reward} {c.character} · {date(c.createdAt)}</li>)}</Items></Section>
        <Section title="RECENT DAILY VOYAGES (20)"><Items empty="No daily voyages.">{player.recentDaily.map(d => <li key={d.day}>{d.day} · {d.score} points · {d.solved} solved</li>)}</Items></Section>
        <Section title="RECENT ARCHIVE VOYAGES (20)"><Items empty="No archive voyages.">{player.recentArchive.map(d => <li key={d.day}>{d.day} · {d.score} points · {d.solved} solved</li>)}</Items></Section>
        <Section title="ADVENTURE CLEARS (LATEST 20 LEVELS)"><Items empty="No adventure clears.">{player.recentAdventureClears.map(d => <li key={d.level}>Level {d.level} · {d.score} points · {date(d.clearedAt)}</li>)}</Items></Section>
        <Section title="RECENT RANKED MATCHES (20)"><Items empty="No ranked matches.">{player.recentRanked.map((m, i) => <li key={i}>{m.outcome} · {m.status} · {date(m.createdAt)}</li>)}</Items></Section>
      </div>
      <p className="text-xs text-slate-400">Password hashes, sessions and payment details are never shown. Use View Game History for detailed matches.</p>
    </>}
  </div>;
}
