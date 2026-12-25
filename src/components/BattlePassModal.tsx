"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Gift, X } from "lucide-react";
import CharacterPortrait from "./CharacterPortrait";
import BerryMark from "./BerryMark";
import PixelChest from "./PixelChest";
import MysteryBoxArt from "./MysteryBoxArt";
import LockerScene from "./ranked/abyss/LockerScene";
import TrackScene from "./ranked/abyss/TrackScene";
import { FlyingDutchman } from "./ranked/DavyJonesScene";
import KrakenSummonArt from "./pass-art/KrakenSummonArt";
import type { CharacterId } from "@/data/playable-characters";
import { TREASURE_RARITY_COLORS, type ChestRarity } from "@/lib/treasure";
import {
  playCannonFinish,
  playClick,
  playDrownFinish,
  playKrakenFinish,
  playPlankFinish,
  playMysteryCharge,
  playMysteryBurst,
  playMysteryReveal,
  playMysterySpinTick,
} from "@/lib/sound";
import {
  BATTLE_PASS_ENDS_AT,
  BATTLE_PASS_LEVELS,
  BATTLE_PASS_MAX_LEVEL,
  cumulativeXpForLevel,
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

/** Which painted 34x34 sprite (see abyss-art.css) stands for a reward. */
function rewardSprite(reward: PassReward): string {
  if (reward.type === "berries") return (reward.amount ?? 0) >= 500 ? "berries3" : (reward.amount ?? 0) >= 200 ? "berries2" : "berries1";
  if (reward.type === "hint_token") return "hint";
  if (reward.type === "double_xp") return "dxp";
  if (reward.type === "double_rp") return "drp";
  if (reward.type === "streak_protector") return "protector";
  if (reward.type === "death_anim") return reward.itemId ?? "drown";
  return `name_${reward.itemId ?? "sea-salt"}`;
}

/** Pixel art for every Battle Pass reward type (zero emojis). */
function RewardArt({ reward, size = "slot" }: { reward: PassReward; size?: "slot" | "large" | "mini" }) {
  const mini = size === "mini";
  if (reward.type === "character") {
    const cid = (reward.itemId === "koleniko" ? "koleniko" : reward.itemId === "maccus" ? "maccus" : "davy-jones") as CharacterId;
    return <CharacterPortrait characterId={cid} size={mini ? 48 : 76} />;
  }
  if (reward.type === "chest") return <PixelChest chest={reward.itemId as ChestRarity} size={mini ? 40 : 64} />;
  if (reward.type === "mystery_box") return <MysteryBoxArt size={mini ? 40 : 66} />;
  if (reward.type === "placeholder") return <span className="bp-reserved-mark">?</span>;
  if (reward.type === "victory" && reward.itemId === "summon-kraken") return <KrakenSummonArt size={mini ? 48 : 76} />;
  return <span className={`ab-ic ${mini ? "is-mini" : ""}`} style={{ backgroundImage: `var(--a-${rewardSprite(reward)})` }} aria-hidden="true" />;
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
function usePassCountdown(): string | null {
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
  const left = Date.parse(BATTLE_PASS_ENDS_AT) - now;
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
  return state.signedIn && state.progress.passLevel >= level;
}

const FEATURED_TIERS = [23, 27] as const;

function VeiledPortrait({ reward, size }: { reward: PassReward; size: number }) {
  const id = (reward.itemId === "koleniko" ? "koleniko" : reward.itemId === "maccus" ? "maccus" : "davy-jones") as CharacterId;
  return (
    <span className="relative grid place-items-center">
      <span className="bp-silhouette">
        <CharacterPortrait characterId={id} size={size} />
      </span>
      <span className="bp-veil-q">?</span>
    </span>
  );
}

/** The cursed showcase: the Tier 30 mythic stands on the hoard, in front of whatever is watching it. */
function PassShowcase({ state }: { state: BattlePassPlayerState }) {
  const finalDef = BATTLE_PASS_LEVELS.find((d) => d.level === BATTLE_PASS_MAX_LEVEL);
  if (!finalDef) return null;
  const revealed = isRevealed(state, finalDef.paid, finalDef.level);
  const toGo = xpToTier(state, BATTLE_PASS_MAX_LEVEL);
  return (
    <div className={`bp-stage ${revealed ? "is-revealed" : "is-veiled"}`}>
      <div className="bp-stage-figure" aria-hidden="true">
        {revealed ? (
          <CharacterPortrait characterId="davy-jones" size={150} />
        ) : (
          <>
            <span className="bp-silhouette"><CharacterPortrait characterId="davy-jones" size={150} /></span>
            <span className="bp-stage-q">?</span>
          </>
        )}
      </div>
      <div className="bp-stage-copy">
        <small>TIER 30 · 1 OF 1 MYTHIC</small>
        <strong>{revealed ? "DAVY JONES" : "THE CURSED CAPTAIN"}</strong>
        <p>
          {revealed
            ? "The Lord of the Locker now sails under your flag."
            : toGo > 0 && state.signedIn
              ? `${toGo.toLocaleString()} XP until the curse breaks.`
              : "Reach Tier 30 to learn who rises from the deep."}
        </p>
      </div>
    </div>
  );
}

/** The two treasures worth chasing on the way down (Tier 23 and Tier 27). */
function PassRelics({ state }: { state: BattlePassPlayerState }) {
  return FEATURED_TIERS.map((tier) => {
    const def = BATTLE_PASS_LEVELS.find((d) => d.level === tier);
    if (!def) return null;
    const shown = isRevealed(state, def.paid, tier);
    return (
      <div key={tier} className={`bp-relic is-${def.paid.rarity}`}>
        <span className="bp-relic-art" style={{ backgroundImage: `var(--a-free_${def.paid.rarity})` }}>
          {shown ? <RewardArt reward={def.paid} /> : <VeiledPortrait reward={def.paid} size={72} />}
        </span>
        <span className="min-w-0 flex-1">
          <small>TIER {tier} · {def.paid.rarity.toUpperCase()}</small>
          <strong>{shown ? def.paid.label : "??? · Pass Exclusive"}</strong>
          <em>{xpToTier(state, tier) > 0 && state.signedIn ? `${xpToTier(state, tier).toLocaleString()} XP to go` : def.paid.sublabel}</em>
        </span>
      </div>
    );
  });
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
  const countdown = usePassCountdown();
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
  // Open the voyage at your own tier instead of back at tier 1.
  const openAt = state.signedIn && progress.passLevel > 3 ? progress.passLevel : 0;
  const opened = useRef(false);
  useEffect(() => {
    const view = scrollerRef.current;
    if (!view || opened.current || !openAt) return;
    const target = view.querySelector<HTMLElement>(`[data-bp-level="${openAt}"]`);
    if (!target) return;
    opened.current = true;
    view.scrollLeft = target.offsetLeft - (view.clientWidth - target.offsetWidth) / 2;
  }, [openAt]);

  if (!open) return null;

  const end = new Date(BATTLE_PASS_ENDS_AT).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

  function scrollByCols(deltaCols: number) {
    playClick();
    const view = scrollerRef.current;
    view?.scrollBy({ left: deltaCols * Math.max(336, Math.floor((view.clientWidth - 90) / 168) * 168), behavior: "smooth" });
  }

  function jumpToMyLevel() {
    playClick();
    const target = scrollerRef.current?.querySelector<HTMLElement>(`[data-bp-level="${progress.passLevel}"]`);
    const view = scrollerRef.current;
    if (target && view) view.scrollTo({ left: target.offsetLeft - (view.clientWidth - target.offsetWidth) / 2, behavior: "smooth" });
  }

  const nextDef = BATTLE_PASS_LEVELS.find((d) => d.level > progress.passLevel) ?? null;
  const nextReward = nextDef ? (premium || !nextDef.free ? nextDef.paid : nextDef.free) : null;
  const nextTrackLocked = Boolean(nextDef && nextReward === nextDef.paid && !premium);
  const readyKeys = () =>
    BATTLE_PASS_LEVELS.flatMap((d) => {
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
          <span aria-hidden="true" />
        </div>
      );
    }
    const claimed = (track === "free" ? state.claimedFree : state.claimedPaid).includes(level);
    const reachable = progress.passLevel >= level && (track === "free" || premium);
    const claimable = state.signedIn && reachable && !claimed;

    // Quick-equip or quick-open when already claimed!
    const isEquippedItem =
      claimed &&
      ((reward.type === "name_color" && state.equipped.nameColor === reward.itemId) ||
        (reward.type === "death_anim" && state.equipped.death === reward.itemId) ||
        (reward.type === "victory" && state.equipped.victory === reward.itemId) ||
        (reward.type === "character" && state.equipped.character === reward.itemId));

    const canQuickEquip =
      claimed &&
      !isEquippedItem &&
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
        style={{ backgroundImage: `var(--a-${track === "paid" ? "card" : "free"}_${reward.rarity})` }}
        disabled={!interactive || busyAction !== null}
        onClick={handleSlotClick}
        aria-label={`${track === "paid" ? "Season Pass" : "Free"} level ${level}: ${revealed ? reward.label : "Mystery pass exclusive"}, ${statusText}`}
      >
        <span className="bp-hslot-art">
          {revealed ? <RewardArt reward={reward} /> : <VeiledPortrait reward={reward} size={76} />}
        </span>
        <strong className="bp-hslot-title">{revealed ? reward.label : "???"}</strong>
        <small className="bp-hslot-sub">{revealed ? reward.sublabel : `Revealed at Tier ${level}`}</small>
        <em className={`bp-hslot-tag ${claimable ? "is-claim" : canQuickEquip ? "is-equip" : ""}`}>
          {statusText}
        </em>
        {flashing.has(`${track}:${level}`) && <span className="bp-burst" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}</span>}
      </button>
    );
  };

  const panel = (
    <section
      className={`bp-logbook bp-ranked-strip ${embedded ? "w-full" : "bp-modal-panel w-full max-w-5xl"}`}
      aria-label="Season 1 Battle Pass"
      onClick={(e) => e.stopPropagation()}
    >
      {/* The Locker: painted scene, title and progress on the left, the final prize on the right */}
      <div className="bp-locker">
        <LockerScene />
        <div className="bp-strip-brand">
          <p className="bp-log-kicker">SEASON 01 BATTLE PASS · ENDS {end.toUpperCase()}</p>
          <div className="bp-title-row">
            <h2 className="bp-strip-title">
              <small>CURSE OF</small> <span className="bp-cursed-text" data-text="DAVY JONES">DAVY JONES</span>
            </h2>
            {countdown && <span className="bp-countdown-chip">{countdown}</span>}
          </div>
          <p className="bp-strip-tagline">Thirty tiers stand between you and the Lord of the Locker. Do you dare open the chest?</p>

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

        <PassShowcase state={state} />
      </div>

      <div className="bp-relics">
          {nextDef && nextReward && (
            <div className={`bp-relic is-next is-${nextReward.rarity} ${nextTrackLocked ? "is-pass-locked" : ""}`}>
              <span className="bp-relic-art" style={{ backgroundImage: `var(--a-free_${nextReward.rarity})` }}>
                {isRevealed(state, nextReward, nextDef.level) ? (
                  <RewardArt reward={nextReward} />
                ) : (
                  <VeiledPortrait reward={nextReward} size={72} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <small>NEXT TREASURE · TIER {nextDef.level}{nextTrackLocked ? " · PASS" : ""}</small>
                <strong>{isRevealed(state, nextReward, nextDef.level) ? nextReward.label : "??? · Pass Exclusive"}</strong>
              <em>{xpToTier(state, nextDef.level).toLocaleString()} XP to go</em>
              </span>
            </div>
          )}
        <PassRelics state={state} />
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
        aria-label="Season 1 30-level horizontal reward track"
      >
        <div className="bp-htrack-grid">
          <TrackScene />
          {/* Sticky left row labels */}
          <div className="bp-htrack-rail">
            <div className="bp-hrail-free">FREE</div>
            <div className="bp-hrail-lv">TIER</div>
            <div className="bp-hrail-paid">PASS</div>
          </div>

          {BATTLE_PASS_LEVELS.map((def) => {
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
                {renderSlot(def.free, def.level, "free")}
                <div className="bp-hcol-lv">
                  <i className="bp-rope" aria-hidden="true">
                    <b style={{ width: reached ? (current && !isFinal ? `${Math.max(8, progress.progressPct)}%` : "100%") : "0%" }} />
                  </i>
                  {current && <span className="bp-ship-mark"><FlyingDutchman /></span>}
                  {current && <span className="sr-only">Your current tier</span>}
                  <span className="bp-node" style={{ backgroundImage: `var(--a-node_${isKey || isFinal ? (reached ? "key" : "keyoff") : current ? "now" : reached ? "on" : "off"})` }}>{String(def.level).padStart(2, "0")}</span>
                  {isFinal ? <small className="bp-final-tag">FINAL</small> : isKey ? <small className="bp-key-tag" title="Key tier">KEY</small> : null}
                </div>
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
