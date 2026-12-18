"use client";

import { useEffect, useState } from "react";
import RankedBattle from "@/components/ranked/RankedBattle";
import { DEFAULT_EQUIPPED_COSMETICS } from "@/data/battle-pass";
import type { BattleCharacterId } from "@/data/playable-characters";
import type { Season2FinisherId } from "@/lib/colosseum";
import type { RankedMatchView } from "@/lib/ranked-types";

const CHARACTER_FOR_FINISHER: Record<Season2FinisherId, BattleCharacterId> = {
  "emet-haki-knot": "emet",
  "beast-storm-wrath": "beast-luffy",
  "nika-bonfire-dance": "nika",
};

export default function Season2FinishersPreview({
  initialFinisher,
  initialWinner,
  initialMode,
}: {
  initialFinisher: Season2FinisherId;
  initialWinner: "left" | "right";
  initialMode: "finisher" | "active";
}) {
  const [finisher, setFinisher] = useState<Season2FinisherId>(initialFinisher);
  const [winner, setWinner] = useState<"left" | "right">(initialWinner);
  const [mode, setMode] = useState<"finisher" | "active">(initialMode);
  const [runKey, setRunKey] = useState(1);

  useEffect(() => {
    const original = window.fetch;
    const isolated: typeof window.fetch = (input, init) => {
      const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, window.location.href);
      if (url.origin === window.location.origin && url.pathname.startsWith("/api/")) {
        return Promise.resolve(Response.json({ ok: true, hintTokens: 2, ban: null }));
      }
      return original(input, init);
    };
    window.fetch = isolated;
    return () => {
      if (window.fetch === isolated) window.fetch = original;
    };
  }, []);

  const heroChar = CHARACTER_FOR_FINISHER[finisher];
  const foeChar: BattleCharacterId = "saint-saturn";
  const leftWon = winner === "left";
  const now = 4_102_444_800_000; // Fixed future epoch so SSR & CSR timestamps match deterministically!

  const heroCosmetics = { ...DEFAULT_EQUIPPED_COSMETICS, premiumPass: true, captainLevel: 30, victory: finisher };
  const foeCosmetics = { ...DEFAULT_EQUIPPED_COSMETICS, captainLevel: 20 };

  const lastReveal = {
    roundNumber: 3,
    prompt: "Void Century Relic",
    yourPick: leftWon ? { answer: "Joy Boy", tier: "luffillion" as const, answeredAt: now - 1500 } : null,
    opponentPick: !leftWon ? { answer: "Joy Boy", tier: "luffillion" as const, answeredAt: now - 1500 } : null,
    loser: (leftWon ? "opponent" : "you") as "opponent" | "you",
    showdown: true,
    decidedBy: "tier" as const,
    startedAt: now - 6000,
  };

  const match: RankedMatchView = {
    id: `s2-preview-${finisher}-${winner}-${mode}-${runKey}`,
    status: mode === "active" ? "active" : "finished",
    mode: "ranked",
    youRole: "p1",
    you: {
      accountId: "you-s2",
      username: leftWon ? "JoyBoyCrew" : "ElderStar",
      title: "Void Scholar",
      bounty: 3_000_000_000,
      rankPoints: 5200,
      rankTier: "legend",
      rankName: "Legend",
      winStreak: 5,
      wins: 42,
      losses: 9,
      draws: 0,
      characterId: leftWon ? heroChar : foeChar,
      lives: mode === "active" ? 2 : leftWon ? 2 : 0,
      cosmetics: leftWon ? heroCosmetics : foeCosmetics,
      equipped: leftWon ? heroCosmetics : foeCosmetics,
      hintTokens: 2,
    },
    opponent: {
      accountId: "opp-s2",
      username: leftWon ? "ElderStar" : "JoyBoyCrew",
      title: "World Noble",
      bounty: 2_500_000_000,
      rankPoints: 5100,
      rankTier: "legend",
      rankName: "Legend",
      winStreak: 3,
      wins: 38,
      losses: 12,
      draws: 0,
      characterId: leftWon ? foeChar : heroChar,
      lives: mode === "active" ? 2 : leftWon ? 0 : 2,
      cosmetics: leftWon ? foeCosmetics : heroCosmetics,
      equipped: leftWon ? foeCosmetics : heroCosmetics,
    },
    round:
      mode === "active"
        ? {
            roundNumber: 2,
            prompt: "Name an Ancient Weapon or Void Century figure",
            hint: "Mentioned on the Poneglyphs",
            phase: "answering",
            startsAt: now - 2000,
            endsAt: now + 18000,
            bonusSeconds: 0,
            yourPick: null,
            opponentLocked: false,
            showdown: false,
          }
        : null,
    lastReveal: mode === "active" ? null : lastReveal,
    history: mode === "active" ? [] : [lastReveal],
    showdownMeter: 0,
    result:
      mode === "active"
        ? null
        : {
            outcome: leftWon ? "win" : "loss",
            reason: "knockout",
            you: {
              oldPoints: 5200,
              newPoints: leftWon ? 5232 : 5180,
              delta: leftWon ? 32 : -20,
              baseDelta: leftWon ? 28 : -20,
              streakBonus: leftWon ? 4 : 0,
              oldStreak: 4,
              newStreak: leftWon ? 5 : 0,
              oldTier: "legend",
              newTier: "legend",
              bountyGain: leftWon ? 50_000_000 : 0,
            },
            opponent: {
              oldPoints: 5100,
              newPoints: leftWon ? 5080 : 5130,
              delta: leftWon ? -20 : 30,
              baseDelta: leftWon ? -20 : 28,
              streakBonus: leftWon ? 0 : 2,
              oldStreak: 2,
              newStreak: leftWon ? 0 : 3,
              oldTier: "legend",
              newTier: "legend",
            },
            rewards: [],
            xpEarned: 120,
          },
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
          alignItems: "center",
          padding: "8px 16px",
          background: "#060c18",
          borderBottom: "1px solid #1e293b",
          fontSize: "13px",
          color: "#e2e8f0",
        }}
      >
        <strong>Season 2 Finisher Lab</strong>
        <label>
          Finisher{" "}
          <select
            aria-label="Finisher"
            value={finisher}
            onChange={(e) => setFinisher(e.target.value as Season2FinisherId)}
            style={{ background: "#0f172a", color: "#fde68a", padding: "3px 8px", border: "1px solid #475569" }}
          >
            <option value="emet-haki-knot">Emet · Joy Boy&apos;s Haki Knot (10.2s)</option>
            <option value="beast-storm-wrath">Beast Luffy · Wrath of the Storm (10.8s)</option>
            <option value="nika-bonfire-dance">Nika · Bonfire Dance of Liberation (10.4s)</option>
          </select>
        </label>
        <label>
          Winner Slot{" "}
          <select
            aria-label="Winner Slot"
            value={winner}
            onChange={(e) => setWinner(e.target.value as "left" | "right")}
            style={{ background: "#0f172a", color: "#fde68a", padding: "3px 8px", border: "1px solid #475569" }}
          >
            <option value="left">Left (You Win)</option>
            <option value="right">Right (Opponent Wins)</option>
          </select>
        </label>
        <label>
          Phase{" "}
          <select
            aria-label="Phase"
            value={mode}
            onChange={(e) => setMode(e.target.value as "finisher" | "active")}
            style={{ background: "#0f172a", color: "#fde68a", padding: "3px 8px", border: "1px solid #475569" }}
          >
            <option value="finisher">Victory Cinematic</option>
            <option value="active">Active Battle (Pre-Finisher)</option>
          </select>
        </label>
        <button
          type="button"
          onClick={() => setRunKey((k) => k + 1)}
          style={{ background: "#fbbf24", color: "#1c1917", padding: "3px 10px", fontWeight: 700 }}
        >
          Replay
        </button>
      </div>
      <RankedBattle
        key={match.id}
        match={match}
        colosseum={false}
        serverOffset={0}
        busy={false}
        error=""
        muted={false}
        onMute={() => undefined}
        onGuess={async () => true}
        onForfeit={() => undefined}
        onDone={() => undefined}
        onPlayAgain={() => setRunKey((k) => k + 1)}
      />
    </div>
  );
}
