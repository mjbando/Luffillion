import type { Tier } from "@/data/tiers";
import { SEASON_TWO_LIVE } from "./release";

export const RANKED_SECONDS = 10;
/** Bots are offered only after a captain has waited in the matchmaking queue. */
export const BOT_OFFER_SECONDS = 20;
export function botOfferAvailable(queuedAtMs: number | null, nowMs: number): boolean {
  return queuedAtMs !== null && queuedAtMs <= nowMs && nowMs - queuedAtMs >= BOT_OFFER_SECONDS * 1000;
}
export const RANKED_STARTING_LIVES = 3;
/** Regulation rounds. After these, every round is an overtime Showdown until a knockout. */
export const RANKED_MAX_ROUNDS = 12;
/** Safety stop for endless Showdown ties; only then is a match decided on lives. */
export const RANKED_ROUND_CAP = 30;
export const RANKED_INTRO_MS = 5000;
// Let the attack and round result play before the next question starts.
export const RANKED_REVEAL_MS = 3200;
/** Rounds in a row where both players answer before the next round becomes a Showdown. */
export const RANKED_SHOWDOWN_STREAK = 5;
/** Showdowns need extra time for the face-off announcement. */
export const RANKED_SHOWDOWN_REVEAL_MS = 4200;

export const RANKED_TIER_BONUS_SECONDS: Record<Tier, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  epic: 4,
  luffillion: 5,
  "fake-luffillion": 1, // Daily-only; never assigned to a ranked question.
};

export interface RankTierInfo {
  id: "bronze" | "silver" | "gold" | "platinum" | "diamond" | "champion" | "legend" | "legend2" | "legend3" | "legend4" | "legend5" | "immortal";
  name: string;
  min: number;
  nextMin: number | null;
  color: string;
  badge: string;
  border: string;
}

export const RANK_TIERS: RankTierInfo[] = [
  { id: "bronze", name: "Bronze", min: 0, nextMin: 250, color: "#cd7f32", badge: "bg-amber-900/40 text-amber-200 ring-amber-600/60", border: "border-amber-700/60" },
  { id: "silver", name: "Silver", min: 250, nextMin: 500, color: "#cbd5e1", badge: "bg-slate-400/20 text-slate-100 ring-slate-300/60", border: "border-slate-300/60" },
  { id: "gold", name: "Gold", min: 500, nextMin: 1000, color: "#ffd700", badge: "bg-yellow-400/20 text-yellow-200 ring-yellow-300/70", border: "border-yellow-300/70" },
  { id: "platinum", name: "Platinum", min: 1000, nextMin: 2000, color: "#5eead4", badge: "bg-teal-400/20 text-teal-100 ring-teal-300/70", border: "border-teal-300/70" },
  { id: "diamond", name: "Diamond", min: 2000, nextMin: 3000, color: "#60a5fa", badge: "bg-sky-400/20 text-sky-100 ring-sky-300/70", border: "border-sky-300/70" },
  { id: "champion", name: "Champion", min: 3000, nextMin: 5000, color: "#e879f9", badge: "bg-fuchsia-500/20 text-fuchsia-100 ring-fuchsia-300/70", border: "border-fuchsia-400/70" },
  { id: "legend", name: "Legend I", min: 5000, nextMin: 6000, color: "#fb7185", badge: "bg-gradient-to-r from-amber-300 via-rose-400 to-fuchsia-400 text-slate-950 ring-amber-200", border: "border-rose-400" },
  { id: "legend2", name: "Legend II", min: 6000, nextMin: 7000, color: "#f472b6", badge: "bg-gradient-to-r from-rose-300 via-pink-400 to-fuchsia-400 text-slate-950 ring-rose-200", border: "border-pink-400" },
  { id: "legend3", name: "Legend III", min: 7000, nextMin: 8000, color: "#e879f9", badge: "bg-gradient-to-r from-fuchsia-300 via-purple-400 to-violet-400 text-slate-950 ring-fuchsia-200", border: "border-fuchsia-400" },
  { id: "legend4", name: "Legend IV", min: 8000, nextMin: 9000, color: "#a78bfa", badge: "bg-gradient-to-r from-violet-300 via-purple-400 to-indigo-400 text-slate-950 ring-violet-200", border: "border-violet-400" },
  { id: "legend5", name: "Legend V", min: 9000, nextMin: 10000, color: "#818cf8", badge: "bg-gradient-to-r from-indigo-300 via-blue-400 to-cyan-300 text-slate-950 ring-indigo-200", border: "border-indigo-400" },
  { id: "immortal", name: "Immortal", min: 10000, nextMin: null, color: "#fbbf24", badge: "bg-gradient-to-r from-yellow-200 via-amber-300 to-orange-400 text-slate-950 ring-yellow-100", border: "border-amber-300" },
];

/** RP where the Legend ladder begins (Legend I). */
export const LEGEND_MIN = 5000;
/** RP where Immortal begins. RP keeps climbing past this, but the rank stays Immortal. */
export const IMMORTAL_MIN = 10000;

/** True once a captain has reached the Legend ladder (5,000 RP or more). */
export function isLegendTier(points: number): boolean {
  return Math.max(0, points) >= LEGEND_MIN;
}

/** The rungs a Legend+ captain sees: Legend I–V and Immortal (no Bronze–Champion). */
export function legendLadderTiers(): RankTierInfo[] {
  return RANK_TIERS.filter((t) => t.min >= LEGEND_MIN);
}

export function rankIndexFor(points: number): number {
  const safe = Math.max(0, points);
  let idx = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (safe >= RANK_TIERS[i].min) idx = i;
  }
  return idx;
}

export function rankTierFor(points: number): RankTierInfo {
  return RANK_TIERS[rankIndexFor(points)];
}

/**
 * Rank protection: once you reach a rank you can't drop out of it, so losses never take you
 * below the lowest RP of your current rank (Silver stays at 250 or more, Gold at 500, ...).
 */
export function rankFloorFor(points: number): number {
  return rankTierFor(points).min;
}

export function streakBonusFor(winStreak: number): number {
  if (winStreak >= 10) return 50;
  if (winStreak >= 5) return 20;
  if (winStreak >= 3) return 10;
  return 0;
}

export interface PlayerDeltaBreakdown {
  oldPoints: number;
  newPoints: number;
  delta: number;
  baseDelta: number;
  streakBonus: number;
  oldStreak: number;
  newStreak: number;
  oldTier: RankTierInfo["id"];
  newTier: RankTierInfo["id"];
  /** Bounty earned in this battle (wins only; bounty never goes down). */
  bountyGain?: number;
  /** Extra RP for beating the #1 ranked captain (the win's RP is doubled). */
  topRankBonus?: number;
  /** Extra positive RP awarded by an active Battle Pass 2× RP boost. */
  rpBoostBonus?: number;
  /** The loss would have dropped you out of your rank, so it stopped at the rank's lowest RP. */
  rankProtected?: boolean;
  /** A Battle Pass Streak Protector saved your win streak on this loss. */
  streakProtected?: boolean;
  /** True when this Ranked win counted +1 toward an active Dressrosa Colosseum tournament. */
  colosseumWin?: boolean;
}

/** Beating the #1 captain on the ranked leaderboard multiplies the RP you win by this. */
export const TOP_RANK_WIN_MULTIPLIER = 2;

// ---------- Season ----------
/**
 * Ranked Season 1 runs Sat Nov 28, 2026 2:00 PM EST to Mon Dec 21, 2026 12:00 AM EST (midnight).
 * Ranked Season 2 ("The Void Century") runs Mon Dec 21, 2026 12:00 AM EST to Wed Jan 20, 2027 12:00 AM EST.
 * When a season ends the leaderboard freezes and no new ranked (or bot) battles can start; friendly
 * battles still work.
 */
export const RANKED_SEASON_1 = {
  number: 1,
  title: "CURSE OF DAVY JONES",
  startsAt: Date.parse("2026-11-28T19:00:00Z"),
  endsAt: Date.parse("2026-12-21T05:00:00Z"),
} as const;

export const RANKED_SEASON_2 = {
  number: 2,
  title: "THE VOID CENTURY",
  startsAt: Date.parse("2026-12-21T05:00:00Z"),
  endsAt: Date.parse("2027-01-20T05:00:00Z"),
} as const;

export const RANKED_SEASON = SEASON_TWO_LIVE ? RANKED_SEASON_2 : RANKED_SEASON_1;

/** Floor timestamp for current-season match queries (falls back to S1 launch during pre-Dec-21 S2 previews). */
export function activeSeasonFloor(now: number = Date.now()): number {
  return now >= RANKED_SEASON.startsAt ? RANKED_SEASON.startsAt : RANKED_SEASON_1.startsAt;
}

export function rankedSeasonOver(now: number = Date.now()): boolean {
  return now >= RANKED_SEASON.endsAt;
}

export const RANKED_SEASON_OVER_MESSAGE = `Season ${RANKED_SEASON.number} has ended. Ranked battles are closed until Season ${RANKED_SEASON.number + 1}.`;

// ---------- Bounty (Season 1) ----------
// Bounty only comes from winning ranked battles (bot battles included) and never goes down.
/** How many captains the ranked leaderboard (and the "#N Ranked" tags) covers. */
export const LEADERBOARD_SIZE = 50;

export const BOUNTY_PER_WIN = 10_000;
/** Extra bounty for winning without losing a single life. */
export const BOUNTY_FLAWLESS_BONUS = 5_000;
/** Beating an opponent one rank tier above you. */
export const BOUNTY_UPSET_ONE = 50_000;
/** Beating an opponent two or more rank tiers above you. */
export const BOUNTY_UPSET_TWO = 100_000;

/** Bounty for a ranked win, from both captains' RP when the battle started. */
export function rankedBountyGain(myPoints: number, opponentPoints: number, flawless: boolean): number {
  const gap = rankIndexFor(opponentPoints) - rankIndexFor(myPoints);
  const base = gap >= 2 ? BOUNTY_UPSET_TWO : gap === 1 ? BOUNTY_UPSET_ONE : BOUNTY_PER_WIN;
  return base + (flawless ? BOUNTY_FLAWLESS_BONUS : 0);
}

/** Titles are earned only through bounty, i.e. only in Ranked. */
export const BASE_TITLE = "Aspiring Pirate";
export const BOUNTY_TITLES: readonly { bounty: number; title: string }[] = [
  { bounty: 50_000, title: "Rookie Pirate" },
  { bounty: 250_000, title: "Notorious Pirate" },
  { bounty: 500_000, title: "Supernova" },
  { bounty: 1_000_000, title: "Commander" },
  { bounty: 2_000_000, title: "Warlord" },
  { bounty: 5_000_000, title: "Yonko" },
  { bounty: 10_000_000, title: "Pirate King" },
];
export function bountyTitle(bounty: number): string {
  return [...BOUNTY_TITLES].reverse().find((t) => bounty >= t.bounty)?.title ?? BASE_TITLE;
}
export function nextBountyTitle(bounty: number) {
  return BOUNTY_TITLES.find((t) => t.bounty > bounty) ?? null;
}
/**
 * How prestigious a title is: 0 for the base title, then 1 (Rookie Pirate) up to 7 (Pirate King).
 * Titles look flashier the harder they are to earn.
 */
export function titleLevel(title: string | null | undefined): number {
  if (!title) return 0;
  const i = BOUNTY_TITLES.findIndex((t) => t.title === title);
  return i + 1;
}
/** CSS classes (see ranked.css) that style a title by how hard it is to earn. */
export function titleClass(title: string | null | undefined): string {
  return `rk-title rk-title-${titleLevel(title)}`;
}

// ---------- Practice bot difficulty ----------
/** Bot level for a captain who hasn't won a ranked battle yet: forgiving, without going AFK. */
export const BOT_FIRST_WIN_LEVEL = -0.35;
/** Bronze bots start just below Silver (0.16) so they put up a real fight and climb with your win streak. */
const BOT_BRONZE_BASE = 0.10;
export const BOT_HARD_STREAK = 5;
export const BOT_RARE_ONLY_STREAK = 7;
export const BOT_EPIC_ONLY_STREAK = 10;
const BOT_RARE_OR_BETTER: readonly Tier[] = ["rare", "epic", "luffillion"];
const BOT_EPIC_OR_BETTER: readonly Tier[] = ["epic", "luffillion"];

/**
 * -1 (easiest) to 0.95 (hardest). Climbs with your rank tier and with every win in your
 * current streak, with clear jumps at 5+, 7+, and 10+ wins in a row. Captains with no ranked
 * wins yet get a forgiving starter bot.
 */
export function botDifficulty(points: number, winStreak: number, wins = 1): number {
  if (wins <= 0) return BOT_FIRST_WIN_LEVEL;
  if (winStreak >= BOT_EPIC_ONLY_STREAK) return 0.95;
  const tier = rankIndexFor(points);
  const base = tier === 0 ? BOT_BRONZE_BASE : 0.06 + tier * 0.1;
  const linear = base + Math.max(0, winStreak) * 0.05;
  const floor = winStreak >= BOT_RARE_ONLY_STREAK ? 0.75 : winStreak >= BOT_HARD_STREAK ? 0.55 : BOT_FIRST_WIN_LEVEL;
  return Math.max(floor, Math.min(0.95, linear));
}

/** At a 7+ win streak the bot never misses; at 7+ it only pulls Rare+, and at 10+ only Epic+. */
export function botGuaranteedHitForStreak(winStreak: number): boolean {
  return winStreak >= BOT_RARE_ONLY_STREAK;
}

export function botAllowedTiersForStreak(winStreak: number): readonly Tier[] | null {
  if (winStreak >= BOT_EPIC_ONLY_STREAK) return BOT_EPIC_OR_BETTER;
  if (winStreak >= BOT_RARE_ONLY_STREAK) return BOT_RARE_OR_BETTER;
  return null;
}

/**
 * Bronze showdown answer rate set by hand by win streak: 75%, 78%, 81%, 84%, 87% at 0-4 wins in a row,
 * at least 90% at 5-6, and 100% from 7 on. Returns null to use the normal botStyle rate.
 */
export function botShowdownChanceFor(points: number, winStreak: number, wins: number): number | null {
  if (botGuaranteedHitForStreak(winStreak)) return 1;
  if (wins <= 0 || rankIndexFor(points) !== 0) return null;
  const set = [0.75, 0.78, 0.81, 0.84, 0.87];
  if (winStreak < set.length) return set[Math.max(0, winStreak)];
  return Math.max(0.9, botStyle(botDifficulty(points, winStreak, wins)).showdownChance);
}
/**
 * How a bot of difficulty `d` plays: answer chances, how niche its picks are, and how fast it answers.
 * 0 to 0.95 is the normal range. Below 0 the bot gets easier still: it misses more rounds, picks
 * more common answers and answers later (at -1 it misses almost half of all rounds).
 */
export function botStyle(d: number) {
  if (d < 0) {
    const e = Math.min(1, -d);
    const ease = (a: number, b: number) => a + (b - a) * e;
    return {
      answerChance: ease(0.85, 0.55),
      showdownChance: ease(0.74, 0.35),
      weights: {
        common: ease(58, 78), uncommon: ease(27, 18), rare: ease(11, 3.5), epic: ease(3.5, 0.5), luffillion: ease(0.5, 0),
      } as Record<Tier, number>,
      minDelayMs: Math.round(ease(2600, 4200)),
      spread: 1,
      skew: ease(1, 0.7),
    };
  }
  const mix = (a: number, b: number) => a + (b - a) * d;
  return {
    answerChance: mix(0.85, 0.99),
    showdownChance: mix(0.74, 0.98),
    weights: {
      common: mix(58, 12), uncommon: mix(27, 22), rare: mix(11, 32), epic: mix(3.5, 26), luffillion: mix(0.5, 8),
    } as Record<Tier, number>,
    /** Earliest answer (ms after the round opens) and how far into the round answers spread. */
    minDelayMs: Math.round(mix(2600, 1300)),
    spread: mix(1, 0.45),
    /** Exponent > 1 skews answers toward the start of the window. */
    skew: mix(1, 2.6),
  };
}

/** Ranked matchmaking only pairs captains at most this many rank tiers apart. */
export const RANKED_MAX_TIER_GAP = 2;

/** Legend divisions are one matchmaking rank; Platinum and every Legend division can meet. */
export function matchmakingRankIndex(points: number): number {
  return Math.min(rankIndexFor(points), rankIndexFor(LEGEND_MIN));
}
export function canMatchRanks(a: number, b: number, allRanksCollide = false): boolean {
  if (allRanksCollide) return true;
  const x = matchmakingRankIndex(a), y = matchmakingRankIndex(b);
  const platinum = rankIndexFor(1000), legend = rankIndexFor(LEGEND_MIN);
  return Math.abs(x - y) <= RANKED_MAX_TIER_GAP ||
    (x === platinum && y === legend) || (y === platinum && x === legend);
}


/** Typical swings against an evenly matched opponent (same rank, same RP). */
export const RP_EVEN_WIN = 30;
export const RP_EVEN_LOSS = 20;
export const RP_EVEN_DRAW = 10;

/**
 * How much stronger the opponent is, in "rank tiers": each tier of difference
 * counts 0.8, and every 400 RP of difference adds another 1.0 on top, so both
 * rank and RP matter. Positive = opponent is stronger. Clamped to +/-3.
 */
export function strengthGap(playerPoints: number, opponentPoints: number): number {
  const self = Math.max(0, playerPoints);
  const opp = Math.max(0, opponentPoints);
  const tierGap = rankIndexFor(opp) - rankIndexFor(self);
  const gap = tierGap * 0.8 + (opp - self) / 400;
  return Math.max(-3, Math.min(3, gap));
}

/**
 * Base RP change before streak bonuses. Everything scales smoothly with the
 * strength gap g:
 *  - Win:  30 * 2^(0.6g)   upsets pay big (2 ranks up is about +70 to +100), easy wins pay little (min +8)
 *  - Loss: 20 * 2^(-0.75g) losing to a weaker captain hurts (up to -80), losing to a stronger one barely (min -4)
 *          Same rank: stays near -20, nudged by the RP gap (see sameRankLoss).
 *  - Draw: 10 * 2^(0.5g)   holding a stronger captain to a draw is worth more
 */
export function baseRankDelta(playerPoints: number, opponentPoints: number, outcome: "win" | "loss" | "draw"): number {
  if (outcome === "loss" && rankIndexFor(playerPoints) === rankIndexFor(opponentPoints)) return -sameRankLoss(playerPoints, opponentPoints);
  const g = strengthGap(playerPoints, opponentPoints);
  if (outcome === "win") return Math.max(8, Math.min(100, Math.round(RP_EVEN_WIN * 2 ** (0.6 * g))));
  if (outcome === "loss") return -Math.max(4, Math.min(80, Math.round(RP_EVEN_LOSS * 2 ** (-0.75 * g))));
  return Math.max(3, Math.min(25, Math.round(RP_EVEN_DRAW * 2 ** (0.5 * g))));
}

/** Same-rank losses stay close to the even -20: 1 RP more or less per 50 RP of gap, between -12 and -28. */
export const SAME_RANK_LOSS_MIN = 12;
export const SAME_RANK_LOSS_MAX = 28;
export function sameRankLoss(playerPoints: number, opponentPoints: number): number {
  const gap = Math.max(0, playerPoints) - Math.max(0, opponentPoints); // > 0: lost to a lower-RP captain
  return Math.max(SAME_RANK_LOSS_MIN, Math.min(SAME_RANK_LOSS_MAX, Math.round(RP_EVEN_LOSS + gap / 50)));
}

export function computeSingleDelta(
  playerPoints: number,
  opponentPoints: number,
  oldStreak: number,
  outcome: "win" | "loss" | "draw",
  beatTopRanked = false,
): PlayerDeltaBreakdown {
  const oldRp = Math.max(0, playerPoints);
  const baseDelta = baseRankDelta(oldRp, opponentPoints, outcome);
  let streakBonus = 0;
  let newStreak = oldStreak;
  if (outcome === "win") {
    newStreak = oldStreak + 1;
    streakBonus = streakBonusFor(newStreak);
  } else if (outcome === "loss") {
    newStreak = 0;
  }
  // Beating the #1 ranked captain doubles everything the win pays.
  const topRankBonus = outcome === "win" && beatTopRanked ? (baseDelta + streakBonus) * (TOP_RANK_WIN_MULTIPLIER - 1) : 0;

  const raw = oldRp + baseDelta + streakBonus + topRankBonus;
  const newPoints = Math.max(rankFloorFor(oldRp), raw); // Never below your rank's lowest RP
  return {
    ...(raw < newPoints ? { rankProtected: true } : {}),
    ...(topRankBonus > 0 ? { topRankBonus } : {}),
    oldPoints: oldRp,
    newPoints,
    delta: newPoints - oldRp,
    baseDelta,
    streakBonus,
    oldStreak,
    newStreak,
    oldTier: rankTierFor(oldRp).id,
    newTier: rankTierFor(newPoints).id,
  };
}

/** Bot battles (offered when matchmaking is slow) pay this share of the normal RP. */
export const BOT_RP_FACTOR = 0.5;

/**
 * Bot battle RP: half of an even-match result (win +15, loss -10, draw +5), with no streak bonus.
 * Bot battles do count for the win streak (wins extend it, losses reset it); the bot gets
 * harder with every win in the streak, so it can't be farmed.
 */
export function computeBotDelta(
  playerPoints: number,
  streak: number,
  outcome: "win" | "loss" | "draw",
  opponentPoints: number = playerPoints,
): PlayerDeltaBreakdown {
  const oldRp = Math.max(0, playerPoints);
  const baseDelta = Math.round(baseRankDelta(oldRp, Math.max(0, opponentPoints), outcome) * BOT_RP_FACTOR);
  const newPoints = Math.max(rankFloorFor(oldRp), oldRp + baseDelta); // Never below your rank's lowest RP
  return {
    ...(oldRp + baseDelta < newPoints ? { rankProtected: true } : {}),
    oldPoints: oldRp,
    newPoints,
    delta: newPoints - oldRp,
    baseDelta,
    streakBonus: 0,
    oldStreak: streak,
    newStreak: outcome === "win" ? streak + 1 : outcome === "loss" ? 0 : streak,
    oldTier: rankTierFor(oldRp).id,
    newTier: rankTierFor(newPoints).id,
  };
}
