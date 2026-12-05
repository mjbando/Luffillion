import { sql } from "drizzle-orm";
import { db } from "@/db";
import { DEFAULT_CHARACTER, isCharacterId, type CharacterId } from "@/data/playable-characters";
import { DAILY_QUESTION_COUNT, type Tier } from "@/data/tiers";
import { ADVENTURE_POINTS, ADVENTURE_SECONDS, adventureLevel } from "@/data/adventure/levels";
import { adventureFact } from "@/data/adventure/questions";
import { getRankedQuestion } from "./ranked-questions";
import { rankTierFor } from "./ranked";
import { getAccuratePresenceCounts, PRESENCE_WINDOW_MS } from "./presence-server";
import type { Progress, VoyageLeg } from "./voyage";
import type { AdventureState } from "./adventure-types";
import type { RankedMatchState, RankedRoundState } from "./ranked-types";
import type {
  AnalyticsAdventureLeg,
  AnalyticsGameFilter,
  AnalyticsMatchPlayer,
  AnalyticsOnlineCaptain,
  AnalyticsQueuedCaptain,
  AnalyticsRoundDetail,
  AnalyticsTimeWindow,
  AnalyticsVoyageLeg,
  DailyVolumeBucket,
  HourlyBucket,
  MatchAnalyticsResponse,
  OngoingAdventureGame,
  OngoingDailyGame,
  OngoingRankedGame,
  PastGameEntry,
  UtcHourOfDayBucket,
} from "./analytics-types";

const PAGE_SIZE = 35;
/** A battle is only considered truly LIVE if updated within 60s or within 45s of the round timer. */
const LIVE_UPDATE_MS = 60_000;
const LIVE_ROUND_GRACE_MS = 45_000;
const DAILY_QUESTION_MS = 25_000;
const QUEUE_ACTIVE_MS = 90_000;

function safeChar(raw: unknown): CharacterId {
  return typeof raw === "string" && isCharacterId(raw) ? raw : DEFAULT_CHARACTER;
}

function safePromptForRanked(questionId: string | undefined): string {
  if (!questionId) return "Question";
  return getRankedQuestion(questionId)?.prompt ?? questionId;
}

function safePromptForAdventure(questionId: string | undefined): string {
  if (!questionId) return "Adventure question";
  try {
    return adventureFact(questionId).prompt;
  } catch {
    return questionId;
  }
}

function extractRounds(state: RankedMatchState, maxRoundInclusive: number): AnalyticsRoundDetail[] {
  const out: AnalyticsRoundDetail[] = [];
  const rounds = state.rounds ?? {};
  const indices = Object.keys(rounds)
    .map((k) => Number(k))
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= maxRoundInclusive)
    .sort((a, b) => a - b);

  for (const idx of indices) {
    const r: RankedRoundState | undefined = rounds[idx];
    if (!r) continue;
    const p1Sec =
      r.p1 && typeof r.p1.answeredAt === "number" && typeof r.startedAt === "number"
        ? Math.max(0, Math.round(((r.p1.answeredAt - r.startedAt) / 1000) * 10) / 10)
        : null;
    const p2Sec =
      r.p2 && typeof r.p2.answeredAt === "number" && typeof r.startedAt === "number"
        ? Math.max(0, Math.round(((r.p2.answeredAt - r.startedAt) / 1000) * 10) / 10)
        : null;
    out.push({
      roundNumber: idx + 1,
      prompt: safePromptForRanked(r.questionId),
      showdown: Boolean(r.showdown),
      decidedBy: r.decidedBy ?? null,
      loser: r.loser ?? null,
      p1Answer: r.p1?.answer ?? null,
      p1Tier: (r.p1?.tier as Tier | undefined) ?? null,
      p1TimeSec: p1Sec,
      p1Attempts: r.p1Attempts ?? 0,
      p2Answer: r.p2?.answer ?? null,
      p2Tier: (r.p2?.tier as Tier | undefined) ?? null,
      p2TimeSec: p2Sec,
      p2Attempts: r.p2Attempts ?? 0,
    });
  }
  return out;
}

function buildPlayerSnapshot(
  card: RankedMatchState["p1"] | undefined,
  fallbackId: string,
  fallbackUsername: string | null,
  fallbackChar: string | null,
  deltaRp: number | null,
  isBot: boolean,
): AnalyticsMatchPlayer {
  const rp = card?.rankPoints ?? 0;
  const tier = rankTierFor(rp);
  const rawName = card?.username || fallbackUsername || (isBot ? "Marine Bot" : "Captain");
  return {
    accountId: card?.accountId || fallbackId,
    username: rawName,
    characterId: safeChar(card?.characterId ?? fallbackChar),
    rankPoints: rp,
    rankName: card?.rankName || tier.name,
    lives: typeof card?.lives === "number" ? card.lives : 0,
    winStreak: card?.winStreak ?? 0,
    deltaRp,
    isBot,
  };
}

let cachedSummary: {
  expiresAt: number;
  summary: MatchAnalyticsResponse["summary"];
  timeline: MatchAnalyticsResponse["timeline"];
} | null = null;

let summaryInFlight: Promise<Pick<MatchAnalyticsResponse, "summary" | "timeline">> | null = null;

export async function loadSummaryAndTimeline(forceFresh: boolean): Promise<Pick<MatchAnalyticsResponse, "summary" | "timeline">> {
  if (!forceFresh && cachedSummary && Date.now() < cachedSummary.expiresAt) {
    return { summary: cachedSummary.summary, timeline: cachedSummary.timeline };
  }
  if (summaryInFlight) return summaryInFlight;
  const work = computeSummaryAndTimeline();
  summaryInFlight = work;
  try { return await work; }
  finally { if (summaryInFlight === work) summaryInFlight = null; }
}

async function computeSummaryAndTimeline(): Promise<{
  summary: MatchAnalyticsResponse["summary"];
  timeline: MatchAnalyticsResponse["timeline"];
}> {
  const now = Date.now();
  const cutoff24h = new Date(now - 86_400_000);

  const [countsRes, hours24Res, hoursOfDayRes, days14Res] = await Promise.all([
    db.execute<{
      captains_total: number;
      ranked_total: number;
      ranked_finished_total: number;
      ranked_24h: number;
      ranked_pvp_finished: number;
      ranked_friendly_finished: number;
      ranked_bot_finished: number;
      ranked_unique_players: number;
      ranked_avg_dur_sec: number;
      daily_runs_total: number;
      daily_runs_24h: number;
      daily_runs_signed_in: number;
      daily_runs_guest: number;
      archive_runs_total: number;
      archive_runs_24h: number;
      adv_attempts_total: number;
      adv_finished_total: number;
      adv_24h: number;
      adv_passed_total: number;
    }>(sql`
      WITH rk AS (
        SELECT count(*)::int AS ranked_total,
          count(*) FILTER (WHERE status <> 'active')::int AS ranked_finished_total,
          count(*) FILTER (WHERE status <> 'active' AND updated_at >= ${cutoff24h})::int AS ranked_24h,
          count(*) FILTER (WHERE status <> 'active' AND coalesce(state->>'mode', 'ranked') = 'ranked')::int AS ranked_pvp_finished,
          count(*) FILTER (WHERE status <> 'active' AND state->>'mode' = 'friendly')::int AS ranked_friendly_finished,
          count(*) FILTER (WHERE status <> 'active' AND state->>'mode' = 'bot')::int AS ranked_bot_finished,
          coalesce(round(avg(LEAST(1800, GREATEST(0, EXTRACT(EPOCH FROM (updated_at - created_at)))))
            FILTER (WHERE status <> 'active' AND updated_at >= created_at))::int, 0) AS ranked_avg_dur_sec
        FROM ranked_matches
      ), dy AS (
        SELECT count(*)::int AS daily_runs_total,
          count(*) FILTER (WHERE (created_at AT TIME ZONE 'UTC') >= ${cutoff24h})::int AS daily_runs_24h,
          count(*) FILTER (WHERE account_id IS NOT NULL)::int AS daily_runs_signed_in,
          count(*) FILTER (WHERE account_id IS NULL)::int AS daily_runs_guest
        FROM runs
      ), ar AS (
        SELECT count(*)::int AS archive_runs_total,
          count(*) FILTER (WHERE created_at >= ${cutoff24h})::int AS archive_runs_24h FROM archive_runs
      ), ad AS (
        SELECT count(*)::int AS adv_attempts_total,
          count(*) FILTER (WHERE status <> 'active')::int AS adv_finished_total,
          count(*) FILTER (WHERE status <> 'active' AND updated_at >= ${cutoff24h})::int AS adv_24h,
          count(*) FILTER (WHERE status = 'passed')::int AS adv_passed_total FROM adventure_attempts
      )
      SELECT
        (SELECT count(*)::int FROM captain_accounts WHERE username_key NOT LIKE '~%') AS captains_total,
        rk.*,
        (SELECT count(DISTINCT p.id)::int
         FROM (
           SELECT player1_id AS id FROM ranked_matches WHERE status <> 'active'
           UNION
           SELECT player2_id AS id FROM ranked_matches WHERE status <> 'active'
         ) p
         JOIN captain_accounts ca ON ca.id = p.id
         WHERE ca.username_key NOT LIKE '~%') AS ranked_unique_players,
        dy.*, ar.*, ad.*
      FROM rk CROSS JOIN dy CROSS JOIN ar CROSS JOIN ad
    `),
    db.execute<{
      bucket_iso: string;
      ranked_n: number;
      daily_n: number;
      adv_n: number;
    }>(sql`
      WITH series AS (
        SELECT generate_series(
          date_trunc('hour', now()) - interval '23 hours',
          date_trunc('hour', now()),
          interval '1 hour'
        ) AS hr
      ),
      rk AS (
        SELECT date_trunc('hour', updated_at) AS hr, count(*)::int AS n
        FROM ranked_matches
        WHERE status <> 'active'
          AND updated_at >= date_trunc('hour', now()) - interval '23 hours'
        GROUP BY 1
      ),
      dy AS (
        SELECT hr, count(*)::int AS n
        FROM (
          SELECT date_trunc('hour', (created_at AT TIME ZONE 'UTC')) AS hr
          FROM runs
          WHERE (created_at AT TIME ZONE 'UTC') >= date_trunc('hour', now()) - interval '23 hours'
          UNION ALL
          SELECT date_trunc('hour', created_at) AS hr
          FROM archive_runs
          WHERE created_at >= date_trunc('hour', now()) - interval '23 hours'
        ) u
        GROUP BY 1
      ),
      ad AS (
        SELECT date_trunc('hour', updated_at) AS hr, count(*)::int AS n
        FROM adventure_attempts
        WHERE status <> 'active'
          AND updated_at >= date_trunc('hour', now()) - interval '23 hours'
        GROUP BY 1
      )
      SELECT
        to_char(s.hr AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS bucket_iso,
        coalesce(rk.n, 0)::int AS ranked_n,
        coalesce(dy.n, 0)::int AS daily_n,
        coalesce(ad.n, 0)::int AS adv_n
      FROM series s
      LEFT JOIN rk ON rk.hr = s.hr
      LEFT JOIN dy ON dy.hr = s.hr
      LEFT JOIN ad ON ad.hr = s.hr
      ORDER BY s.hr ASC
    `),
    db.execute<{
      utc_hour: number;
      ranked_n: number;
      daily_n: number;
      adv_n: number;
    }>(sql`
      WITH hrs AS (SELECT generate_series(0, 23) AS h),
      rk AS (
        SELECT EXTRACT(HOUR FROM (updated_at AT TIME ZONE 'UTC'))::int AS h, count(*)::int AS n
        FROM ranked_matches
        WHERE status <> 'active'
        GROUP BY 1
      ),
      dy AS (
        SELECT h, count(*)::int AS n
        FROM (
          SELECT EXTRACT(HOUR FROM ((created_at AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'))::int AS h FROM runs
          UNION ALL
          SELECT EXTRACT(HOUR FROM (created_at AT TIME ZONE 'UTC'))::int AS h FROM archive_runs
        ) u GROUP BY 1
      ),
      ad AS (
        SELECT EXTRACT(HOUR FROM (updated_at AT TIME ZONE 'UTC'))::int AS h, count(*)::int AS n
        FROM adventure_attempts
        WHERE status <> 'active'
        GROUP BY 1
      )
      SELECT
        hrs.h AS utc_hour,
        coalesce(rk.n, 0)::int AS ranked_n,
        coalesce(dy.n, 0)::int AS daily_n,
        coalesce(ad.n, 0)::int AS adv_n
      FROM hrs
      LEFT JOIN rk ON rk.h = hrs.h
      LEFT JOIN dy ON dy.h = hrs.h
      LEFT JOIN ad ON ad.h = hrs.h
      ORDER BY hrs.h ASC
    `),
    db.execute<{
      day_str: string;
      ranked_n: number;
      daily_n: number;
      adv_n: number;
    }>(sql`
      WITH days AS (
        SELECT generate_series(
          (now() AT TIME ZONE 'America/New_York')::date - 13,
          (now() AT TIME ZONE 'America/New_York')::date,
          interval '1 day'
        )::date AS d
      ),
      rk AS (
        SELECT (updated_at AT TIME ZONE 'America/New_York')::date AS d, count(*)::int AS n
        FROM ranked_matches
        WHERE status <> 'active'
          AND updated_at >= now() - interval '15 days'
        GROUP BY 1
      ),
      dy AS (
        SELECT d, count(*)::int AS n
        FROM (
          SELECT ((created_at AT TIME ZONE 'UTC') AT TIME ZONE 'America/New_York')::date AS d
          FROM runs WHERE (created_at AT TIME ZONE 'UTC') >= now() - interval '15 days'
          UNION ALL
          SELECT (created_at AT TIME ZONE 'America/New_York')::date AS d
          FROM archive_runs WHERE created_at >= now() - interval '15 days'
        ) u GROUP BY 1
      ),
      ad AS (
        SELECT (updated_at AT TIME ZONE 'America/New_York')::date AS d, count(*)::int AS n
        FROM adventure_attempts
        WHERE status <> 'active'
          AND updated_at >= now() - interval '15 days'
        GROUP BY 1
      )
      SELECT
        to_char(days.d, 'YYYY-MM-DD') AS day_str,
        coalesce(rk.n, 0)::int AS ranked_n,
        coalesce(dy.n, 0)::int AS daily_n,
        coalesce(ad.n, 0)::int AS adv_n
      FROM days
      LEFT JOIN rk ON rk.d = days.d
      LEFT JOIN dy ON dy.d = days.d
      LEFT JOIN ad ON ad.d = days.d
      ORDER BY days.d ASC
    `),
  ]);

  const c = countsRes.rows[0];
  const rankedFinishedTotal = c?.ranked_finished_total ?? 0;
  const dailyRunsTotal = c?.daily_runs_total ?? 0;
  const archiveRunsTotal = c?.archive_runs_total ?? 0;
  const adventureFinishedTotal = c?.adv_finished_total ?? 0;

  const rankedLast24h = c?.ranked_24h ?? 0;
  const dailyRunsLast24h = c?.daily_runs_24h ?? 0;
  const archiveRunsLast24h = c?.archive_runs_24h ?? 0;
  const adventureLast24h = c?.adv_24h ?? 0;

  const summary: MatchAnalyticsResponse["summary"] = {
    captainsTotal: c?.captains_total ?? 0,
    completedGamesTotal: rankedFinishedTotal + dailyRunsTotal + archiveRunsTotal + adventureFinishedTotal,
    gamesLast24h: rankedLast24h + dailyRunsLast24h + archiveRunsLast24h + adventureLast24h,
    rankedTotal: c?.ranked_total ?? 0,
    rankedFinishedTotal,
    rankedLast24h,
    rankedPvpFinished: c?.ranked_pvp_finished ?? 0,
    rankedFriendlyFinished: c?.ranked_friendly_finished ?? 0,
    rankedBotFinished: c?.ranked_bot_finished ?? 0,
    rankedUniquePlayers: c?.ranked_unique_players ?? 0,
    rankedAvgDurationSec: c?.ranked_avg_dur_sec ?? 0,
    dailyRunsTotal,
    dailyRunsLast24h,
    dailyRunsSignedIn: c?.daily_runs_signed_in ?? 0,
    dailyRunsGuest: c?.daily_runs_guest ?? 0,
    archiveRunsTotal,
    archiveRunsLast24h,
    adventureAttemptsTotal: c?.adv_attempts_total ?? 0,
    adventureFinishedTotal,
    adventureLast24h,
    adventurePassedTotal: c?.adv_passed_total ?? 0,
  };

  const last24Hours: HourlyBucket[] = hours24Res.rows.map((r) => ({
    hourStartIso: r.bucket_iso,
    ranked: r.ranked_n,
    daily: r.daily_n,
    adventure: r.adv_n,
    total: r.ranked_n + r.daily_n + r.adv_n,
  }));

  const utcHoursOfDay: UtcHourOfDayBucket[] = hoursOfDayRes.rows.map((r) => ({
    utcHour: r.utc_hour,
    ranked: r.ranked_n,
    daily: r.daily_n,
    adventure: r.adv_n,
    total: r.ranked_n + r.daily_n + r.adv_n,
  }));

  const last14Days: DailyVolumeBucket[] = days14Res.rows.map((r) => ({
    day: r.day_str,
    ranked: r.ranked_n,
    daily: r.daily_n,
    adventure: r.adv_n,
    total: r.ranked_n + r.daily_n + r.adv_n,
  }));

  const timeline = { last24Hours, utcHoursOfDay, last14Days };
  cachedSummary = { expiresAt: Date.now() + 60_000, summary, timeline };
  return { summary, timeline };
}

type AnalyticsOptions = {
  mode: AnalyticsGameFilter;
  player: string;
  window: AnalyticsTimeWindow;
  offset: number;
  forceFresh?: boolean;
};

export async function buildLiveAnalytics(opts: Pick<AnalyticsOptions, "player">): Promise<Pick<MatchAnalyticsResponse, "serverNow" | "livePulse" | "ongoing">> {
  const now = Date.now();
  const presenceCutoff = new Date(now - PRESENCE_WINDOW_MS);
  const queueCutoff = new Date(now - QUEUE_ACTIVE_MS);
  const solvesCutoff = new Date(now - 5 * 60_000);
  const playerSearch = opts.player.trim();

  const [
    accuratePresence,
    solves5mRes,
    onlineCaptainsRes,
    queuedRes,
    activeRankedRes,
    activeDailyRes,
    activeAdvRes,
  ] = await Promise.all([
    getAccuratePresenceCounts(db, true),
    db.execute<{ n: number }>(sql`
      SELECT count(*)::int AS n
      FROM solves
      WHERE (created_at AT TIME ZONE 'UTC') >= ${solvesCutoff}
    `),
    db.execute<{
      account_id: string;
      username: string;
      equipped_character: string;
      points: number | null;
      queued_at: Date | null;
      last_seen: Date;
      in_match: boolean;
    }>(sql`
      WITH seen AS (
        SELECT
          substring(sp.visitor_key FROM 3)::uuid AS account_id,
          sp.last_seen_at
        FROM site_presence sp
        WHERE sp.visitor_key LIKE 'a:%'
          AND sp.visitor_key ~ '^a:[0-9a-fA-F-]{36}$'
          AND sp.last_seen_at > ${presenceCutoff}
        UNION
        SELECT
          rp.account_id,
          rp.last_seen_at
        FROM ranked_profiles rp
        WHERE rp.last_seen_at > ${presenceCutoff}
      ),
      dedup AS (
        SELECT account_id, max(last_seen_at) AS last_seen
        FROM seen
        GROUP BY account_id
      )
      SELECT
        ca.id AS account_id,
        ca.username,
        ca.equipped_character,
        rp.points,
        rp.queued_at,
        d.last_seen,
        EXISTS (
          SELECT 1 FROM ranked_matches rm
          WHERE rm.status = 'active'
            AND (rm.player1_id = ca.id OR rm.player2_id = ca.id)
            AND rm.updated_at > now() - interval '60 seconds'
        ) AS in_match
      FROM dedup d
      JOIN captain_accounts ca ON ca.id = d.account_id
      LEFT JOIN ranked_profiles rp ON rp.account_id = ca.id
      WHERE ca.username_key NOT LIKE '~%'
      ORDER BY in_match DESC, (rp.queued_at IS NOT NULL AND rp.queued_at > ${queueCutoff}) DESC, d.last_seen DESC
      LIMIT 120
    `),
    db.execute<{
      account_id: string;
      username: string;
      equipped_character: string;
      points: number;
      win_streak: number;
      queued_at: Date;
    }>(sql`
      SELECT
        ca.id AS account_id,
        ca.username,
        ca.equipped_character,
        rp.points,
        rp.win_streak,
        rp.queued_at
      FROM ranked_profiles rp
      JOIN captain_accounts ca ON ca.id = rp.account_id
      WHERE rp.queued_at IS NOT NULL
        AND rp.queued_at > ${queueCutoff}
        AND rp.last_seen_at > ${queueCutoff}
        AND ca.username_key NOT LIKE '~%'
      ORDER BY rp.queued_at ASC
      LIMIT 60
    `),
    db.execute<{
      id: string;
      player1_id: string;
      player2_id: string;
      state: RankedMatchState;
      created_at: Date;
      updated_at: Date;
      p1_username: string | null;
      p1_char: string | null;
      p1_key: string | null;
      p2_username: string | null;
      p2_char: string | null;
      p2_key: string | null;
    }>(sql`
      SELECT
        rm.id,
        rm.player1_id,
        rm.player2_id,
        rm.state,
        rm.created_at,
        rm.updated_at,
        ca1.username AS p1_username,
        ca1.equipped_character AS p1_char,
        ca1.username_key AS p1_key,
        ca2.username AS p2_username,
        ca2.equipped_character AS p2_char,
        ca2.username_key AS p2_key
      FROM ranked_matches rm
      LEFT JOIN captain_accounts ca1 ON ca1.id = rm.player1_id
      LEFT JOIN captain_accounts ca2 ON ca2.id = rm.player2_id
      WHERE rm.status = 'active'
      ORDER BY rm.updated_at DESC
      LIMIT 80
    `),
    db.execute<{
      account_id: string;
      username: string;
      equipped_character: string;
      day_key: string;
      progress: Progress;
    }>(sql`
      SELECT
        vc.account_id,
        ca.username,
        ca.equipped_character,
        vc.day_key,
        vc.progress
      FROM voyage_checkpoints vc
      JOIN captain_accounts ca ON ca.id = vc.account_id
      WHERE NOT EXISTS (
        SELECT 1 FROM runs r
        WHERE r.account_id = vc.account_id AND r.day_key = vc.day_key
      )
      AND vc.day_key >= to_char((now() AT TIME ZONE 'America/New_York')::date - 1, 'YYYY-MM-DD')
      LIMIT 80
    `),
    db.execute<{
      id: string;
      account_id: string;
      username: string;
      equipped_character: string;
      level: number;
      state: AdventureState;
      created_at: Date;
      updated_at: Date;
    }>(sql`
      SELECT
        aa.id,
        aa.account_id,
        ca.username,
        ca.equipped_character,
        aa.level,
        aa.state,
        aa.created_at,
        aa.updated_at
      FROM adventure_attempts aa
      JOIN captain_accounts ca ON ca.id = aa.account_id
      WHERE aa.status = 'active'
        AND aa.updated_at > now() - interval '15 minutes'
      ORDER BY aa.updated_at DESC
      LIMIT 50
    `),
  ]);

  const ongoingRankedAll: OngoingRankedGame[] = activeRankedRes.rows.map((row) => {
    const st = row.state;
    const mode = (st.mode ?? "ranked") as "ranked" | "friendly" | "bot";
    const updatedMs = new Date(row.updated_at).getTime();
    const isTrulyLive =
      now - updatedMs <= LIVE_UPDATE_MS || now <= (st.roundEndAt ?? 0) + LIVE_ROUND_GRACE_MS;
    const currentRoundObj = st.rounds?.[st.roundIndex];
    const isBot = mode === "bot" || Boolean(row.p2_key?.startsWith("~"));
    const p1 = buildPlayerSnapshot(st.p1, row.player1_id, row.p1_username, row.p1_char, null, false);
    const p2 = buildPlayerSnapshot(st.p2, row.player2_id, row.p2_username, row.p2_char, null, isBot);
    const startedMs = new Date(row.created_at).getTime();
    return {
      id: row.id,
      mode,
      liveState: isTrulyLive ? "live" : "stale",
      startedAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
      durationSec: Math.max(0, Math.floor((now - startedMs) / 1000)),
      roundNumber: (st.roundIndex ?? 0) + 1,
      roundsCompleted: Object.values(st.rounds ?? {}).filter((r) => r.resolvedAt != null).length,
      showdown: Boolean(currentRoundObj?.showdown),
      currentPrompt: currentRoundObj ? safePromptForRanked(currentRoundObj.questionId) : null,
      roundEndsAtMs: st.roundEndAt ?? null,
      p1Locked: Boolean(currentRoundObj?.p1),
      p2Locked: Boolean(currentRoundObj?.p2),
      p1,
      p2,
      rounds: extractRounds(st, st.roundIndex ?? 0),
    };
  });

  const ongoingRankedFiltered = playerSearch
    ? ongoingRankedAll.filter((m) => {
        const q = playerSearch.toLowerCase();
        return m.p1.username.toLowerCase().includes(q) || m.p2.username.toLowerCase().includes(q);
      })
    : ongoingRankedAll;

  ongoingRankedFiltered.sort((a, b) => {
    if (a.liveState !== b.liveState) return a.liveState === "live" ? -1 : 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  const ongoingDailyAll: OngoingDailyGame[] = [];
  for (const row of activeDailyRes.rows) {
    const qMap = row.progress?.q ?? {};
    let earliestMs: number | null = null;
    let latestMs: number | null = null;
    let solvedCount = 0;
    let expiredCount = 0;
    let runningScore = 0;
    let currentQuestion = 1;
    let timerActive = false;

    for (let i = 0; i < DAILY_QUESTION_COUNT; i++) {
      const qs = qMap[i];
      if (!qs) {
        currentQuestion = Math.min(DAILY_QUESTION_COUNT, i + 1);
        break;
      }
      if (typeof qs.started === "number") {
        earliestMs = earliestMs == null ? qs.started : Math.min(earliestMs, qs.started);
        latestMs = latestMs == null ? qs.started : Math.max(latestMs, qs.started);
      }
      if (qs.status === "solved") {
        solvedCount++;
        runningScore += qs.points ?? 0;
        currentQuestion = Math.min(DAILY_QUESTION_COUNT, i + 2);
      } else if (qs.status === "expired") {
        expiredCount++;
        currentQuestion = Math.min(DAILY_QUESTION_COUNT, i + 2);
      } else {
        currentQuestion = i + 1;
        if (typeof qs.started === "number" && now - qs.started <= DAILY_QUESTION_MS + 2000) {
          timerActive = true;
        }
        break;
      }
    }

    const doneCount = solvedCount + expiredCount;
    if (doneCount >= DAILY_QUESTION_COUNT) continue;
    // Active within last 15 minutes
    if (latestMs == null || now - latestMs > 15 * 60_000) continue;

    ongoingDailyAll.push({
      accountId: row.account_id,
      username: row.username,
      characterId: safeChar(row.equipped_character),
      dayKey: row.day_key,
      startedAt: earliestMs ? new Date(earliestMs).toISOString() : null,
      lastActivityAt: latestMs ? new Date(latestMs).toISOString() : null,
      currentQuestion,
      solvedCount,
      expiredCount,
      runningScore,
      timerActive,
    });
  }
  ongoingDailyAll.sort(
    (a, b) => new Date(b.lastActivityAt ?? 0).getTime() - new Date(a.lastActivityAt ?? 0).getTime(),
  );
  const ongoingDailyFiltered = playerSearch
    ? ongoingDailyAll.filter((d) => d.username.toLowerCase().includes(playerSearch.toLowerCase()))
    : ongoingDailyAll;

  const ongoingAdvAll: OngoingAdventureGame[] = activeAdvRes.rows.map((row) => {
    const st = row.state;
    const rounds = Object.values(st?.rounds ?? {});
    const solvedCount = rounds.filter((r) => r?.status === "solved").length;
    const curRound = st?.rounds?.[st.cursor];
    const timerActive = Boolean(
      curRound &&
        !curRound.status &&
        typeof curRound.startedAt === "number" &&
        now - curRound.startedAt <= ADVENTURE_SECONDS * 1000 + 2000,
    );
    const lvl = adventureLevel(row.level);
    return {
      id: row.id,
      accountId: row.account_id,
      username: row.username,
      characterId: safeChar(row.equipped_character),
      level: row.level,
      levelName: lvl?.name ?? `Level ${row.level}`,
      cursor: Math.min(7, (st?.cursor ?? 0) + 1),
      solvedCount,
      score: solvedCount * ADVENTURE_POINTS,
      startedAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
      timerActive,
    };
  });
  const ongoingAdvFiltered = playerSearch
    ? ongoingAdvAll.filter((a) => a.username.toLowerCase().includes(playerSearch.toLowerCase()))
    : ongoingAdvAll;

  const onlineCaptains: AnalyticsOnlineCaptain[] = onlineCaptainsRes.rows.map((r) => {
    const rp = r.points ?? 0;
    const tier = rankTierFor(rp);
    const inQueue = Boolean(r.queued_at && new Date(r.queued_at).getTime() > queueCutoff.getTime());
    return {
      accountId: r.account_id,
      username: r.username,
      characterId: safeChar(r.equipped_character),
      rankPoints: rp,
      rankName: tier.name,
      inMatch: Boolean(r.in_match),
      inQueue,
      lastSeenAt: new Date(r.last_seen).toISOString(),
    };
  });

  const queuedPlayers: AnalyticsQueuedCaptain[] = queuedRes.rows.map((r) => {
    const tier = rankTierFor(r.points);
    return {
      accountId: r.account_id,
      username: r.username,
      characterId: safeChar(r.equipped_character),
      rankPoints: r.points,
      rankName: tier.name,
      winStreak: r.win_streak,
      queuedAt: new Date(r.queued_at).toISOString(),
    };
  });

  const activeRankedLiveCount = ongoingRankedAll.filter((m) => m.liveState === "live").length;
  const activeRankedStaleCount = ongoingRankedAll.filter((m) => m.liveState === "stale").length;

  return {
    serverNow: now,
    livePulse: {
      onlineTotal: accuratePresence.total,
      onlineCaptainsCount: accuratePresence.captains,
      onlineGuestsCount: accuratePresence.guests,
      inQueueCount: queuedPlayers.length,
      activeRankedLiveCount,
      activeRankedStaleCount,
      activeDailyCount: ongoingDailyAll.length,
      activeAdventureCount: ongoingAdvAll.length,
      solvesLast5m: solves5mRes.rows[0]?.n ?? 0,
      onlineCaptains,
      queuedPlayers,
    },
    ongoing: { ranked: ongoingRankedFiltered, daily: ongoingDailyFiltered, adventure: ongoingAdvFiltered },
  };
}

export async function buildAnalyticsHistory(opts: AnalyticsOptions): Promise<MatchAnalyticsResponse["pastGames"]> {
  const playerSearch = opts.player.trim();
  const likePattern = playerSearch ? `%${playerSearch.replace(/[%_\\]/g, "\\$&")}%` : null;
  const windowMs = opts.window === "1h" ? 3_600_000 : opts.window === "24h" ? 86_400_000 : opts.window === "7d" ? 7 * 86_400_000 : null;
  const windowCutoff = windowMs ? new Date(Date.now() - windowMs) : null;

  const includeRanked =
    opts.mode === "all" ||
    opts.mode === "ranked" ||
    opts.mode === "ranked-pvp" ||
    opts.mode === "ranked-friendly" ||
    opts.mode === "ranked-bot";
  const includeDaily = opts.mode === "all" || opts.mode === "daily";
  const includeArchive = opts.mode === "all" || opts.mode === "archive";
  const includeAdventure = opts.mode === "all" || opts.mode === "adventure";

  const rankedModeSql =
    opts.mode === "ranked-pvp"
      ? sql`AND coalesce(rm.state->>'mode', 'ranked') = 'ranked'`
      : opts.mode === "ranked-friendly"
        ? sql`AND rm.state->>'mode' = 'friendly'`
        : opts.mode === "ranked-bot"
          ? sql`AND rm.state->>'mode' = 'bot'`
          : sql``;

  const branches: ReturnType<typeof sql>[] = [];

  if (includeRanked) {
    branches.push(sql`
      SELECT
        'ranked'::text AS kind,
        rm.id::text AS item_id,
        ''::text AS second_key,
        rm.updated_at AS sort_ts
      FROM ranked_matches rm
      LEFT JOIN captain_accounts ca1 ON ca1.id = rm.player1_id
      LEFT JOIN captain_accounts ca2 ON ca2.id = rm.player2_id
      WHERE rm.status <> 'active'
        ${rankedModeSql}
        ${windowCutoff ? sql`AND rm.updated_at >= ${windowCutoff}` : sql``}
        ${
          likePattern
            ? sql`AND (
                ca1.username ILIKE ${likePattern}
                OR ca2.username ILIKE ${likePattern}
                OR (rm.state->'p1'->>'username') ILIKE ${likePattern}
                OR (rm.state->'p2'->>'username') ILIKE ${likePattern}
              )`
            : sql``
        }
    `);
  }

  if (includeDaily) {
    branches.push(sql`
      SELECT
        'daily'::text AS kind,
        r.id::text AS item_id,
        ''::text AS second_key,
        (r.created_at AT TIME ZONE 'UTC') AS sort_ts
      FROM runs r
      LEFT JOIN captain_accounts ca ON ca.id = r.account_id
      WHERE TRUE
        ${windowCutoff ? sql`AND (r.created_at AT TIME ZONE 'UTC') >= ${windowCutoff}` : sql``}
        ${
          likePattern
            ? sql`AND (
                ca.username ILIKE ${likePattern}
                OR (ca.username IS NULL AND 'guest' ILIKE ${likePattern})
              )`
            : sql``
        }
    `);
  }

  if (includeArchive) {
    branches.push(sql`
      SELECT
        'archive'::text AS kind,
        ar.account_id::text AS item_id,
        ar.day_key::text AS second_key,
        ar.created_at AS sort_ts
      FROM archive_runs ar
      JOIN captain_accounts ca ON ca.id = ar.account_id
      WHERE TRUE
        ${windowCutoff ? sql`AND ar.created_at >= ${windowCutoff}` : sql``}
        ${likePattern ? sql`AND ca.username ILIKE ${likePattern}` : sql``}
    `);
  }

  if (includeAdventure) {
    branches.push(sql`
      SELECT
        'adventure'::text AS kind,
        aa.id::text AS item_id,
        ''::text AS second_key,
        aa.updated_at AS sort_ts
      FROM adventure_attempts aa
      JOIN captain_accounts ca ON ca.id = aa.account_id
      WHERE aa.status <> 'active'
        ${windowCutoff ? sql`AND aa.updated_at >= ${windowCutoff}` : sql``}
        ${likePattern ? sql`AND ca.username ILIKE ${likePattern}` : sql``}
    `);
  }

  const safeOffset = Math.max(0, Math.min(100_000, Math.floor(opts.offset || 0)));
  let totalMatching = 0;
  let indexRows: { kind: string; item_id: string; second_key: string; total_n: number }[] = [];

  if (branches.length > 0) {
    const unionSql = sql.join(branches, sql` UNION ALL `);
    const idxRes = await db.execute<{
      kind: string;
      item_id: string;
      second_key: string;
      total_n: number;
    }>(sql`
      WITH combined AS (${unionSql})
      SELECT kind, item_id, second_key, count(*) OVER()::int AS total_n
      FROM combined
      ORDER BY sort_ts DESC
      LIMIT ${PAGE_SIZE + 1}
      OFFSET ${safeOffset}
    `);
    indexRows = idxRes.rows;
    totalMatching = indexRows[0]?.total_n ?? 0;
  }

  const hasMore = indexRows.length > PAGE_SIZE;
  const pageSlice = indexRows.slice(0, PAGE_SIZE);

  const rankedIds = pageSlice.filter((r) => r.kind === "ranked").map((r) => r.item_id);
  const dailyIds = pageSlice.filter((r) => r.kind === "daily").map((r) => Number(r.item_id));
  const archivePairs = pageSlice.filter((r) => r.kind === "archive");
  const advIds = pageSlice.filter((r) => r.kind === "adventure").map((r) => r.item_id);

  const [rankedHydrated, dailyHydrated, archiveHydrated, advHydrated] = await Promise.all([
    rankedIds.length
      ? db.execute<{
          id: string;
          player1_id: string;
          player2_id: string;
          winner_id: string | null;
          is_draw: number;
          state: RankedMatchState;
          created_at: Date;
          updated_at: Date;
          p1_username: string | null;
          p1_char: string | null;
          p1_key: string | null;
          p2_username: string | null;
          p2_char: string | null;
          p2_key: string | null;
        }>(sql`
          SELECT
            rm.id, rm.player1_id, rm.player2_id, rm.winner_id, rm.is_draw,
            rm.state, rm.created_at, rm.updated_at,
            ca1.username AS p1_username, ca1.equipped_character AS p1_char, ca1.username_key AS p1_key,
            ca2.username AS p2_username, ca2.equipped_character AS p2_char, ca2.username_key AS p2_key
          FROM ranked_matches rm
          LEFT JOIN captain_accounts ca1 ON ca1.id = rm.player1_id
          LEFT JOIN captain_accounts ca2 ON ca2.id = rm.player2_id
          WHERE rm.id IN (${sql.join(rankedIds.map((id) => sql`${id}::uuid`), sql`, `)})
        `)
      : Promise.resolve({ rows: [] }),
    dailyIds.length
      ? db.execute<{
          id: number;
          day_key: string;
          player_id: string;
          account_id: string | null;
          legs: VoyageLeg[] | null;
          score: number;
          solved: number;
          mistakes: number | null;
          rank: number | null;
          played_at: Date;
          username: string | null;
          equipped_character: string | null;
        }>(sql`
          SELECT
            r.id, r.day_key, r.player_id, r.account_id, r.legs, r.score, r.solved, r.mistakes, r.rank,
            (r.created_at AT TIME ZONE 'UTC') AS played_at,
            ca.username, ca.equipped_character
          FROM runs r
          LEFT JOIN captain_accounts ca ON ca.id = r.account_id
          WHERE r.id IN (${sql.join(dailyIds.map((id) => sql`${id}`), sql`, `)})
        `)
      : Promise.resolve({ rows: [] }),
    archivePairs.length
      ? db.execute<{
          account_id: string;
          day_key: string;
          legs: VoyageLeg[];
          score: number;
          solved: number;
          mistakes: number | null;
          created_at: Date;
          username: string;
          equipped_character: string;
        }>(sql`
          SELECT
            ar.account_id, ar.day_key, ar.legs, ar.score, ar.solved, ar.mistakes, ar.created_at,
            ca.username, ca.equipped_character
          FROM archive_runs ar
          JOIN captain_accounts ca ON ca.id = ar.account_id
          WHERE (ar.account_id, ar.day_key) IN (
            ${sql.join(
              archivePairs.map((p) => sql`(${p.item_id}::uuid, ${p.second_key})`),
              sql`, `,
            )}
          )
        `)
      : Promise.resolve({ rows: [] }),
    advIds.length
      ? db.execute<{
          id: string;
          account_id: string;
          level: number;
          status: "passed" | "failed" | "abandoned";
          state: AdventureState;
          created_at: Date;
          updated_at: Date;
          username: string;
          equipped_character: string;
        }>(sql`
          SELECT
            aa.id, aa.account_id, aa.level, aa.status, aa.state, aa.created_at, aa.updated_at,
            ca.username, ca.equipped_character
          FROM adventure_attempts aa
          JOIN captain_accounts ca ON ca.id = aa.account_id
          WHERE aa.id IN (${sql.join(advIds.map((id) => sql`${id}::uuid`), sql`, `)})
        `)
      : Promise.resolve({ rows: [] }),
  ]);

  const rankedMap = new Map(rankedHydrated.rows.map((r) => [r.id, r]));
  const dailyMap = new Map(dailyHydrated.rows.map((r) => [String(r.id), r]));
  const archiveMap = new Map(archiveHydrated.rows.map((r) => [`${r.account_id}:${r.day_key}`, r]));
  const advMap = new Map(advHydrated.rows.map((r) => [r.id, r]));

  const pastItems: PastGameEntry[] = [];
  for (const ptr of pageSlice) {
    if (ptr.kind === "ranked") {
      const row = rankedMap.get(ptr.item_id);
      if (!row) continue;
      const st = row.state;
      const mode = (st.mode ?? "ranked") as "ranked" | "friendly" | "bot";
      const isBot = mode === "bot" || Boolean(row.p2_key?.startsWith("~"));
      const p1Delta = st.result?.p1?.delta ?? null;
      const p2Delta = st.result?.p2?.delta ?? null;
      const p1 = buildPlayerSnapshot(st.p1, row.player1_id, row.p1_username, row.p1_char, p1Delta, false);
      const p2 = buildPlayerSnapshot(st.p2, row.player2_id, row.p2_username, row.p2_char, p2Delta, isBot);
      const outcome: "p1" | "p2" | "draw" =
        st.result?.outcome ??
        (row.is_draw ? "draw" : row.winner_id === row.player1_id ? "p1" : row.winner_id === row.player2_id ? "p2" : "draw");
      const reason = st.result?.reason ?? "rounds";
      const startedMs = new Date(row.created_at).getTime();
      const endedMs = new Date(row.updated_at).getTime();
      const rounds = extractRounds(st, 99);
      pastItems.push({
        kind: "ranked",
        id: row.id,
        mode,
        startedAt: new Date(row.created_at).toISOString(),
        endedAt: new Date(row.updated_at).toISOString(),
        durationSec: Math.max(0, Math.round((endedMs - startedMs) / 1000)),
        outcome,
        reason,
        roundsPlayed: rounds.length || (st.roundIndex ?? 0) + 1,
        p1,
        p2,
        rounds,
      });
    } else if (ptr.kind === "daily") {
      const row = dailyMap.get(ptr.item_id);
      if (!row) continue;
      const isGuest = !row.account_id || !row.username;
      const guestTag = row.player_id ? row.player_id.slice(0, 6).toUpperCase() : "GUEST";
      const legs: AnalyticsVoyageLeg[] = (row.legs ?? []).map((l, idx) => ({
        questionIndex: idx + 1,
        prompt: l.prompt,
        answer: l.answer,
        tier: l.tier,
        points: l.points,
      }));
      pastItems.push({
        kind: "daily",
        id: `daily:${row.id}`,
        dayKey: row.day_key,
        playedAt: new Date(row.played_at).toISOString(),
        accountId: row.account_id,
        username: isGuest ? `Guest #${guestTag}` : row.username!,
        isGuest,
        characterId: safeChar(row.equipped_character),
        score: row.score,
        solved: row.solved,
        mistakes: row.mistakes,
        rank: row.rank,
        legs,
      });
    } else if (ptr.kind === "archive") {
      const row = archiveMap.get(`${ptr.item_id}:${ptr.second_key}`);
      if (!row) continue;
      const legs: AnalyticsVoyageLeg[] = (row.legs ?? []).map((l, idx) => ({
        questionIndex: idx + 1,
        prompt: l.prompt,
        answer: l.answer,
        tier: l.tier,
        points: l.points,
      }));
      pastItems.push({
        kind: "archive",
        id: `archive:${row.account_id}:${row.day_key}`,
        dayKey: row.day_key,
        playedAt: new Date(row.created_at).toISOString(),
        accountId: row.account_id,
        username: row.username,
        isGuest: false,
        characterId: safeChar(row.equipped_character),
        score: row.score,
        solved: row.solved,
        mistakes: row.mistakes,
        rank: null,
        legs,
      });
    } else if (ptr.kind === "adventure") {
      const row = advMap.get(ptr.item_id);
      if (!row) continue;
      const st = row.state;
      const lvl = adventureLevel(row.level);
      const qIds = st?.questionIds ?? [];
      const legs: AnalyticsAdventureLeg[] = qIds
        .map((qid, idx) => {
          const r = st?.rounds?.[idx];
          if (!r && idx >= (st?.cursor ?? 0)) return null;
          return {
            questionIndex: idx + 1,
            prompt: safePromptForAdventure(qid),
            answer: r?.answer ?? null,
            correct: r?.status === "solved",
            points: r?.status === "solved" ? ADVENTURE_POINTS : 0,
            attempts: r?.attempts ?? 0,
          };
        })
        .filter((x): x is AnalyticsAdventureLeg => x !== null);
      const solved = legs.filter((l) => l.correct).length;
      const startedMs = new Date(row.created_at).getTime();
      const endedMs = new Date(row.updated_at).getTime();
      pastItems.push({
        kind: "adventure",
        id: `adventure:${row.id}`,
        accountId: row.account_id,
        username: row.username,
        characterId: safeChar(row.equipped_character),
        level: row.level,
        levelName: lvl?.name ?? `Level ${row.level}`,
        status: row.status,
        score: solved * ADVENTURE_POINTS,
        solved,
        startedAt: new Date(row.created_at).toISOString(),
        endedAt: new Date(row.updated_at).toISOString(),
        durationSec: Math.max(0, Math.round((endedMs - startedMs) / 1000)),
        legs,
      });
    }
  }

  return { items: pastItems, totalMatching, hasMore, nextOffset: safeOffset + pageSlice.length };
}

/** Full response remains available to older clients. */
export async function buildMatchAnalytics(opts: AnalyticsOptions): Promise<MatchAnalyticsResponse> {
  const [live, { summary, timeline }, pastGames] = await Promise.all([
    buildLiveAnalytics(opts), loadSummaryAndTimeline(Boolean(opts.forceFresh)), buildAnalyticsHistory(opts),
  ]);
  return { ...live, summary, timeline, pastGames };
}
