"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Gift, X } from "lucide-react";
import CharacterPortrait from "./CharacterPortrait";
import BerryMark from "./BerryMark";
import PixelChest from "./PixelChest";
import MysteryBoxArt from "./MysteryBoxArt";
import KrakenSummonArt from "./pass-art/KrakenSummonArt";
import {
  BeastStormWrathArt,
  EmetHakiKnotArt,
  NikaBonfireArt,
  ZuneshaMarker,
} from "./pass-art/VoidCenturyPassArt";
import type { CharacterId } from "@/data/playable-characters";
import { canEquipColosseumBoxing, requiredCharacterLabelForVictory } from "@/lib/colosseum";
import { TREASURE_RARITY_COLORS, type ChestRarity } from "@/lib/treasure";
import {
  playBeastStormWrathFinish,
  playCannonFinish,
  playClick,
  playDrownFinish,
  playEmetHakiKnotFinish,
  playKrakenFinish,
  playNikaBonfireDanceFinish,
  playPlankFinish,
  playMysteryCharge,
  playMysteryBurst,
  playMysteryReveal,
  playMysterySpinTick,
} from "@/lib/sound";
import {
  BATTLE_PASS_MAX_LEVEL,
  cumulativeXpForLevel,
  endsAtForSeason,
  levelsForSeason,
  type BattlePassStateResponse,
  type MysteryBoxRoll,
  type PassReward,
} from "@/data/battle-pass";

export type BattlePassPlayerState = BattlePassStateResponse;

interface Props {
  open: boolean;
  onClose: () => void;
  embedded?: boolean;
  state: BattlePassPlayerState;
  isCreator: boolean;
  onAction: (body: Record<string, unknown>) => Promise<void>;
  busyAction: string | null;
  onActivateBoost: () => void;
  onOpenPayPal: () => void;
  onSignIn?: () => void;
  mysteryRoll: MysteryBoxRoll | null;
  mysteryRollKey: number;
  onDismissMystery: () => void;
  feedback: { text: string; kind: "info" | "error" } | null;
}

const PASS_CHARACTER_IDS = new Set<string>([
  "koleniko",
  "maccus",
  "davy-jones",
  "zunesha",
  "emet",
  "beast-luffy",
  "nika",
]);

function resolvePassCharacterId(itemId: string | undefined): CharacterId {
  return (itemId && PASS_CHARACTER_IDS.has(itemId) ? itemId : "davy-jones") as CharacterId;
}

/** Crisp pixel SVG icons for every Battle Pass reward type (zero emojis). */
function RewardArt({ reward, size = "slot" }: { reward: PassReward; size?: "slot" | "large" }) {
  const px = size === "large" ? 56 : 38;
  if (reward.type === "character") {
    const cid = resolvePassCharacterId(reward.itemId);
    return <CharacterPortrait characterId={cid} size={size === "large" ? 68 : 48} />;
  }
  if (reward.type === "berries") return <BerryMark size={size === "large" ? 44 : 30} />;
  if (reward.type === "chest") return <PixelChest chest={reward.itemId as ChestRarity} size={size === "large" ? 54 : 40} />;
  if (reward.type === "mystery_box") return <MysteryBoxArt size={px} />;
  if (reward.type === "placeholder") return <span className="bp-reserved-mark">?</span>;
  if (reward.type === "victory" && reward.itemId === "summon-kraken") {
    return <KrakenSummonArt size={size === "large" ? 64 : 48} />;
  }
  if (reward.type === "victory" && reward.itemId === "emet-haki-knot") {
    return <EmetHakiKnotArt size={size === "large" ? 64 : 48} />;
  }
  if (reward.type === "victory" && reward.itemId === "nika-bonfire-dance") {
    return <NikaBonfireArt size={size === "large" ? 64 : 48} />;
  }
  if (reward.type === "victory" && reward.itemId === "beast-storm-wrath") {
    return <BeastStormWrathArt size={size === "large" ? 64 : 48} />;
  }

  return (
    <svg width={px} height={px} viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
      {reward.type === "hint_token" ? (
        <>
          <path fill="#433322" d="M7 2h10v2h3v12h-3v4H7v-4H4V4h3z" />
          <path fill="#d6ab51" d="M8 4h8v2h2v8h-2v3H8v-3H6V6h2z" />
          <path fill="#fff1b5" d="M9 5h4v2h2v2h-2v3h-2v2H9v-3h2V9h2V7H9zM10 15h2v2h-2z" />
        </>
      ) : reward.type === "double_xp" || reward.type === "double_rp" ? (
        <>
          <path fill="#272332" d="M9 2h6v3h2v3h2v12H5V8h2V5h2z" />
          <path fill={reward.type === "double_rp" ? "#38bdf8" : "#e9bb5d"} d="M9 3h6v3H9zM7 9h10v10H7z" />
          <path fill={reward.type === "double_rp" ? "#0c4a6e" : "#9c482f"} d="M8 10h8v7H8z" />
          <path fill="#ffedb4" d="M12 10h3l-3 3h2l-4 4 1-3H9z" />
        </>
      ) : reward.type === "streak_protector" ? (
        /* Shield with glowing inner flame */
        <>
          <path fill="#1e293b" d="M5 2h14v9h-1v4h-2v3h-2v2h-4v-2H8v-3H6v-4H5z" />
          <path fill="#eab308" d="M6 3h12v8h-1v3h-2v3h-2v1h-2v-1H9v-3H7v-3H6z" />
          <path fill="#0f172a" d="M8 5h8v6h-1v3h-2v2h-2v-2H9v-3H8z" />
          <path fill="#fb923c" d="M11 6h2v2h1v4h-1v2h-2v-2h-1V8h1z" />
          <path fill="#fef08a" d="M11 9h2v3h-2z" />
        </>
      ) : reward.type === "death_anim" && reward.itemId === "drown" ? (
        /* Sinking into ocean waves + splash */
        <>
          <path fill="#bae6fd" d="M6 5h2v4H6zM11 3h2v5h-2zM16 5h2v4h-2z" />
          <path fill="#38bdf8" d="M2 11h4v2h3v-2h6v2h3v-2h4v9H2z" />
          <path fill="#0369a1" d="M2 15h20v5H2z" />
          <path fill="#0f172a" d="M10 9h4v5h-4z" />
        </>
      ) : reward.type === "death_anim" && reward.itemId === "plank" ? (
        /* Timber plank jutting over ocean */
        <>
          <path fill="#9a6332" d="M2 9h15v3H2z" />
          <path fill="#5c3818" d="M2 12h15v1H2z" />
          <path fill="#f8fafc" d="M14 4h3v4h-3z" />
          <path fill="#fbbf24" d="M18 11h2v3h-2z" />
          <path fill="#0284c7" d="M2 16h20v5H2z" />
          <path fill="#7dd3fc" d="M15 15h5v2h-5z" />
        </>
      ) : reward.type === "death_anim" && reward.itemId === "cannon" ? (
        /* Pirate naval cannon blasting golden fire into the sky */
        <>
          <path fill="#78350f" d="M3 16h9v3H3zM4 19h3v2H4zM9 19h3v2H9z" />
          <path fill="#fbbf24" d="M5 19h1v1H5zM10 19h1v1h-1zM2 10h2v2H2z" />
          <path fill="#1e293b" d="M4 12h5v4H4zM8 10h5v4H8zM12 8h5v4h-5z" />
          <path fill="#475569" d="M5 12h4v1H5zM9 10h4v1H9zM13 8h3v1h-3z" />
          <path fill="#f97316" d="M17 6h3v5h-3zM19 4h3v3h-3z" />
          <path fill="#fef08a" d="M17 8h2v2h-2zM20 5h2v2h-2z" />
        </>
      ) : reward.type === "victory" ? (
        /* Kraken tentacles & abyssal maw */
        <>
          <path fill="#0f766e" d="M3 18V9h3v7h2V6h8v10h2V9h3v9h-3v2H6v-2z" />
          <path fill="#2dd4bf" d="M4 7h2v3H4zM18 7h2v3h-2zM9 8h2v2H9zM13 8h2v2h-2z" />
          <path fill="#1e1b4b" d="M9 11h6v5H9z" />
          <path fill="#f8fafc" d="M9 11h1v2H9zM11 11h2v2h-2zM14 11h1v2h-1z" />
        </>
      ) : (
        /* Name color plate */
        <>
          <path fill="#2d3445" d="M5 3h14v3h2v12h-2v3H5v-3H3V6h2z" />
          <path fill="#e5c16f" d="M6 5h12v2H6zM5 7h2v11H5zM17 7h2v11h-2zM7 18h10v2H7z" />
          <path
            fill={
              reward.itemId === "crimson-haki" || reward.itemId === "ancient-haki"
                ? "#ef6b70"
                : reward.itemId === "abyssal-emerald"
                  ? "#74cbb4"
                  : reward.itemId === "celestial-violet"
                    ? "#c89ce5"
                    : reward.itemId === "voice-of-all-things"
                      ? "#a5b4fc"
                      : reward.itemId === "sea-salt" || reward.itemId === "poneglyph-cyan"
                        ? "#7dd3fc"
                        : reward.itemId === "sun-god-liberation"
                          ? "#fef08a"
                          : "#f7d67d"
            }
            d="M10 8h4v2h2v6h-3v-2h-2v2H8v-6h2zm1 2v2h2v-2z"
          />
        </>
      )}
    </svg>
  );
}

/** Decoy items for the animated Mystery Box spin reel (strictly non-pass skins, chests, berries, boosts). */
const REEL_DECOYS: MysteryBoxRoll[] = [
  { kind: "chest", chestRarity: "rare", label: "Rare Chest", sublabel: "Treasure Chest", rarity: "rare" },
  { kind: "berries", amount: 500, label: "500 Berries", sublabel: "Berry Stash", rarity: "rare" },
  { kind: "character", characterId: "zoro", label: "Roronoa Zoro", sublabel: "Character Recruit", rarity: "rare" },
  { kind: "hint_token", amount: 2, label: "2× Hint Tokens", sublabel: "Suggested Answers", rarity: "rare" },
  { kind: "chest", chestRarity: "epic", label: "Epic Chest", sublabel: "Treasure Chest", rarity: "epic" },
  { kind: "character", characterId: "law", label: "Trafalgar Law", sublabel: "Character Recruit", rarity: "legendary" },
  { kind: "double_rp", amount: 1, label: "2× RP Boost", sublabel: "Ranked Win Boost", rarity: "mythic" },
  { kind: "berries", amount: 1000, label: "1,000 Berries", sublabel: "War Chest", rarity: "legendary" },
  { kind: "hint_token", amount: 3, label: "3× Hint Tokens", sublabel: "Suggested Answers", rarity: "legendary" },
  { kind: "chest", chestRarity: "legendary", label: "Legendary Chest", sublabel: "Treasure Chest", rarity: "legendary" },
  { kind: "character", characterId: "ace", label: "Portgas D. Ace", sublabel: "Character Recruit", rarity: "epic" },
  { kind: "double_xp", amount: 1, label: "2× XP Boost", sublabel: "XP Boost", rarity: "legendary" },
];

function MysteryRollArt({ item, large = false }: { item: MysteryBoxRoll; large?: boolean }) {
  if (item.kind === "character" && item.characterId) {
    return <CharacterPortrait characterId={item.characterId as CharacterId} size={large ? 86 : 52} />;
  }
  if (item.kind === "chest" && item.chestRarity) {
    return <PixelChest chest={item.chestRarity as ChestRarity} size={large ? 74 : 44} />;
  }
  if (item.kind === "berries") {
    return <BerryMark size={large ? 58 : 34} />;
  }
  const synthetic: PassReward = {
    type: item.kind === "streak_protector" ? "streak_protector" : item.kind === "double_rp" ? "double_rp" : item.kind === "double_xp" ? "double_xp" : "hint_token",
    label: item.label,
    sublabel: item.sublabel,
    rarity: item.rarity,
  };
  return <RewardArt reward={synthetic} size={large ? "large" : "slot"} />;
}

export function MysteryBoxOverlay({ roll, onClose, context="pass" }: { roll: MysteryBoxRoll; onClose: () => void; context?:"pass"|"adventure" }) {
  const [settled, setSettled] = useState(false);
  const [phase, setPhase] = useState<'opening'|'reel'>('opening');
  const trackRef = useRef<HTMLDivElement>(null);
  const playedCharge = useRef(false);
  const WIN_INDEX = 22;
  const OPENING_MS = 6000, INTRO_MS = 0, SPIN_MS = 15000;

  const strip = useMemo(() => {
    const items: MysteryBoxRoll[] = [];
    for (let i = 0; i < 28; i++) {
      if (i === WIN_INDEX) items.push(roll);
      else items.push(REEL_DECOYS[(i * 5 + 3) % REEL_DECOYS.length]);
    }
    return items;
  }, [roll]);

  useEffect(() => {
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (phase === 'opening') {
      if(!reduced&&!playedCharge.current){playedCharge.current=true;playMysteryCharge();}
      const burst=reduced?null:setTimeout(playMysteryBurst,OPENING_MS*0.7);
      const reveal=setTimeout(()=>setPhase('reel'),reduced?0:OPENING_MS);
      return ()=>{clearTimeout(reveal);if(burst)clearTimeout(burst);};
    }
    let frame=0, lastCell=0;
    // Follow the reel's actual position so the mechanical ratchet slows with it.
    const tickReel=()=>{
      const track=trackRef.current;
      if (!track) return;
      const matrix=new DOMMatrixReadOnly(getComputedStyle(track).transform);
      const cell=Math.min(WIN_INDEX,Math.floor((Math.abs(matrix.m41)+62)/124));
      if(cell>lastCell){lastCell=cell;playMysterySpinTick(cell>=19);}
      frame=requestAnimationFrame(tickReel);
    };
    if(!reduced) frame=requestAnimationFrame(tickReel);
    const done=setTimeout(()=>{cancelAnimationFrame(frame);setSettled(true);playMysteryReveal();},reduced?0:SPIN_MS);
    return ()=>{cancelAnimationFrame(frame);clearTimeout(done);};
  }, [phase]);

  // Keep the reward a surprise until the reel stops.
  const accent = settled ? (TREASURE_RARITY_COLORS[roll.rarity] ?? "#c084fc") : "#bd8aff";

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bp-mystery-title"
      onClick={() => { if (settled) onClose(); }}
    >
      {phase==='opening' ? <div className="bp-vault-cinematic" aria-hidden="false">
        <div className="bp-vault-stars" aria-hidden="true"/><div className="bp-vault-rays" aria-hidden="true"/>
        <div className="bp-vault-ring ring-outer" aria-hidden="true"/><div className="bp-vault-ring ring-inner" aria-hidden="true"/>
        <div className="bp-vault-runes" aria-hidden="true"><span>✦</span><span>⚓</span><span>✦</span><span>⚓</span><span>✦</span><span>⚓</span></div>
        <div className="bp-vault-bolts" aria-hidden="true"><i/><i/><i/><i/></div>
        <div className="bp-vault-treasure" aria-hidden="true"><div className="bp-vault-glow"/><MysteryBoxArt size={300}/></div>
        <div className="bp-vault-wave wave-one" aria-hidden="true"/><div className="bp-vault-wave wave-two" aria-hidden="true"/>
        <div className="bp-vault-shards" aria-hidden="true">{Array.from({length:24},(_,i)=><i key={i} style={{'--shard':i} as React.CSSProperties}/>)}</div>
        <div className="bp-vault-flash" aria-hidden="true"/>
        <div className="bp-vault-copy"><p>✦ THE GRAND LINE VAULT ✦</p><h3 id="bp-mystery-title">UNSEALING THE MYSTERY BOX</h3><span>AN UNKNOWN TREASURE AWAITS</span></div>
      </div> : <div
        className="bp-mystery-modal w-full max-w-xl"
        data-settled={settled}
        style={{ "--mystery-accent": accent, "--mystery-intro": `${INTRO_MS}ms`, "--mystery-spin-time": `${SPIN_MS}ms` } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        <p className="bp-log-kicker text-center">{context === "adventure" ? "ADVENTURE · BOSS REWARD" : "SEASON 01 · MYSTERY BOX"}</p>
        <h3 id="bp-mystery-title" className="mt-1 text-center font-pixel-display text-2xl text-amber-100">
          {settled ? "MYSTERY REWARD UNLOCKED!" : "ROLLING GRAND LINE VAULT…"}
        </h3>

        {/* A pixel chest charges, bursts open, then the reel takes over. */}
        <div className="bp-mystery-stage" aria-hidden="true">
          <div className="bp-mystery-stars"/><div className="bp-mystery-rays"/><div className="bp-mystery-halo"/><div className="bp-mystery-dial"/><div className="bp-mystery-beam"/><div className="bp-mystery-shockwave"/>
          <div className="bp-mystery-particles">{Array.from({length:12},(_,i)=><i key={i} style={{'--particle':i} as React.CSSProperties}/>)}</div>
          <i className="bp-mystery-spark spark-a">✦</i><i className="bp-mystery-spark spark-b">✧</i><i className="bp-mystery-spark spark-c">✦</i><i className="bp-mystery-spark spark-d">✧</i>
          <div className="bp-mystery-chest"><MysteryBoxArt size={148}/></div>
          <div className="bp-mystery-flash"/>
        </div>
        <div className="bp-mystery-viewport mt-1">
          <div className="bp-mystery-needle" aria-hidden="true" />
          <div className="bp-mystery-track" ref={trackRef}>
            {strip.map((item, idx) => {
              const col = TREASURE_RARITY_COLORS[item.rarity] ?? "#94a3b8";
              return (
                <div
                  key={idx}
                  className={`bp-mystery-cell ${settled && idx === WIN_INDEX ? "is-winner" : ""}`}
                  style={{ "--cell-color": col } as React.CSSProperties}
                >
                  <div className="grid h-14 place-items-center">
                    <MysteryRollArt item={item} />
                  </div>
                  <strong className="mt-1 line-clamp-1 text-xs text-white">{item.label}</strong>
                  <small className="text-[10px] uppercase tracking-wider" style={{ color: col }}>
                    {item.rarity}
                  </small>
                </div>
              );
            })}
          </div>
        </div>

        {/* Settled Spotlight */}
        {settled && (
          <div className="bp-mystery-reveal mt-4 text-center">
            <div className="bp-mystery-reward-aura" aria-hidden="true"/>
            <div className="bp-mystery-win-sparks" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i><i>✧</i></div>
            <div className="bp-mystery-prize mx-auto grid h-24 w-24 place-items-center border-2 bg-black/40" style={{ borderColor: accent }}>
              <MysteryRollArt item={roll} large />
            </div>
            <p className="mt-2 font-pixel-display text-xs uppercase tracking-[0.22em]" style={{ color: accent }}>
              {roll.rarity} PULL
            </p>
            <h4 className="font-pixel-display text-2xl text-white">{roll.label}</h4>
            <p className="text-sm text-slate-300">{roll.sublabel}</p>
            <button type="button" onClick={onClose} className="bp-action-primary mt-4 px-6 py-2.5 text-sm">
              COLLECT REWARD ▸
            </button>
          </div>
        )}
      </div>}
    </div>
  );
}

/** Live "ends in" label for the season (updates every 30s). */
function usePassCountdown(endsAt: string): string | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const first = requestAnimationFrame(() => setNow(Date.now()));
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      cancelAnimationFrame(first);
      window.clearInterval(id);
    };
  }, []);
  if (now === null) return null;
  const left = new Date(`${endsAt}T05:00:00Z`).getTime() - now;
  if (left <= 0) return "SEASON ENDED";
  const d = Math.floor(left / 86_400_000);
  const h = Math.floor((left % 86_400_000) / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  return d > 0 ? `${d}D ${String(h).padStart(2, "0")}H LEFT` : `${h}H ${String(m).padStart(2, "0")}M LEFT`;
}

/** XP still needed to reach a pass tier (0 once reached). */
function xpToTier(state: BattlePassPlayerState, tier: number): number {
  return Math.max(0, cumulativeXpForLevel(tier) - state.progress.totalXp);
}

/** Pass-exclusive characters stay a silhouette until their tier is reached (or they're owned). */
function isRevealed(state: BattlePassPlayerState, reward: PassReward, level: number): boolean {
  if (reward.type !== "character") return true;
  if (reward.itemId === "davy-jones" && state.ownsDavyJones) return true;
  if (reward.itemId === "maccus" && state.ownsMaccus) return true;
  if (reward.itemId === "zunesha" && state.ownsZunesha) return true;
  if (reward.itemId === "emet" && state.ownsEmet) return true;
  if (reward.itemId === "beast-luffy" && state.ownsBeastLuffy) return true;
  if (reward.itemId === "nika" && state.ownsNika) return true;
  return state.signedIn && state.progress.passLevel >= level;
}

const FEATURED_S1_TIERS = [23, 27] as const;
const FEATURED_S2_MINIS: readonly { tier: number; track: "free" | "paid"; tag: string }[] = [
  { tier: 30, track: "free", tag: "FREE LV 30 · MYTHIC" },
  { tier: 23, track: "paid", tag: "TIER 23 · LEGENDARY" },
  { tier: 24, track: "paid", tag: "TIER 24 · MYTHIC" },
  { tier: 27, track: "paid", tag: "TIER 27 · MYTHIC" },
];

function VeiledPortrait({ reward, size }: { reward: PassReward; size: number }) {
  const id = resolvePassCharacterId(reward.itemId);
  return (
    <span className="relative grid place-items-center">
      <span className="bp-silhouette">
        <CharacterPortrait characterId={id} size={size} />
      </span>
      <span className="bp-veil-q">?</span>
    </span>
  );
}

/** Season showcase: Tier 30 Paid Mythic up top, with season highlights beneath it. */
function PassShowcase({ state }: { state: BattlePassPlayerState }) {
  const isSeason2 = state.season === 2;
  const levels = levelsForSeason(state.season);
  const finalDef = levels.find((d) => d.level === BATTLE_PASS_MAX_LEVEL);
  if (!finalDef) return null;
  const finale = finalDef.paid;
  const revealed = isRevealed(state, finale, finalDef.level);
  const toGo = xpToTier(state, BATTLE_PASS_MAX_LEVEL);
  const heroCharId: CharacterId = isSeason2 ? "beast-luffy" : "davy-jones";

  return (
    <div className="bp-showcase">
      <div className={`bp-feat ${revealed ? "is-revealed" : "is-veiled"}`}>
        <div className="bp-feat-stage" aria-hidden="true">
          <span className="bp-feat-ring" />
          <span className="bp-feat-ring r2" />
          <span className="bp-feat-figure">
            {revealed ? (
              <CharacterPortrait characterId={heroCharId} size={86} />
            ) : (
              <span className="bp-silhouette">
                <CharacterPortrait characterId={heroCharId} size={86} />
              </span>
            )}
          </span>
          {!revealed && <span className="bp-feat-q">?</span>}
        </div>
        <div className="bp-feat-copy">
          <small>TIER 30 · 1 OF 1 MYTHIC</small>
          <strong>
            {isSeason2
              ? revealed
                ? "BEAST LUFFY"
                : "THE PRIMAL STORM"
              : revealed
                ? "DAVY JONES"
                : "THE CURSED CAPTAIN"}
          </strong>
          <p>
            {isSeason2
              ? revealed
                ? "Primal colossus of the Void Century — yours forever once claimed."
                : toGo > 0 && state.signedIn
                  ? `${toGo.toLocaleString()} XP until the storm awakens.`
                  : "Reach Tier 30 to awaken the primal colossus."
              : revealed
                ? "The Lord of the Locker now sails under your flag."
                : toGo > 0 && state.signedIn
                  ? `${toGo.toLocaleString()} XP until the curse breaks.`
                  : "Reach Tier 30 to learn who rises from the deep."}
          </p>
        </div>
      </div>
      <div className="bp-feat-minis">
        {isSeason2
          ? FEATURED_S2_MINIS.map(({ tier, track, tag }) => {
              const def = levels.find((d) => d.level === tier);
              const reward = def ? (track === "free" ? def.free : def.paid) : null;
              if (!reward) return null;
              const shown = isRevealed(state, reward, tier);
              return (
                <div key={`${track}:${tier}`} className={`bp-feat-mini is-${reward.rarity}`}>
                  <span className="bp-feat-mini-art">
                    {!shown ? <VeiledPortrait reward={reward} size={36} /> : <RewardArt reward={reward} />}
                  </span>
                  <span className="min-w-0">
                    <small>{tag}</small>
                    <strong>
                      {shown
                        ? reward.label
                        : track === "free"
                          ? "??? · Free Finale"
                          : "??? · Pass Exclusive"}
                    </strong>
                  </span>
                </div>
              );
            })
          : FEATURED_S1_TIERS.map((tier) => {
              const def = levels.find((d) => d.level === tier);
              if (!def) return null;
              const shown = isRevealed(state, def.paid, tier);
              return (
                <div key={tier} className={`bp-feat-mini is-${def.paid.rarity}`}>
                  <span className="bp-feat-mini-art">
                    {!shown ? (
                      <VeiledPortrait reward={def.paid} size={36} />
                    ) : (
                      <RewardArt reward={def.paid} />
                    )}
                  </span>
                  <span className="min-w-0">
                    <small>TIER {tier} · {def.paid.rarity.toUpperCase()}</small>
                    <strong>{shown ? def.paid.label : "??? · Pass Exclusive"}</strong>
                  </span>
                </div>
              );
            })}
      </div>
    </div>
  );
}

/** Tiny pixel Flying Dutchman that marks your place on the voyage line. */
function DutchmanMarker() {
  return (
    <svg className="bp-ship-mark" width="26" height="20" viewBox="0 0 13 10" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#0b1f1c" d="M6 0h1v7H6z" />
      <path fill="#9fdcc4" d="M2 1h4v4H2zM7 2h3v3H7z" />
      <path fill="#5e9f8c" d="M2 3h1v2H2zM4 2h1v1H4zM8 4h1v1H8z" />
      <path fill="#2c5d52" d="M0 6h13v1h-1v1h-1v1H2V8H1V7H0z" />
      <path fill="#7cf5c8" d="M3 7h1v1H3zM6 7h1v1H6zM9 7h1v1H9z" />
    </svg>
  );
}

export default function BattlePassModal({
  open,
  onClose,
  embedded = false,
  state,
  isCreator,
  onAction,
  busyAction,
  onOpenPayPal,
  onSignIn,
  mysteryRoll,
  mysteryRollKey,
  onDismissMystery,
  feedback,
}: Props) {
  const [grantTo, setGrantTo] = useState("");
  const scrollerRef = useRef<HTMLDivElement>(null);
  const isSeason2 = state.season === 2;
  const levels = levelsForSeason(state.season);
  const endsAt = endsAtForSeason(state.season);
  const countdown = usePassCountdown(endsAt);
  // Slots that were just claimed get a short burst animation.
  const [flashing, setFlashing] = useState<Set<string>>(() => new Set());
  const flashTimer = useRef<number | null>(null);
  useEffect(() => () => {
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
  }, []);
  function flash(keys: string[]) {
    if (!keys.length) return;
    setFlashing(new Set(keys));
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlashing(new Set()), 1400);
  }

  const { progress, premium } = state;

  if (!open) return null;

  const end = new Date(`${endsAt}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

  function scrollByCols(deltaCols: number) {
    playClick();
    scrollerRef.current?.scrollBy({ left: deltaCols * 152 * 4, behavior: "smooth" });
  }

  function jumpToMyLevel() {
    playClick();
    const target = scrollerRef.current?.querySelector<HTMLElement>(`[data-bp-level="${progress.passLevel}"]`);
    target?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }

  const nextDef = levels.find((d) => d.level > progress.passLevel) ?? null;
  const nextReward = nextDef ? (premium || !nextDef.free ? nextDef.paid : nextDef.free) : null;
  const nextTrackLocked = Boolean(nextDef && nextReward === nextDef.paid && !premium);
  const readyKeys = () =>
    levels.flatMap((d) => {
      const keys: string[] = [];
      if (progress.passLevel < d.level) return keys;
      if (d.free && !state.claimedFree.includes(d.level)) keys.push(`free:${d.level}`);
      if (premium && !state.claimedPaid.includes(d.level)) keys.push(`paid:${d.level}`);
      return keys;
    });

  const renderSlot = (reward: PassReward | null, level: number, track: "free" | "paid") => {
    if (!reward) {
      return (
        <div className="bp-hslot bp-hslot-empty" aria-label={`Level ${level}, free track: no reward`}>
          <span>—</span>
        </div>
      );
    }
    const claimed = (track === "free" ? state.claimedFree : state.claimedPaid).includes(level);
    const reachable = progress.passLevel >= level && (track === "free" || premium);
    const claimable = state.signedIn && reachable && !claimed;

    const skinBlocked =
      reward.type === "victory" &&
      Boolean(reward.itemId) &&
      !canEquipColosseumBoxing(reward.itemId!, state.equipped.character);
    const reqSkinLabel =
      reward.type === "victory" && reward.itemId ? requiredCharacterLabelForVictory(reward.itemId) : null;

    // Quick-equip or quick-open when already claimed!
    const isEquippedItem =
      claimed &&
      !skinBlocked &&
      ((reward.type === "name_color" && state.equipped.nameColor === reward.itemId) ||
        (reward.type === "death_anim" && state.equipped.death === reward.itemId) ||
        (reward.type === "victory" && state.equipped.victory === reward.itemId) ||
        (reward.type === "character" && state.equipped.character === reward.itemId));

    const canQuickEquip =
      state.signedIn &&
      claimed &&
      !isEquippedItem &&
      !skinBlocked &&
      (reward.type === "name_color" || reward.type === "death_anim" || reward.type === "victory" || reward.type === "character");

    const interactive = claimable || canQuickEquip;

    const handleSlotClick = () => {
      if (claimable) {
        flash([`${track}:${level}`]);
        void onAction({ action: "claim", level, track });
      } else if (canQuickEquip && reward.itemId) {
        if (reward.itemId === "drown") playDrownFinish();
        else if (reward.itemId === "plank") playPlankFinish();
        else if (reward.itemId === "cannon") playCannonFinish();
        else if (reward.itemId === "summon-kraken") playKrakenFinish();
        else if (reward.itemId === "emet-haki-knot") playEmetHakiKnotFinish();
        else if (reward.itemId === "nika-bonfire-dance") playNikaBonfireDanceFinish();
        else if (reward.itemId === "beast-storm-wrath") playBeastStormWrathFinish();
        void onAction({
          action: "equip",
          kind: reward.type === "character" ? "character" : reward.type,
          itemId: reward.itemId,
        });
      }
    };

    const statusText = !state.signedIn
      ? track === "paid" ? "PASS" : "SIGN IN"
      : claimable
        ? "CLAIM ▸"
        : isEquippedItem
          ? "EQUIPPED"
          : canQuickEquip
            ? "EQUIP ▸"
            : claimed && skinBlocked && reqSkinLabel
              ? `NEEDS ${reqSkinLabel.toUpperCase()}`
              : claimed
                ? "CLAIMED"
                : track === "paid" && !premium
                  ? "PASS LOCKED"
                  : `LV. ${level}`;

    const revealed = isRevealed(state, reward, level);
    const unreached = progress.passLevel < level || !state.signedIn;
    const passLocked = track === "paid" && !premium;

    return (
      <button
        type="button"
        data-bp-slot={`${track}:${level}`}
        className={`bp-hslot bp-hslot-${reward.rarity} ${track === "paid" ? "is-paid-track" : "is-free-track"} ${
          claimed ? "is-claimed" : claimable ? "is-ready" : "is-locked"
        } ${unreached ? "is-fogged" : ""} ${passLocked ? "is-pass-locked" : ""} ${revealed ? "" : "is-veiled"} ${
          flashing.has(`${track}:${level}`) ? "is-flash" : ""
        }`}
        disabled={!interactive || busyAction !== null}
        onClick={handleSlotClick}
        aria-label={`${track === "paid" ? "Season Pass" : "Free"} level ${level}: ${revealed ? reward.label : "Mystery pass exclusive"}, ${statusText}`}
      >
        <span className="bp-hslot-art">
          {revealed ? <RewardArt reward={reward} /> : <VeiledPortrait reward={reward} size={48} />}
        </span>
        <strong className="bp-hslot-title">{revealed ? reward.label : "???"}</strong>
        <small className="bp-hslot-sub">{revealed ? reward.sublabel : `Revealed at Tier ${level}`}</small>
        <em className={`bp-hslot-tag ${claimable ? "is-claim" : canQuickEquip ? "is-equip" : ""}`}>
          {statusText}
        </em>
      </button>
    );
  };

  const seasonNumLabel = String(state.season).padStart(2, "0");

  const panel = (
    <section
      className={`bp-logbook bp-ranked-strip ${isSeason2 ? "bp-season-2" : ""} ${embedded ? "w-full" : "bp-modal-panel w-full max-w-5xl"}`}
      aria-label={`Season ${state.season} Battle Pass`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Sleek Single-Row Header */}
      <div className="bp-strip-head bp-strip-head-sleek">
        <div className="bp-strip-brand">
          <p className="bp-log-kicker">SEASON {seasonNumLabel} BATTLE PASS · ENDS {end.toUpperCase()}</p>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            {isSeason2 ? (
              <h2 className="bp-strip-title">
                THE <span className="bp-void-text">VOID CENTURY</span>
              </h2>
            ) : (
              <h2 className="bp-strip-title">
                CURSE OF <span className="bp-cursed-text">DAVY JONES</span>
              </h2>
            )}
            {countdown && <span className="bp-countdown-chip">{countdown}</span>}
          </div>
          <p className="bp-strip-tagline">
            {isSeason2
              ? "Thirty tiers etched on forbidden Poneglyph stone — awaken the Drums of Liberation and the Iron Giant's oath."
              : "Thirty tiers stand between you and the Lord of the Locker. Do you dare open the chest?"}
          </p>

          <div className="bp-strip-progress">
            <div className="bp-strip-lvl">
              <small>PASS LV</small>
              <strong>
                {progress.passLevel}
                <span>/{BATTLE_PASS_MAX_LEVEL}</span>
              </strong>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold tracking-wider text-amber-200">
                  LV. {progress.captainLevel} · {progress.totalXp.toLocaleString()} XP
                </span>
                <span className="text-slate-400">
                  {progress.passLevel >= BATTLE_PASS_MAX_LEVEL
                    ? "MAX TIER REACHED"
                    : `${progress.currentLevelXp.toLocaleString()} / ${progress.nextLevelXp.toLocaleString()} XP`}
                </span>
              </div>
              <div
                className="bp-progress-bar mt-1.5"
                role="progressbar"
                aria-label="XP toward next Battle Pass level"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress.progressPct}
              >
                <span style={{ width: `${progress.progressPct}%` }} />
              </div>
            </div>
          </div>
          {nextDef && nextReward && (
            <div className={`bp-next ${nextTrackLocked ? "is-pass-locked" : ""}`}>
              <span className="bp-next-art">
                {isRevealed(state, nextReward, nextDef.level) ? (
                  <RewardArt reward={nextReward} />
                ) : (
                  <VeiledPortrait reward={nextReward} size={36} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <small>NEXT TREASURE · TIER {nextDef.level}{nextTrackLocked ? " · PASS" : ""}</small>
                <strong>
                  {isRevealed(state, nextReward, nextDef.level)
                    ? nextReward.label
                    : nextReward === nextDef.free
                      ? "??? · Free Finale"
                      : "??? · Pass Exclusive"}
                </strong>
              </span>
              <em>{xpToTier(state, nextDef.level).toLocaleString()} XP</em>
            </div>
          )}
        </div>

        <div className="bp-strip-right">
          <PassShowcase state={state} />
          <div className="bp-strip-actions">
            {!state.signedIn ? (
              onSignIn && (
                <button type="button" onClick={onSignIn} className="bp-action-primary">
                  SIGN IN TO BUY · ${state.priceUsd} ▸
                </button>
              )
            ) : (
              <>
                {premium ? (
                  <span className="bp-pass-owned" role="status">SEASON PASS OWNED</span>
                ) : (
                  <div className="bp-purchase-action">
                    <button
                      type="button"
                      className="bp-action-primary"
                      disabled={busyAction !== null || !state.paypalConfigured}
                      onClick={onOpenPayPal}
                      aria-describedby={!state.paypalConfigured ? "bp-checkout-unavailable" : undefined}
                    >
                      {busyAction === "paypal" ? "OPENING PAYPAL…" : `BUY · $${state.priceUsd}`}
                    </button>
                    {!state.paypalConfigured && (
                      <p id="bp-checkout-unavailable" className="bp-checkout-note">PayPal checkout is temporarily unavailable.</p>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  className="bp-action-primary"
                  disabled={busyAction !== null || state.claimableCount === 0}
                  onClick={() => {
                    flash(readyKeys());
                    void onAction({ action: "claim_all" });
                  }}
                >
                  {busyAction === "claim_all"
                    ? "CLAIMING…"
                    : state.claimableCount > 0
                      ? `CLAIM ALL (${state.claimableCount})`
                      : "ALL CLAIMED"}
                </button>
              </>
            )}
            {!embedded && (
              <button type="button" onClick={onClose} aria-label="Close Battle Pass" className="bp-log-close">
                <X size={18} />
              </button>
            )}
          </div>
        </div>
      </div>

      {feedback && (
        <p role="status" className={`bp-feedback px-4 ${feedback.kind === "error" ? "is-error" : ""}`}>
          {feedback.text}
        </p>
      )}

      {/* Horizontal Scroll Controls + 30-Level Track */}
      <div className="bp-hscroll-bar">
        <span className="bp-hscroll-hint">
          TIERS 01 – 30 · {premium ? "SEASON PASS ACTIVE" : "FREE + SEASON PASS TRACKS"}
        </span>
        <div className="flex items-center gap-1.5">
          {state.signedIn && progress.passLevel > 4 && (
            <button
              type="button"
              onClick={jumpToMyLevel}
              className="bp-scroll-btn"
            >
              <span>LV. {progress.passLevel}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollByCols(-1)}
            aria-label="Scroll Battle Pass left"
            className="bp-scroll-btn"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => scrollByCols(1)}
            aria-label="Scroll Battle Pass right"
            className="bp-scroll-btn"
          >
            <span>SCROLL</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        data-testid="bp-horizontal-scroller"
        className="bp-hscroll-viewport"
        aria-label={`Season ${state.season} 30-level horizontal reward track`}
      >
        <div className="bp-htrack-grid">
          {/* Sticky left row labels */}
          <div className="bp-htrack-rail">
            <div className="bp-hrail-lv">TIER</div>
            <div className="bp-hrail-free">FREE</div>
            <div className="bp-hrail-paid">PASS</div>
          </div>

          {levels.map((def) => {
            const reached = progress.passLevel >= def.level;
            const current = progress.passLevel === def.level;
            const isFinal = def.level === BATTLE_PASS_MAX_LEVEL;
            const isKey = !isFinal && (def.paid.rarity === "mythic" || def.paid.rarity === "legendary");
            return (
              <div
                key={def.level}
                data-bp-level={def.level}
                className={`bp-hcol ${reached ? "is-reached" : ""} ${current ? "is-current" : ""} ${isKey ? "is-key" : ""} ${isFinal ? "is-final" : ""} bp-hcol-${def.paid.rarity}`}
              >
                <div className="bp-hcol-lv">
                  <i className="bp-rope" aria-hidden="true">
                    <b style={{ width: reached ? (current && !isFinal ? `${Math.max(8, progress.progressPct)}%` : "100%") : "0%" }} />
                  </i>
                  {current && (isSeason2 ? <ZuneshaMarker /> : <DutchmanMarker />)}
                  {current && <span className="sr-only">Your current tier</span>}
                  <span>{String(def.level).padStart(2, "0")}</span>
                  {isFinal ? (
                    <small className="bp-final-tag">FINAL</small>
                  ) : isKey ? (
                    <small className="bp-key-tag" title="Key tier">
                      {isSeason2 ? "\u25C8" : "\u2620"}
                    </small>
                  ) : null}
                </div>
                {renderSlot(def.free, def.level, "free")}
                {renderSlot(def.paid, def.level, "paid")}
              </div>
            );
          })}
        </div>
      </div>

      {(isCreator || state.creator) && (
        <div className="bp-grant px-4 pb-3">
          <label htmlFor="bp-grant-captain">CREATOR · GRANT PASS</label>
          <input
            id="bp-grant-captain"
            value={grantTo}
            onChange={(e) => setGrantTo(e.target.value)}
            placeholder="Captain name"
          />
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void onAction({ action: "creator_grant", username: grantTo.trim() || "luffy" })}
          >
            <Gift size={13} /> GRANT
          </button>
        </div>
      )}

      {mysteryRoll && <MysteryBoxOverlay key={mysteryRollKey} roll={mysteryRoll} onClose={onDismissMystery} />}
    </section>
  );

  if (embedded) return panel;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3" onClick={onClose}>
      {panel}
    </div>
  );
}
