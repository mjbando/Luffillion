import { sql } from "drizzle-orm";
import { isCharacterId } from "@/data/playable-characters";
import { db } from "@/db";
import { RequestProblem } from "./account-server";
import { REPORT_MESSAGE_MAX, REPORTS_PER_DAY, type FairPlayDeskData, type FairPlayFlag, type FairPlayReport } from "./fair-play-types";
import { ensureRankedModerationTables } from "./ranked-moderation-server";

/** Reports players send in, and the automatic check that looks for cheating. Only captain "luffy" can read either. */
const state = globalThis as unknown as { __luffillionFairPlay?: { ready: Promise<void> | null; flags: { value: FairPlayFlag[]; at: number } | null; job?: Promise<void> | null; failed?: boolean } };
const mem = (state.__luffillionFairPlay ??= { ready: null, flags: null });
const FLAG_TTL_MS = 300_000, WAIT_MS = 2500;
/** The check runs beside everything else. Until it is done, the desk shows the last one. */
function checkMatches(): Promise<void> {
  return (mem.job ??= findFlags().then((value) => { mem.flags = { value, at: Date.now() }; mem.failed = false; }).catch((e) => { mem.failed = true; console.error("Fair play check failed:", e); }).finally(() => { mem.job = null; }));
}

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
  return { username: target.username };
}

interface MatchRow extends Record<string, unknown> { id: string; p1: string; p2: string; winner: string | null; created: number; updated: number; mode: string | null; reason: string | null; d1: string | null; d2: string | null; rounds: unknown }
const PAGE = 400, DAYS = 30, num = (v: unknown) => { const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN; return Number.isFinite(n) ? n : null; };
const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);

/**
 * Looks at the last 30 days of battles since each player was last cleared. The matches are read a page at a
 * time, with only the answer times out of each, so a busy month never makes one long query, and an old match
 * saved in an odd shape is passed over instead of stopping the whole check.
 */
async function findFlags(): Promise<FairPlayFlag[]> {
  const cleared = new Map((await db.execute<{ id: string; at: number }>(sql`SELECT account_id AS id, (extract(epoch FROM cleared_at) * 1000)::float8 AS at FROM fair_play_reviews`)).rows.map((r) => [r.id, Number(r.at)]));
  const times = new Map<string, number[]>(), rivals = new Map<string, { me: string; opp: string; matches: number; wins: number; quits: number; net: number }>(), seenBy = new Map<string, { matches: number; last: number }>();
  let after: { created: string; id: string } | null = null;
  for (let page = 0; page < 500; page++) {
    const rows: (MatchRow & { key: string })[] = (await db.execute<MatchRow & { key: string }>(sql`
      WITH page AS (
        SELECT id FROM ranked_matches WHERE status = 'finished' AND created_at >= now() - make_interval(days => ${DAYS})
          ${after ? sql`AND (created_at, id) > (${after.created}::timestamptz, ${after.id}::uuid)` : sql``}
        ORDER BY created_at, id LIMIT ${PAGE}
      )
      SELECT m.id, m.player1_id AS p1, m.player2_id AS p2, m.winner_id AS winner, m.created_at::text AS key, (extract(epoch FROM m.created_at) * 1000)::float8 AS created, (extract(epoch FROM m.updated_at) * 1000)::float8 AS updated,
        m.state->>'mode' AS mode, m.state#>>'{result,reason}' AS reason, m.state#>>'{result,p1,delta}' AS d1, m.state#>>'{result,p2,delta}' AS d2, m.state->'rounds' AS rounds
      FROM page JOIN ranked_matches m USING (id) ORDER BY m.created_at, m.id`)).rows;
    for (const m of rows) {
      const rounds = Object.values(obj(m.rounds) ?? {}).map(obj).filter((r) => r !== null), ranked = m.mode !== "friendly" && m.mode !== "bot";
      for (const [me, opp, side, delta] of [[m.p1, m.p2, "p1", m.d1], [m.p2, m.p1, "p2", m.d2]] as const) {
        if (Number(m.created) <= (cleared.get(me) ?? -Infinity)) continue;
        const s = seenBy.get(me) ?? { matches: 0, last: 0 }; s.matches++; s.last = Math.max(s.last, Number(m.updated)); seenBy.set(me, s);
        for (const r of rounds) { const at = num(obj(r[side])?.answeredAt), from = num(r.startedAt); if (at !== null && from !== null) { const L = times.get(me); if (L) L.push(Math.max(0, at - from)); else times.set(me, [Math.max(0, at - from)]); } }
        if (!ranked) continue;
        const k = `${me} ${opp}`, v = rivals.get(k) ?? { me, opp, matches: 0, wins: 0, quits: 0, net: 0 }, won = m.winner === me; v.matches++; if (won) v.wins++; if (won && m.reason === "forfeit" && rounds.length <= 1) v.quits++; v.net += num(delta) ?? 0; rivals.set(k, v);
      }
    }
    if (rows.length < PAGE) break; const end = rows[rows.length - 1]; after = { created: end.key, id: end.id };
  }
  const speed = { rows: [...times].map(([account_id, L]) => { L.sort((a, b) => a - b); const mid = (L.length - 1) / 2; return { account_id, answers: L.length, zero: L.filter((t) => t === 0).length, under500: L.filter((t) => t < 500).length, under1000: L.filter((t) => t < 1000).length, median: (L[Math.floor(mid)] + L[Math.ceil(mid)]) / 2 }; }).filter((r) => r.under1000 > 0 || r.median < 1500) };
  const often = [...rivals.values()].filter((r) => r.matches >= 10 || r.quits >= 3), names = new Map<string, string>(), oppIds = [...new Set(often.map((r) => r.opp))];
  for (let i = 0; i < oppIds.length; i += 500) for (const r of (await db.execute<{ id: string; username: string }>(sql`SELECT id, username FROM captain_accounts WHERE username_key NOT LIKE '~%' AND id IN (${sql.join(oppIds.slice(i, i + 500).map((id) => sql`${id}::uuid`), sql`, `)})`)).rows) names.set(r.id, r.username);
  const pairs = { rows: often.filter((r) => names.has(r.opp)).map((r) => ({ account_id: r.me, opp: names.get(r.opp)!, matches: r.matches, wins: r.wins, quits: r.quits, net: Math.round(r.net) })) };
  const seen = { rows: [...seenBy].map(([account_id, s]) => ({ account_id, matches: s.matches, last: s.last })) };
  const reports = await db.execute<{ account_id: string; n: number }>(sql`SELECT target_id AS account_id, count(DISTINCT reporter_id)::int AS n FROM player_reports WHERE resolved_at IS NULL GROUP BY target_id`);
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
  const best = [...found].sort(([, a], [, b]) => b.score + (b.strong ? 100 : 0) - a.score - (a.strong ? 100 : 0)).slice(0, 1000);
  const ids = sql.join(best.map(([id]) => sql`${id}::uuid`), sql`, `);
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
  if (fresh || !mem.flags || Date.now() - mem.flags.at > FLAG_TTL_MS) await Promise.race([checkMatches(), new Promise((ok) => setTimeout(ok, WAIT_MS))]);
  const rows = await db.execute<{ id: string; reporter: string; target_id: string; target: string; equipped_character: string; message: string; created_at: string; done: boolean; banned: boolean; others: number }>(sql`
    SELECT r.id, f.username AS reporter, t.id AS target_id, t.username AS target, t.equipped_character, r.message, r.created_at, r.resolved_at IS NOT NULL AS done,
      EXISTS (SELECT 1 FROM ranked_bans b WHERE b.account_id = t.id) AS banned,
      (SELECT count(*)::int FROM player_reports o WHERE o.target_id = r.target_id AND o.resolved_at IS NULL AND o.id <> r.id) AS others
    FROM player_reports r JOIN captain_accounts f ON f.id = r.reporter_id JOIN captain_accounts t ON t.id = r.target_id
    ORDER BY (r.resolved_at IS NOT NULL), r.created_at DESC LIMIT 200`);
  return {
    flags: mem.flags?.value ?? [], checkedAt: mem.flags ? new Date(mem.flags.at).toISOString() : "", checking: !!mem.job, checkFailed: !mem.job && !!mem.failed,
    reports: rows.rows.map((r): FairPlayReport => ({ id: r.id, reporter: r.reporter, targetId: r.target_id, target: r.target, characterId: isCharacterId(r.equipped_character) ? r.equipped_character : "luffy", message: r.message, createdAt: new Date(r.created_at).toISOString(), done: r.done, banned: r.banned, others: Number(r.others) })),
  };
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function fairPlayAction(action: unknown, id: unknown): Promise<FairPlayDeskData> {
  if (typeof id !== "string" || !uuid.test(id)) throw new RequestProblem(400, "Unknown entry.");
  await ensureTables();
  if (action === "reportDone") await db.execute(sql`UPDATE player_reports SET resolved_at = now() WHERE id = ${id}::uuid AND resolved_at IS NULL`);
  else if (action === "clearFlag") await db.execute(sql`INSERT INTO fair_play_reviews (account_id) VALUES (${id}::uuid) ON CONFLICT (account_id) DO UPDATE SET cleared_at = now()`).then(() => { if (mem.flags) mem.flags.value = mem.flags.value.filter((f) => f.accountId !== id); });
  else throw new RequestProblem(400, "Unknown action.");
  return readFairPlayDesk(false);
}
/** A ban settles everything still open about that player. */
export async function settleReports(accountId: string): Promise<void> {
  await ensureTables();
  await db.execute(sql`UPDATE player_reports SET resolved_at = now() WHERE target_id = ${accountId}::uuid AND resolved_at IS NULL`);
  if (mem.flags) mem.flags.value = mem.flags.value.filter((f) => f.accountId !== accountId);
}
