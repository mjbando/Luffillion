// DRAFT ONLY: not secure or complete; do not expose. See docs/grand-clash-development.md.
import { sql } from "drizzle-orm";
import { FIGHTER_IDS, type GrandClashFighterId, type GameModeId } from "../types";
import {
  GRAND_CLASH_ACHIEVEMENTS,
  GRAND_CLASH_CHALLENGES,
  clashLevelForXp,
  getDivisionForRating,
  masteryLevelForXp,
  type FighterMasteryRecord,
  type GrandClashLeaderboardEntry,
  type GrandClashProfileSummary,
  type GrandClashRecentMatch,
} from "./progression-types";

export const CURRENT_GRAND_CLASH_SEASON = "gc-season-1-dawn-of-clash";

// In-memory fallback store used ONLY if PostgreSQL is unreachable in local/offline sandbox preview
const memoryProfiles = new Map<string, GrandClashProfileSummary>();
let schemaReadyPromise: Promise<boolean> | null = null;

function createDefaultMastery(): Record<GrandClashFighterId, FighterMasteryRecord> {
  const out = {} as Record<GrandClashFighterId, FighterMasteryRecord>;
  for (const id of FIGHTER_IDS) {
    out[id] = {
      fighterId: id,
      xp: 0,
      level: 1,
      matches: 0,
      wins: 0,
      kos: 0,
      damageDealt: 0,
      ultimatesLanded: 0,
    };
  }
  return out;
}

export function createBlankProfile(ownerKey: string, displayName = "Captain"): GrandClashProfileSummary {
  return {
    ownerKey,
    displayName,
    clashLevel: 1,
    clashXp: 0,
    rankedRating: 1000,
    peakRating: 1000,
    seasonId: CURRENT_GRAND_CLASH_SEASON,
    rankedWins: 0,
    rankedLosses: 0,
    totalMatches: 0,
    totalWins: 0,
    totalKos: 0,
    totalDamageDealt: 0,
    equippedTitle: "Grand Clash Challenger",
    unlockedTitles: ["Grand Clash Challenger"],
    unlockedAchievements: [],
    challengeProgress: {},
    mastery: createDefaultMastery(),
    recentMatches: [],
  };
}

async function getDbSafe() {
  if (!process.env.DATABASE_URL) return null;
  try {
    const mod = await import("@/db");
    return mod.db;
  } catch {
    return null;
  }
}

export async function ensureGrandClashSchema(): Promise<boolean> {
  if (schemaReadyPromise) return schemaReadyPromise;
  schemaReadyPromise = (async () => {
    const db = await getDbSafe();
    if (!db) return false;
    try {
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS gc_profiles (
          owner_key VARCHAR(96) PRIMARY KEY,
          display_name VARCHAR(64) NOT NULL DEFAULT 'Captain',
          clash_xp INTEGER NOT NULL DEFAULT 0,
          ranked_rating INTEGER NOT NULL DEFAULT 1000,
          peak_rating INTEGER NOT NULL DEFAULT 1000,
          season_id VARCHAR(48) NOT NULL DEFAULT 'gc-season-1-dawn-of-clash',
          ranked_wins INTEGER NOT NULL DEFAULT 0,
          ranked_losses INTEGER NOT NULL DEFAULT 0,
          total_matches INTEGER NOT NULL DEFAULT 0,
          total_wins INTEGER NOT NULL DEFAULT 0,
          total_kos INTEGER NOT NULL DEFAULT 0,
          total_damage_dealt INTEGER NOT NULL DEFAULT 0,
          equipped_title VARCHAR(64) NOT NULL DEFAULT 'Grand Clash Challenger',
          unlocked_titles JSONB NOT NULL DEFAULT '["Grand Clash Challenger"]'::jsonb,
          unlocked_achievements JSONB NOT NULL DEFAULT '[]'::jsonb,
          challenge_progress JSONB NOT NULL DEFAULT '{}'::jsonb,
          mastery JSONB NOT NULL DEFAULT '{}'::jsonb,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS gc_profiles_rating_idx ON gc_profiles (ranked_rating DESC, ranked_wins DESC)
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS gc_matches (
          match_id VARCHAR(64) NOT NULL,
          owner_key VARCHAR(96) NOT NULL,
          mode VARCHAR(32) NOT NULL,
          stage_id VARCHAR(32) NOT NULL,
          fighter_id VARCHAR(24) NOT NULL,
          placement INTEGER NOT NULL DEFAULT 1,
          won BOOLEAN NOT NULL DEFAULT FALSE,
          kos INTEGER NOT NULL DEFAULT 0,
          falls INTEGER NOT NULL DEFAULT 0,
          damage_dealt INTEGER NOT NULL DEFAULT 0,
          rating_delta INTEGER NOT NULL DEFAULT 0,
          played_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (match_id, owner_key)
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS gc_matches_owner_idx ON gc_matches (owner_key, played_at DESC)
      `);
      return true;
    } catch {
      schemaReadyPromise = null;
      return false;
    }
  })();
  return schemaReadyPromise;
}

export async function loadGrandClashProfile(
  ownerKey: string,
  displayName = "Captain",
): Promise<GrandClashProfileSummary> {
  const ready = await ensureGrandClashSchema();
  const db = ready ? await getDbSafe() : null;

  if (!db) {
    let mem = memoryProfiles.get(ownerKey);
    if (!mem) {
      mem = createBlankProfile(ownerKey, displayName);
      memoryProfiles.set(ownerKey, mem);
    } else if (displayName && displayName !== "Captain") {
      mem.displayName = displayName;
    }
    return structuredClone(mem);
  }

  try {
    const res = await db.execute(sql`
      SELECT * FROM gc_profiles WHERE owner_key = ${ownerKey} LIMIT 1
    `);
    const row = res.rows[0] as Record<string, unknown> | undefined;
    if (!row) {
      const fresh = createBlankProfile(ownerKey, displayName);
      await db.execute(sql`
        INSERT INTO gc_profiles (owner_key, display_name, mastery)
        VALUES (${ownerKey}, ${displayName}, ${JSON.stringify(fresh.mastery)}::jsonb)
        ON CONFLICT (owner_key) DO NOTHING
      `);
      return fresh;
    }

    const recentRes = await db.execute(sql`
      SELECT match_id, mode, stage_id, fighter_id, placement, won, kos, falls, damage_dealt, rating_delta, played_at
      FROM gc_matches
      WHERE owner_key = ${ownerKey}
      ORDER BY played_at DESC
      LIMIT 12
    `);

    const baseMastery = createDefaultMastery();
    const storedMastery = (row.mastery ?? {}) as Partial<Record<GrandClashFighterId, FighterMasteryRecord>>;
    for (const id of FIGHTER_IDS) {
      if (storedMastery[id]) {
        baseMastery[id] = { ...baseMastery[id], ...storedMastery[id] };
      }
    }

    const clashXp = Number(row.clash_xp ?? 0);
    const recentMatches: GrandClashRecentMatch[] = recentRes.rows.map((m: Record<string, unknown>) => ({
      matchId: String(m.match_id),
      mode: String(m.mode) as GameModeId,
      stageId: String(m.stage_id),
      fighterId: String(m.fighter_id) as GrandClashFighterId,
      placement: Number(m.placement ?? 1),
      won: Boolean(m.won),
      kos: Number(m.kos ?? 0),
      falls: Number(m.falls ?? 0),
      damageDealt: Number(m.damage_dealt ?? 0),
      ratingDelta: Number(m.rating_delta ?? 0),
      playedAt: m.played_at instanceof Date ? m.played_at.toISOString() : String(m.played_at ?? new Date().toISOString()),
    }));

    return {
      ownerKey,
      displayName: String(row.display_name ?? displayName),
      clashLevel: clashLevelForXp(clashXp),
      clashXp,
      rankedRating: Number(row.ranked_rating ?? 1000),
      peakRating: Number(row.peak_rating ?? 1000),
      seasonId: String(row.season_id ?? CURRENT_GRAND_CLASH_SEASON),
      rankedWins: Number(row.ranked_wins ?? 0),
      rankedLosses: Number(row.ranked_losses ?? 0),
      totalMatches: Number(row.total_matches ?? 0),
      totalWins: Number(row.total_wins ?? 0),
      totalKos: Number(row.total_kos ?? 0),
      totalDamageDealt: Number(row.total_damage_dealt ?? 0),
      equippedTitle: String(row.equipped_title ?? "Grand Clash Challenger"),
      unlockedTitles: Array.isArray(row.unlocked_titles) ? (row.unlocked_titles as string[]) : ["Grand Clash Challenger"],
      unlockedAchievements: Array.isArray(row.unlocked_achievements) ? (row.unlocked_achievements as string[]) : [],
      challengeProgress: (row.challenge_progress as Record<string, number>) ?? {},
      mastery: baseMastery,
      recentMatches,
    };
  } catch {
    return createBlankProfile(ownerKey, displayName);
  }
}

export interface MatchParticipantSummaryInput {
  ownerKey: string;
  displayName: string;
  matchId: string;
  mode: GameModeId;
  stageId: string;
  fighterId: GrandClashFighterId;
  placement: number;
  won: boolean;
  kos: number;
  falls: number;
  damageDealt: number;
  perfectBlocks: number;
  ultimatesLanded: number;
  opponentRating?: number;
}

export async function recordGrandClashMatchResult(
  input: MatchParticipantSummaryInput,
): Promise<{ profile: GrandClashProfileSummary; ratingDelta: number; xpEarned: number; promotedDivision: boolean }> {
  const profile = await loadGrandClashProfile(input.ownerKey, input.displayName);

  // Idempotency guard against duplicate match submissions
  if (profile.recentMatches.some((m) => m.matchId === input.matchId)) {
    return { profile, ratingDelta: 0, xpEarned: 0, promotedDivision: false };
  }

  const prevDiv = getDivisionForRating(profile.rankedRating).id;
  let ratingDelta = 0;

  if (input.mode === "ranked-clash") {
    const oppRating = input.opponentRating ?? profile.rankedRating;
    const expected = 1 / (1 + Math.pow(10, (oppRating - profile.rankedRating) / 400));
    const score = input.won ? 1 : 0;
    const kFactor = profile.rankedWins + profile.rankedLosses < 15 ? 36 : 26;
    ratingDelta = Math.round(kFactor * (score - expected));
    if (input.won && ratingDelta < 8) ratingDelta = 8;
    if (!input.won && ratingDelta > -6) ratingDelta = -6;

    profile.rankedRating = Math.max(100, profile.rankedRating + ratingDelta);
    profile.peakRating = Math.max(profile.peakRating, profile.rankedRating);
    if (input.won) profile.rankedWins++;
    else profile.rankedLosses++;
  }

  const newDiv = getDivisionForRating(profile.rankedRating).id;
  const promotedDivision =
    input.mode === "ranked-clash" &&
    ratingDelta > 0 &&
    newDiv !== prevDiv;

  // XP & Fighter Mastery progression (purely cosmetic / prestige — zero pay-to-win!)
  let xpEarned = (input.won ? 95 : 52) + input.kos * 18 + Math.min(45, Math.floor(input.damageDealt / 12));
  if (input.mode === "training") xpEarned = Math.min(25, xpEarned);

  profile.totalMatches++;
  if (input.won) profile.totalWins++;
  profile.totalKos += input.kos;
  profile.totalDamageDealt += Math.round(input.damageDealt);

  const fm = profile.mastery[input.fighterId];
  fm.matches++;
  if (input.won) fm.wins++;
  fm.kos += input.kos;
  fm.damageDealt += Math.round(input.damageDealt);
  fm.ultimatesLanded += input.ultimatesLanded;
  fm.xp += xpEarned;
  fm.level = masteryLevelForXp(fm.xp);

  // Challenges progress
  for (const ch of GRAND_CLASH_CHALLENGES) {
    const prev = profile.challengeProgress[ch.id] ?? 0;
    if (prev >= ch.target) continue;
    let inc = 0;
    if (ch.id === "daily_matches_3") inc = 1;
    else if (ch.id === "daily_kos_5") inc = input.kos;
    else if (ch.id === "daily_ultimate_1") inc = input.ultimatesLanded;
    else if (ch.id === "weekly_wins_10" && input.won) inc = 1;
    else if (ch.id === "weekly_damage_1500") inc = Math.round(input.damageDealt);

    if (inc > 0) {
      const nextVal = Math.min(ch.target, prev + inc);
      profile.challengeProgress[ch.id] = nextVal;
      if (nextVal >= ch.target) {
        xpEarned += ch.rewardXp;
        if (ch.rewardTitle && !profile.unlockedTitles.includes(ch.rewardTitle)) {
          profile.unlockedTitles.push(ch.rewardTitle);
        }
      }
    }
  }

  profile.clashXp += xpEarned;
  profile.clashLevel = clashLevelForXp(profile.clashXp);

  // Achievements unlock check
  const tryUnlock = (id: string, titleReward?: string) => {
    if (!profile.unlockedAchievements.includes(id)) {
      profile.unlockedAchievements.push(id);
      if (titleReward && !profile.unlockedTitles.includes(titleReward)) {
        profile.unlockedTitles.push(titleReward);
      }
    }
  };
  if (input.won) tryUnlock("first_victory", "East Blue Challenger");
  if (input.perfectBlocks > 0) tryUnlock("parry_master");
  if (input.ultimatesLanded > 0) tryUnlock("ultimate_finisher");
  if (Object.values(profile.mastery).filter((m) => m.level >= 2).length >= 3) {
    tryUnlock("crew_versatility", "Straw Hat Tactician");
  }
  if (profile.rankedRating >= 1200) tryUnlock("ranked_climber");
  void GRAND_CLASH_ACHIEVEMENTS;

  const matchRecord: GrandClashRecentMatch = {
    matchId: input.matchId,
    mode: input.mode,
    stageId: input.stageId,
    fighterId: input.fighterId,
    placement: input.placement,
    won: input.won,
    kos: input.kos,
    falls: input.falls,
    damageDealt: Math.round(input.damageDealt),
    ratingDelta,
    playedAt: new Date().toISOString(),
  };
  profile.recentMatches = [matchRecord, ...profile.recentMatches].slice(0, 12);

  // Persist to PostgreSQL (or fallback memory store)
  const ready = await ensureGrandClashSchema();
  const db = ready ? await getDbSafe() : null;
  if (!db) {
    memoryProfiles.set(input.ownerKey, structuredClone(profile));
  } else {
    try {
      await db.execute(sql`
        INSERT INTO gc_profiles (
          owner_key, display_name, clash_xp, ranked_rating, peak_rating, season_id,
          ranked_wins, ranked_losses, total_matches, total_wins, total_kos, total_damage_dealt,
          equipped_title, unlocked_titles, unlocked_achievements, challenge_progress, mastery, updated_at
        ) VALUES (
          ${profile.ownerKey}, ${profile.displayName}, ${profile.clashXp}, ${profile.rankedRating}, ${profile.peakRating}, ${profile.seasonId},
          ${profile.rankedWins}, ${profile.rankedLosses}, ${profile.totalMatches}, ${profile.totalWins}, ${profile.totalKos}, ${profile.totalDamageDealt},
          ${profile.equippedTitle}, ${JSON.stringify(profile.unlockedTitles)}::jsonb, ${JSON.stringify(profile.unlockedAchievements)}::jsonb,
          ${JSON.stringify(profile.challengeProgress)}::jsonb, ${JSON.stringify(profile.mastery)}::jsonb, NOW()
        )
        ON CONFLICT (owner_key) DO UPDATE SET
          display_name = EXCLUDED.display_name,
          clash_xp = EXCLUDED.clash_xp,
          ranked_rating = EXCLUDED.ranked_rating,
          peak_rating = EXCLUDED.peak_rating,
          ranked_wins = EXCLUDED.ranked_wins,
          ranked_losses = EXCLUDED.ranked_losses,
          total_matches = EXCLUDED.total_matches,
          total_wins = EXCLUDED.total_wins,
          total_kos = EXCLUDED.total_kos,
          total_damage_dealt = EXCLUDED.total_damage_dealt,
          equipped_title = EXCLUDED.equipped_title,
          unlocked_titles = EXCLUDED.unlocked_titles,
          unlocked_achievements = EXCLUDED.unlocked_achievements,
          challenge_progress = EXCLUDED.challenge_progress,
          mastery = EXCLUDED.mastery,
          updated_at = NOW()
      `);
      await db.execute(sql`
        INSERT INTO gc_matches (
          match_id, owner_key, mode, stage_id, fighter_id, placement, won, kos, falls, damage_dealt, rating_delta
        ) VALUES (
          ${matchRecord.matchId}, ${profile.ownerKey}, ${matchRecord.mode}, ${matchRecord.stageId},
          ${matchRecord.fighterId}, ${matchRecord.placement}, ${matchRecord.won},
          ${matchRecord.kos}, ${matchRecord.falls}, ${matchRecord.damageDealt}, ${matchRecord.ratingDelta}
        )
        ON CONFLICT (match_id, owner_key) DO NOTHING
      `);
    } catch {
      memoryProfiles.set(input.ownerKey, structuredClone(profile));
    }
  }

  return { profile, ratingDelta, xpEarned, promotedDivision };
}

export async function getGrandClashLeaderboard(limit = 25): Promise<GrandClashLeaderboardEntry[]> {
  const ready = await ensureGrandClashSchema();
  const db = ready ? await getDbSafe() : null;

  const pickMainFighter = (mastery: Record<string, FighterMasteryRecord> | undefined): GrandClashFighterId => {
    let best: GrandClashFighterId = "luffy";
    let bestXp = -1;
    if (mastery) {
      for (const id of FIGHTER_IDS) {
        const xp = mastery[id]?.xp ?? 0;
        if (xp > bestXp) {
          bestXp = xp;
          best = id;
        }
      }
    }
    return best;
  };

  if (!db) {
    const list = [...memoryProfiles.values()].sort((a, b) => b.rankedRating - a.rankedRating).slice(0, limit);
    return list.map((p, idx) => ({
      rank: idx + 1,
      displayName: p.displayName,
      rating: p.rankedRating,
      division: getDivisionForRating(p.rankedRating).id,
      wins: p.rankedWins,
      losses: p.rankedLosses,
      mainFighter: pickMainFighter(p.mastery),
      title: p.equippedTitle,
    }));
  }

  try {
    const res = await db.execute(sql`
      SELECT display_name, ranked_rating, ranked_wins, ranked_losses, equipped_title, mastery
      FROM gc_profiles
      WHERE ranked_wins + ranked_losses > 0 OR total_matches > 0
      ORDER BY ranked_rating DESC, ranked_wins DESC
      LIMIT ${limit}
    `);
    return res.rows.map((r: Record<string, unknown>, idx: number) => {
      const rating = Number(r.ranked_rating ?? 1000);
      return {
        rank: idx + 1,
        displayName: String(r.display_name ?? "Captain"),
        rating,
        division: getDivisionForRating(rating).id,
        wins: Number(r.ranked_wins ?? 0),
        losses: Number(r.ranked_losses ?? 0),
        mainFighter: pickMainFighter(r.mastery as Record<string, FighterMasteryRecord> | undefined),
        title: String(r.equipped_title ?? "Grand Clash Challenger"),
      };
    });
  } catch {
    return [];
  }
}

export async function equipGrandClashTitle(ownerKey: string, title: string): Promise<GrandClashProfileSummary> {
  const profile = await loadGrandClashProfile(ownerKey);
  if (!profile.unlockedTitles.includes(title)) return profile;
  profile.equippedTitle = title;

  const ready = await ensureGrandClashSchema();
  const db = ready ? await getDbSafe() : null;
  if (!db) {
    memoryProfiles.set(ownerKey, structuredClone(profile));
  } else {
    await db.execute(sql`
      UPDATE gc_profiles SET equipped_title = ${title}, updated_at = NOW() WHERE owner_key = ${ownerKey}
    `);
  }
  return profile;
}
