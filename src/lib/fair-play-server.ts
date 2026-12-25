import { sql } from "drizzle-orm";
import { isCharacterId } from "@/data/playable-characters";
import { db } from "@/db";
import { RequestProblem } from "./account-server";
import { REPORT_MESSAGE_MAX, REPORTS_PER_DAY, type FairPlayDeskData, type FairPlayFlag, type FairPlayReport } from "./fair-play-types";
import { ensureRankedModerationTables } from "./ranked-moderation-server";

/** Reports players send in, and the automatic check that looks for cheating. Only captain "luffy" can read either. */
const state = globalThis as unknown as { __luffillionFairPlay?: { ready: Promise<void> | null; flags: { value: FairPlayFlag[]; at: number } | null } };
const mem = (state.__luffillionFairPlay ??= { ready: null, flags: null });
const FLAG_TTL_MS = 120_000;

async function ensureTables(): Promise<void> {
  mem.ready ??= (async () => {
    await ensureRankedModerationTables();
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS player_reports (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        reporter_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
        target_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
        message varchar(500) NOT NULL DEFAULT '',
        created_at timestamptz NOT NULL DEFAULT now(),
        resolved_at timestamptz
      )`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS player_reports_open_idx ON player_reports (resolved_at, created_at DESC)`);
    // One open report per pair of players; sending another replaces its message.
    await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS player_reports_one_open_idx ON player_reports (reporter_id, target_id) WHERE resolved_at IS NULL`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS fair_play_reviews (
        account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
        cleared_at timestamptz NOT NULL DEFAULT now()
      )`);
  })().catch((e) => { mem.ready = null; throw e; });
  return mem.ready;
}

export async function reportPlayer(reporterId: string, username: unknown, message: unknown): Promise<{ username: string }> {
  const key = typeof username === "string" ? username.trim().toLowerCase() : "";
  if (!/^[a-z0-9_-]{2,24}$/.test(key)) throw new RequestProblem(400, "Enter the player's exact username.");
  const text = typeof message === "string" ? message.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").trim() : "";
  if (text.length > REPORT_MESSAGE_MAX) throw new RequestProblem(400, `Keep your message under ${REPORT_MESSAGE_MAX} characters.`);
  await ensureTables();
  const target = (await db.execute<{ id: string; username: string }>(sql`SELECT id, username FROM captain_accounts WHERE username_key = ${key} AND username_key NOT LIKE '~%' LIMIT 1`)).rows[0];
  if (!target) throw new RequestProblem(404, "There's no player with that username. Check the spelling.");
  if (target.id === reporterId) throw new RequestProblem(400, "You can't report yourself.");
  const sent = await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM player_reports WHERE reporter_id = ${reporterId}::uuid AND created_at > now() - interval '1 day' AND target_id <> ${target.id}::uuid`);
  if (Number(sent.rows[0]?.n ?? 0) >= REPORTS_PER_DAY) throw new RequestProblem(429, `You can report ${REPORTS_PER_DAY} players a day. Try again tomorrow.`);
  await db.execute(sql`
    INSERT INTO player_reports (reporter_id, target_id, message) VALUES (${reporterId}::uuid, ${target.id}::uuid, ${text})
    ON CONFLICT (reporter_id, target_id) WHERE resolved_at IS NULL
    DO UPDATE SET message = CASE WHEN EXCLUDED.message = '' THEN player_reports.message ELSE EXCLUDED.message END, created_at = now()`);
  mem.flags = null;
  return { username: target.username };
}

interface SpeedRow extends Record<string, unknown> { account_id: string; answers: number; zero: number; under500: number; under1000: number; median: number | null }
interface PairRow extends Record<string, unknown> { account_id: string; opp: string; matches: number; wins: number; quits: number; net: number }

/** Looks at the last 30 days of battles since each player was last cleared. */
async function findFlags(): Promise<FairPlayFlag[]> {
  const since = sql`now() - interval '30 days'`;
  // One row per player per finished ranked match, bots and friendlies left out of the rival checks.
  const sides = sql`
    SELECT m.id, m.state, m.updated_at, s.me, s.opp, s.side,
      coalesce(m.state->>'mode', 'ranked') AS mode, m.winner_id
    FROM ranked_matches m
    CROSS JOIN LATERAL (VALUES (m.player1_id, m.player2_id, 'p1'), (m.player2_id, m.player1_id, 'p2')) AS s(me, opp, side)
    LEFT JOIN fair_play_reviews r ON r.account_id = s.me
    WHERE m.status = 'finished' AND m.created_at >= ${since} AND (r.cleared_at IS NULL OR m.created_at > r.cleared_at)`;
  const [speed, pairs, seen, reports] = await Promise.all([
    db.execute<SpeedRow>(sql`
      WITH t AS (
        SELECT x.me, GREATEST(0, (q.v->x.side->>'answeredAt')::numeric - (q.v->>'startedAt')::numeric) AS ms
        FROM (${sides}) x CROSS JOIN LATERAL jsonb_each(CASE WHEN jsonb_typeof(x.state->'rounds') = 'object' THEN x.state->'rounds' ELSE '{}'::jsonb END) AS q(k, v)
        WHERE jsonb_typeof(q.v->x.side) = 'object' AND q.v->x.side->>'answeredAt' ~ '^[0-9.]+$' AND q.v->>'startedAt' ~ '^[0-9.]+$'
      )
      SELECT me AS account_id, count(*)::int AS answers, count(*) FILTER (WHERE ms = 0)::int AS zero, count(*) FILTER (WHERE ms < 500)::int AS under500,
        count(*) FILTER (WHERE ms < 1000)::int AS under1000, percentile_cont(0.5) WITHIN GROUP (ORDER BY ms)::float AS median
      FROM t GROUP BY me HAVING count(*) FILTER (WHERE ms < 1000) > 0 OR percentile_cont(0.5) WITHIN GROUP (ORDER BY ms) < 1500`),
    db.execute<PairRow>(sql`
      SELECT x.me AS account_id, o.username AS opp, count(*)::int AS matches, count(*) FILTER (WHERE x.winner_id = x.me)::int AS wins,
        count(*) FILTER (WHERE x.winner_id = x.me AND x.state->'result'->>'reason' = 'forfeit' AND (SELECT count(*) FROM jsonb_object_keys(CASE WHEN jsonb_typeof(x.state->'rounds') = 'object' THEN x.state->'rounds' ELSE '{}'::jsonb END)) <= 1)::int AS quits,
        coalesce(sum((x.state->'result'->x.side->>'delta')::numeric), 0)::int AS net
      FROM (${sides}) x JOIN captain_accounts o ON o.id = x.opp
      WHERE x.mode NOT IN ('friendly', 'bot') AND o.username_key NOT LIKE '~%'
      GROUP BY x.me, x.opp, o.username HAVING count(*) >= 10 OR count(*) FILTER (WHERE x.winner_id = x.me AND x.state->'result'->>'reason' = 'forfeit') >= 3`),
    db.execute<{ account_id: string; matches: number; last: string }>(sql`SELECT x.me AS account_id, count(*)::int AS matches, max(x.updated_at) AS last FROM (${sides}) x GROUP BY x.me`),
    db.execute<{ account_id: string; n: number }>(sql`SELECT target_id AS account_id, count(DISTINCT reporter_id)::int AS n FROM player_reports WHERE resolved_at IS NULL GROUP BY target_id`),
  ]);
  const found = new Map<string, { strong: number; score: number; reasons: string[] }>();
  const add = (id: string, score: number, reason: string, strong = false) => { const f = found.get(id) ?? { strong: 0, score: 0, reasons: [] }; f.score += score; if (strong) f.strong++; f.reasons.push(reason); found.set(id, f); };
  for (const r of speed.rows) {
    const s = { answers: Number(r.answers), zero: Number(r.zero), u5: Number(r.under500), u10: Number(r.under1000), median: r.median === null ? null : Math.round(Number(r.median)) }, id = r.account_id;
    if (s.zero > 0) add(id, 4, `Answered ${s.zero} ${s.zero === 1 ? "question" : "questions"} the instant it appeared`, s.zero > 1);
    if (s.u5 - s.zero > 0) add(id, 3, `Answered ${s.u5 - s.zero} ${s.u5 - s.zero === 1 ? "question" : "questions"} in under half a second`, s.u5 - s.zero > 1);
    if (s.answers >= 5 && s.u10 / s.answers >= 0.2 && s.u10 >= 2) add(id, 2, `${s.u10} of ${s.answers} answers took less than 1 second`, s.u10 / s.answers >= 0.4);
    if (s.answers >= 5 && s.median !== null && s.median < 1500) add(id, 2, `Usual answer time is ${(s.median / 1000).toFixed(1)} seconds`, s.median < 1100);
  }
  for (const r of pairs.rows) {
    const n = Number(r.matches), w = Number(r.wins), q = Number(r.quits), net = Number(r.net), id = r.account_id;
    if (q >= 3) add(id, 4, `${r.opp} quit right away ${q} times against them`, true);
    if (n >= 20 && w / n >= 0.85) add(id, 3, `Won ${w} of ${n} ranked matches against ${r.opp} (${net >= 0 ? "+" : ""}${net} RP)`, n >= 30);
    else if (n >= 30) add(id, n >= 60 ? 3 : 2, `Played ${r.opp} ${n} times in ranked in the last 30 days (won ${w})`, n >= 60);
  }
  const told = new Map(reports.rows.map((r) => [r.account_id, Number(r.n)]));
  for (const [id, n] of told) if (n >= 3) add(id, 2, `Reported by ${n} different players`);
  if (!found.size) return [];
  const ids = sql.join([...found.keys()].map((id) => sql`${id}::uuid`), sql`, `);
  const who = await db.execute<{ id: string; username: string; equipped_character: string; points: number | null; banned: boolean }>(sql`
    SELECT a.id, a.username, a.equipped_character, p.points, EXISTS (SELECT 1 FROM ranked_bans b WHERE b.account_id = a.id) AS banned
    FROM captain_accounts a LEFT JOIN ranked_profiles p ON p.account_id = a.id WHERE a.id IN (${ids}) AND a.username_key NOT LIKE '~%'`);
  const when = new Map(seen.rows.map((r) => [r.account_id, r]));
  return who.rows.filter((r) => !r.banned).map((r): FairPlayFlag & { score: number } => {
    const f = found.get(r.id)!, m = when.get(r.id);
    return { accountId: r.id, username: r.username, characterId: isCharacterId(r.equipped_character) ? r.equipped_character : "luffy", points: Number(r.points ?? 0), banned: r.banned, level: f.strong > 0 ? "high" : "watch", reasons: f.reasons, matches: Number(m?.matches ?? 0), lastSeenAt: new Date(m?.last ?? Date.now()).toISOString(), reports: told.get(r.id) ?? 0, score: f.score + (f.strong ? 100 : 0) };
  }).sort((a, b) => b.score - a.score).slice(0, 100).map(({ score, ...f }) => { void score; return f; });
}

export async function readFairPlayDesk(fresh = false): Promise<FairPlayDeskData> {
  await ensureTables();
  if (fresh || !mem.flags || Date.now() - mem.flags.at > FLAG_TTL_MS) mem.flags = { value: await findFlags(), at: Date.now() };
  const rows = await db.execute<{ id: string; reporter: string; target_id: string; target: string; equipped_character: string; message: string; created_at: string; done: boolean; banned: boolean; others: number }>(sql`
    SELECT r.id, f.username AS reporter, t.id AS target_id, t.username AS target, t.equipped_character, r.message, r.created_at, r.resolved_at IS NOT NULL AS done,
      EXISTS (SELECT 1 FROM ranked_bans b WHERE b.account_id = t.id) AS banned,
      (SELECT count(*)::int FROM player_reports o WHERE o.target_id = r.target_id AND o.resolved_at IS NULL AND o.id <> r.id) AS others
    FROM player_reports r JOIN captain_accounts f ON f.id = r.reporter_id JOIN captain_accounts t ON t.id = r.target_id
    ORDER BY (r.resolved_at IS NOT NULL), r.created_at DESC LIMIT 200`);
  return {
    flags: mem.flags.value, checkedAt: new Date(mem.flags.at).toISOString(),
    reports: rows.rows.map((r): FairPlayReport => ({ id: r.id, reporter: r.reporter, targetId: r.target_id, target: r.target, characterId: isCharacterId(r.equipped_character) ? r.equipped_character : "luffy", message: r.message, createdAt: new Date(r.created_at).toISOString(), done: r.done, banned: r.banned, others: Number(r.others) })),
  };
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function fairPlayAction(action: unknown, id: unknown): Promise<FairPlayDeskData> {
  if (typeof id !== "string" || !uuid.test(id)) throw new RequestProblem(400, "Unknown entry.");
  await ensureTables();
  if (action === "reportDone") await db.execute(sql`UPDATE player_reports SET resolved_at = now() WHERE id = ${id}::uuid AND resolved_at IS NULL`);
  else if (action === "clearFlag") await db.execute(sql`INSERT INTO fair_play_reviews (account_id) VALUES (${id}::uuid) ON CONFLICT (account_id) DO UPDATE SET cleared_at = now()`);
  else throw new RequestProblem(400, "Unknown action.");
  return readFairPlayDesk(true);
}
/** A ban settles everything still open about that player. */
export async function settleReports(accountId: string): Promise<void> {
  await ensureTables();
  await db.execute(sql`UPDATE player_reports SET resolved_at = now() WHERE target_id = ${accountId}::uuid AND resolved_at IS NULL`);
  mem.flags = null;
}
