"use client";

import { memo, useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Flag, Swords, Volume2, VolumeX, X } from "lucide-react";
import CharacterPortrait from "../CharacterPortrait";
import RankedUsername from "./RankedUsername";
import StreakFlame from "./StreakFlame";
import PixelChest from "../PixelChest";
import { RANKED_ACHIEVEMENTS, RANKED_BERRY_ACHIEVEMENTS } from "@/lib/ranked-achievements";
import BerryMark from "../BerryMark";
import { TREASURE_RARITY_COLORS } from "@/lib/treasure";
import { TIER_CONFIG, type Tier } from "@/data/tiers";
import {
  BOUNTY_FLAWLESS_BONUS, BOUNTY_PER_WIN, BOUNTY_UPSET_ONE, BOUNTY_UPSET_TWO,
  RANKED_MAX_ROUNDS, RANKED_SECONDS, RANKED_SHOWDOWN_STREAK, RANKED_STARTING_LIVES, RANKED_TIER_BONUS_SECONDS, rankIndexFor, rankTierFor, titleClass,
} from "@/lib/ranked";
import type { RankedLobbyResponse, RankedMatchView, RankedPlayerCard, RankedRoundPick } from "@/lib/ranked-types";
import {
  duckBattleMusic, playBeam, playClash, playClick, playDefeat, playFight, playHit, playKO, playLunge, playPull, playRankUp, playRoundCall,
  playShowdown, playSuggest, playTick, playVersus, playVictory, playWrong, setBattleMusicIntensity, startBattleMusic,
} from "@/lib/sound";

const RANKED_TIER_COLORS: Record<Tier, string> = {
  common: "#cbd5e1",
  uncommon: "#34d399",
  rare: "#60a5fa",
  epic: "#e879f9",
  luffillion: "#fbbf24",
};
const TIER_SHOUT: Record<Tier, string> = {
  common: "COMMON",
  uncommon: "UNCOMMON",
  rare: "RARE!",
  epic: "EPIC!!",
  luffillion: "LUFFILLION!!!",
};

type Pose = "enter" | "idle" | "charged" | "attack" | "hit" | "clash" | "ko" | "winner";

const SPARK_VECTORS: readonly [number, number][] = [
  [0, -92], [64, -68], [94, -8], [70, 62], [0, 88], [-70, 62], [-94, -8], [-64, -68],
  [36, -84], [86, 30], [-36, 84], [-86, -30],
];

function RankShield({ points, size = 48 }: { points: number; size?: number }) {
  const t = rankTierFor(points);
  return (
    <span
      className={`rk-emblem is-${t.id}`}
      style={{ "--tier": t.color, width: size, height: Math.round(size * 1.14), fontSize: Math.round(size * 0.5) } as CSSProperties}
      aria-label={`${t.name} rank`}
      role="img"
    >
      <span>{t.name[0]}</span>
    </span>
  );
}

/** Fighting-game life bar: one segment per life, the newest loss shatters. */
const HudSide = memo(function HudSide({ player, side, breakingKey }: { player: RankedPlayerCard; side: "left" | "right"; breakingKey: string | null }) {
  const tier = rankTierFor(player.rankPoints);
  return (
    <div className={`rk-hud-side is-${side}`}>
      <div className="rk-hud-name">
        <span className="rk-hud-tag">{side === "left" ? "1P" : "2P"}</span>
        <span className="truncate"><RankedUsername username={player.username} /></span>
      </div>
      <div className="rk-lifebar" role="img" aria-label={`${player.username}: ${player.lives} of ${RANKED_STARTING_LIVES} lives`}>
        {Array.from({ length: RANKED_STARTING_LIVES }, (_, i) => {
          const alive = i < player.lives;
          const breaking = breakingKey && i === player.lives;
          return <span key={breaking ? `${i}:${breakingKey}` : i} className={`rk-life ${alive ? "is-alive" : ""} ${breaking ? "is-breaking" : ""}`} />;
        })}
      </div>
      <div className="rk-hud-meta">
        <span style={{ color: tier.color }}>{tier.name} · {player.rankPoints} RP</span>
        {player.winStreak > 1 && <StreakFlame streak={player.winStreak} size={26} />}
      </div>
    </div>
  );
});

const Fighter = memo(function Fighter({
  player, side, pose, poseKey, aura, bubble, shout, damage, burning,
}: {
  player: RankedPlayerCard;
  side: "left" | "right";
  pose: Pose;
  poseKey: string;
  aura?: string;
  bubble?: "thinking" | "locked" | null;
  shout?: { text: string; color: string; key: string } | null;
  damage?: string | null;
  burning?: boolean;
}) {
  return (
    <div className={`rk-fighter-slot is-${side}`} style={{ "--aura": aura ?? "#e2e8f0" } as CSSProperties}>
      {bubble && (
        <div className={`rk-bubble is-${bubble}`} aria-hidden="true">
          {bubble === "locked" ? "!" : <><i /><i /><i /></>}
        </div>
      )}
      {shout && <div key={shout.key} className="rk-shout" style={{ color: shout.color }}>{shout.text}</div>}
      {damage && <div key={damage} className="rk-damage" aria-hidden="true">-1 ♥</div>}
      <div className="rk-flip">
        <div key={poseKey} className={`rk-body pose-${pose}`}>
          {(pose === "charged" || burning) && <span className={`rk-aura ${burning ? "is-burning" : ""}`} aria-hidden="true" />}
          <CharacterPortrait characterId={player.characterId} size={150} />
        </div>
        <div className="rk-shadow" />
      </div>
      {pose === "hit" && <div key={`spark:${poseKey}`} className="rk-impact" aria-hidden="true" />}
    </div>
  );
});

const PullCard = memo(function PullCard({ who, pick, side, won }: { who: ReactNode; pick: RankedRoundPick | null; side: "left" | "right"; won: boolean | null }) {
  const color = pick ? RANKED_TIER_COLORS[pick.tier] : "#fb7185";
  return (
    <div className={`rk-pull is-${side} ${won ? "is-winner" : won === false ? "is-loser" : ""}`} style={{ "--pull": color } as CSSProperties}>
      <p className="rk-pull-who">{who}</p>
      {pick ? (
        <>
          <p className="rk-pull-answer">{pick.answer}</p>
          <p className="rk-pull-tier">{TIER_SHOUT[pick.tier]} · +{RANKED_TIER_BONUS_SECONDS[pick.tier]}s next round</p>
        </>
      ) : (
        <p className="rk-pull-answer text-rose-300">No answer</p>
      )}
    </div>
  );
});

/** Seconds from the round opening to a correct answer, e.g. "3.4". */
function answerSeconds(pick: RankedRoundPick, startedAt: number) {
  return (Math.max(0, pick.answeredAt - startedAt) / 1000).toFixed(1);
}

/** Fills one flame per round where both players answer; full = Showdown. */
const ShowdownMeter = memo(function ShowdownMeter({ filled, live, suddenDeath, overtime }: { filled: number; live: boolean; suddenDeath: boolean; overtime: boolean }) {
  return (
    <div className={`rk-meter ${live ? "is-live" : ""} ${filled >= RANKED_SHOWDOWN_STREAK - 1 && !live ? "is-close" : ""}`}
      aria-label={live ? "Showdown round" : `Showdown meter ${filled} of ${RANKED_SHOWDOWN_STREAK}`}>
      <span className="rk-meter-label">{live ? (overtime ? "⚡ OVERTIME ⚡" : suddenDeath ? "⚡ SUDDEN DEATH ⚡" : "⚡ SHOWDOWN ⚡") : "SHOWDOWN"}</span>
      <span className="rk-meter-cells">
        {Array.from({ length: RANKED_SHOWDOWN_STREAK }, (_, i) => (
          <i key={i} className={live || i < filled ? "is-on" : ""} />
        ))}
      </span>
    </div>
  );
});

/** GPU-composited countdown bar updated directly via rAF without re-rendering RankedBattle. */
const BattleFuseBar = memo(function BattleFuseBar({
  endsAt,
  durationMs,
  serverOffset,
  danger,
}: {
  endsAt: number;
  durationMs: number;
  serverOffset: number;
  danger: boolean;
}) {
  const fillRef = useRef<HTMLDivElement>(null);
  const sparkRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const rem = Math.max(0, endsAt - (Date.now() + serverOffset));
      const pct = Math.max(0, Math.min(1, rem / Math.max(1, durationMs)));
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${pct})`;
      if (sparkRef.current) sparkRef.current.style.left = `${pct * 100}%`;
      if (rem > 0) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [endsAt, durationMs, serverOffset]);
  return (
    <div className={`rk-fuse ${danger ? "is-danger" : ""}`}>
      <div ref={fillRef} className="rk-fuse-fill" />
      <span ref={sparkRef} className="rk-fuse-spark" />
    </div>
  );
});

export default function RankedBattle({
  match,
  feedback,
  serverNow,
  busy,
  error,
  muted,
  onMute,
  onGuess,
  onForfeit,
  onDone,
  onPlayAgain,
}: {
  match: RankedMatchView;
  feedback?: RankedLobbyResponse["feedback"];
  serverNow: number;
  busy: boolean;
  error: string;
  muted: boolean;
  onMute: () => void;
  onGuess: (guess: string) => Promise<boolean>;
  onForfeit: () => void;
  onDone: () => void;
  onPlayAgain: () => void;
}) {
  const [guess, setGuess] = useState("");
  const [clientNow, setClientNow] = useState(() => Date.now());
  const [fx, setFx] = useState<{ id: number; tier: Tier; round: number } | null>(null);
  const [serverOffset, setServerOffset] = useState(() => serverNow - Date.now());
  const inputRef = useRef<HTMLInputElement>(null);
  const lastRoundRef = useRef(-1);
  const lastTickRef = useRef("");
  const lastRevealRef = useRef(-1);
  const finishedSoundRef = useRef("");
  const showdownSoundRef = useRef(-1);
  const roundNumRef = useRef(0);
  const introSoundRef = useRef(new Set<string>());
  const roundCallRef = useRef("");

  const roundStartsAt = match.round?.startsAt ?? 0;
  const roundEndsAt = match.round?.endsAt ?? 0;
  const isFinished = match.status === "finished" || !match.round;
  const lastBucketRef = useRef("");

  useEffect(() => {
    const id = setTimeout(() => {
      const nowMs = Date.now();
      setServerOffset(serverNow - nowMs);
      setClientNow(nowMs);
    }, 0);
    return () => clearTimeout(id);
  }, [serverNow]);

  // Only trigger a React state update when the displayed second or phase actually changes (~1x/sec),
  // instead of re-rendering the entire battle tree 20x/sec while the player is typing.
  useEffect(() => {
    if (isFinished) return;
    const check = () => {
      const nowMs = Date.now();
      const srv = nowMs + serverOffset;
      const bucket = srv < roundStartsAt
        ? `p:${Math.max(1, Math.ceil((roundStartsAt - srv) / 1000))}`
        : `a:${Math.ceil(Math.max(0, roundEndsAt - srv) / 1000)}`;
      if (bucket !== lastBucketRef.current) {
        lastBucketRef.current = bucket;
        setClientNow(nowMs);
      }
    };
    check();
    const id = setInterval(check, 100);
    return () => clearInterval(id);
  }, [isFinished, roundStartsAt, roundEndsAt, serverOffset]);

  const currentServerMs = clientNow + serverOffset;
  const round = match.round;
  const phase = !round
    ? "finished"
    : currentServerMs < round.startsAt
      ? round.roundNumber === 1
        ? "intro"
        : "reveal"
      : "answering";

  const remainingMs =
    round && phase === "answering"
      ? Math.max(0, round.endsAt - currentServerMs)
      : (RANKED_SECONDS + (round?.bonusSeconds ?? 0)) * 1000;
  const roundDurationMs = (RANKED_SECONDS + (round?.bonusSeconds ?? 0)) * 1000;
  const remainingSec = Math.ceil(remainingMs / 1000);
  const prepSec = round && phase !== "answering" ? Math.max(1, Math.ceil((round.startsAt - currentServerMs) / 1000)) : 0;
  const danger = phase === "answering" && !round?.yourPick && remainingSec <= 3;

  // New round goes live: focus the input.
  useEffect(() => {
    if (!round || phase !== "answering") return;
    if (lastRoundRef.current !== round.roundNumber) {
      lastRoundRef.current = round.roundNumber;
      setGuess("");
      inputRef.current?.focus();
    }
  }, [round, phase]);

  // Intro stingers, in time with the splash: "VS" slam, "ROUND 1" bell, "FIGHT!" boom.
  const introCue = phase === "intro" ? (prepSec >= 3 ? "vs" : prepSec === 2 ? "round" : "fight") : null;
  useEffect(() => {
    if (!introCue) return;
    const key = `${match.id}:${introCue}`;
    if (introSoundRef.current.has(key)) return;
    introSoundRef.current.add(key);
    if (introCue === "vs") playVersus();
    else if (introCue === "round") playRoundCall(true);
    else playFight();
  }, [introCue, match.id]);

  useEffect(() => {
    roundNumRef.current = round?.roundNumber ?? 0;
  }, [round?.roundNumber]);

  // Countdown tick in the final 4 seconds
  useEffect(() => {
    if (!round || phase !== "answering" || round.yourPick || remainingSec > 4 || remainingSec < 1) return;
    const key = `${round.roundNumber}:${remainingSec}`;
    if (lastTickRef.current === key) return;
    lastTickRef.current = key;
    playTick(remainingSec <= 2);
  }, [round, phase, remainingSec]);

  // Correct answer: tier sound + floating bonus over your fighter.
  useEffect(() => {
    if (feedback?.kind === "correct" && feedback.pick) {
      const tier = feedback.pick.tier;
      const roundNumber = roundNumRef.current;
      playPull(tier);
      const frame = requestAnimationFrame(() => setFx({ id: Date.now(), tier, round: roundNumber }));
      return () => cancelAnimationFrame(frame);
    } else if (feedback?.kind === "wrong") {
      playWrong();
    }
  }, [feedback]);

  // Reveal: the punch lands a beat after the lunge starts.
  useEffect(() => {
    const reveal = match.lastReveal;
    if (!reveal || lastRevealRef.current === reveal.roundNumber) return;
    lastRevealRef.current = reveal.roundNumber;
    const youDown = (reveal.loser === "you" || reveal.loser === "both") && match.you.lives === 0;
    const oppDown = (reveal.loser === "opponent" || reveal.loser === "both") && match.opponent.lives === 0;
    const beam = reveal.showdown && (reveal.loser === "you" || reveal.loser === "opponent");
    if (beam) { playBeam(); duckBattleMusic(1.2); }
    else playLunge();
    const id = setTimeout(() => {
      if (!reveal.loser) playClash();
      else if (youDown || oppDown) { duckBattleMusic(3); playKO(); }
      else if (!beam) playHit(reveal.loser !== "you");
    }, beam ? 380 : 320);
    return () => clearTimeout(id);
  }, [match.lastReveal, match.you.lives, match.opponent.lives]);

  // Showdown announcement: thunder and war drums before the round opens.
  const announcingShowdown = Boolean(round?.showdown) && phase === "reveal" && prepSec <= 2;
  useEffect(() => {
    if (!announcingShowdown || !round || showdownSoundRef.current === round.roundNumber) return;
    showdownSoundRef.current = round.roundNumber;
    duckBattleMusic(1.6);
    playShowdown();
  }, [announcingShowdown, round]);

  // "ROUND N" callout before every later round (Showdowns get their own announcement instead).
  const roundCallout = phase === "reveal" && Boolean(match.lastReveal) && !announcingShowdown && prepSec <= 1 && round ? round.roundNumber : 0;
  useEffect(() => {
    if (!roundCallout) return;
    const key = `${match.id}:${roundCallout}`;
    if (roundCallRef.current === key) return;
    roundCallRef.current = key;
    playRoundCall(false);
  }, [roundCallout, match.id]);

  // Fight music: starts when round 1 goes live and plays until the match ends (restarts after unmuting).
  const fighting = match.status === "active" && Boolean(round) && phase !== "intro";
  useEffect(() => {
    if (!fighting || muted) return;
    return startBattleMusic();
  }, [fighting, muted]);
  // Showdown rounds kick the theme into a higher gear.
  const showdownMusic = fighting && Boolean(round?.showdown);
  useEffect(() => {
    setBattleMusicIntensity(showdownMusic ? 1 : 0);
  }, [showdownMusic]);

  // Victory fanfare (or defeat toll) after the dust settles. The timer lives in a ref so the
  // lobby's polling (a fresh match.result every second) can't cancel it before it plays;
  // it's only cancelled if you leave the battle screen.
  const outcomeSoundTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rankUpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasActiveRef = useRef(match.status === "active");
  const rankUpShownRef = useRef("");
  const [rankUpOpen, setRankUpOpen] = useState(false);
  const [rankUpRun, setRankUpRun] = useState(0);
  useEffect(() => {
    if (match.status === "active") wasActiveRef.current = true;
  }, [match.status]);
  useEffect(() => () => {
    if (outcomeSoundTimer.current) clearTimeout(outcomeSoundTimer.current);
    if (rankUpTimer.current) clearTimeout(rankUpTimer.current);
  }, []);
  const finishedOutcome = match.status === "finished" ? match.result?.outcome : undefined;
  const oldRankIdx = match.result ? rankIndexFor(match.result.you.oldPoints) : 0;
  const newRankIdx = match.result ? rankIndexFor(match.result.you.newPoints) : 0;
  const promoted = Boolean(match.status === "finished" && match.result && match.mode !== "friendly" && newRankIdx > oldRankIdx);
  useEffect(() => {
    if (!finishedOutcome || finishedSoundRef.current === match.id) return;
    finishedSoundRef.current = match.id;
    if (finishedOutcome !== "win" && finishedOutcome !== "loss") return;
    outcomeSoundTimer.current = setTimeout(() => {
      outcomeSoundTimer.current = null;
      if (finishedOutcome === "win") playVictory(); else playDefeat();
    }, 900);
  }, [finishedOutcome, match.id]);

  // Rank-up ceremony: launches automatically right after a live match promotes you to a higher tier.
  useEffect(() => {
    if (!promoted || rankUpShownRef.current === match.id) return;
    const seenKey = `luffillion:rankup:${match.id}`;
    let alreadySeen = false;
    try { alreadySeen = sessionStorage.getItem(seenKey) === "1"; } catch { /* ignore */ }
    if (!wasActiveRef.current || alreadySeen) return;
    rankUpShownRef.current = match.id;
    try { sessionStorage.setItem(seenKey, "1"); } catch { /* ignore */ }
    rankUpTimer.current = setTimeout(() => {
      rankUpTimer.current = null;
      setRankUpRun((n) => n + 1);
      setRankUpOpen(true);
      playRankUp(newRankIdx);
    }, 1550);
  }, [promoted, match.id, newRankIdx]);

  function replayRankUp() {
    setRankUpRun((n) => n + 1);
    setRankUpOpen(true);
    playRankUp(newRankIdx);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const trimmed = guess.trim();
    if (!trimmed || busy || phase !== "answering" || round?.yourPick) return;
    playClick();
    void onGuess(trimmed).then((ok) => {
      if (ok) {
        setGuess("");
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    });
  }

  // ---------- Stage choreography ----------
  const reveal = match.lastReveal;
  const showReveal = (phase === "reveal" || phase === "finished") && reveal;
  const revealKey = showReveal ? `r${reveal.roundNumber}` : null;
  const loser = showReveal ? reveal.loser : undefined;
  const result = match.status === "finished" ? match.result : null;
  const finalBlow = result?.reason === "knockout";
  const youHurt = loser === "you" || loser === "both";
  const oppHurt = loser === "opponent" || loser === "both";
  const revealIsShowdown = Boolean(showReveal && reveal.showdown);
  const showdownTie = revealIsShowdown && loser === null;
  const showdownLive = Boolean(round?.showdown) && (phase === "answering" || announcingShowdown);
  const overtime = Boolean(round && round.roundNumber > RANKED_MAX_ROUNDS);
  const stormy = showdownLive || (phase === "reveal" && revealIsShowdown) || (phase === "finished" && revealIsShowdown);
  const beamFrom = revealIsShowdown && loser === "opponent" ? "left" : revealIsShowdown && loser === "you" ? "right" : null;
  const beamPick = beamFrom === "left" ? reveal?.yourPick : beamFrom === "right" ? reveal?.opponentPick : null;

  function poseFor(who: "you" | "opponent"): Pose {
    const other = who === "you" ? "opponent" : "you";
    if (result) {
      if (result.outcome === "draw") return "idle";
      const won = (result.outcome === "win") === (who === "you");
      if (won) return "winner";
      return result.reason === "forfeit" ? "idle" : "ko";
    }
    if (phase === "intro") return "enter";
    if (announcingShowdown) return "idle";
    if (phase === "reveal" && showReveal) {
      if (loser === who || loser === "both") return "hit";
      if (loser === other) return "attack";
      return "clash";
    }
    if (phase === "answering") {
      const locked = who === "you" ? Boolean(round?.yourPick) : Boolean(round?.opponentLocked);
      return locked ? "charged" : "idle";
    }
    return "idle";
  }
  const youPose = poseFor("you");
  const oppPose = poseFor("opponent");
  const yourTierColor = round?.yourPick ? RANKED_TIER_COLORS[round.yourPick.tier] : undefined;

  let callout: { text: string; kind: string } | null = null;
  if (result) {
    callout = result.reason === "knockout"
      ? { text: "K.O.!", kind: "ko" }
      : result.reason === "forfeit"
        ? { text: "FORFEIT", kind: "time" }
        : { text: "TIME!", kind: "time" };
  } else if (phase === "intro") {
    callout = prepSec >= 3 ? null : prepSec === 2 ? { text: "ROUND 1", kind: "round" } : { text: "FIGHT!", kind: "fight" };
  } else if (phase === "reveal" && showReveal && round) {
    if (announcingShowdown) callout = null;
    else if (prepSec <= 1) callout = { text: `ROUND ${round.roundNumber}`, kind: "round" };
    else if (loser === "both") callout = { text: "DOUBLE HIT!", kind: "ouch" };
    else if (revealIsShowdown) {
      const initiative = reveal?.decidedBy === "speed";
      callout = loser === "opponent"
        ? { text: initiative ? "FIRST STRIKE!" : "SHOWDOWN WON!", kind: "hit" }
        : loser === "you"
          ? { text: initiative ? "TOO SLOW!" : "SHOWDOWN LOST!", kind: "ouch" }
          : { text: "STANDOFF!", kind: "clash" };
    } else {
      callout = loser === "opponent" ? { text: "DIRECT HIT!", kind: "hit" } : loser === "you" ? { text: "OUCH!", kind: "ouch" } : { text: "CLASH!", kind: "clash" };
    }
  }

  const timerText = phase === "answering" ? String(remainingSec) : phase === "finished" ? "END" : String(prepSec);
  const finishedTitle = result ? (result.outcome === "win" ? "VICTORY!" : result.outcome === "loss" ? "DEFEAT" : "DRAW!") : "";

  return (
    <main className={`ranked-shell rk-battle ${match.mode === "friendly" ? "is-friendly" : ""}`}>
      <header className="rk-topbar">
        <div className="flex items-center gap-3">
          {match.status === "active" ? (
            <button type="button" onClick={onForfeit} disabled={busy} className="rk-btn-muted h-8 px-3 text-sm text-rose-200">
              <Flag size={14} className="mr-1 inline" /> Forfeit
            </button>
          ) : (
            <button type="button" onClick={onDone} className="rk-link">
              ← Back to Ranked Lobby
            </button>
          )}
        </div>
        <div className="rk-brand">
          <Swords size={20} />
          <span>
            {match.mode === "friendly" ? "FRIENDLY BATTLE" : match.mode === "bot" ? "BOT BATTLE" : "RANKED DUEL"} <small>{round ? `ROUND ${round.roundNumber}` : "FINISHED"}</small>
          </span>
        </div>
        <button type="button" onClick={onMute} aria-label={muted ? "Unmute sound effects" : "Mute sound effects"} className="rk-icon-btn">
          {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
        </button>
      </header>

      <div className="rk-battle-page">
        {/* ---------- HUD ---------- */}
        <section className="rk-hud" aria-label="Battle status">
          <HudSide player={match.you} side="left" breakingKey={youHurt ? revealKey : null} />
          <div className={`rk-medallion ${danger ? "is-danger" : ""} ${phase === "answering" ? "is-live" : ""} ${showdownLive ? "is-showdown" : ""}`} aria-live="off">
            <small>{showdownLive ? (overtime ? "OVERTIME" : "SHOWDOWN") : round ? `RND ${round.roundNumber}` : "MATCH"}</small>
            <strong>{timerText}</strong>
          </div>
          <HudSide player={match.opponent} side="right" breakingKey={oppHurt ? revealKey : null} />
        </section>
        <div className="rk-track" aria-label="Round results">
          {Array.from({ length: Math.max(match.history.length + (round ? 1 : 0), 1) }, (_, i) => {
            const h = match.history.find((x) => x.roundNumber === i + 1);
            const cls = h
              ? h.loser === "opponent" ? "is-won" : h.loser === "you" ? "is-lost" : h.loser === "both" ? "is-double" : "is-tie"
              : round?.roundNumber === i + 1 ? "is-current" : "";
            const sd = h ? h.showdown : round?.roundNumber === i + 1 && round.showdown;
            return <span key={i} className={`rk-pip ${cls} ${sd ? "is-sd" : ""} ${i >= RANKED_MAX_ROUNDS ? "is-ot" : ""}`} title={h ? `Round ${i + 1}${h.showdown ? " · Showdown" : ""}` : undefined} />;
          })}
        </div>
        {match.status === "active" && (
          <ShowdownMeter filled={match.showdownMeter} live={showdownLive} suddenDeath={showdownLive && Boolean(reveal?.showdown) && reveal?.loser === null} overtime={overtime} />
        )}

        {/* ---------- Stage ---------- */}
        <section className={`rk-stage ${danger ? "is-danger" : ""} ${result ? "is-over" : ""} ${stormy ? "is-showdown" : ""}`} aria-hidden="true">
          <div key={revealKey && loser ? `shake:${revealKey}` : "still"} className={`rk-stage-inner ${revealKey && loser ? (finalBlow && result ? "is-quake" : "is-shake") : ""}`}>
            <div className="rk-sky" />
            <div className="rk-sun" />
            <div className="rk-cloud c1" /><div className="rk-cloud c2" /><div className="rk-cloud c3" />
            <div className="rk-sea" />
            <div className="rk-deck" />
            {stormy && <><div className="rk-bolt b1" /><div className="rk-bolt b2" /><div className="rk-flash" /></>}
            {phase === "reveal" && loser === null && !announcingShowdown && <div key={`clash:${revealKey}`} className="rk-clash-spark" />}
            {beamFrom && (phase === "reveal" || phase === "finished") && (
              <div key={`beam:${revealKey}`} className={`rk-beam from-${beamFrom}`} style={{ "--beam": beamPick ? RANKED_TIER_COLORS[beamPick.tier] : "#fbbf24" } as CSSProperties} />
            )}
            <Fighter
              player={match.you}
              side="left"
              pose={youPose}
              poseKey={`${youPose}:${revealKey ?? round?.roundNumber ?? "end"}`}
              aura={yourTierColor}
              shout={fx && phase === "answering" && fx.round === round?.roundNumber ? { text: `${TIER_SHOUT[fx.tier]} +${RANKED_TIER_BONUS_SECONDS[fx.tier]}s`, color: RANKED_TIER_COLORS[fx.tier], key: String(fx.id) } : null}
              damage={youHurt && phase === "reveal" ? revealKey : null}
              burning={showdownLive && !round?.yourPick}
            />
            <Fighter
              player={match.opponent}
              side="right"
              pose={oppPose}
              poseKey={`${oppPose}:${revealKey ?? round?.roundNumber ?? "end"}`}
              bubble={phase === "answering" ? (round?.opponentLocked ? "locked" : "thinking") : null}
              damage={oppHurt && phase === "reveal" ? revealKey : null}
              aura={showdownLive ? "#f43f5e" : undefined}
              burning={showdownLive}
            />
            {phase === "intro" && prepSec >= 3 && (
              <div className="rk-vs-splash">
                <div className="rk-vs-plate is-left"><RankedUsername username={match.you.username} /><small className={titleClass(match.you.title)}>{match.you.title}</small></div>
                <div className="rk-vs-big">VS</div>
                <div className="rk-vs-plate is-right"><RankedUsername username={match.opponent.username} /><small className={titleClass(match.opponent.title)}>{match.opponent.title}</small></div>
              </div>
            )}
            {announcingShowdown && round && (
              <div key={`sd:${round.roundNumber}`} className="rk-showdown-splash">
                <div className="rk-showdown-title">
                  {round.roundNumber === RANKED_MAX_ROUNDS + 1 ? "OVERTIME" : showdownTie ? "SUDDEN DEATH" : overtime ? "OVERTIME" : "SHOWDOWN"}
                </div>
                <div className="rk-showdown-sub">{overtime ? "Every round is a Showdown" : "Less niche pull loses a life"}</div>
                <div className="rk-showdown-sub rk-showdown-sub2">Same rarity? First to answer wins</div>
              </div>
            )}
            {callout && <div key={`${callout.text}:${revealKey ?? ""}`} className={`rk-callout is-${callout.kind}`}>{callout.text}</div>}
            {result && <div className={`rk-result-banner is-${result.outcome}`}><span>{finishedTitle}</span></div>}
          </div>
        </section>

        {error && (
          <p role="alert" className="rk-error mx-auto max-w-2xl">
            {error}
          </p>
        )}

        {/* ---------- Panel under the stage ---------- */}
        <section className="rk-arena px-box px-scan">
          {result ? (
            <div className="text-center">
              <p className="rk-eyebrow">
                {match.mode === "friendly"
                  ? "FRIENDLY BATTLE · NO RANK POINTS"
                  : match.mode === "bot"
                  ? "BOT BATTLE · HALF RP"
                  : result.reason === "forfeit"
                    ? "MATCH FORFEITED"
                    : result.reason === "knockout"
                      ? "KNOCKOUT"
                      : "FINAL DECISION"}
              </p>
              <h1 className={`rk-final-title is-${result.outcome}`}>{finishedTitle}</h1>

              {promoted && (
                <div
                  className="rk-rankup-inline mx-auto mt-4 max-w-md"
                  style={{ "--new-tier": rankTierFor(result.you.newPoints).color } as CSSProperties}
                >
                  <div className="flex items-center gap-2.5 text-left">
                    <RankShield points={result.you.oldPoints} size={30} />
                    <span className="font-pixel-display text-lg text-amber-200">▸</span>
                    <RankShield points={result.you.newPoints} size={38} />
                    <div className="ml-1 min-w-0">
                      <p className="rk-eyebrow">PROMOTED · RANK UP!</p>
                      <p className="font-pixel-display text-xl text-white">
                        <span style={{ color: rankTierFor(result.you.oldPoints).color }}>{rankTierFor(result.you.oldPoints).name}</span>
                        {" ▸ "}
                        <span style={{ color: rankTierFor(result.you.newPoints).color }}>{rankTierFor(result.you.newPoints).name}</span>
                      </p>
                    </div>
                  </div>
                  <button type="button" onClick={replayRankUp} className="rk-btn-gold shrink-0 px-3 py-1.5 text-sm">
                    REPLAY ▸
                  </button>
                </div>
              )}

              {match.mode !== "friendly" && (
                <div className="mx-auto mt-4 max-w-md border border-white/15 bg-white/[.04] p-4">
                  <p className="text-sm tracking-[0.25em] text-slate-400">{match.mode === "bot" ? "RANKED POINTS · HALF (BOT)" : "RANKED POINTS"}</p>
                  <p className={`rk-rp-delta font-pixel-display text-4xl font-bold ${result.you.delta > 0 ? "text-emerald-300" : result.you.delta < 0 ? "text-rose-300" : "text-slate-200"}`}>
                    {result.you.delta >= 0 ? `+${result.you.delta}` : result.you.delta} RP
                  </p>
                  <p className="mt-1 text-base text-slate-300">
                    {result.you.oldPoints} RP → <strong className="font-normal text-white">{result.you.newPoints} RP</strong> (
                    <span style={{ color: rankTierFor(result.you.newPoints).color }}>{rankTierFor(result.you.newPoints).name}</span>)
                  </p>
                  <div className="mt-2 flex flex-wrap justify-center gap-3 text-sm text-slate-400">
                    <span>Base: {result.you.baseDelta >= 0 ? `+${result.you.baseDelta}` : result.you.baseDelta}</span>
                    {result.you.streakBonus > 0 && (
                      <span className="inline-flex items-center gap-1 text-amber-300"><StreakFlame streak={result.you.newStreak} size={22} /> {result.you.newStreak}-Win Streak: +{result.you.streakBonus}</span>
                    )}
                    {(result.you.topRankBonus ?? 0) > 0 && (
                      <span className="text-amber-300">Beat the #1 captain: ×2 (+{result.you.topRankBonus})</span>
                    )}
                    {result.outcome === "loss" && (result.you.rankProtected || (result.you.newPoints === 0 && result.you.oldPoints === 0)) && (
                      <span className="text-cyan-200">{rankTierFor(result.you.newPoints).name} rank protected ({rankTierFor(result.you.newPoints).min} RP floor)</span>
                    )}
                  </div>
                  {(result.you.bountyGain ?? 0) > 0 && (
                    <p className="rk-bounty-gain mt-3 border-t border-white/10 pt-2 text-lg text-amber-200">
                      BOUNTY <strong className="font-normal tabular-nums text-amber-100">+฿{result.you.bountyGain!.toLocaleString()}</strong>
                      <span className="block text-sm text-slate-400">
                        {result.you.bountyGain! >= BOUNTY_UPSET_TWO ? "Giant upset: beat a captain 2+ ranks above you" : result.you.bountyGain! >= BOUNTY_UPSET_ONE ? "Upset: beat a captain a rank above you" : "Ranked win"}
                        {result.you.bountyGain! % BOUNTY_PER_WIN === BOUNTY_FLAWLESS_BONUS ? ` · +฿${BOUNTY_FLAWLESS_BONUS.toLocaleString()} for keeping every life` : ""}
                      </span>
                    </p>
                  )}
                </div>
              )}

              {match.mode !== "friendly" && result.rewards.length > 0 && (
                <div className="rk-reward-list mx-auto mt-3 max-w-md">
                  {result.rewards.map((id) => {
                    const berry = RANKED_BERRY_ACHIEVEMENTS.find((a) => a.id === id);
                    if (berry) return (
                      <div key={id} className="rk-reward" style={{ "--rk-reward": "#fcd34d" } as CSSProperties}>
                        <span className="grid h-12 w-12 shrink-0 place-items-center"><BerryMark size={34} /></span>
                        <div className="min-w-0 flex-1 text-left">
                          <p className="rk-eyebrow">ACHIEVEMENT UNLOCKED · {berry.title.toUpperCase()}</p>
                          <p className="text-base text-white">Reward: <span className="text-amber-200">฿{berry.berries.toLocaleString()} berries</span> ready to claim.</p>
                          <p className="text-sm text-slate-400">Claim it from the Ranked menu › Achievements.</p>
                        </div>
                      </div>
                    );
                    const def = RANKED_ACHIEVEMENTS.find((a) => a.id === id);
                    if (!def) return null;
                    return (
                      <div key={id} className="rk-reward" style={{ "--rk-reward": TREASURE_RARITY_COLORS[def.chest] } as CSSProperties}>
                        <PixelChest chest={def.chest} size={48} className="shrink-0" />
                        <div className="min-w-0 flex-1 text-left">
                          <p className="rk-eyebrow">{def.tier === "bronze" ? "WELCOME GIFT" : "RANK REACHED"} · {def.title.toUpperCase()}</p>
                          <p className="text-base text-white">
                            <span style={{ color: TREASURE_RARITY_COLORS[def.chest] }} className="capitalize">{def.chest} Chest</span> added to your unopened chests.
                          </p>
                          <p className="text-sm text-slate-400">Open it from the Ranked menu › Shop or Achievements.</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={onPlayAgain} className="rk-btn-gold h-11 px-6">FIND NEW MATCH ▸</button>
                <button type="button" onClick={onDone} className="rk-btn-muted h-11 px-5">BACK TO LOBBY</button>
              </div>

              {match.history.length > 0 && (
                <div className="mt-6 border-t border-white/10 pt-4 text-left">
                  <p className="rk-eyebrow mb-2">ROUND BREAKDOWN</p>
                  <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                    {match.history.map((h) => (
                      <div key={h.roundNumber} className={`rk-history-row ${h.loser === "opponent" ? "is-won" : h.loser === "you" || h.loser === "both" ? "is-lost" : ""} ${h.showdown ? "is-sd" : ""}`}>
                        <p className="text-slate-400">
                          {h.showdown && <span className="rk-sd-tag">⚡ SHOWDOWN</span>}R{h.roundNumber} · {h.prompt}
                        </p>
                        <div className="mt-1 flex flex-wrap justify-between gap-2 text-base">
                          <span>
                            You:{" "}
                            {h.yourPick ? (
                              <span className={TIER_CONFIG[h.yourPick.tier].text}>{h.yourPick.answer} (+{RANKED_TIER_BONUS_SECONDS[h.yourPick.tier]}s){h.decidedBy === "speed" && <span className="text-slate-400"> · {answerSeconds(h.yourPick, h.startedAt)}s</span>}</span>
                            ) : (
                              <span className="text-rose-300">No answer</span>
                            )}
                          </span>
                          <span>
                            <RankedUsername username={match.opponent.username} plain />:{" "}
                            {h.opponentPick ? (
                              <span className={TIER_CONFIG[h.opponentPick.tier].text}>{h.opponentPick.answer} (+{RANKED_TIER_BONUS_SECONDS[h.opponentPick.tier]}s){h.decidedBy === "speed" && <span className="text-slate-400"> · {answerSeconds(h.opponentPick, h.startedAt)}s</span>}</span>
                            ) : (
                              <span className="text-rose-300">No answer</span>
                            )}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : phase === "intro" ? (
            <div className="py-2 text-center">
              <p className="rk-eyebrow">{match.mode === "bot" ? "PLAYER VS BOT · HALF RP" : `PLAYER VS PLAYER · ${match.mode === "friendly" ? "FRIENDLY" : "RANKED"}`}</p>
              <p className="mt-2 font-pixel-display text-2xl text-white">Get ready to battle!</p>
              <p className="mt-2 text-base text-slate-300">
                {RANKED_SECONDS} seconds per question. Rarer answers add bonus time to your next round. Only a missed question costs a life.
              </p>
              <p className="rk-intro-sd">
                ⚡ Both answer {RANKED_SHOWDOWN_STREAK} in a row → <strong>SHOWDOWN</strong>: the less niche pull loses a life. Same rarity? The faster answer wins.
                {" "}Last captain standing wins. After round {RANKED_MAX_ROUNDS}, it&apos;s <strong>OVERTIME</strong>: every round is a Showdown.
              </p>
              {match.mode === "bot" && (
                <p className="mt-2 text-sm text-amber-200/90">
                  🤖 Bots get <strong>increasingly more difficult</strong> according to your win streak.
                </p>
              )}
            </div>
          ) : phase === "reveal" && reveal ? (
            <div className="text-center">
              <p className="rk-eyebrow">{reveal.showdown ? "⚡ SHOWDOWN" : `ROUND ${reveal.roundNumber}`} RESULT</p>
              <h2 className={`rk-reveal-title ${loser === "opponent" ? "is-good" : loser === "you" || loser === "both" ? "is-bad" : ""}`}>
                {loser === "both"
                  ? "Nobody answered. Double hit!"
                  : reveal.showdown
                    ? loser === "opponent"
                      ? !reveal.opponentPick ? <><RankedUsername username={match.opponent.username} plain /> froze in the Showdown!</>
                        : reveal.decidedBy === "speed" ? "Showdown won! Same rarity, but you answered first." : "Showdown won! Your pull was rarer."
                      : loser === "you"
                        ? !reveal.yourPick ? "You froze in the Showdown!"
                          : reveal.decidedBy === "speed" ? <>Showdown lost! Same rarity, but <RankedUsername username={match.opponent.username} plain /> answered first.</>
                          : <>Showdown lost! <RankedUsername username={match.opponent.username} plain />&apos;s pull was rarer.</>
                        : "Standoff! Same rarity, same instant."
                    : loser === "opponent"
                      ? <><RankedUsername username={match.opponent.username} plain /> didn&apos;t answer. Takes a hit!</>
                      : loser === "you"
                        ? "No answer. You took a hit!"
                        : "Both landed! No life lost."}
              </h2>
              <div key={revealKey} className="rk-pulls">
                <PullCard who="YOUR ATTACK" pick={reveal.yourPick} side="left" won={loser === "opponent" ? true : loser === "you" ? false : null} />
                <span className="rk-pulls-vs">VS</span>
                <PullCard who={<><RankedUsername username={match.opponent.username.toUpperCase()} plain />&apos;S ATTACK</>} pick={reveal.opponentPick} side="right" won={loser === "you" ? true : loser === "opponent" ? false : null} />
              </div>
              {reveal.decidedBy === "speed" && reveal.yourPick && reveal.opponentPick && (
                <p className="rk-initiative">
                  ⚡ INITIATIVE · You {answerSeconds(reveal.yourPick, reveal.startedAt)}s vs {answerSeconds(reveal.opponentPick, reveal.startedAt)}s
                </p>
              )}
              {round?.showdown ? (
                <p className="rk-sd-next">⚡ {showdownTie ? "SUDDEN DEATH SHOWDOWN" : overtime ? "OVERTIME SHOWDOWN" : "SHOWDOWN"} NEXT · LESS NICHE PULL LOSES A LIFE · SAME RARITY: FASTEST WINS ⚡</p>
              ) : !loser && !reveal.showdown ? (
                <p className="mt-3 text-base text-amber-200">Showdown meter {match.showdownMeter}/{RANKED_SHOWDOWN_STREAK}</p>
              ) : null}
              <p className="mt-2 text-base text-cyan-200">Next round in {prepSec}…</p>
            </div>
          ) : round ? (
            <div className={round.showdown ? "rk-sd-panel" : undefined}>
              {round.showdown && <p className="rk-sd-rule">⚡ {overtime ? "OVERTIME" : "SHOWDOWN"} · Rarest pull wins. Less niche pull loses a life. Same rarity: first to answer wins.</p>}
              <div className="flex items-center justify-between gap-4">
                <span className="rk-eyebrow">ROUND {round.roundNumber} · {RANKED_SECONDS}{round.bonusSeconds ? ` + ${round.bonusSeconds}` : ""}S {round.showdown ? "SHOWDOWN" : "BLITZ"}</span>
                {round.opponentLocked && !round.yourPick && <span className="rk-pressure">⚡ OPPONENT LOCKED IN</span>}
              </div>
              <BattleFuseBar endsAt={round.endsAt} durationMs={roundDurationMs} serverOffset={serverOffset} danger={danger} />
              <h1 key={round.roundNumber} className="rk-prompt">{round.prompt}</h1>
              <p className="mt-1 text-base text-slate-400">{round.hint}</p>

              {round.yourPick ? (
                <div className="rk-locked" style={{ "--pull": RANKED_TIER_COLORS[round.yourPick.tier] } as CSSProperties}>
                  <p className="text-sm tracking-widest text-emerald-300">LOCKED IN! POWERING UP…</p>
                  <p className="mt-1 text-2xl text-white">
                    {round.yourPick.answer}{" "}
                    <span className={TIER_CONFIG[round.yourPick.tier].text}>(+{RANKED_TIER_BONUS_SECONDS[round.yourPick.tier]}s next round)</span>
                  </p>
                  <p className="mt-1 text-base text-slate-300">
                    {round.opponentLocked ? "Both locked. Here it comes…" : <>Waiting for <RankedUsername username={match.opponent.username} plain />…</>}
                  </p>
                </div>
              ) : (
                <div className="mt-5">
                  {feedback?.kind === "wrong" && (
                    <div className="rk-miss mb-3 text-center text-base text-rose-300">
                      {feedback.suggestion ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            playSuggest();
                            void onGuess(feedback.suggestion!).then((ok) => {
                              if (ok) setGuess("");
                            });
                          }}
                          className="border border-amber-300/70 bg-[#1a2540] px-3 py-1 text-amber-200 hover:bg-[#24335a]"
                        >
                          Did you mean <strong>{feedback.suggestion}</strong>? Use this ▸
                        </button>
                      ) : (
                        "Missed! Keep swinging!"
                      )}
                    </div>
                  )}
                  <form onSubmit={submit} className="flex gap-2">
                    <input
                      ref={inputRef}
                      autoFocus
                      value={guess}
                      onChange={(e) => setGuess(e.target.value)}
                      maxLength={80}
                      enterKeyHint="send"
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      placeholder="Type an answer to attack…"
                      aria-label="Ranked answer"
                      className={`rk-answer-input h-12 flex-1 px-3 text-xl ${feedback?.kind === "wrong" ? "is-miss" : ""}`}
                    />
                    <button type="submit" disabled={busy || !guess.trim()} className="rk-btn-gold rk-attack-btn h-12 px-6">
                      {busy ? "…" : "ATTACK ▸"}
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : null}
        </section>
      </div>

      {promoted && result && rankUpOpen && (() => {
        const oldT = rankTierFor(result.you.oldPoints);
        const newT = rankTierFor(result.you.newPoints);
        const rankChest = result.rewards
          .map((id) => RANKED_ACHIEVEMENTS.find((a) => a.id === id))
          .find((a) => a && a.tier !== "bronze");
        return (
          <div
            key={rankUpRun}
            className="rk-rankup-backdrop"
            style={{ "--old-tier": oldT.color, "--new-tier": newT.color } as CSSProperties}
            role="dialog"
            aria-modal="true"
            aria-labelledby="rk-rankup-title"
            onKeyDown={(e) => { if (e.key === "Escape") { playClick(); setRankUpOpen(false); } }}
            onMouseDown={(e) => { if (e.target === e.currentTarget) { playClick(); setRankUpOpen(false); } }}
          >
            <div className="rk-rankup-rays" aria-hidden="true" />
            <div className="rk-rankup-flash" aria-hidden="true" />
            <div className="rk-rankup-card px-scan">
              <button
                type="button"
                aria-label="Close rank up celebration"
                onClick={() => { playClick(); setRankUpOpen(false); }}
                className="rk-icon-btn absolute right-3 top-3"
              >
                <X size={17} />
              </button>
              <p className="rk-rankup-eyebrow">⚡ GRAND LINE PROMOTION ⚡</p>
              <h2 id="rk-rankup-title" className="rk-rankup-headline">RANK UP!</h2>

              <div className="rk-rankup-stage" aria-hidden="true">
                <div className="rk-rankup-halo" />
                <div className="rk-rankup-ring" />
                {SPARK_VECTORS.map(([dx, dy], i) => (
                  <span
                    key={i}
                    className="rk-rankup-spark"
                    style={{ "--dx": `${dx}px`, "--dy": `${dy}px` } as CSSProperties}
                  />
                ))}
                <div className="rk-rankup-old">
                  <RankShield points={result.you.oldPoints} size={74} />
                </div>
                <div className="rk-rankup-new">
                  <RankShield points={result.you.newPoints} size={92} />
                </div>
              </div>

              <p className="rk-rankup-tier-name">{newT.name.toUpperCase()} TIER</p>
              <div className="rk-rankup-shift">
                <span style={{ color: oldT.color }}>{oldT.name}</span>
                <span className="text-amber-300">▸</span>
                <strong className="font-normal" style={{ color: newT.color }}>{newT.name}</strong>
                <span className="text-slate-400">·</span>
                <span className="tabular-nums text-white">{result.you.newPoints} RP</span>
              </div>

              <div className="rk-rankup-bar" aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) => (
                  <i key={i} style={{ animationDelay: `${i * 55}ms` }} />
                ))}
              </div>

              <p className="rk-rankup-meta">
                Rank protected at <strong className="font-normal text-white">{newT.min} RP</strong> — you can&apos;t drop out of <span style={{ color: newT.color }}>{newT.name}</span>!
              </p>

              {rankChest && (
                <div
                  className="rk-reward mx-auto mt-3 max-w-sm"
                  style={{ "--rk-reward": TREASURE_RARITY_COLORS[rankChest.chest], animationDelay: "1.05s" } as CSSProperties}
                >
                  <PixelChest chest={rankChest.chest} size={42} className="shrink-0" />
                  <div className="min-w-0 flex-1 text-left">
                    <p className="rk-eyebrow">RANK CHEST UNLOCKED</p>
                    <p className="text-base text-white">
                      <span style={{ color: TREASURE_RARITY_COLORS[rankChest.chest] }} className="capitalize">{rankChest.chest} Chest</span> added to your unopened chests!
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-5 flex justify-center">
                <button
                  type="button"
                  autoFocus
                  onClick={() => { playClick(); setRankUpOpen(false); }}
                  className="rk-btn-gold h-11 px-8"
                >
                  CONTINUE ▸
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </main>
  );
}
