"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { RankedLeaderboardEntry } from "@/lib/ranked-types";
import { cosmeticById, type EquippedCosmetics } from "@/data/battle-pass";
import { ColosseumChampionTag } from "./ColosseumChampionBadge";

/** Leaderboard positions (top 50) by lowercase username, shared by every name on the Ranked screens. */
const LadderContext = createContext<ReadonlyMap<string, { rank: number; pirateKing: boolean }>>(new Map());

export function LadderProvider({ leaderboard, children }: { leaderboard?: RankedLeaderboardEntry[]; children: ReactNode }) {
  const map = useMemo(
    () => new Map((leaderboard ?? []).map((e) => [e.username.trim().toLowerCase(), {
      rank: e.rank,
      // The Most Wanted captain: #1 on the ladder with at least one win.
      pirateKing: e.rank === 1 && e.wins > 0,
    }])),
    [leaderboard],
  );
  return <LadderContext.Provider value={map}>{children}</LadderContext.Provider>;
}

/**
 * A captain's name with its tags: DEV for the developer, a gold "Pirate King · #1 Ranked" for the
 * Most Wanted captain, and "#N Ranked" for the rest of the top 50. `plain` hides the ladder tag
 * (for names inside sentences); `kingOnly` keeps just the Pirate King tag (on the leaderboard itself).
 * Captain XP cosmetics add the owner's equipped name color.
 */
export default function RankedUsername({ username, className = "", plain = false, kingOnly = false, cosmetics }: { username: string; className?: string; plain?: boolean; kingOnly?: boolean; cosmetics?: EquippedCosmetics }) {
  const isDeveloper = username.trim().toLowerCase() === "luffy";
  const ladder = useContext(LadderContext).get(username.trim().toLowerCase());
  const tag = plain || !ladder || (kingOnly && !ladder.pirateKing) ? null : ladder.pirateKing ? "Pirate King · #1 Ranked" : `#${ladder.rank} Ranked`;
  const colosseumWinner = !plain && Boolean(cosmetics?.colosseumWinner);
  const label = [username, isDeveloper && "developer", colosseumWinner && "Colosseum Tournament Winner", tag].filter(Boolean).join(", ");
  const nameColor = cosmetics ? cosmeticById("name_color", cosmetics.nameColor).cssClass : "";
  const nameNode = <span className={nameColor}>{username}</span>;

  return (
    <span className={className} aria-label={label}>
      {nameNode}
      {isDeveloper && (
        <span aria-hidden="true" className="ml-1 border border-amber-300/40 bg-amber-300/10 px-1 text-[10px] tracking-wider text-amber-200">
          DEV
        </span>
      )}
      {colosseumWinner && <ColosseumChampionTag />}
      {tag && (
        <span aria-hidden="true" className={`rk-ladder-tag ${ladder!.pirateKing ? "is-king" : ""}`} title={ladder!.pirateKing ? "Most Wanted captain: #1 on the ranked ladder" : `#${ladder!.rank} on the ranked ladder`}>
          {ladder!.pirateKing && <span className="rk-ladder-crown">♛</span>}{tag}
        </span>
      )}
    </span>
  );
}
