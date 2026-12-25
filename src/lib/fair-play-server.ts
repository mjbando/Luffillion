import { sql } from "drizzle-orm";
import { isCharacterId } from "@/data/playable-characters";
import { db } from "@/db";
import { RequestProblem } from "./account-server";
import { achievementSeason } from "./achievement-season";
import { answerSigns, brokenDays, hintRound, judge, tradeSigns, type Answered, type Meeting, type Sign, type Trace } from "./fair-play-rules";
import { RANKED_SEASON } from "./ranked";
import { REPORT_MESSAGE_MAX, REPORTS_PER_DAY, type FairPlayDeskData, type FairPlayFlag, type FairPlayReport } from "./fair-play-types";
import { ensureRankedModerationTables } from "./ranked-moderation-server";
import { seasonOpenedAt } from "./season-reset-server";

/** Reports players send in, and the automatic check that looks for cheating. Only captain "luffy" can read either. */
const state = globalThis as unknown as { __luffillionFairPlay?: { ready: Promise<void> | null; flags: { value: FairPlayFlag[]; at: number } | null; job?: Promise<void> | null; failed?: boolean; seen?: Map<string, Seen>; trades?: Map<string, Sign[]>; broken?: Set<string> } };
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

interface MatchRow extends Record<string, unknown> { id: string; p1: string; p2: string; winner: string | null; created: number; updated: number; mode: string | null; game: string | null; reason: string | null; w1: boolean | null; w2: boolean | null; rounds: unknown }
/** What the check keeps of a finished match, so each one is only ever read once. */
interface Seen { meeting: Meeting; ranked: boolean; updated: number; answers: { side: "p1" | "p2"; a: Omit<Answered, "hint" | "matchId" | "at"> }[] }
const PAGE = 300, DAYS = 30, num = (v: unknown) => { const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN; return Number.isFinite(n) ? n : null; };
const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const rest = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

function keep(m: MatchRow): Seen {
  const answers: Seen["answers"] = [], rounds: Meeting["rounds"] = [];
  for (const [key, raw] of Object.entries(obj(m.rounds) ?? {})) {
    const r = obj(raw), from = num(r?.startedAt); if (!r) continue;
    rounds.push({ p1: !!obj(r.p1) || (num(r.p1Attempts) ?? 0) > 0, p2: !!obj(r.p2) || (num(r.p2Attempts) ?? 0) > 0 });
    for (const side of ["p1", "p2"] as const) {
      const pick = obj(r[side]), at = num(pick?.answeredAt); if (!pick || at === null || from === null || typeof pick.answer !== "string" || (side === "p2" && m.mode === "bot")) continue;
      const trace = r[`${side}Trace`];
      answers.push({ side, a: { round: Number(key) + 1, ms: Math.max(0, at - from), questionId: String(r.questionId ?? ""), answer: pick.answer, attempts: num(r[`${side}Attempts`]) ?? 1, trace: Array.isArray(trace) && trace.length === 4 ? (trace as Trace) : null } });
    }
  }
  const classic = !m.game || m.game === "classic";
  return { ranked: m.mode !== "friendly" && m.mode !== "bot", updated: Number(m.updated), answers, meeting: { id: m.id, p1: m.p1, p2: m.p2, winner: m.winner, at: Number(m.created), ended: Number(m.updated), forfeit: m.reason === "forfeit", rounds, classic, bothClaimed: !!m.w1 && !!m.w2 } };
}
/** Reads the finished matches it hasn't seen yet, a page at a time with a breather between pages, so battles never wait for it. */
async function readMatches(): Promise<Map<string, Seen>> {
  const seen = (mem.seen ??= new Map()), start = Date.now() - DAYS * 86_400_000;
  for (const [id, m] of seen) if (m.meeting.at < start) seen.delete(id);
  const ids = (await db.execute<{ id: string }>(sql`SELECT id FROM ranked_matches WHERE status = 'finished' AND created_at >= ${new Date(start).toISOString()}::timestamptz ORDER BY created_at`)).rows.map((r) => r.id).filter((id) => !seen.has(id));
  for (let i = 0; i < ids.length; i += PAGE) {
    if (i) await rest(120);
    const rows = (await db.execute<MatchRow>(sql`
      SELECT m.id, m.player1_id AS p1, m.player2_id AS p2, m.winner_id AS winner, (extract(epoch FROM m.created_at) * 1000)::float8 AS created, (extract(epoch FROM m.updated_at) * 1000)::float8 AS updated,
        s.mode, s."gameMode" AS game, s.result->>'reason' AS reason, s.arena->'p1'->>'won' = 'true' AS w1, s.arena->'p2'->>'won' = 'true' AS w2, s.rounds
      FROM ranked_matches m CROSS JOIN LATERAL jsonb_to_record(CASE WHEN jsonb_typeof(m.state) = 'object' THEN m.state ELSE '{}'::jsonb END) AS s(mode text, "gameMode" text, result jsonb, arena jsonb, rounds jsonb)
      WHERE m.id IN (${sql.join(ids.slice(i, i + PAGE).map((id) => sql`${id}::uuid`), sql`, `)})`)).rows;
    for (const m of rows) seen.set(m.id, keep(m));
  }
  return seen;
}

/** Judges the last 30 days of battles since each player was last cleared, by the rules in fair-play-rules. */
async function findFlags(): Promise<FairPlayFlag[]> {
  const started = Date.now(), seen = await readMatches(), since = new Date(started - DAYS * 86_400_000).toISOString();
  const cleared = new Map((await db.execute<{ id: string; at: number }>(sql`SELECT account_id AS id, (extract(epoch FROM cleared_at) * 1000)::float8 AS at FROM fair_play_reviews`)).rows.map((r) => [r.id, Number(r.at)]));
  const hints = new Map((await db.execute<{ id: string; match: string; clue: string }>(sql`SELECT account_id AS id, context_key AS match, revealed_clue AS clue FROM hint_usages WHERE mode = 'ranked' AND used_at >= ${since}::timestamptz`)).rows.map((r) => [`${r.id} ${r.match}`, hintRound(r.clue)]));
  // Trades are judged by this season alone: last season had the tournament, where the same few met all day.
  const season = achievementSeason() === 2 ? seasonOpenedAt() : RANKED_SEASON.startsAt, answers = new Map<string, Answered[]>(), meetings: Meeting[] = [], played = new Map<string, { matches: number; last: number }>();
  for (const m of seen.values()) {
    const { p1, p2, at, id } = m.meeting, counts = (who: string) => at > (cleared.get(who) ?? -Infinity);
    for (const who of [p1, p2]) if (counts(who)) { const v = played.get(who) ?? { matches: 0, last: 0 }; v.matches++; v.last = Math.max(v.last, m.updated); played.set(who, v); }
    for (const { side, a } of m.answers) {
      const who = side === "p1" ? p1 : p2, hint = hints.get(`${who} ${id}`); if (!counts(who)) continue;
      const row: Answered = { ...a, matchId: id, at, hint: hint !== undefined && (hint === 0 || hint === a.round) }, L = answers.get(who); if (L) L.push(row); else answers.set(who, [row]);
    }
    if (m.ranked && at >= season && counts(p1) && counts(p2)) meetings.push(m.meeting);
  }
  const broken = brokenDays(answers.values()), signs = new Map<string, Sign[]>();
  let n = 0; for (const [who, list] of answers) { const L = answerSigns(list, broken); if (L.length) signs.set(who, L); if (++n % 50 === 0) await rest(0); }
  const people = [...new Set(meetings.flatMap((m) => [m.p1, m.p2]))], names = new Map<string, string>();
  for (let i = 0; i < people.length; i += 500) for (const r of (await db.execute<{ id: string; username: string }>(sql`SELECT id, username FROM captain_accounts WHERE username_key NOT LIKE '~%' AND id IN (${sql.join(people.slice(i, i + 500).map((id) => sql`${id}::uuid`), sql`, `)})`)).rows) names.set(r.id, r.username);
  const trades = tradeSigns(meetings.filter((m) => names.has(m.p1) && names.has(m.p2)), (id) => names.get(id) ?? "Another player"); mem.trades = trades; mem.broken = broken;
  for (const [who, L] of trades) signs.set(who, [...(signs.get(who) ?? []), ...L]);
  const verdicts = [...signs].map(([id, L]) => ({ id, v: judge(L)! })).sort((a, b) => b.v.score - a.v.score).slice(0, 300);
  // Only totals, never names or answers: enough to see whether the rules fit how people really play.
  console.log(`[fair-play] ${seen.size} matches, ${answers.size} players, ${[...answers.values()].reduce((t, L) => t + L.length, 0)} answers, days ignored: ${[...broken].join(" ") || "none"}, found: ${JSON.stringify(verdicts.flatMap((x) => x.v.signs).reduce<Record<string, number>>((o, x) => { const k = `${x.kind}:${x.strength}`; o[k] = (o[k] ?? 0) + 1; return o; }, {}))}, ${Date.now() - started} ms`);
  if (!verdicts.length) return [];
  const told = new Map((await db.execute<{ id: string; n: number }>(sql`SELECT target_id AS id, count(DISTINCT reporter_id)::int AS n FROM player_reports WHERE resolved_at IS NULL GROUP BY target_id`)).rows.map((r) => [r.id, Number(r.n)]));
  const who = new Map((await db.execute<{ id: string; username: string; equipped_character: string; points: number | null; banned: boolean }>(sql`
    SELECT a.id, a.username, a.equipped_character, p.points, EXISTS (SELECT 1 FROM ranked_bans b WHERE b.account_id = a.id) AS banned
    FROM captain_accounts a LEFT JOIN ranked_profiles p ON p.account_id = a.id WHERE a.id IN (${sql.join(verdicts.map((x) => sql`${x.id}::uuid`), sql`, `)}) AND a.username_key NOT LIKE '~%'`)).rows.map((r) => [r.id, r]));
  return verdicts.flatMap(({ id, v }): FairPlayFlag[] => {
    const r = who.get(id), m = played.get(id); if (!r || r.banned) return [];
    return [{ accountId: id, username: r.username, characterId: isCharacterId(r.equipped_character) ? r.equipped_character : "luffy", points: Number(r.points ?? 0), banned: false, level: v.level, reasons: v.signs.map(({ text, proof }) => ({ text, proof })), matches: m?.matches ?? 0, lastSeenAt: new Date(m?.last ?? Date.now()).toISOString(), reports: told.get(id) ?? 0 }];
  }).slice(0, 100);
}

/** What the last check found about everybody, for the player lookup. */
export const lastCheck = () => ({ trades: mem.trades ?? new Map<string, Sign[]>(), broken: mem.broken ?? new Set<string>() });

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
