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
 * A captain's name with its tags: DEV for the developer, a gold "Pirate King · #1 Ranked" on the
 * leaderboard/lobby (or a sleek "#1" badge in-game when `inGame` is true), "#N Ranked" for the
 * rest of the top 50, and the Top-3 (#1/#2/#3) Colosseum Champion trophy emblem.
 */
export default function RankedUsername({
  username,
  className = "",
  plain = false,
  kingOnly = false,
  inGame = false,
  cosmetics,
}: {
  username: string;
  className?: string;
  plain?: boolean;
  kingOnly?: boolean;
  inGame?: boolean;
  cosmetics?: EquippedCosmetics;
}) {
  const isDeveloper = username.trim().toLowerCase() === "luffy";
  const ladder = useContext(LadderContext).get(username.trim().toLowerCase());
  const tag =
    plain || !ladder || (kingOnly && !ladder.pirateKing)
      ? null
      : ladder.pirateKing
        ? inGame
          ? "#1"
          : "Pirate King · #1 Ranked"
        : `#${ladder.rank} Ranked`;
  const colosseumWinner = !plain && Boolean(cosmetics?.colosseumWinner);
  const colosseumPlace: 1 | 2 | 3 =
    cosmetics?.colosseumPlace === 2 || cosmetics?.colosseumPlace === 3 ? cosmetics.colosseumPlace : 1;
  const label = [
    username,
    isDeveloper && "developer",
    colosseumWinner && `Colosseum #${colosseumPlace} Winner`,
    tag && (ladder?.pirateKing ? "Pirate King · #1 Ranked" : tag),
  ].filter(Boolean).join(", ");
  const nameColor = cosmetics ? cosmeticById("name_color", cosmetics.nameColor).cssClass : "";
  const nameNode = <span className={nameColor}>{username}</span>;
  const ladderNode = tag ? (
    <span
      aria-hidden="true"
      data-ladder-rank={ladder!.pirateKing ? "1" : String(ladder!.rank)}
      className={`rk-ladder-tag ${ladder!.pirateKing ? `is-king${inGame ? " is-ingame" : ""}` : ""}`}
      title={ladder!.pirateKing ? "Most Wanted captain: #1 on the ranked ladder" : `#${ladder!.rank} on the ranked ladder`}
    >
      {ladder!.pirateKing && !inGame && <span className="rk-ladder-crown">♛</span>}
      {inGame && ladder!.pirateKing ? <span>#1</span> : tag}
    </span>
  ) : null;

  return (
    <span className={className} aria-label={label}>
      {nameNode}
      {isDeveloper && (
        <span aria-hidden="true" className="ml-1 border border-amber-300/40 bg-amber-300/10 px-1 text-[10px] tracking-wider text-amber-200">
          DEV
        </span>
      )}
      {inGame && ladderNode}
      {colosseumWinner && <ColosseumChampionTag place={colosseumPlace} />}
      {!inGame && ladderNode}
    </span>
  );
}
