import { sql } from "drizzle-orm";
import { db } from "@/db";
import { RequestProblem } from "./account-server";
import { ensureArenaTables } from "./arena-tables";
import { ensureColosseumTables } from "./colosseum-server";
import type { BlockId } from "./colosseum";
import { getQuestionById } from "./daily";
import { getRankedQuestion } from "./ranked-questions";
import type { RankedMatchState, RankedPlayerCard, RankedRoundPick } from "./ranked-types";
import { WATCH_DELAY_MS, type WatchCard, type WatchMode, type WatchMove, type WatchPick, type WatchSide, type WatchView } from "./watch";

const rankedQuestion = (id: string) => getRankedQuestion(id) ?? getQuestionById(id);
const uuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v), LIST_MS = 3000, LOOK_MS = 900;
type Stand = { account_id: string; points: number; place: number; block: BlockId; finalist: boolean };
const mode = (s: RankedMatchState, now: number): WatchMode | null => (s.vote && now < (s.vote.opensAt ?? Infinity) ? null : ((s.gameMode as WatchMode | undefined) ?? "classic"));
const side = (c: RankedPlayerCard, t?: Stand): WatchSide => ({ username: c.username, characterId: c.characterId, rank: c.rankTier, rankName: c.rankName, ...(t ? { points: t.points, place: t.place, block: t.block } : {}) });

/** Where everyone stands in the half that is being fought right now. Nothing outside the tournament. */
let stands: { at: number; map: Map<string, Stand> } | null = null;
async function standings(): Promise<Map<string, Stand>> {
  if (stands && Date.now() - stands.at < 5000) return stands.map; await ensureColosseumTables();
  const { rows } = await db.execute<Stand>(sql`
    WITH e AS (SELECT CASE WHEN now() < finals_at THEN 1 ELSE 2 END AS stage FROM corrida_event WHERE id = 1 AND now() >= starts_at AND now() < ends_at)
    SELECT s.account_id, s.points::int AS points, c.block, c.finalist AND e.stage = 2 AS finalist, row_number() OVER (PARTITION BY CASE WHEN e.stage = 1 THEN c.block END ORDER BY s.points DESC, s.scored_at ASC, s.account_id)::int AS place
    FROM e JOIN corrida_scores s ON s.stage = e.stage JOIN corrida_captains c ON c.account_id = s.account_id WHERE s.points > 0 OR (e.stage = 2 AND c.finalist)`);
  stands = { at: Date.now(), map: new Map(rows.map((r) => [r.account_id, r])) }; return stands.map;
}
/** Who is looking at what. It only has to be roughly right, so it is not written down anywhere. */
const crowd = new Map<string, Map<string, number>>();
const watching = (id: string) => { const m = crowd.get(id); if (!m) return 0; const old = Date.now() - 12_000; for (const [k, t] of m) if (t < old) m.delete(k); if (!m.size) crowd.delete(id); return m.size; };

type Row = { id: string; player1_id: string; player2_id: string; state: RankedMatchState; began: number };
let list: { at: number; cards: Promise<WatchCard[]> } | null = null;
/** Every ranked battle between two captains that is going on, the finals first and then by how high they stand. Bot and friendly battles stay private. */
export function liveBattles(): Promise<WatchCard[]> {
  if (list && Date.now() - list.at < LIST_MS) return list.cards.then((L) => L.map((c) => ({ ...c, watching: watching(c.id) })));
  const cards = (async () => {
    await ensureArenaTables(); const now = Date.now(), at = await standings().catch(() => new Map<string, Stand>());
    const { rows } = await db.execute<Row>(sql`
      SELECT m.id, m.player1_id, m.player2_id, m.state - 'questionIds' - 'rounds' AS state, (extract(epoch FROM m.created_at) * 1000)::float8 AS began FROM ranked_matches m
      WHERE m.status = 'active' AND m.created_at > now() - interval '40 minutes' AND coalesce(m.state->>'mode', 'ranked') = 'ranked'
        AND (m.updated_at > now() - interval '75 seconds' OR EXISTS (SELECT 1 FROM arena_seats a WHERE a.match_id = m.id AND a.seen_at > now() - interval '30 seconds'))
      ORDER BY m.created_at DESC LIMIT 60`);
    const weight = (c: WatchCard) => (c.final ? 1e6 : 0) + (c.p1.points ?? 0) + (c.p2.points ?? 0);
    return rows.map((r): WatchCard => { const a = at.get(r.player1_id), b = at.get(r.player2_id), m = mode(r.state, now); return { id: r.id, mode: m, p1: side(r.state.p1, a), p2: side(r.state.p2, b), final: !!a?.finalist && !!b?.finalist, lives: m === "classic" ? [r.state.p1.lives, r.state.p2.lives] : null, since: r.began, watching: watching(r.id) }; }).sort((x, y) => weight(y) - weight(x)).slice(0, 24);
  })(); list = { at: Date.now(), cards }; cards.catch(() => { list = null; }); return cards;
}

/** Only what there is to see. What the two screens settle between themselves is left out. */
const SEEN: Record<string, readonly string[]> = { eye: ["hp", "of", "round", "q", "fruit", "awake", "event", "side"], hit: ["t", "tier", "amt", "kind", "crit"], ult: ["id"], row: ["name", "tier"], push: ["name", "tier", "blast"], pass: ["name", "tier"], blast: [], boom: [], dead: [], revive: [], trick: ["t"], gem: ["by"], rung: ["by"] };
const show = (d: Record<string, unknown>): WatchMove["d"] | null => { const keep = SEEN[String(d.k)]; if (!keep) return null; const o: WatchMove["d"] = { k: String(d.k) }; for (const k of keep) { const v = d[k]; if (typeof v === "string") o[k] = v.slice(0, 200); else if (typeof v === "number" || typeof v === "boolean" || Array.isArray(v)) o[k] = v; } return o; };
interface Seat { at: number; row: Row & { status: string; ended: number }; moves: WatchMove[]; /** How many rows have been read, shown or not. */ raw: number; used: number }
const seats = new Map<string, Promise<Seat>>();
async function pull(id: string, old: Seat | null): Promise<Seat> {
  const { rows: [row] } = await db.execute<Seat["row"]>(sql`SELECT id, player1_id, player2_id, status, state, (extract(epoch FROM created_at) * 1000)::float8 AS began, (extract(epoch FROM updated_at) * 1000)::float8 AS ended FROM ranked_matches WHERE id = ${id}::uuid AND coalesce(state->>'mode', 'ranked') = 'ranked'`);
  if (!row) throw new RequestProblem(404, "This battle isn't on any more."); let moves = old?.moves ?? [];
  if (row.state.arena) {
    // Old enough that nothing can still slip in before it, so the order never changes once it has been handed out.
    const { rows } = await db.execute<{ role: "p1" | "p2"; t: number; body: Record<string, unknown> }>(sql`SELECT role, (extract(epoch FROM created_at) * 1000)::float8 AS t, body FROM arena_moves WHERE match_id = ${id}::uuid AND created_at < now() - ${WATCH_DELAY_MS} * interval '1 millisecond' ORDER BY created_at, role, n OFFSET ${old?.raw ?? 0}`);
    moves = [...moves, ...rows.flatMap((r) => { const d = show(r.body); return d ? [{ r: r.role, t: r.t, d }] : []; })]; return { at: Date.now(), row, moves, raw: (old?.raw ?? 0) + rows.length, used: Date.now() };
  }
  return { at: Date.now(), row, moves, raw: 0, used: Date.now() };
}
async function seat(id: string): Promise<Seat> {
  const have = seats.get(id), now = Date.now(); let s: Seat | null = null; if (have) { s = await have.catch(() => null); if (s) { s.used = now; if (now - s.at < LOOK_MS || (s.row.status !== "active" && now - s.at < 20_000 && now - s.row.ended > WATCH_DELAY_MS + 3000)) return s; } if (seats.get(id) !== have) return seats.get(id)!; }
  const p = pull(id, s); seats.set(id, p); p.catch(() => seats.delete(id)); if (seats.size > 60) for (const [k, q] of seats) if (k !== id) void q.then((x) => { if (now - x.used > 60_000) seats.delete(k); }, () => undefined); return p;
}
export async function watchBattle(id: string, from: number, who: string): Promise<WatchView> {
  if (!uuid(id)) throw new RequestProblem(400, "Invalid battle."); await ensureArenaTables(); const [{ row, moves }, at] = await Promise.all([seat(id.toLowerCase()), standings().catch(() => new Map<string, Stand>())]), s = row.state, now = Date.now(), m = mode(s, now), a = at.get(row.player1_id), b = at.get(row.player2_id);
  if (who) { let c = crowd.get(id); if (!c) crowd.set(id, (c = new Map())); if (c.size < 5000) c.set(who, now); }
  const pick = (p: RankedRoundPick | null | undefined, start: number): WatchPick | null => (p ? { answer: p.answer, tier: p.tier, seconds: Math.max(0, Math.round((p.answeredAt - start) / 100) / 10) } : null), rounds: WatchView["rounds"] = [];
  if (m === "classic") for (let i = 0; i < s.questionIds.length; i++) { const r = s.rounds[i]; if (r?.resolvedAt) rounds.push({ n: i + 1, prompt: rankedQuestion(r.questionId)?.prompt ?? "", p1: pick(r.p1, r.startedAt), p2: pick(r.p2, r.startedAt), loser: r.loser ?? null, showdown: !!r.showdown }); }
  const cur = m === "classic" && row.status === "active" ? s.rounds[s.roundIndex] : null, over = row.status !== "active", told = over && (!s.arena || now - row.ended > WATCH_DELAY_MS), start = Math.max(0, Math.min(moves.length, from));
  return {
    id: row.id, mode: m, p1: side(s.p1, a), p2: side(s.p2, b), final: !!a?.finalist && !!b?.finalist, lives: m === "classic" ? [s.p1.lives, s.p2.lives] : null, since: row.began, watching: watching(id), now, phase: told ? "over" : m ? "live" : "vote", rounds,
    round: cur && !cur.resolvedAt ? { n: s.roundIndex + 1, prompt: now >= cur.startedAt ? rankedQuestion(cur.questionId)?.prompt ?? "" : "", startsAt: cur.startedAt, endsAt: Math.max(cur.p1EndsAt ?? cur.endsAt, cur.p2EndsAt ?? cur.endsAt), locked: [!!cur.p1, !!cur.p2], showdown: !!cur.showdown } : null,
    next: Math.min(moves.length, start + 300), moves: moves.slice(start, start + 300), result: told ? { winner: s.result?.outcome ?? "draw", forfeit: s.result?.reason === "forfeit" } : null,
  };
}
