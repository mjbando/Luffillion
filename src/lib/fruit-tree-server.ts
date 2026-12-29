import { sql } from "drizzle-orm";
import { db } from "@/db";
import { RequestProblem } from "@/lib/account-server";
import type { FruitId } from "@/components/ranked/roulette/data";
import { COST, dealFruits, GROWN, isBag, loanBag, STARTERS, SUN, TRACK, type SunView, type TreeState } from "@/lib/fruit-tree";

/** Where every captain's devil fruits and tree are kept. */
let ready: Promise<unknown> | null = null, up = false;
export const ensureFruitTables = () => (ready ??= db.execute(sql`
  CREATE TABLE IF NOT EXISTS fruit_trees (
    account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
    grown smallint NOT NULL DEFAULT 0,
    sun integer NOT NULL DEFAULT 0,
    offer jsonb,
    updated_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS fruit_book (
    account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
    fruit varchar(24) NOT NULL,
    slot smallint,
    got_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (account_id, fruit),
    UNIQUE (account_id, slot)
  );
  CREATE TABLE IF NOT EXISTS fruit_sunlight (
    match_id uuid NOT NULL REFERENCES ranked_matches(id) ON DELETE CASCADE,
    account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
    gained smallint NOT NULL,
    PRIMARY KEY (match_id, account_id)
  );
  ALTER TABLE fruit_trees ENABLE ROW LEVEL SECURITY;
  ALTER TABLE fruit_book ENABLE ROW LEVEL SECURITY;
  ALTER TABLE fruit_sunlight ENABLE ROW LEVEL SECURITY
`).then(() => { up = true; }).catch((e) => { ready = null; throw e; }));

type Run = Pick<typeof db, "execute">;
/** Whether the tables exist, for a server that has only just started and is already inside a match. */
const there = async (tx: Run) => (await tx.execute<{ ok: boolean }>(sql`SELECT to_regclass('fruit_book') IS NOT NULL AS ok`)).rows[0]?.ok === true;
interface Row extends Record<string, unknown> { grown: number; sun: number; offer: TreeState["offer"] }
const UUID = /^[0-9a-f-]{36}$/i;
const bookOf = async (tx: Run, id: string) => (await tx.execute<{ fruit: string; slot: number | null; at: number }>(sql`SELECT fruit, slot, (extract(epoch FROM got_at) * 1000)::float8 AS at FROM fruit_book WHERE account_id = ${id}::uuid ORDER BY got_at`)).rows.filter((r) => GROWN.includes(r.fruit as FruitId)).map((r) => ({ id: r.fruit as FruitId, slot: r.slot, at: Number(r.at) }));
const treeOf = async (tx: Run, id: string, lock = false): Promise<Row> => (await tx.execute<Row>(lock ? sql`SELECT grown, sun, offer FROM fruit_trees WHERE account_id = ${id}::uuid FOR UPDATE` : sql`SELECT grown, sun, offer FROM fruit_trees WHERE account_id = ${id}::uuid`)).rows[0] ?? { grown: 0, sun: 0, offer: null };
const stateOf = (t: Row, book: TreeState["book"]): TreeState => { const need = COST[TRACK[t.grown]] ?? 0, waiting = STARTERS.map((_, i) => i).filter((i) => !book.some((b) => b.slot === i)); return { book, waiting, offer: t.offer, next: TRACK.slice(t.grown, t.grown + 6), grown: t.grown, sun: t.sun, need, ripe: !waiting.length && need > 0 && t.sun >= need }; };
export async function readTree(id: string): Promise<TreeState> { await ensureFruitTables(); return stateOf(await treeOf(db, id), await bookOf(db, id)); }

export async function treeAction(id: string, body: Record<string, unknown>): Promise<TreeState> {
  await ensureFruitTables();
  return db.transaction(async (tx) => {
    // The captain's own line is held, so two taps at once can't wake the same fruit twice.
    await tx.execute(sql`INSERT INTO fruit_trees (account_id) VALUES (${id}::uuid) ON CONFLICT DO NOTHING`);
    const t = await treeOf(tx, id, true), book = await bookOf(tx, id), s = stateOf(t, book), owned = new Set<string>(book.map((b) => b.id));
    if (body.action === "wake") {
      // Saved before it is shown: closing the page and coming back finds the same three.
      if (!t.offer) {
        const slot = s.waiting.length ? Number(body.slot) : null; if (slot === null ? !s.ripe : !s.waiting.includes(slot)) throw new RequestProblem(409, slot === null ? "It isn't ripe yet." : "That one is already yours.");
        const rarity = slot === null ? TRACK[t.grown] : STARTERS[slot]; t.offer = { rarity, slot, fruits: dealFruits(rarity, owned) };
        await tx.execute(sql`UPDATE fruit_trees SET offer = ${JSON.stringify(t.offer)}::jsonb, updated_at = now() WHERE account_id = ${id}::uuid`);
      }
    } else if (body.action === "choose") {
      const f = body.fruit; if (!t.offer || typeof f !== "string" || !t.offer.fruits.includes(f as FruitId)) throw new RequestProblem(409, "That fruit isn't one of the three.");
      await tx.execute(sql`INSERT INTO fruit_book (account_id, fruit, slot) VALUES (${id}::uuid, ${f}, ${t.offer.slot}) ON CONFLICT DO NOTHING`);
      if (t.offer.slot === null) { t.sun = Math.max(0, t.sun - (COST[t.offer.rarity] ?? 0)); t.grown++; } t.offer = null;
      await tx.execute(sql`UPDATE fruit_trees SET offer = NULL, sun = ${t.sun}, grown = ${t.grown}, updated_at = now() WHERE account_id = ${id}::uuid`);
      return stateOf(t, await bookOf(tx, id));
    } else throw new RequestProblem(400, "Unknown action.");
    return stateOf(t, book);
  });
}

/** The fruits for a match that is about to open. Anybody who hasn't woken all eight of their own is lent eight. Runs inside the match's lock, so it never makes tables. */
export async function bagsForMatch(tx: Run, ids: readonly (string | null)[]): Promise<{ fruits: string[]; borrowed: boolean }[]> {
  const out: { fruits: string[]; borrowed: boolean }[] = [];
  for (const id of ids) { const book = id && (up ||= await there(tx)) ? (await bookOf(tx, id)).map((b) => b.id) : [], ok = isBag(book); out.push({ fruits: ok ? book : loanBag(), borrowed: !ok }); }
  return out;
}
/** Sunlight for a finished ranked match. Written once a match, whatever happens. */
export async function shine(tx: Run, match: string, who: readonly { id: string; how: keyof typeof SUN }[]) {
  for (const { id, how } of who) await tx.execute(sql`WITH g AS (INSERT INTO fruit_sunlight (match_id, account_id, gained) VALUES (${match}::uuid, ${id}::uuid, ${SUN[how]}) ON CONFLICT DO NOTHING RETURNING account_id, gained)
    INSERT INTO fruit_trees (account_id, sun) SELECT account_id, gained FROM g ON CONFLICT (account_id) DO UPDATE SET sun = fruit_trees.sun + excluded.sun, updated_at = now()`);
}
/** What one match gave a captain's tree. */
export async function readSun(id: string, match: string): Promise<SunView | null> {
  await ensureFruitTables(); if (!UUID.test(match)) return null;
  const { rows: [g] } = await db.execute<{ gained: number }>(sql`SELECT gained FROM fruit_sunlight WHERE match_id = ${match}::uuid AND account_id = ${id}::uuid`), s = await readTree(id);
  return { gained: g?.gained ?? 0, sun: s.sun, need: s.need, ripe: s.ripe, next: s.next[0] ?? null, starting: s.waiting.length > 0 };
}
