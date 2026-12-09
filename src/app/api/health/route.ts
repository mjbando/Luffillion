import { db } from "@/db";
import { ensureScheduledCharacterGrants } from "@/lib/crew-server";
import { sql } from "drizzle-orm";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

function classifyDbError(err: unknown): { code: string; kind: string } {
  const e = err as { code?: unknown; message?: unknown; cause?: { code?: unknown; message?: unknown } } | null;
  const code = String(e?.code ?? e?.cause?.code ?? "UNKNOWN");
  const msg = `${String(e?.message ?? "")} ${String(e?.cause?.message ?? "")}`.toLowerCase();
  const kind = msg.includes("compute time quota")
    ? "neon_compute_quota"
    : msg.includes("data transfer quota") || msg.includes("egress")
      ? "neon_transfer_quota"
      : msg.includes("too many clients") || msg.includes("connection slots")
        ? "pool_exhausted"
        : msg.includes("timeout") || msg.includes("timed out")
          ? "timeout"
          : msg.includes("disabled") || msg.includes("suspended")
            ? "endpoint_disabled"
            : "db_error";
  return { code, kind };
}

let cachedStats: { payload: Record<string, unknown>; until: number } | null = null;

export async function GET(req: NextRequest) {
  const probe = req.nextUrl.searchParams.get("probe") === "1";
  const checkGrants = req.nextUrl.searchParams.get("grants") === "1";
  const includeStats = req.nextUrl.searchParams.get("stats") === "1";
  try {
    await db.execute(sql`select 1`);
    await ensureScheduledCharacterGrants();
    if (includeStats) {
      const now = Date.now();
      if (cachedStats && now < cachedStats.until) {
        return Response.json(cachedStats.payload);
      }
      const res = await db.execute<{
        daily_runs_total: number;
        daily_runs_signed_in: number;
        daily_runs_guest: number;
        archive_runs_total: number;
        ranked_matches_total: number;
        ranked_matches_finished: number;
        ranked_matches_active: number;
        ranked_pvp_finished: number;
        ranked_bot_finished: number;
        ranked_friendly_finished: number;
        ranked_players_total: number;
        ranked_players_finished: number;
        ranked_players_pvp: number;
        ranked_ladder_players: number;
        captains_total: number;
        daily_by_day: { day: string; count: number }[] | null;
      }>(sql`
        SELECT
          (SELECT count(*)::int FROM runs) AS daily_runs_total,
          (SELECT count(*)::int FROM runs WHERE account_id IS NOT NULL) AS daily_runs_signed_in,
          (SELECT count(*)::int FROM runs WHERE account_id IS NULL) AS daily_runs_guest,
          (SELECT count(*)::int FROM archive_runs) AS archive_runs_total,
          (SELECT count(*)::int FROM ranked_matches) AS ranked_matches_total,
          (SELECT count(*)::int FROM ranked_matches WHERE status = 'finished') AS ranked_matches_finished,
          (SELECT count(*)::int FROM ranked_matches WHERE status = 'active') AS ranked_matches_active,
          (SELECT count(*)::int FROM ranked_matches WHERE status = 'finished' AND coalesce(state->>'mode', 'ranked') = 'ranked') AS ranked_pvp_finished,
          (SELECT count(*)::int FROM ranked_matches WHERE status = 'finished' AND state->>'mode' = 'bot') AS ranked_bot_finished,
          (SELECT count(*)::int FROM ranked_matches WHERE status = 'finished' AND state->>'mode' = 'friendly') AS ranked_friendly_finished,
          (SELECT count(DISTINCT p.id)::int
           FROM (SELECT player1_id AS id FROM ranked_matches UNION SELECT player2_id AS id FROM ranked_matches) p
           JOIN captain_accounts ca ON ca.id = p.id
           WHERE ca.username_key NOT LIKE '~%') AS ranked_players_total,
          (SELECT count(DISTINCT p.id)::int
           FROM (SELECT player1_id AS id FROM ranked_matches WHERE status = 'finished' UNION SELECT player2_id AS id FROM ranked_matches WHERE status = 'finished') p
           JOIN captain_accounts ca ON ca.id = p.id
           WHERE ca.username_key NOT LIKE '~%') AS ranked_players_finished,
          (SELECT count(DISTINCT p.id)::int
           FROM (
             SELECT player1_id AS id FROM ranked_matches WHERE coalesce(state->>'mode', 'ranked') = 'ranked'
             UNION
             SELECT player2_id AS id FROM ranked_matches WHERE coalesce(state->>'mode', 'ranked') = 'ranked'
           ) p
           JOIN captain_accounts ca ON ca.id = p.id
           WHERE ca.username_key NOT LIKE '~%') AS ranked_players_pvp,
          (SELECT count(*)::int
           FROM ranked_profiles rp
           JOIN captain_accounts ca ON ca.id = rp.account_id
           WHERE (rp.wins + rp.losses + rp.draws) > 0 AND ca.username_key NOT LIKE '~%') AS ranked_ladder_players,
          (SELECT count(*)::int FROM captain_accounts WHERE username_key NOT LIKE '~%') AS captains_total,
          (SELECT json_agg(json_build_object('day', day_key, 'count', n) ORDER BY day_key)
           FROM (SELECT day_key, count(*)::int AS n FROM runs GROUP BY day_key) d) AS daily_by_day
      `);
      const row = res.rows[0];
      const payload = {
        ok: true,
        dailyRunsTotal: row?.daily_runs_total ?? 0,
        dailyRunsSignedIn: row?.daily_runs_signed_in ?? 0,
        dailyRunsGuest: row?.daily_runs_guest ?? 0,
        archiveRunsTotal: row?.archive_runs_total ?? 0,
        allVoyagesTotal: (row?.daily_runs_total ?? 0) + (row?.archive_runs_total ?? 0),
        rankedMatchesTotal: row?.ranked_matches_total ?? 0,
        rankedMatchesFinished: row?.ranked_matches_finished ?? 0,
        rankedMatchesActive: row?.ranked_matches_active ?? 0,
        rankedPvpFinished: row?.ranked_pvp_finished ?? 0,
        rankedBotFinished: row?.ranked_bot_finished ?? 0,
        rankedFriendlyFinished: row?.ranked_friendly_finished ?? 0,
        rankedPlayersTotal: row?.ranked_players_total ?? 0,
        rankedPlayersFinished: row?.ranked_players_finished ?? 0,
        rankedPlayersPvp: row?.ranked_players_pvp ?? 0,
        rankedLadderPlayers: row?.ranked_ladder_players ?? 0,
        captainsTotal: row?.captains_total ?? 0,
        dailyByDay: row?.daily_by_day ?? [],
      };
      cachedStats = { payload, until: now + 30_000 };
      return Response.json(payload);
    }
    if (checkGrants) {
      const check = await db.execute<{
        granted: boolean;
        rp_applied: boolean;
        luffy_1113_applied: boolean;
        luffy_1110_applied: boolean;
        luffy_1110_s4_applied: boolean;
        luffy_1165_s2_applied: boolean;
        luffy_1239_s2_applied: boolean;
        luffy_2950_s11_applied: boolean;
        downtime_chests: number;
      }>(sql`
        SELECT
          EXISTS (
            SELECT 1
            FROM character_unlocks cu
            JOIN captain_accounts ca ON ca.id = cu.account_id
            WHERE ca.username_key = 'luffy' AND cu.character_id = 'vergo'
          ) AS granted,
          EXISTS (
            SELECT 1
            FROM coin_backfill_migrations
            WHERE migration_key = 'set_luffy_rp_1116_v2'
          ) AS rp_applied,
          EXISTS (
            SELECT 1
            FROM coin_backfill_migrations
            WHERE migration_key = 'set_luffy_rp_1113_streak_2_v1'
          ) AS luffy_1113_applied,
          EXISTS (
            SELECT 1
            FROM coin_backfill_migrations
            WHERE migration_key = 'set_luffy_rp_1110_streak_3_plus5wins_v1'
          ) AS luffy_1110_applied,
          EXISTS (
            SELECT 1
            FROM coin_backfill_migrations
            WHERE migration_key = 'set_luffy_rp_1110_streak_4_v1'
          ) AS luffy_1110_s4_applied,
          EXISTS (
            SELECT 1
            FROM coin_backfill_migrations
            WHERE migration_key = 'set_luffy_rp_1165_streak_2_v1'
          ) AS luffy_1165_s2_applied,
          EXISTS (
            SELECT 1
            FROM coin_backfill_migrations
            WHERE migration_key = 'set_luffy_rp_1239_streak_2_v1'
          ) AS luffy_1239_s2_applied,
          EXISTS (
            SELECT 1
            FROM coin_backfill_migrations
            WHERE migration_key = 'luffy_rp_2950_streak_11_plus11wins_v1'
          ) AS luffy_2950_s11_applied,
          (
            SELECT count(*)::int
            FROM reward_chests
            WHERE source = 'compensation' AND ref = 'downtime-2026-11-30'
          ) AS downtime_chests
      `);
      return Response.json({
        ok: true,
        granted: Boolean(check.rows[0]?.granted),
        rpApplied: Boolean(check.rows[0]?.rp_applied),
        luffy1113Applied: Boolean(check.rows[0]?.luffy_1113_applied),
        luffy1110Applied: Boolean(check.rows[0]?.luffy_1110_applied),
        luffy1110Streak4Applied: Boolean(check.rows[0]?.luffy_1110_s4_applied),
        luffy1165Streak2Applied: Boolean(check.rows[0]?.luffy_1165_s2_applied),
        luffy1239Streak2Applied: Boolean(check.rows[0]?.luffy_1239_s2_applied),
        luffy2950Streak11Applied: Boolean(check.rows[0]?.luffy_2950_s11_applied),
        downtimeChestsGranted: check.rows[0]?.downtime_chests ?? 0,
      });
    }
    return Response.json({ ok: true });
  } catch (err) {
    const info = classifyDbError(err);
    return Response.json({ ok: false, ...info }, { status: probe ? 200 : 500 });
  }
}
