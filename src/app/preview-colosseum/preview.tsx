"use client";

import { useEffect, useState } from "react";
import Game from "@/components/Game";
import Ranked from "@/components/ranked/Ranked";
import { computeBotDelta, RANKED_REVEAL_MS, RANKED_SHOWDOWN_REVEAL_MS } from "@/lib/ranked";
import { computeLevelProgress, DEFAULT_EQUIPPED_COSMETICS, type BattlePassStateResponse } from "@/data/battle-pass";
import type { RankedLeaderboardEntry, RankedLobbyResponse, RankedMatchView, RankedPlayerCard, RankedPublicProfile, RankedRoundReveal } from "@/lib/ranked-types";
import {
  canEquipColosseumBoxing,
  COLOSSEUM_FINISHER,
  colosseumRewardForPlace,
  COLOSSEUM_SCHEDULED_END_ISO,
  COLOSSEUM_SCHEDULED_START_ISO,
  COLOSSEUM_SKIN,
  COLOSSEUM_WINNER_ACHIEVEMENT,
  effectiveVictoryAnimation,
  type ColosseumView,
} from "@/lib/colosseum";
import { rewardChestLabel } from "@/lib/ranked-achievements";

const captain = { id: "00000000-0000-4000-8000-000000000001", username: "luffy" };
const yourCosmetics = { ...DEFAULT_EQUIPPED_COSMETICS, captainLevel: 16, victory: "colosseum-boxing", colosseumWinner: true };
const you: RankedPlayerCard = { accountId: captain.id, username: captain.username, title: "Afro Champion", bounty: 124000, rankPoints: 620, rankTier: "gold", rankName: "Gold", winStreak: 3, wins: 22, losses: 8, draws: 1, characterId: "afro-luffy", lives: 3, cosmetics: yourCosmetics };
const opponent: RankedPlayerCard = { accountId: "00000000-0000-4000-8000-000000000004", username: "Colosseum Gladiator", title: "Arena Contender", bounty: 68000, rankPoints: 580, rankTier: "gold", rankName: "Gold", winStreak: 1, wins: 14, losses: 9, draws: 0, characterId: "sabo", lives: 1, cosmetics: DEFAULT_EQUIPPED_COSMETICS };
const demoLeaderboard: RankedLeaderboardEntry[] = [
  { rank: 1, accountId: captain.id, username: captain.username, title: "Afro Champion", bounty: 124000, rankPoints: 620, rankTier: "gold", rankName: "Gold", wins: 22, losses: 8, draws: 1, winStreak: 3, characterId: "afro-luffy", isYou: true, cosmetics: yourCosmetics },
  { rank: 2, accountId: "00000000-0000-4000-8000-000000000002", username: "StrawHatKing", title: "Arena Champion", bounty: 98000, rankPoints: 590, rankTier: "gold", rankName: "Gold", wins: 20, losses: 7, draws: 0, winStreak: 2, characterId: "zoro", isYou: false, cosmetics: { ...DEFAULT_EQUIPPED_COSMETICS, captainLevel: 14, colosseumWinner: true } },
  { rank: 3, accountId: "00000000-0000-4000-8000-000000000003", username: "GladiatorAce", title: "Flame Contender", bounty: 84000, rankPoints: 540, rankTier: "gold", rankName: "Gold", wins: 18, losses: 6, draws: 0, winStreak: 1, characterId: "ace", isYou: false, cosmetics: { ...DEFAULT_EQUIPPED_COSMETICS, captainLevel: 12, colosseumWinner: true } },
  { rank: 4, accountId: "00000000-0000-4000-8000-000000000004", username: "SaboFlame", title: "Rising Supernova", bounty: 68000, rankPoints: 510, rankTier: "gold", rankName: "Gold", wins: 16, losses: 9, draws: 0, winStreak: 0, characterId: "sabo", isYou: false, cosmetics: DEFAULT_EQUIPPED_COSMETICS },
];
const pass: BattlePassStateResponse = {
  signedIn: true, season: 1, title: "Season 1", priceUsd: "2.99", headStartLevels: 10, premium: false,
  premiumUnlockedAt: null, progress: computeLevelProgress(2200, false), hintTokens: 2, doubleXpTokens: 0,
  doubleXpUntil: null, doubleXpActive: false, doubleRpTokens: 0, doubleRpUntil: null, doubleRpActive: false,
  streakProtectors: 0, claimedFree: [], claimedPaid: [], claimableCount: 0,
  ownedCosmetics: { name_color: ["default"], frame: ["default"], banner: ["default"], victory: ["default", "colosseum-boxing"], death_anim: ["default"] },
  equipped: { nameColor: "default", frame: "default", banner: "default", victory: "colosseum-boxing", death: "default", character: "afro-luffy" },
  ownsDavyJones: false, ownsMaccus: false, xpBreakdown: {}, paypalConfigured: false, creator: false,
};

/** In-memory stand-in for all API requests. No real account, database, event, or rewards are touched. */
function installDemoApi(): () => void {
  const original = window.fetch;
  let game: RankedMatchView | null = null;
  let wins = 18;
  let matchNumber = 0;
  const params = new URL(window.location.href).searchParams;
  const opponentBoxes = params.get("boxing") === "opponent";
  const playerLoses = params.get("boxing") === "loss";
  const withoutAfro = params.get("boxing") === "noskin";
  const nonfinalRound = params.get("boxing") === "round" || params.get("boxing") === "showdown";
  const nextShowdown = params.get("boxing") === "showdown";
  // Demo equipment is deliberately in memory, never a real account unlock.
  let equippedCharacter: "luffy" | typeof COLOSSEUM_SKIN = withoutAfro ? "luffy" : COLOSSEUM_SKIN;
  let equippedVictory = params.get("boxing") === "standard" || opponentBoxes ? "default" : COLOSSEUM_FINISHER;
  const demoPass = (): BattlePassStateResponse => ({ ...pass, equipped: { ...pass.equipped, character: equippedCharacter, victory: equippedVictory } });
  const demoPlayer = (): RankedPlayerCard => ({
    ...you,
    lives: playerLoses ? 1 : 3,
    characterId: equippedCharacter,
    cosmetics: { ...yourCosmetics, victory: effectiveVictoryAnimation(equippedVictory, equippedCharacter) },
  });
  const ceremonyParam = Number(params.get("ceremony"));
  const ceremonyPlace = Number.isInteger(ceremonyParam) && ceremonyParam >= 1 && ceremonyParam <= 99 ? ceremonyParam : null;
  const upcomingMode = params.get("upcoming") === "1";
  const upcomingSeconds = Number(params.get("upcomingSeconds"));
  const scheduledStartIso = Number.isFinite(upcomingSeconds) && upcomingSeconds > 0
    ? new Date(Date.now() + upcomingSeconds * 1000).toISOString()
    : upcomingMode
      ? COLOSSEUM_SCHEDULED_START_ISO
      : null;
  const seconds = Number(params.get("seconds"));
  const duration = ceremonyPlace ? -1000 : Number.isFinite(seconds) && seconds > 0 && seconds <= 86400 ? seconds * 1000 : 21 * 60 * 60 * 1000;
  const end = scheduledStartIso
    ? (upcomingMode ? COLOSSEUM_SCHEDULED_END_ISO : new Date(Date.parse(scheduledStartIso) + 24 * 60 * 60 * 1000).toISOString())
    : new Date(Date.now() + duration).toISOString();
  const event = (): ColosseumView => {
    if (scheduledStartIso && Date.now() < Date.parse(scheduledStartIso)) {
      return {
        status: "waiting",
        startsAt: scheduledStartIso,
        endsAt: end,
        creator: true,
        entries: [],
      };
    }
    const status: ColosseumView["status"] = Date.now() < Date.parse(end) ? "active" : "finished";
    if (ceremonyPlace) {
      const yourWins = ceremonyPlace === 1 ? 26 : ceremonyPlace === 2 ? 21 : ceremonyPlace === 3 ? 19 : ceremonyPlace <= 10 ? 15 : ceremonyPlace <= 25 ? 9 : 4;
      const base = [
        { place: 1, username: "StrawHatKing", wins: 25, isYou: false },
        { place: 2, username: "GladiatorAce", wins: 21, isYou: false },
        { place: 3, username: "SaboFlame", wins: 18, isYou: false },
        { place: 4, username: "Robin", wins: 16, isYou: false },
        { place: 5, username: "Cavendish", wins: 14, isYou: false },
        { place: 12, username: "Bartolomeo", wins: 9, isYou: false },
      ];
      const entries = ceremonyPlace <= 25
        ? [
            ...base.filter((b) => b.place !== ceremonyPlace),
            { place: ceremonyPlace, username: "luffy", wins: yourWins, isYou: true },
          ].sort((a, b) => a.place - b.place)
        : base;
      return {
        status: "finished",
        endsAt: end,
        creator: false,
        entries,
        yourResult: {
          place: ceremonyPlace,
          wins: yourWins,
          username: "luffy",
          reward: colosseumRewardForPlace(ceremonyPlace),
        },
      };
    }
    const standingParam = params.has("standing") ? Number(params.get("standing")) : NaN;
    if (Number.isInteger(standingParam) && standingParam >= 0) {
      const full25 = Array.from({ length: 25 }, (_, idx) => ({
        place: idx + 1,
        username:
          standingParam === idx + 1
            ? "luffy"
            : idx === 0
              ? "StrawHatKing"
              : idx === 1
                ? "GladiatorAce"
                : idx === 2
                  ? "SaboFlame"
                  : `Gladiator${idx + 1}`,
        wins: Math.max(8, 32 - idx),
        isYou: standingParam === idx + 1,
      }));
      return {
        status,
        endsAt: end,
        creator: false,
        signedIn: true,
        entries: full25,
        yourResult:
          standingParam === 0
            ? null
            : standingParam <= 25
              ? {
                  place: standingParam,
                  wins: full25[standingParam - 1].wins,
                  username: "luffy",
                  reward: colosseumRewardForPlace(standingParam),
                }
              : { place: standingParam, wins: 6, username: "luffy", reward: null },
      };
    }
    const entries = [
      { place: 1, username: "StrawHatKing", wins: 23, isYou: false },
      { place: 2, username: "GladiatorAce", wins: 20, isYou: false },
      { place: 3, username: "luffy", wins, isYou: true },
      { place: 4, username: "SaboFlame", wins: 16, isYou: false },
      { place: 5, username: "Robin", wins: 14, isYou: false },
      { place: 12, username: "Cavendish", wins: 9, isYou: false },
    ].sort((a, b) => b.wins - a.wins).map((e, i) => ({ ...e, place: i + 1 }));
    const mine = entries.find((e) => e.isYou);
    return {
      status,
      endsAt: end,
      creator: false,
      signedIn: true,
      entries,
      yourResult: mine
        ? { place: mine.place, wins: mine.wins, username: mine.username, reward: colosseumRewardForPlace(mine.place) }
        : null,
    };
  };
  function publicProfileFor(accountId: string): RankedPublicProfile {
    const entry = demoLeaderboard.find((e) => e.accountId === accountId) ?? demoLeaderboard[0];
    const winner = Boolean(entry.cosmetics?.colosseumWinner);
    return {
      accountId: entry.accountId,
      username: entry.username,
      title: entry.title,
      bounty: entry.bounty,
      rankPoints: entry.rankPoints,
      rankTier: entry.rankTier,
      rankName: entry.rankName,
      wins: entry.wins,
      losses: entry.losses,
      draws: entry.draws,
      winStreak: entry.winStreak,
      bestStreak: Math.max(entry.winStreak, 5),
      characterId: entry.characterId,
      cosmetics: entry.cosmetics,
      colosseumWinner: winner,
      achievements: winner
        ? [{
            id: COLOSSEUM_WINNER_ACHIEVEMENT.id,
            title: COLOSSEUM_WINNER_ACHIEVEMENT.title,
            description: COLOSSEUM_WINNER_ACHIEVEMENT.description,
            emblem: COLOSSEUM_WINNER_ACHIEVEMENT.emblem,
            unlockedAt: "2026-11-26T12:00:00.000Z",
          }]
        : [],
    };
  }
  function lobby(showMatch = true): RankedLobbyResponse {
    return { captain, profile: demoPlayer(), inQueue: false, onlineCount: 42, friends: [], searchResult: null,
      friendlyInvites: [], activeMatch: showMatch ? game : null, recentMatches: [], leaderboard: demoLeaderboard, serverNow: Date.now() };
  }
  function startBattle() {
    const now = Date.now();
    game = { id: `demo-${++matchNumber}`, status: "active", mode: "bot", youRole: "p1", you: demoPlayer(),
      opponent: {
        ...opponent,
        lives: nonfinalRound ? 3 : 1,
        characterId: opponentBoxes ? "afro-luffy" : opponent.characterId,
        cosmetics: opponentBoxes ? yourCosmetics : opponent.cosmetics,
      },
      round: { roundNumber: 1, prompt: "Name a Straw Hat Pirate.", hint: "Preview practice: try Luffy, Zoro, Nami, Usopp, Sanji, Chopper, Robin, Franky, Brook or Jinbe.", phase: "answering", startsAt: now - 1000, endsAt: now + 60000, bonusSeconds: 0, yourPick: null, opponentLocked: false, showdown: false },
      lastReveal: null, history: [], showdownMeter: 0, result: null };
  }
  function finish(guess: string) {
    if (!game || game.status !== "active" || !game.round) return;
    const now = Date.now();
    const youLost = opponentBoxes || playerLoses;
    const reveal: RankedRoundReveal = {
      roundNumber: 1,
      prompt: game.round.prompt,
      yourPick: youLost ? null : { answer: guess, tier: "epic", answeredAt: now },
      opponentPick: youLost ? { answer: "Zoro", tier: "luffillion", answeredAt: now - 120 } : null,
      loser: youLost ? "you" : "opponent",
      showdown: false,
      decidedBy: null,
      startedAt: game.round.startsAt,
    };
    if (nonfinalRound) {
      const nextStart = now + (nextShowdown ? RANKED_SHOWDOWN_REVEAL_MS : RANKED_REVEAL_MS);
      game = { ...game, opponent: { ...game.opponent, lives: 2 }, lastReveal: reveal, history: [reveal],
        round: { roundNumber: 2, prompt: "Name a Straw Hat Pirate.", hint: "Try Luffy.", phase: "reveal", startsAt: nextStart, endsAt: nextStart + 60000, bonusSeconds: 0, yourPick: null, opponentLocked: false, showdown: nextShowdown } };
      return;
    }
    const youDelta = computeBotDelta(you.rankPoints, you.winStreak, youLost ? "loss" : "win");
    if (!youLost && Date.now() < Date.parse(end)) youDelta.colosseumWin = true;
    game = { ...game, status: "finished", round: null, you: { ...game.you, lives: youLost ? 0 : game.you.lives }, opponent: { ...game.opponent, lives: youLost ? game.opponent.lives : 0 }, lastReveal: reveal, history: [reveal],
      result: { outcome: youLost ? "loss" : "win", reason: "knockout", you: youDelta, opponent: computeBotDelta(opponent.rankPoints, opponent.winStreak, youLost ? "win" : "loss"), rewards: [], xpEarned: 30 } };
    if (!youLost) wins++;
  }
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(raw, window.location.href);
    if (url.origin !== window.location.origin || !url.pathname.startsWith("/api/")) return original(input, init);
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    if (url.pathname === "/api/ranked/colosseum") return Response.json(event());
    if (url.pathname === "/api/battle-pass") {
      if (method === "POST") {
        const body = typeof init?.body === "string" ? JSON.parse(init.body) as { action?: string; kind?: string; itemId?: string } : {};
        if (body.action !== "equip") return Response.json({ error: "This feature is not available in the isolated preview." }, { status: 400 });
        if (body.kind === "victory" && (body.itemId === "default" || body.itemId === COLOSSEUM_FINISHER)) {
          if (!canEquipColosseumBoxing(body.itemId, equippedCharacter)) return Response.json({ error: "Equip Afro Luffy first." }, { status: 400 });
          equippedVictory = body.itemId;
        } else if (body.kind === "character" && (body.itemId === "luffy" || body.itemId === COLOSSEUM_SKIN)) {
          equippedCharacter = body.itemId;
        } else return Response.json({ error: "This item is not owned in the preview." }, { status: 403 });
        return Response.json({ state: demoPass() });
      }
      return Response.json(demoPass());
    }
    if (url.pathname === "/api/ranked/most-wanted") {
      return Response.json({ mostWanted: { ...publicProfileFor(captain.id), ladderPosition: 1 } });
    }
    if (url.pathname === "/api/ranked/profile") {
      return Response.json(publicProfileFor(url.searchParams.get("accountId") ?? captain.id));
    }
    if (url.pathname === "/api/account/achievements") {
      return Response.json({
        achievements: [],
        newlyUnlocked: [],
        equippedCharacter,
        chestUnlockedCharacterIds: [COLOSSEUM_SKIN],
        ownedCharacterIds: ["luffy", COLOSSEUM_SKIN],
        bounty: you.bounty,
        berries: 1500,
        ranked: [],
        rankedBerryAchievements: [],
        milestones: { bounty: you.bounty, milestones: [] },
        unopenedChests: [
          {
            id: "00000000-0000-4000-8000-0000000000c4",
            chestRarity: "legendary",
            source: "colosseum",
            ref: "dressrosa-24h:4",
            label: rewardChestLabel("colosseum", "dressrosa-24h:4"),
            createdAt: "2026-11-26T12:00:00.000Z",
          },
          {
            id: "00000000-0000-4000-8000-000000000c12",
            chestRarity: "epic",
            source: "colosseum",
            ref: "dressrosa-24h:12",
            label: rewardChestLabel("colosseum", "dressrosa-24h:12"),
            createdAt: "2026-11-26T12:00:00.000Z",
          },
        ],
        colosseumHonor: {
          id: COLOSSEUM_WINNER_ACHIEVEMENT.id,
          title: COLOSSEUM_WINNER_ACHIEVEMENT.title,
          description: COLOSSEUM_WINNER_ACHIEVEMENT.description,
          detail: COLOSSEUM_WINNER_ACHIEVEMENT.detail,
          unlocked: true,
          unlockedAt: "2026-11-26T12:00:00.000Z",
        },
      });
    }
    if (url.pathname === "/api/ranked") {
      if (method === "POST") {
        const body = typeof init?.body === "string" ? JSON.parse(init.body) as { action?: string; guess?: string } : {};
        if (body.action === "queue" || body.action === "playBot") startBattle();
        if (body.action === "guess") {
          const guess = body.guess?.trim() ?? "";
          if (!/^(luffy|zoro|nami|usopp|sanji|chopper|robin|franky|brook|jinbe|jinbei|jimbei)$/i.test(guess))
            return Response.json({ ...lobby(), feedback: { kind: "wrong", suggestion: "Luffy" } });
          finish(guess);
        }
        if (body.action === "forfeit") game = null;
        return Response.json(lobby());
      }
      if (instantWinPending) {
        instantWinPending = false;
        startBattle();
        setTimeout(() => finish("Luffy"), 350);
        return Response.json(lobby(true));
      }
      return Response.json(lobby(Boolean(url.searchParams.get("match")) || game?.status === "active"));
    }
    if (url.pathname === "/api/daily" && method === "GET") {
      const real = await original(input, init);
      if (!real.ok) return real;
      const payload = await real.json() as Record<string, unknown>;
      return Response.json({
        ...payload,
        captain,
        equippedCharacter: demoPlayer().characterId,
        finished: null,
        checkpoint: null,
      });
    }
    if (url.pathname === "/api/guess" || url.pathname === "/api/reveal") {
      return original(input, init);
    }
    if (url.pathname === "/api/account/progress" && method === "PUT") {
      return Response.json({ complete: false, progress: null, newlyUnlocked: [] });
    }
    // Never forward API traffic from the demo into the actual application.
    return Response.json({ error: "This feature is not available in the isolated tournament preview." }, { status: 404 });
  };
  let instantWinPending = params.get("instantWin") === "1";
  return () => { window.fetch = original; };
}

export default function ColosseumPreview() {
  const [ready, setReady] = useState(false);
  const [dailyVoyagePhase, setDailyVoyagePhase] = useState<"upcoming" | "live" | null>(null);
  useEffect(() => {
    const restore = installDemoApi();
    const search = new URLSearchParams(window.location.search);
    const dv = search.get("dailyVoyage");
    const initialPhase: "upcoming" | "live" | null =
      dv === "upcoming"
        ? "upcoming"
        : dv === "live" || search.get("homeBanner") === "1"
          ? "live"
          : null;
    if (initialPhase) {
      try {
        sessionStorage.setItem("luffillion-ranked-season-1-out-now", "1");
      } catch { /* ignore */ }
    }
    const frame = requestAnimationFrame(() => {
      setDailyVoyagePhase(initialPhase);
      setReady(true);
    });
    return () => { cancelAnimationFrame(frame); restore(); };
  }, []);
  return <>
    <aside className="demo-notice" role="note">
      <div><b>TOURNAMENT PREVIEW</b> · Signed in as <strong>luffy</strong> (demo account) · <strong data-boxing-preview-version="boxing-victory-arena-13">COLOSSEUM REWARDS + TOP 3 CHAMPION BADGE + BOXING ARENA</strong></div>
      <div className="demo-links">
        <b>DAILY VOYAGE &amp; NEW ADDITIONS:</b>
        <a href="/preview-colosseum?dailyVoyage=upcoming">#1 Daily Voyage (Before Dec 7 6PM EST)</a>
        <a href="/preview-colosseum?dailyVoyage=live">#1 Daily Voyage (LIVE NOW · K.O.)</a>
        <a href="/preview-colosseum?standing=32">#2 Standing HUD (#32 Chasing)</a>
        <a href="/preview-colosseum?standing=14">#2 Standing HUD (#14 Top 25)</a>
        <a href="/preview-colosseum?instantWin=1">#3 +1 Colosseum Win Screen</a>
      </div>
      <div className="demo-links">
        <b>STATES &amp; CEREMONY:</b>
        <a href="/preview-colosseum?upcoming=1">⏱ Dec 7 6PM EST Countdown</a>
        <a href="/preview-colosseum">⚔ Live Event (#3)</a>
        <a href="/preview-colosseum?ceremony=1">★ #1 Top 3 Boxing + Prizes</a>
        <a href="/preview-colosseum?ceremony=5">✦ #5 Legendary Chest</a>
        <a href="/preview-colosseum?ceremony=14">◆ #14 Epic Chest</a>
      </div>
    </aside>
    {ready && (dailyVoyagePhase ? (
      <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#1e293b_0%,_#0b1020_55%,_#05070f_100%)] text-slate-100">
        <Game colosseumPreviewPhase={dailyVoyagePhase} />
      </main>
    ) : (
      <Ranked />
    ))}
    <style jsx>{`
      .demo-notice { position: relative; z-index: 50; display: flex; flex-wrap: wrap; gap: 6px 18px; align-items: center; justify-content: center; padding: 9px 14px; color: #ffecc5; background: #562a25; border-bottom: 2px solid #d89b5a; font: 14px system-ui, sans-serif; text-align: center; }
      .demo-notice b { color: #ffda85; letter-spacing: .08em; font-size: 12px; }
      .demo-notice span { color: #f0d1bb; font-size: 12px; }
      .demo-links { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-content: center; width: 100%; }
      .demo-links a { padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; color: #fff7d6; background: rgba(0,0,0,.35); border: 1px solid rgba(255,218,133,.45); text-decoration: none; }
      .demo-links a:hover { background: rgba(225,29,72,.55); border-color: #fde68a; }
    `}</style>
  </>;
}
