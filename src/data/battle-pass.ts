import { VOID_LEVELS } from "@/components/ranked/void/void-pass-data";
import { ACHIEVEMENT_SEASON_2 } from "@/lib/achievement-season";

export const BATTLE_PASS_SEASON = 1;
export const BATTLE_PASS_TITLE = "Curse of Davy Jones";
export const BATTLE_PASS_PRICE_USD = "2.99";
export const BATTLE_PASS_PRICE_CENTS = 299;
export const BATTLE_PASS_MAX_LEVEL = 30;
/** Season 1's pass never skipped levels. From Season 2 on, buying the pass adds 9, so a new captain starts at Level 10. */
export const BATTLE_PASS_HEAD_START_LEVELS = 9;
export function battlePassHeadStart(now: number = Date.now()): number {
  return now >= ACHIEVEMENT_SEASON_2.startsAt ? BATTLE_PASS_HEAD_START_LEVELS : 0;
}
/**
 * Existing players are placed between Level 1 and Level 15 based on their recorded progress:
 * achievements earned, games played and wins across the game. Level 15 is the highest placement;
 * everything above it has to be earned with XP.
 */
export const BATTLE_PASS_MAX_PLACEMENT_LEVEL = 15;
/** Season 1 closes Dec 24, 2026 — mirrors the ranked season end. */
export const BATTLE_PASS_ENDS_AT = "2026-12-24T23:00:00Z";
export const DOUBLE_XP_DURATION_MINUTES = 30;
export const DOUBLE_XP_DURATION_MS = DOUBLE_XP_DURATION_MINUTES * 60_000;
export const DOUBLE_RP_DURATION_MS = 30 * 60_000;

// XP earned per game action (before active 2x XP token) — wins always pay much more than regular games.
export const XP_DAILY_VOYAGE = 75;
export const XP_DAILY_WIN_BONUS = 75; // 5+/7 solved on a Daily Voyage (150 XP total)
export const XP_DAILY_FLAWLESS_BONUS = 40; // 7/7 solved on a Daily Voyage (190 XP total)
export const XP_ARCHIVE_VOYAGE = 55;
export const XP_ADVENTURE_PLAYED = 10;
export const XP_ADVENTURE_CLEAR = 40;
export const XP_RANKED_PLAYED = 45;
export const XP_RANKED_WIN_PVP = 80; // +45 played = 125 XP total for a PvP win
export const XP_RANKED_WIN_BOT = 45; // +45 played = 90 XP total for a Bot win
/** Battle XP tapers with heavy daily Ranked play; achievements and other modes are unaffected. */
export const RANKED_XP_FULL_MATCHES = 10;
export const RANKED_XP_HALF_MATCHES = 20;
export function rankedXpFactor(matchesAlreadyPlayedToday: number): number {
  return matchesAlreadyPlayedToday < RANKED_XP_FULL_MATCHES ? 1 : matchesAlreadyPlayedToday < RANKED_XP_HALF_MATCHES ? 0.5 : 0.25;
}
/** Adventure tapers the same way: full for the first 10 levels of a day, half for the next 10, a quarter after that. */
export const adventureXpFactor = rankedXpFactor;
export const XP_ACHIEVEMENT_STANDARD = 125;
export const XP_ACHIEVEMENT_ELITE = 225;
export const XP_ACHIEVEMENT_MYTHIC = 350;

export type XpSource =
  | "daily"
  | "daily_win"
  | "daily_flawless"
  | "archive"
  | "adventure_play"
  | "adventure"
  | "ranked_play"
  | "ranked_win"
  | "achievement"
  | "ranked_badge"
  | "season_placement";

/**
 * XP required to advance from XP-level `level` to `level + 1` (1-indexed).
 * Everyone starts at Level 1 (0 XP); Level 15 requires 3,374 XP; Level 30 requires 12,000 XP.
 */
export function xpForLevelStep(xpLevel: number): number {
  if (xpLevel < 1) return 150;
  // Keep the original early progression and introductory Level 15 placement unchanged.
  if (xpLevel <= 14) return 150 + (xpLevel - 1) * 14;
  // Steps 15–29 total 8,626 XP; with the first 14 steps, Level 30 is exactly 12,000 XP.
  if (xpLevel <= 29) return 365 + (xpLevel - 15) * 30 + (xpLevel === 29 ? 1 : 0);
  return 800;
}

/** Cumulative XP required to reach a given raw `xpLevel` (Lv 1 = 0 XP). */
export function cumulativeXpForLevel(targetXpLevel: number): number {
  let total = 0;
  for (let lv = 1; lv < targetXpLevel; lv++) total += xpForLevelStep(lv);
  return total;
}

export interface LevelProgress {
  totalXp: number;
  /** Raw level earned purely from XP (1+). */
  xpLevel: number;
  /** Effective Captain Level displayed across the game (Premium does not skip levels). */
  captainLevel: number;
  /** Battle Pass tier unlocked (`1..30`). */
  passLevel: number;
  /** XP accumulated inside the current `xpLevel`. */
  currentLevelXp: number;
  /** XP needed to reach `xpLevel + 1`. */
  nextLevelXp: number;
  /** 0..100 progress bar percentage toward the next level. */
  progressPct: number;
}

export function computeLevelProgress(totalXp: number, hasPremiumPass: boolean): LevelProgress {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let xpLevel = 1;
  let remaining = safeXp;
  while (xpLevel < 999) {
    const req = xpForLevelStep(xpLevel);
    if (remaining < req) {
      const bonus = hasPremiumPass ? battlePassHeadStart() : 0;
      const captainLevel = xpLevel + bonus;
      const passLevel = Math.min(BATTLE_PASS_MAX_LEVEL, captainLevel);
      return {
        totalXp: safeXp,
        xpLevel,
        captainLevel,
        passLevel,
        currentLevelXp: remaining,
        nextLevelXp: req,
        progressPct: Math.min(100, Math.floor((remaining / req) * 100)),
      };
    }
    remaining -= req;
    xpLevel++;
  }
  const bonus = hasPremiumPass ? battlePassHeadStart() : 0;
  return {
    totalXp: safeXp,
    xpLevel,
    captainLevel: xpLevel + bonus,
    passLevel: BATTLE_PASS_MAX_LEVEL,
    currentLevelXp: 0,
    nextLevelXp: 2000,
    progressPct: 100,
  };
}

// ---------------- Cosmetics Catalog ----------------

export type CosmeticKind = "name_color" | "frame" | "banner" | "victory" | "death_anim";

export interface CosmeticItem {
  id: string;
  kind: CosmeticKind;
  name: string;
  subtitle: string;
  rarity: "common" | "rare" | "epic" | "legendary" | "mythic" | "celestial";
  cssClass: string;
  previewAccent: string;
}

export const NAME_COLORS: readonly CosmeticItem[] = [
  { id: "default", kind: "name_color", name: "Standard Ink", subtitle: "Default captain lettering", rarity: "common", cssClass: "bp-name-default", previewAccent: "#f8fafc" },
  { id: "sea-salt", kind: "name_color", name: "Sea Salt Blue", subtitle: "Clean East Blue ocean tint", rarity: "common", cssClass: "bp-name-sea-salt", previewAccent: "#7dd3fc" },
  { id: "cursed-gold", kind: "name_color", name: "Cursed Doubloon", subtitle: "Gleaming pirate gold shimmer", rarity: "rare", cssClass: "bp-name-cursed-gold", previewAccent: "#fbbf24" },
  { id: "crimson-haki", kind: "name_color", name: "Crimson Conqueror", subtitle: "Supreme King red-flare lettering", rarity: "epic", cssClass: "bp-name-crimson-haki", previewAccent: "#f43f5e" },
  { id: "abyssal-emerald", kind: "name_color", name: "Abyssal Locker", subtitle: "Spectral Flying Dutchman sea-glow", rarity: "legendary", cssClass: "bp-name-abyssal-emerald", previewAccent: "#2dd4bf" },
  { id: "celestial-violet", kind: "name_color", name: "Mythic Sovereign", subtitle: "Animated violet-rose mythic gleam", rarity: "mythic", cssClass: "bp-name-celestial-violet", previewAccent: "#e879f9" },
];

export const PROFILE_FRAMES: readonly CosmeticItem[] = [
  { id: "default", kind: "frame", name: "No Frame", subtitle: "Standard portrait border", rarity: "common", cssClass: "bp-frame-default", previewAccent: "#475569" },
  { id: "driftwood-rope", kind: "frame", name: "Driftwood Rope", subtitle: "Weathered ship rigging trim", rarity: "common", cssClass: "bp-frame-driftwood-rope", previewAccent: "#b48a5a" },
  { id: "grand-compass", kind: "frame", name: "Grand Line Compass", subtitle: "Gilded brass & sapphire bezel", rarity: "rare", cssClass: "bp-frame-grand-compass", previewAccent: "#38bdf8" },
  { id: "sabaody-prism", kind: "frame", name: "Sabaody Bubble", subtitle: "Iridescent resin-bubble shimmer", rarity: "epic", cssClass: "bp-frame-sabaody-prism", previewAccent: "#a78bfa" },
  { id: "emperor-crown", kind: "frame", name: "Emperor's Aura", subtitle: "Pulsing Yonko gold & Haki border", rarity: "legendary", cssClass: "bp-frame-emperor-crown", previewAccent: "#f59e0b" },
  { id: "davy-locker", kind: "frame", name: "Davy Jones' Locker", subtitle: "Animated abyssal emerald & cursed gold", rarity: "mythic", cssClass: "bp-frame-davy-locker", previewAccent: "#14b8a6" },
];

export const PROFILE_BANNERS: readonly CosmeticItem[] = [
  { id: "default", kind: "banner", name: "Midnight Logbook", subtitle: "Classic deep-navy deck backdrop", rarity: "common", cssClass: "bp-banner-default", previewAccent: "#1e293b" },
  { id: "east-canvas", kind: "banner", name: "East Blue Sailcloth", subtitle: "Simple horizon stripe", rarity: "common", cssClass: "bp-banner-east-canvas", previewAccent: "#0284c7" },
  { id: "loguetown-storm", kind: "banner", name: "Loguetown Storm", subtitle: "Execution-platform thunderclouds", rarity: "rare", cssClass: "bp-banner-loguetown-storm", previewAccent: "#22d3ee" },
  { id: "conqueror-clash", kind: "banner", name: "Conqueror's Sky-Split", subtitle: "Crimson-black Haki lightning rift", rarity: "epic", cssClass: "bp-banner-conqueror-clash", previewAccent: "#e11d48" },
  { id: "sunny-dawn", kind: "banner", name: "New World Dawn", subtitle: "Golden sunrise crest over the sea", rarity: "legendary", cssClass: "bp-banner-sunny-dawn", previewAccent: "#fbbf24" },
  { id: "dutchman-depths", kind: "banner", name: "Flying Dutchman Depths", subtitle: "Haunted deep-sea bioluminescent vortex", rarity: "mythic", cssClass: "bp-banner-dutchman-depths", previewAccent: "#10b981" },
];

export const DEATH_ANIMATIONS: readonly CosmeticItem[] = [
  { id: "default", kind: "death_anim", name: "Standard Laser", subtitle: "Classic Showdown beam & round strike", rarity: "common", cssClass: "bp-death-default", previewAccent: "#64748b" },
  { id: "drown", kind: "death_anim", name: "Drown", subtitle: "Foe goes overboard into the battle sea and sinks beneath the waves", rarity: "common", cssClass: "bp-death-drown", previewAccent: "#94a3b8" },
  { id: "plank", kind: "death_anim", name: "Walk the Plank", subtitle: "Draw your cutlass and force your foe to walk the plank into the battle sea", rarity: "rare", cssClass: "bp-death-plank", previewAccent: "#38bdf8" },
  { id: "cannon", kind: "death_anim", name: "Cannon Shot", subtitle: "Foe is stuffed into a pirate cannon and blasted into the distant horizon", rarity: "legendary", cssClass: "bp-death-cannon", previewAccent: "#f59e0b" },
];

export const VICTORY_ANIMATIONS: readonly CosmeticItem[] = [
  { id: "default", kind: "victory", name: "Standard Finish", subtitle: "Classic match result", rarity: "common", cssClass: "bp-victory-default", previewAccent: "#64748b" },
  { id: "colosseum-boxing", kind: "victory", name: "K.O.", subtitle: "Spawn a championship boxing arena and K.O. your foe on match win. Requires Afro Luffy equipped", rarity: "mythic", cssClass: "bp-victory-boxing", previewAccent: "#fb7185" },
  { id: "colosseum-thor-elephant", kind: "victory", name: "Thor Elephant", subtitle: "Lucy leaps over the ring and brings down a giant Haki fist. Requires Gladiator Lucy equipped", rarity: "mythic", cssClass: "bp-victory-boxing", previewAccent: "#f43f5e" },
  { id: "summon-kraken", kind: "victory", name: "Summon the Kraken", subtitle: "Davy Jones summons the Kraken in a midnight storm to devour your foe", rarity: "mythic", cssClass: "bp-victory-summon-kraken", previewAccent: "#2dd4bf" },
];

/** Season II's own cosmetics. Kept apart so the Season 1 lists stay as they were. */
export const SEASON2_COSMETICS: readonly CosmeticItem[] = [
  ...VOID_LEVELS.flatMap((l) => [l.free, l.paid]).flatMap((r) => r?.type === "name_color" ? [{ id: r.itemId, kind: "name_color" as const, name: r.label, subtitle: r.sublabel, rarity: r.rarity as CosmeticItem["rarity"], cssClass: `bp-name-${r.itemId}`, previewAccent: r.accent ?? "#f8fafc" }] : []),
  { id: "haki-knot", kind: "victory", name: "Joy Boy’s Final Gift", subtitle: "Emet’s ranked finisher", rarity: "mythic", cssClass: "", previewAccent: "#ff9393" },
  { id: "thunder-hunt", kind: "victory", name: "Heaven’s Judgment", subtitle: "Beast Luffy’s ranked finisher", rarity: "celestial", cssClass: "", previewAccent: "#89faff" },
  { id: "world-breaker", kind: "victory", name: "Ragnir: Worldbreaker", subtitle: "Loki breaks his chains, then the world. Requires Celestial Loki equipped", rarity: "mythic", cssClass: "", previewAccent: "#b45cff" },
];
/** Who has to be equipped for each of Season II's finishers. */
export const SEASON2_WEARER: Readonly<Record<string, string>> = { "haki-knot": "emet", "thunder-hunt": "beast-luffy", "world-breaker": "celestial-loki" };

export const ALL_COSMETICS: readonly CosmeticItem[] = [
  ...NAME_COLORS,
  ...PROFILE_FRAMES,
  ...PROFILE_BANNERS,
  ...DEATH_ANIMATIONS,
  ...VICTORY_ANIMATIONS,
  ...SEASON2_COSMETICS,
];

export function cosmeticById(kind: CosmeticKind, id: string | null | undefined): CosmeticItem {
  const pool =
    kind === "name_color" ? NAME_COLORS
      : kind === "frame" ? PROFILE_FRAMES
        : kind === "banner" ? PROFILE_BANNERS
          : kind === "death_anim" ? DEATH_ANIMATIONS
            : VICTORY_ANIMATIONS;
  return pool.find((item) => item.id === id) ?? SEASON2_COSMETICS.find((item) => item.kind === kind && item.id === id) ?? pool[0];
}

// ---------------- 30-Level Season 1 Reward Track ----------------

export type PassRewardType =
  | "berries"
  | "hint_token"
  | "double_xp"
  | "double_rp"
  | "streak_protector"
  | "mystery_box"
  | "chest"
  | "name_color"
  | "death_anim"
  | "frame"
  | "banner"
  | "victory"
  | "character"
  | "devil_fruit"
  | "placeholder";

export interface PassReward {
  type: PassRewardType;
  label: string;
  sublabel: string;
  rarity: "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";
  amount?: number;
  itemId?: string;
}

export interface PassLevelDef {
  level: number;
  /** Free track has intentional gaps and modest starter items that never compete with Paid. */
  free: PassReward | null;
  /** Paid track has one slot at each level; reserved slots cannot be claimed yet. */
  paid: PassReward;
}

export const BATTLE_PASS_LEVELS: readonly PassLevelDef[] = [
  {
    level: 1,
    free: { type: "berries", amount: 50, label: "50 Berries", sublabel: "Starter pouch", rarity: "common" },
    paid: { type: "name_color", itemId: "cursed-gold", label: "Cursed Doubloon", sublabel: "Gold Name Color", rarity: "rare" },
  },
  {
    level: 2,
    free: null,
    paid: { type: "character", itemId: "koleniko", label: "Koleniko", sublabel: "Epic · Pass Exclusive", rarity: "epic" },
  },
  {
    level: 3,
    free: { type: "hint_token", amount: 1, label: "1× Hint Token", sublabel: "Suggested answer", rarity: "uncommon" },
    paid: { type: "hint_token", amount: 2, label: "2× Hint Tokens", sublabel: "Suggested answers", rarity: "rare" },
  },
  {
    level: 4,
    free: null,
    paid: { type: "death_anim", itemId: "drown", label: "Drown", sublabel: "Common Death Animation", rarity: "common" },
  },
  {
    level: 5,
    free: null,
    paid: { type: "chest", itemId: "rare", label: "Rare Chest", sublabel: "Treasure chest", rarity: "rare" },
  },
  {
    level: 6,
    free: { type: "berries", amount: 75, label: "75 Berries", sublabel: "Voyage ration", rarity: "common" },
    paid: { type: "double_xp", amount: 1, label: "1× Double XP", sublabel: "30m 2× XP Boost", rarity: "epic" },
  },
  {
    level: 7,
    free: null,
    paid: { type: "mystery_box", label: "Mystery Box", sublabel: "Random Game Reward", rarity: "epic" },
  },
  {
    level: 8,
    free: null,
    paid: { type: "berries", amount: 350, label: "350 Berries", sublabel: "Pirate plunder", rarity: "rare" },
  },
  {
    level: 9,
    free: { type: "chest", itemId: "uncommon", label: "Uncommon Chest", sublabel: "Treasure chest", rarity: "uncommon" },
    paid: { type: "name_color", itemId: "crimson-haki", label: "Crimson Conqueror", sublabel: "Haki Name Color", rarity: "epic" },
  },
  {
    level: 10,
    free: null,
    paid: { type: "chest", itemId: "rare", label: "Rare Chest", sublabel: "Treasure chest", rarity: "rare" },
  },
  {
    level: 11,
    free: null,
    paid: { type: "hint_token", amount: 3, label: "3× Hint Tokens", sublabel: "Suggested answers", rarity: "rare" },
  },
  {
    level: 12,
    free: { type: "double_xp", amount: 1, label: "1× Double XP", sublabel: "30m 2× XP Boost", rarity: "uncommon" },
    paid: { type: "double_xp", amount: 2, label: "2× Double XP", sublabel: "60m 2× XP Boost", rarity: "epic" },
  },
  {
    level: 13,
    free: null,
    paid: { type: "mystery_box", label: "Mystery Box", sublabel: "Random Game Reward", rarity: "epic" },
  },
  {
    level: 14,
    free: null,
    paid: { type: "berries", amount: 500, label: "500 Berries", sublabel: "Rare chest stash", rarity: "epic" },
  },
  {
    level: 15,
    free: { type: "chest", itemId: "uncommon", label: "Uncommon Chest", sublabel: "Treasure chest", rarity: "uncommon" },
    paid: { type: "chest", itemId: "epic", label: "Epic Chest", sublabel: "Treasure chest", rarity: "epic" },
  },
  {
    level: 16,
    free: null,
    paid: { type: "name_color", itemId: "abyssal-emerald", label: "Abyssal Locker", sublabel: "Dutchman Name Color", rarity: "legendary" },
  },
  {
    level: 17,
    free: null,
    paid: { type: "hint_token", amount: 3, label: "3× Hint Tokens", sublabel: "Suggested answers", rarity: "epic" },
  },
  {
    level: 18,
    free: { type: "berries", amount: 100, label: "100 Berries", sublabel: "Mid-season pouch", rarity: "common" },
    paid: { type: "death_anim", itemId: "plank", label: "Walk the Plank", sublabel: "Rare Death Animation", rarity: "rare" },
  },
  {
    level: 19,
    free: null,
    paid: { type: "berries", amount: 600, label: "600 Berries", sublabel: "Grand Line chest fund", rarity: "epic" },
  },
  {
    level: 20,
    free: null,
    paid: { type: "chest", itemId: "epic", label: "Epic Chest", sublabel: "Treasure chest", rarity: "epic" },
  },
  {
    level: 21,
    free: { type: "name_color", itemId: "sea-salt", label: "Sea Salt Blue", sublabel: "Basic Name Color", rarity: "common" },
    paid: { type: "double_xp", amount: 2, label: "2× Double XP", sublabel: "60m 2× XP Boost", rarity: "legendary" },
  },
  {
    level: 22,
    free: null,
    paid: { type: "streak_protector", amount: 1, label: "1× Streak Protector", sublabel: "Saves Streak on Loss", rarity: "epic" },
  },
  {
    level: 23,
    free: null,
    paid: { type: "character", itemId: "maccus", label: "Maccus", sublabel: "Legendary · Pass Exclusive", rarity: "legendary" },
  },
  {
    level: 24,
    free: { type: "hint_token", amount: 3, label: "3× Hint Tokens", sublabel: "Suggested answers", rarity: "rare" },
    paid: { type: "death_anim", itemId: "cannon", label: "Cannon Shot", sublabel: "Legendary Death Animation", rarity: "legendary" },
  },
  {
    level: 25,
    free: null,
    paid: { type: "chest", itemId: "legendary", label: "Legendary Chest", sublabel: "Treasure chest", rarity: "legendary" },
  },
  {
    level: 26,
    free: null,
    paid: { type: "berries", amount: 1000, label: "1,000 Berries", sublabel: "Epic war chest", rarity: "legendary" },
  },
  {
    level: 27,
    free: null,
    paid: { type: "victory", itemId: "summon-kraken", label: "Summon the Kraken", sublabel: "Mythic Victory Animation", rarity: "mythic" },
  },
  {
    level: 28,
    free: { type: "berries", amount: 250, label: "250 Berries", sublabel: "Season treasure", rarity: "uncommon" },
    paid: { type: "double_rp", amount: 1, label: "2× RP Boost", sublabel: "30m · ranked wins", rarity: "legendary" },
  },
  {
    level: 29,
    free: { type: "berries", amount: 500, label: "500 Berries", sublabel: "Season treasure", rarity: "uncommon" },
    paid: { type: "name_color", itemId: "celestial-violet", label: "Mythic Sovereign", sublabel: "Animated Name Color", rarity: "mythic" },
  },
  {
    level: 30,
    free: { type: "chest", itemId: "legendary", label: "Legendary Chest", sublabel: "Treasure chest", rarity: "legendary" },
    paid: {
      type: "character",
      itemId: "davy-jones",
      label: "Davy Jones",
      sublabel: "1 of 1 Mythic · Season 1 Exclusive",
      rarity: "mythic",
    },
  },
];

export interface EquippedCosmetics {
  captainLevel: number;
  premiumPass: boolean;
  nameColor: string;
  frame: string;
  banner: string;
  victory: string;
  death: string;
  /** True when this captain finished Top 3 in a Dressrosa Colosseum tournament. */
  colosseumWinner?: boolean;
  /** Exact Top-3 podium finish (1 = Champion, 2 = Runner-Up, 3 = Finalist) when `colosseumWinner` is true. */
  colosseumPlace?: 1 | 2 | 3;
  /** True when this captain cleared all 100 Adventure levels and reached Laugh Tale. */
  laughTale?: boolean;
  /** The season rank badge this captain wears next to their name. */
  seasonBadge?: { season: number; tier: string };
  /** True when this captain has defeated a Weekly Raid boss. */
  raidBoss?: boolean;
}

export const DEFAULT_EQUIPPED_COSMETICS: EquippedCosmetics = {
  captainLevel: 1,
  premiumPass: false,
  nameColor: "default",
  frame: "default",
  banner: "default",
  victory: "default",
  death: "default",
  colosseumWinner: false,
};

export interface MysteryBoxRoll {
  kind: "character" | "chest" | "berries" | "hint_token" | "double_xp" | "double_rp" | "streak_protector";
  label: string;
  sublabel: string;
  rarity: "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";
  characterId?: string;
  chestRarity?: string;
  amount?: number;
}

export interface BattlePassStateResponse {
  signedIn: boolean;
  season: number;
  title: string;
  priceUsd: string;
  headStartLevels: number;
  premium: boolean;
  premiumUnlockedAt: string | null;
  progress: LevelProgress;
  hintTokens: number;
  doubleXpTokens: number;
  doubleXpUntil: string | null;
  doubleXpActive: boolean;
  doubleRpTokens: number;
  doubleRpUntil: string | null;
  doubleRpActive: boolean;
  streakProtectors: number;
  claimedFree: number[];
  claimedPaid: number[];
  claimableCount: number;
  ownedCosmetics: Record<CosmeticKind, string[]>;
  /** Celestial devil fruits won for Devil Fruit Roulette. */
  fruits?: import("@/lib/celestial-fruits").CelestialFruit[];
  equipped: {
    nameColor: string;
    frame: string;
    banner: string;
    victory: string;
    death: string;
    character: string;
  };
  ownsDavyJones: boolean;
  ownsMaccus: boolean;
  xpBreakdown: Record<string, number>;
  paypalConfigured: boolean;
  creator: boolean;
}
