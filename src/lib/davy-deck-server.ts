import { sql } from "drizzle-orm";
import { db } from "@/db";
import { RequestProblem } from "@/lib/account-server";
import { JOBS, PIRATES, type Rarity } from "@/data/davy-roster";
import { bestDeck, dealLocker, dealPack, DECK_SLOTS, HIDE_MS, isCrew, isDeck, loanDeck, LOCKER_MS, rarest, repairDeck, STARTER_PACKS, TOP, topHeavy, type DeckState, type LockerView, type PlunderView } from "@/lib/davy-deck";
import { BOSS_TRIES, bossCrew, bossLeaves, bossOf, bossWeek, type BossView } from "@/lib/davy-boss";
import { lockerAnswers, lockerJudge, lockerQuestion } from "@/lib/davy-locker";

/** Where Davy Back crews, decks and stolen pirates are kept. */
let ready: Promise<unknown> | null = null, up = false;
export const ensureDeckTables = () => (ready ??= db.execute(sql`
  CREATE TABLE IF NOT EXISTS davy_captains (
    account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
    opened smallint NOT NULL DEFAULT 0,
    equipped smallint,
    offer jsonb,
    updated_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS davy_crew (
    account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
    pirate varchar(48) NOT NULL,
    n smallint NOT NULL DEFAULT 1 CHECK (n > 0),
    from_name varchar(40),
    got_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (account_id, pirate)
  );
  CREATE TABLE IF NOT EXISTS davy_decks (
    account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
    slot smallint NOT NULL,
    name varchar(24) NOT NULL,
    pirates jsonb NOT NULL,
    PRIMARY KEY (account_id, slot)
  );
  CREATE TABLE IF NOT EXISTS davy_plunder (
    match_id uuid PRIMARY KEY REFERENCES ranked_matches(id) ON DELETE CASCADE,
    winner uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
    loser uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
    cards jsonb NOT NULL,
    hidden varchar(48),
    taken varchar(48),
    created_at timestamptz NOT NULL DEFAULT now(),
    done_at timestamptz
  );
  CREATE INDEX IF NOT EXISTS davy_plunder_winner_idx ON davy_plunder(winner, created_at DESC);
  CREATE INDEX IF NOT EXISTS davy_plunder_loser_idx ON davy_plunder(loser, created_at DESC);
  CREATE TABLE IF NOT EXISTS davy_locker (
    match_id uuid PRIMARY KEY REFERENCES ranked_matches(id) ON DELETE CASCADE,
    account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
    beaten uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
    question varchar(80),
    asked_at timestamptz,
    cards jsonb,
    taken varchar(48),
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS davy_locker_account_idx ON davy_locker(account_id, created_at DESC);
  CREATE TABLE IF NOT EXISTS davy_boss_runs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
    boss varchar(48) NOT NULL,
    week integer NOT NULL,
    started_at timestamptz NOT NULL DEFAULT now(),
    finished_at timestamptz,
    won boolean NOT NULL DEFAULT false
  );
  CREATE INDEX IF NOT EXISTS davy_boss_runs_account_idx ON davy_boss_runs(account_id, started_at DESC);
  ALTER TABLE davy_locker ENABLE ROW LEVEL SECURITY;
  ALTER TABLE davy_boss_runs ENABLE ROW LEVEL SECURITY;
  ALTER TABLE davy_captains ENABLE ROW LEVEL SECURITY;
  ALTER TABLE davy_crew ENABLE ROW LEVEL SECURITY;
  ALTER TABLE davy_decks ENABLE ROW LEVEL SECURITY;
  ALTER TABLE davy_plunder ENABLE ROW LEVEL SECURITY
`).then(() => { up = true; }).catch((e) => { ready = null; throw e; }));

type Run = Pick<typeof db, "execute">;
type Offer = NonNullable<DeckState["offer"]>;
interface Row extends Record<string, unknown> { opened: number; equipped: number | null; offer: Offer | null }
/** The shortest fight with a boss crew that can be a win, and the longest one may stay open. */
const BOSS_MIN_MS = 150_000, BOSS_MAX_MS = 60 * 60_000;
const DAY = 86_400_000, UUID = /^[0-9a-f-]{36}$/i;

/** Takes the captain's own line, so two taps at once can't open the same pack twice. */
async function hold(tx: Run, id: string): Promise<Row> {
  await tx.execute(sql`INSERT INTO davy_captains (account_id) VALUES (${id}::uuid) ON CONFLICT DO NOTHING`);
  return (await tx.execute<Row>(sql`SELECT opened, equipped, offer FROM davy_captains WHERE account_id = ${id}::uuid FOR UPDATE`)).rows[0];
}
const crewOf = async (tx: Run, id: string) => new Set((await tx.execute<{ pirate: string }>(sql`SELECT pirate FROM davy_crew WHERE account_id = ${id}::uuid`)).rows.map((r) => r.pirate).filter((p) => PIRATES.has(p)));
const add = (tx: Run, id: string, pirate: string, from: string | null) => tx.execute(sql`INSERT INTO davy_crew (account_id, pirate, from_name) VALUES (${id}::uuid, ${pirate}, ${from}) ON CONFLICT (account_id, pirate) DO UPDATE SET n = davy_crew.n + 1, from_name = coalesce(excluded.from_name, davy_crew.from_name), got_at = now()`);
/** A job a deck can't fill, once the starting packs are done. Two jobs with only a Mythic between them count, since a deck brings one. */
const gap = (crew: ReadonlySet<string>) => (bestDeck(crew) ? null : JOBS.find((j) => ![...crew].some((id) => PIRATES.get(id)!.job === j)) ?? JOBS.find((j) => ![...crew].some((id) => PIRATES.get(id)!.job === j && !TOP.includes(PIRATES.get(id)!.rarity))) ?? null);

/** An answer still counts this long after the clock, for a slow connection. */
const LATE = 2500;
interface Lock extends Record<string, unknown> { match: string; name: string; question: string | null; age: number | null; cards: string[] | null; taken: string | null }
const lockOf = async (tx: Run, id: string, hold = false): Promise<Lock | null> => (await tx.execute<Lock>(sql`SELECT l.match_id AS match, a.username AS name, l.question, (extract(epoch FROM now() - l.asked_at) * 1000)::float8 AS age, l.cards, l.taken FROM davy_locker l JOIN captain_accounts a ON a.id = l.beaten WHERE l.account_id = ${id}::uuid AND l.taken IS NULL AND l.created_at > now() - interval '2 days' AND (l.cards IS NOT NULL OR l.asked_at IS NULL OR l.asked_at > now() - interval '10 minutes') ORDER BY l.created_at DESC LIMIT 1 ${hold ? sql`FOR UPDATE OF l` : sql``}`)).rows[0] ?? null;
function lockView(l: Lock | null, said: LockerView["said"] = null): LockerView | null {
  if (!l) return null; const age = Number(l.age ?? 0), stage = l.cards ? "open" as const : l.question === null ? "sealed" as const : age > LOCKER_MS + LATE ? "sunk" as const : "asked" as const;
  return { match: l.match, from: l.name, stage, question: l.question && (lockerQuestion(l.question)?.prompt ?? null), left: stage === "asked" ? Math.max(0, LOCKER_MS - age) : 0, cards: l.cards ?? [], said, could: stage === "sunk" ? lockerAnswers(l.question!) : [] };
}
async function bossOfDay(tx: Run, id: string): Promise<BossView> {
  const week = bossWeek(), { rows: [r] } = await tx.execute<{ today: number; won: boolean }>(sql`SELECT count(*) FILTER (WHERE (started_at AT TIME ZONE 'America/New_York')::date = (now() AT TIME ZONE 'America/New_York')::date)::int AS today, coalesce(bool_or(won AND week = ${week}), false) AS won FROM davy_boss_runs WHERE account_id = ${id}::uuid`);
  return { id: bossOf(week).id, week, ends: bossLeaves(week), left: Math.max(0, BOSS_TRIES - r.today), won: r.won };
}

/** Who can't be taken: whoever they chose, or their rarest once the time is up. Null while they can still choose. */
const safe = (cards: readonly string[], hidden: string | null, age: number) => hidden ?? (age >= HIDE_MS ? rarest(cards) : null);

async function read(tx: Run, id: string, said: LockerView["said"] = null): Promise<DeckState> {
  const [cap, crew, decks, loot, news, lock, boss] = [
    await tx.execute<Row>(sql`SELECT opened, equipped, offer FROM davy_captains WHERE account_id = ${id}::uuid`),
    await tx.execute<{ pirate: string; n: number; from_name: string | null; at: number }>(sql`SELECT pirate, n, from_name, (extract(epoch FROM got_at) * 1000)::float8 AS at FROM davy_crew WHERE account_id = ${id}::uuid`),
    await tx.execute<{ slot: number; name: string; pirates: string[] }>(sql`SELECT slot, name, pirates FROM davy_decks WHERE account_id = ${id}::uuid ORDER BY slot`),
    await tx.execute<{ match: string; name: string; cards: string[]; hidden: string | null; still: string[]; at: number }>(sql`SELECT p.match_id AS match, a.username AS name, p.cards, p.hidden, (extract(epoch FROM p.created_at) * 1000)::float8 AS at,
      ARRAY(SELECT c.pirate FROM davy_crew c WHERE c.account_id = p.loser) AS still FROM davy_plunder p JOIN captain_accounts a ON a.id = p.loser
      WHERE p.winner = ${id}::uuid AND p.done_at IS NULL AND p.created_at > now() - interval '2 days' AND (p.hidden IS NOT NULL OR p.created_at < now() - ${HIDE_MS / 1000}::float8 * interval '1 second') ORDER BY p.created_at DESC LIMIT 5`),
    await tx.execute<{ pirate: string; name: string; gained: boolean; at: number }>(sql`SELECT p.taken AS pirate, a.username AS name, (p.winner = ${id}::uuid) AS gained, (extract(epoch FROM p.done_at) * 1000)::float8 AS at
      FROM davy_plunder p JOIN captain_accounts a ON a.id = CASE WHEN p.winner = ${id}::uuid THEN p.loser ELSE p.winner END
      WHERE (p.winner = ${id}::uuid OR p.loser = ${id}::uuid) AND p.taken IS NOT NULL ORDER BY p.done_at DESC LIMIT 8`),
    await lockOf(tx, id), await bossOfDay(tx, id),
  ];
  const c = cap.rows[0] ?? { opened: 0, equipped: null, offer: null }, mine = crew.rows.filter((r) => PIRATES.has(r.pirate)), owned = new Set(mine.map((r) => r.pirate)), starting = c.opened < STARTER_PACKS.length, hole = starting ? null : gap(owned);
  return {
    crew: mine.map((r) => ({ id: r.pirate, n: r.n, from: r.from_name, at: Number(r.at) })), decks: decks.rows, equipped: c.equipped,
    packs: starting ? STARTER_PACKS.slice(c.opened) : hole || c.offer ? ["common"] : [], offer: c.offer, starting, locker: lockView(lock, said), boss,
    plunder: loot.rows.map((r) => { const cards = r.cards.filter((x) => r.still.includes(x)); return { match: r.match, from: r.name, cards, hidden: safe(cards, r.hidden, HIDE_MS), at: Number(r.at) }; }).filter((p) => p.cards.some((c) => c !== p.hidden)),
    news: news.rows.map((r) => ({ pirate: r.pirate, by: r.name, gained: r.gained, at: Number(r.at) })).filter((r) => PIRATES.has(r.pirate)),
  };
}
export async function readDecks(id: string): Promise<DeckState> { await ensureDeckTables(); return read(db, id); }

/** Swaps out anybody a captain no longer has from every deck they saved. A deck that can't be filled is kept, and can't be used until a pack fills it. */
async function mend(tx: Run, id: string, crew: ReadonlySet<string>) {
  const { rows } = await tx.execute<{ slot: number; pirates: string[] }>(sql`SELECT slot, pirates FROM davy_decks WHERE account_id = ${id}::uuid FOR UPDATE`);
  for (const d of rows) { if (d.pirates.every((p) => crew.has(p)) && isDeck(d.pirates)) continue; const to = repairDeck(d.pirates, crew); if (to) await tx.execute(sql`UPDATE davy_decks SET pirates = ${JSON.stringify(to)}::jsonb WHERE account_id = ${id}::uuid AND slot = ${d.slot}`); }
}
/** The first deck is made and equipped as soon as there is somebody for every job. */
async function firstDeck(tx: Run, id: string, crew: ReadonlySet<string>) {
  const { rows } = await tx.execute(sql`SELECT 1 FROM davy_decks WHERE account_id = ${id}::uuid LIMIT 1`), best = rows.length ? null : bestDeck(crew); if (!best) return;
  await tx.execute(sql`INSERT INTO davy_decks (account_id, slot, name, pirates) VALUES (${id}::uuid, 0, 'First Crew', ${JSON.stringify(best)}::jsonb) ON CONFLICT DO NOTHING`);
  await tx.execute(sql`UPDATE davy_captains SET equipped = 0 WHERE account_id = ${id}::uuid AND equipped IS NULL`);
}

export async function deckAction(id: string, body: Record<string, unknown>): Promise<DeckState> {
  await ensureDeckTables();
  return db.transaction(async (tx) => {
    let said: LockerView["said"] = null, run: DeckState["run"]; const c = await hold(tx, id), starting = c.opened < STARTER_PACKS.length;
    if (body.action === "open") {
      if (!c.offer) {
        const crew = await crewOf(tx, id), hole = starting ? null : gap(crew); if (!starting && !hole) throw new RequestProblem(409, "You have no packs to open.");
        const rarity: Rarity = starting ? STARTER_PACKS[c.opened] : "common", offer: Offer = { rarity, cards: dealPack(rarity, crew, starting ? STARTER_PACKS.length - c.opened - 1 : 0), rescue: hole };
        // Saved before it is shown: closing the page and coming back deals the same three.
        await tx.execute(sql`UPDATE davy_captains SET offer = ${JSON.stringify(offer)}::jsonb, updated_at = now() WHERE account_id = ${id}::uuid`);
      }
    } else if (body.action === "choose") {
      if (!c.offer || typeof body.pirate !== "string" || !c.offer.cards.includes(body.pirate)) throw new RequestProblem(409, "That card isn't in this pack.");
      await add(tx, id, body.pirate, null);
      await tx.execute(sql`UPDATE davy_captains SET offer = NULL, opened = opened + ${starting ? 1 : 0}, updated_at = now() WHERE account_id = ${id}::uuid`);
      const crew = await crewOf(tx, id); await mend(tx, id, crew); if (!starting || c.opened + 1 >= STARTER_PACKS.length) await firstDeck(tx, id, crew);
    } else if (body.action === "save") {
      const slot = Number(body.slot), crew = await crewOf(tx, id), name = typeof body.name === "string" ? body.name.replace(/[^\p{L}\p{N} '&!.-]/gu, "").trim().slice(0, 18) : "";
      if (!Number.isInteger(slot) || slot < 0 || slot >= DECK_SLOTS) throw new RequestProblem(400, "Pick a deck to save."); if (starting) throw new RequestProblem(409, "Open your starting packs first.");
      if (isCrew(body.pirates) && topHeavy(body.pirates)) throw new RequestProblem(409, `A deck can only bring one ${topHeavy(body.pirates) === "mythic" ? "Mythic" : "Celestial"}.`);
      if (!isDeck(body.pirates) || !body.pirates.every((p) => crew.has(p))) throw new RequestProblem(409, "A deck needs five of your own pirates, one for every role.");
      const order = JOBS.map((j) => (body.pirates as string[]).find((p) => PIRATES.get(p)!.job === j)!);
      await tx.execute(sql`INSERT INTO davy_decks (account_id, slot, name, pirates) VALUES (${id}::uuid, ${slot}, ${name || `Crew ${slot + 1}`}, ${JSON.stringify(order)}::jsonb) ON CONFLICT (account_id, slot) DO UPDATE SET name = excluded.name, pirates = excluded.pirates`);
      if (body.equip === true || c.equipped === null) await tx.execute(sql`UPDATE davy_captains SET equipped = ${slot} WHERE account_id = ${id}::uuid`);
    } else if (body.action === "equip") {
      const { rows } = await tx.execute(sql`UPDATE davy_captains SET equipped = d.slot FROM davy_decks d WHERE davy_captains.account_id = ${id}::uuid AND d.account_id = davy_captains.account_id AND d.slot = ${Number(body.slot) | 0} RETURNING d.slot`);
      if (!rows.length) throw new RequestProblem(404, "That deck is empty.");
    } else if (body.action === "steal") await steal(tx, id, body.match, body.pirate);
    else if (body.action === "hide") {
      if (typeof body.match !== "string" || !UUID.test(body.match) || typeof body.pirate !== "string") throw new RequestProblem(400, "Pick a pirate to hide.");
      const { rows } = await tx.execute(sql`UPDATE davy_plunder SET hidden = ${body.pirate} WHERE match_id = ${body.match}::uuid AND loser = ${id}::uuid AND hidden IS NULL AND taken IS NULL AND created_at > now() - ${HIDE_MS / 1000 + 2}::float8 * interval '1 second' AND cards ? ${body.pirate} RETURNING 1`);
      if (!rows.length) throw new RequestProblem(409, "Time is up. Your rarest pirate was hidden for you.");
    }
    else if (body.action === "locker-ask") {
      const l = await lockOf(tx, id, true); if (!l) throw new RequestProblem(404, "The Locker isn't here."); if (l.question === null) await tx.execute(sql`UPDATE davy_locker SET question = ${lockerQuestion()!.id}, asked_at = now() WHERE match_id = ${l.match}::uuid`);
    } else if (body.action === "locker-answer") {
      const l = await lockOf(tx, id, true); if (!l || lockView(l)!.stage !== "asked") throw new RequestProblem(409, "The Locker has already sunk."); if (typeof body.text !== "string" || !body.text.trim() || body.text.length > 80) throw new RequestProblem(400, "Type an answer.");
      const how = lockerJudge(l.question!, body.text); if (how === "opens") await tx.execute(sql`UPDATE davy_locker SET cards = ${JSON.stringify(dealLocker(await crewOf(tx, id)))}::jsonb WHERE match_id = ${l.match}::uuid`); else said = how;
    } else if (body.action === "locker-choose") {
      const l = await lockOf(tx, id, true); if (!l?.cards || typeof body.pirate !== "string" || !l.cards.includes(body.pirate)) throw new RequestProblem(409, "They aren't in the Locker.");
      await tx.execute(sql`UPDATE davy_locker SET taken = ${body.pirate} WHERE match_id = ${l.match}::uuid`); await add(tx, id, body.pirate, "Davy Jones' Locker");
    } else if (body.action === "boss-start") {
      if (starting) throw new RequestProblem(409, "Open your starting packs first."); const b = await bossOfDay(tx, id); if (b.won) throw new RequestProblem(409, "You already beat this crew. A new one sails in on Monday."); if (!b.left) throw new RequestProblem(403, "You have used today's tries. Come back tomorrow.");
      const [mine] = await decksForMatch(tx, [id]); if (mine.borrowed) throw new RequestProblem(409, "Equip a deck of your own first.");
      const { rows: [r] } = await tx.execute<{ id: string }>(sql`INSERT INTO davy_boss_runs (account_id, boss, week) VALUES (${id}::uuid, ${b.id}, ${b.week}) RETURNING id`); run = { id: r.id, crews: { you: mine.pirates, foe: bossCrew(b.id)! }, borrowed: false };
    } else if (body.action === "boss-end") {
      if (typeof body.run !== "string" || !UUID.test(body.run)) throw new RequestProblem(400, "Start the fight first.");
      const { rows: [r] } = await tx.execute<{ boss: string; week: number; done: boolean; age: number }>(sql`SELECT boss, week, finished_at IS NOT NULL AS done, (extract(epoch FROM now() - started_at) * 1000)::float8 AS age FROM davy_boss_runs WHERE id = ${body.run}::uuid AND account_id = ${id}::uuid FOR UPDATE`); if (!r) throw new RequestProblem(404, "That fight wasn't found.");
      if (!r.done) {
        const won = body.won === true; if (won && (Number(r.age) < BOSS_MIN_MS || Number(r.age) > BOSS_MAX_MS)) throw new RequestProblem(409, "That fight can't be counted.");
        const { rows: [had] } = await tx.execute(sql`SELECT 1 FROM davy_boss_runs WHERE account_id = ${id}::uuid AND week = ${r.week} AND won LIMIT 1`); await tx.execute(sql`UPDATE davy_boss_runs SET finished_at = now(), won = ${won} WHERE id = ${body.run}::uuid`); if (won && !had) await add(tx, id, r.boss, "the weekly boss crew");
      }
    } else throw new RequestProblem(400, "Unknown action.");
    return { ...(await read(tx, id, said)), ...(run ? { run } : {}) };
  });
}

/** The winner takes one pirate out of the beaten crew. The other captain really loses them. */
async function steal(tx: Run, winner: string, match: unknown, pirate: unknown) {
  if (typeof match !== "string" || !UUID.test(match) || typeof pirate !== "string") throw new RequestProblem(400, "Pick a pirate to take.");
  const { rows: [p] } = await tx.execute<{ loser: string; cards: string[]; hidden: string | null; taken: string | null; name: string; age: number }>(sql`SELECT p.loser, p.cards, p.hidden, p.taken, a.username AS name, (extract(epoch FROM now() - p.created_at) * 1000)::float8 AS age FROM davy_plunder p JOIN captain_accounts a ON a.id = p.loser WHERE p.match_id = ${match}::uuid AND p.winner = ${winner}::uuid FOR UPDATE OF p`);
  if (!p) throw new RequestProblem(404, "There is nobody to take from that match."); if (p.taken) throw new RequestProblem(409, "You already took somebody from that crew."); if (Number(p.age) > 2 * DAY) throw new RequestProblem(409, "That crew has sailed away.");
  if (!p.cards.includes(pirate)) throw new RequestProblem(409, "They weren't in that crew.");
  // The beaten captain's own time to choose is a little longer here than on the clock, so a late answer still counts.
  const theirs = await crewOf(tx, p.loser), hid = safe(p.cards.filter((c) => theirs.has(c)), p.hidden, Number(p.age) - 2000); if (!hid) throw new RequestProblem(409, `${p.name} is still hiding somebody. Give them a moment.`); if (hid === pirate) throw new RequestProblem(409, "That one is hidden. Pick another.");
  // One less for them. Nobody can be taken twice, even by two winners at the same moment.
  const gone = await tx.execute(sql`WITH down AS (UPDATE davy_crew SET n = n - 1 WHERE account_id = ${p.loser}::uuid AND pirate = ${pirate} AND n > 1 RETURNING 1), out AS (DELETE FROM davy_crew WHERE account_id = ${p.loser}::uuid AND pirate = ${pirate} AND n = 1 RETURNING 1) SELECT 1 FROM down UNION ALL SELECT 1 FROM out`);
  if (!gone.rows.length) throw new RequestProblem(409, "Somebody else already took them. Pick another.");
  await add(tx, winner, pirate, p.name); await tx.execute(sql`UPDATE davy_plunder SET hidden = ${hid}, taken = ${pirate}, done_at = now() WHERE match_id = ${match}::uuid`);
  await mend(tx, p.loser, await crewOf(tx, p.loser)); await mend(tx, winner, await crewOf(tx, winner));
}

/** The crews for a match that is about to open. Anybody without a usable deck borrows one. */
export async function decksForMatch(tx: Run, ids: readonly (string | null)[]): Promise<{ pirates: string[]; borrowed: boolean }[]> {
  // Never made in here: the match is locked, and making them could wait on it forever. They are made before a vote is taken.
  const out: { pirates: string[]; borrowed: boolean }[] = [];
  for (const id of ids) {
    const { rows: [d] } = id && up ? await tx.execute<{ pirates: string[] }>(sql`SELECT d.pirates FROM davy_captains c JOIN davy_decks d ON d.account_id = c.account_id AND d.slot = c.equipped WHERE c.account_id = ${id}::uuid`) : { rows: [] };
    const ok = !!d && isDeck(d.pirates) && (await crewOf(tx, id!).then((c) => d.pirates.every((p) => c.has(p))));
    out.push(ok ? { pirates: d.pirates, borrowed: false } : { pirates: loanDeck(), borrowed: true });
  }
  return out;
}
/** Leaves the beaten crew waiting for the winner to choose from. Once a day between the same two captains, so nobody can empty a friend's or a second account's crew. */
export const openPlunder = (tx: Run, match: string, winner: string, loser: string, cards: readonly string[]) => tx.execute(sql`INSERT INTO davy_plunder (match_id, winner, loser, cards) SELECT ${match}::uuid, ${winner}::uuid, ${loser}::uuid, ${JSON.stringify(cards)}::jsonb WHERE NOT EXISTS (SELECT 1 FROM davy_plunder WHERE winner = ${winner}::uuid AND loser = ${loser}::uuid AND created_at > now() - interval '1 day') ON CONFLICT DO NOTHING`);
/** Raises Davy Jones' Locker for a captain who won all three events and the final. Once a day at most, however many they sweep. */
export const openLocker = (tx: Run, match: string, winner: string, loser: string) => tx.execute(sql`INSERT INTO davy_locker (match_id, account_id, beaten) SELECT ${match}::uuid, ${winner}::uuid, ${loser}::uuid WHERE NOT EXISTS (SELECT 1 FROM davy_locker WHERE account_id = ${winner}::uuid AND created_at > now() - interval '20 hours') ON CONFLICT DO NOTHING`);
/** How one match's plunder stands, for either captain. */
export async function readPlunder(id: string, match: string): Promise<PlunderView | null> {
  await ensureDeckTables(); if (!UUID.test(match)) return null;
  const { rows: [p] } = await db.execute<{ winner: string; cards: string[]; hidden: string | null; taken: string | null; rival: string; still: string[]; age: number }>(sql`SELECT p.winner, p.cards, p.hidden, p.taken, a.username AS rival, (extract(epoch FROM now() - p.created_at) * 1000)::float8 AS age, ARRAY(SELECT c.pirate FROM davy_crew c WHERE c.account_id = p.loser) AS still FROM davy_plunder p JOIN captain_accounts a ON a.id = CASE WHEN p.winner = ${id}::uuid THEN p.loser ELSE p.winner END WHERE p.match_id = ${match}::uuid AND (p.winner = ${id}::uuid OR p.loser = ${id}::uuid)`);
  if (!p) return null; const won = p.winner === id, age = Number(p.age), cards = p.taken ? p.cards : p.cards.filter((c) => p.still.includes(c));
  // The winner waits the same two seconds longer that a late answer is given.
  return { won, rival: p.rival, cards, hidden: safe(cards, p.hidden, won ? age - 2000 : age), left: Math.max(0, HIDE_MS - age), taken: p.taken };
}
