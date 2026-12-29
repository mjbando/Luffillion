import { sql } from "drizzle-orm";
import { db } from "@/db";
import { RequestProblem } from "@/lib/account-server";
import { JOBS, PIRATES, type Rarity } from "@/data/davy-roster";
import { bestDeck, dealLocker, dealPack, DECK_SLOTS, FORGE, forged, forgeProblem, HIDE_MS, isCrew, isDeck, isShopPack, loanDeck, LOCKER_MS, lockerRarity, PACK_PRICES, rarest, repairDeck, STARTER_PACKS, TOP, topHeavy, type DeckState, type LockerView, type PlunderView, type ShopPack } from "@/lib/davy-deck";
import { msUntilNextDay, todayKey } from "@/lib/daily";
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
  ALTER TABLE davy_captains ADD COLUMN IF NOT EXISTS bought jsonb NOT NULL DEFAULT '[]'::jsonb;
  CREATE TABLE IF NOT EXISTS davy_locker_days (
    account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
    day date NOT NULL,
    question varchar(80) NOT NULL,
    asked_at timestamptz NOT NULL DEFAULT now(),
    cards jsonb,
    taken varchar(48),
    PRIMARY KEY (account_id, day)
  );
  CREATE TABLE IF NOT EXISTS davy_shop (
    account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
    day date NOT NULL,
    rarity varchar(16) NOT NULL,
    price integer NOT NULL,
    bought_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (account_id, day, rarity)
  );
  ALTER TABLE davy_locker_days ADD COLUMN IF NOT EXISTS tries smallint NOT NULL DEFAULT 0;
  ALTER TABLE davy_locker_days ENABLE ROW LEVEL SECURITY;
  ALTER TABLE davy_shop ENABLE ROW LEVEL SECURITY;
  ALTER TABLE davy_captains ENABLE ROW LEVEL SECURITY;
  ALTER TABLE davy_crew ENABLE ROW LEVEL SECURITY;
  ALTER TABLE davy_decks ENABLE ROW LEVEL SECURITY;
  ALTER TABLE davy_plunder ENABLE ROW LEVEL SECURITY
`).then(() => { up = true; }).catch((e) => { ready = null; throw e; }));

type Run = Pick<typeof db, "execute">;
/** Whether the tables exist, for a server that has only just started and is already inside a match. */
const there = async (tx: Run) => (await tx.execute<{ ok: boolean }>(sql`SELECT to_regclass('davy_decks') IS NOT NULL AS ok`)).rows[0]?.ok === true;
type Offer = NonNullable<DeckState["offer"]>;
interface Row extends Record<string, unknown> { opened: number; equipped: number | null; offer: Offer | null; bought: ShopPack[] }
const DAY = 86_400_000, UUID = /^[0-9a-f-]{36}$/i;

/** Takes the captain's own line, so two taps at once can't open the same pack twice. */
async function hold(tx: Run, id: string): Promise<Row> {
  await tx.execute(sql`INSERT INTO davy_captains (account_id) VALUES (${id}::uuid) ON CONFLICT DO NOTHING`);
  return (await tx.execute<Row>(sql`SELECT opened, equipped, offer, bought FROM davy_captains WHERE account_id = ${id}::uuid FOR UPDATE`)).rows[0];
}
const crewOf = async (tx: Run, id: string) => new Set((await tx.execute<{ pirate: string }>(sql`SELECT pirate FROM davy_crew WHERE account_id = ${id}::uuid`)).rows.map((r) => r.pirate).filter((p) => PIRATES.has(p)));
const add = (tx: Run, id: string, pirate: string, from: string | null) => tx.execute(sql`INSERT INTO davy_crew (account_id, pirate, from_name) VALUES (${id}::uuid, ${pirate}, ${from}) ON CONFLICT (account_id, pirate) DO UPDATE SET n = davy_crew.n + 1, from_name = coalesce(excluded.from_name, davy_crew.from_name), got_at = now()`);
/** A job a deck can't fill, once the starting packs are done. Two jobs with only a Mythic between them count, since a deck brings one. */
const gap = (crew: ReadonlySet<string>) => (bestDeck(crew) ? null : JOBS.find((j) => ![...crew].some((id) => PIRATES.get(id)!.job === j)) ?? JOBS.find((j) => ![...crew].some((id) => PIRATES.get(id)!.job === j && !TOP.includes(PIRATES.get(id)!.rarity))) ?? null);

/** What a card says about where it came from. */
const LOCKER_NAME = "Davy Jones' Locker", FORGE_NAME = "the Forge";
/** An answer still counts this long after the clock, for a slow connection. */
const LATE = 2500;
/** More than anybody can type in the time there is. */
const LOCKER_TRIES = 20;
interface Lock extends Record<string, unknown> { day: string; question: string; age: number; cards: string[] | null; taken: string | null }
/** Today's Locker, or an older one that was opened and still has somebody waiting to be chosen. Null while it is still shut. */
const lockOf = async (tx: Run, id: string, hold = false): Promise<Lock | null> => (await tx.execute<Lock>(sql`SELECT day::text AS day, question, (extract(epoch FROM now() - asked_at) * 1000)::float8 AS age, cards, taken FROM davy_locker_days WHERE account_id = ${id}::uuid AND (day = ${todayKey()}::date OR (cards IS NOT NULL AND taken IS NULL)) ORDER BY (cards IS NOT NULL AND taken IS NULL) DESC, day DESC LIMIT 1 ${hold ? sql`FOR UPDATE` : sql``}`)).rows[0] ?? null;
const dayAfter = (day: string) => new Date(Date.parse(`${day}T12:00:00Z`) + DAY).toISOString().slice(0, 10);
function lockView(l: Lock | null, said: LockerView["said"] = null): LockerView {
  const today = todayKey(), rarity = lockerRarity(l?.day ?? today), next = lockerRarity(dayAfter(today)); if (!l) return { rarity, next, stage: "sealed", question: null, left: 0, cards: [], said: null, could: [], freed: null };
  const age = Number(l.age), stage = l.taken ? "done" as const : l.cards ? "open" as const : age > LOCKER_MS + LATE ? "sunk" as const : "asked" as const;
  return { rarity, next, stage, question: lockerQuestion(l.question)?.prompt ?? null, left: stage === "asked" ? Math.max(0, LOCKER_MS - age) : 0, cards: l.cards ?? [], said, could: stage === "sunk" ? lockerAnswers(l.question) : [], freed: l.taken };
}

/** Who can't be taken: whoever they chose, or their rarest once the time is up. Null while they can still choose. */
const safe = (cards: readonly string[], hidden: string | null, age: number) => hidden ?? (age >= HIDE_MS ? rarest(cards) : null);

async function read(tx: Run, id: string, said: LockerView["said"] = null): Promise<DeckState> {
  const [cap, crew, decks, loot, news, lock, shop] = [
    await tx.execute<Row>(sql`SELECT opened, equipped, offer, bought FROM davy_captains WHERE account_id = ${id}::uuid`),
    await tx.execute<{ pirate: string; n: number; from_name: string | null; at: number }>(sql`SELECT pirate, n, from_name, (extract(epoch FROM got_at) * 1000)::float8 AS at FROM davy_crew WHERE account_id = ${id}::uuid`),
    await tx.execute<{ slot: number; name: string; pirates: string[] }>(sql`SELECT slot, name, pirates FROM davy_decks WHERE account_id = ${id}::uuid ORDER BY slot`),
    await tx.execute<{ match: string; name: string; cards: string[]; hidden: string | null; still: string[]; at: number }>(sql`SELECT p.match_id AS match, a.username AS name, p.cards, p.hidden, (extract(epoch FROM p.created_at) * 1000)::float8 AS at,
      ARRAY(SELECT c.pirate FROM davy_crew c WHERE c.account_id = p.loser) AS still FROM davy_plunder p JOIN captain_accounts a ON a.id = p.loser
      WHERE p.winner = ${id}::uuid AND p.done_at IS NULL AND p.created_at > now() - interval '2 days' AND (p.hidden IS NOT NULL OR p.created_at < now() - ${HIDE_MS / 1000}::float8 * interval '1 second') ORDER BY p.created_at DESC LIMIT 5`),
    await tx.execute<{ pirate: string; name: string; gained: boolean; at: number }>(sql`SELECT p.taken AS pirate, a.username AS name, (p.winner = ${id}::uuid) AS gained, (extract(epoch FROM p.done_at) * 1000)::float8 AS at
      FROM davy_plunder p JOIN captain_accounts a ON a.id = CASE WHEN p.winner = ${id}::uuid THEN p.loser ELSE p.winner END
      WHERE (p.winner = ${id}::uuid OR p.loser = ${id}::uuid) AND p.taken IS NOT NULL ORDER BY p.done_at DESC LIMIT 8`),
    await lockOf(tx, id), await tx.execute<{ coins: number; bought: ShopPack[] }>(sql`SELECT coins, ARRAY(SELECT rarity::text FROM davy_shop WHERE account_id = ${id}::uuid AND day = ${todayKey()}::date) AS bought FROM captain_accounts WHERE id = ${id}::uuid`),
  ];
  const c = cap.rows[0] ?? { opened: 0, equipped: null, offer: null, bought: [] as ShopPack[] }, mine = crew.rows.filter((r) => PIRATES.has(r.pirate)), owned = new Set(mine.map((r) => r.pirate)), starting = c.opened < STARTER_PACKS.length, hole = starting ? null : gap(owned);
  return {
    crew: mine.map((r) => ({ id: r.pirate, n: r.n, from: r.from_name, at: Number(r.at) })), decks: decks.rows, equipped: c.equipped,
    packs: starting ? STARTER_PACKS.slice(c.opened) : c.offer?.shop ? [...c.bought, ...(hole ? ["common" as const] : [])] : [...(hole || c.offer ? ["common" as const] : []), ...c.bought], offer: c.offer, starting,
    locker: starting ? null : lockView(lock, said), shop: { berries: Number(shop.rows[0]?.coins ?? 0), bought: shop.rows[0]?.bought ?? [], resets: Date.now() + msUntilNextDay() },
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
    let said: LockerView["said"] = null, made: string | undefined; const c = await hold(tx, id), starting = c.opened < STARTER_PACKS.length;
    if (body.action === "open") {
      if (!c.offer) {
        const crew = await crewOf(tx, id), hole = starting ? null : gap(crew), shop = !starting && !hole ? c.bought[0] : undefined; if (!starting && !hole && !shop) throw new RequestProblem(409, "You have no packs to open.");
        const rarity: Rarity = starting ? STARTER_PACKS[c.opened] : shop ?? "common", offer: Offer = { rarity, cards: dealPack(rarity, crew, starting ? STARTER_PACKS.length - c.opened - 1 : shop ? JOBS.length : 0), rescue: hole, ...(shop ? { shop: true } : {}) };
        // Saved before it is shown: closing the page and coming back deals the same three.
        await tx.execute(sql`UPDATE davy_captains SET offer = ${JSON.stringify(offer)}::jsonb, updated_at = now() WHERE account_id = ${id}::uuid`);
      }
    } else if (body.action === "choose") {
      if (!c.offer || typeof body.pirate !== "string" || !c.offer.cards.includes(body.pirate)) throw new RequestProblem(409, "That card isn't in this pack.");
      await add(tx, id, body.pirate, null);
      await tx.execute(sql`UPDATE davy_captains SET offer = NULL, opened = opened + ${starting ? 1 : 0}, bought = ${JSON.stringify(c.offer.shop ? c.bought.slice(1) : c.bought)}::jsonb, updated_at = now() WHERE account_id = ${id}::uuid`);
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
      if (starting) throw new RequestProblem(409, "Open your starting packs first."); const l = await lockOf(tx, id, true);
      // The question is picked and the clock starts here, once a day, whatever the page does after it.
      if (!l) await tx.execute(sql`INSERT INTO davy_locker_days (account_id, day, question) VALUES (${id}::uuid, ${todayKey()}::date, ${lockerQuestion()!.id}) ON CONFLICT DO NOTHING`);
    } else if (body.action === "locker-answer") {
      const l = await lockOf(tx, id, true); if (!l || lockView(l).stage !== "asked") throw new RequestProblem(409, "The Locker has already sunk."); if (typeof body.text !== "string" || !body.text.trim() || body.text.length > 80) throw new RequestProblem(400, "Type an answer.");
      const { rows: [tried] } = await tx.execute(sql`UPDATE davy_locker_days SET tries = tries + 1 WHERE account_id = ${id}::uuid AND day = ${l.day}::date AND tries < ${LOCKER_TRIES} RETURNING 1`); if (!tried) throw new RequestProblem(429, "The lock has jammed. Too many guesses.");
      const how = lockerJudge(l.question, body.text); if (how === "opens") await tx.execute(sql`UPDATE davy_locker_days SET cards = ${JSON.stringify(dealLocker(lockerRarity(l.day), await crewOf(tx, id)))}::jsonb WHERE account_id = ${id}::uuid AND day = ${l.day}::date`); else said = how;
    } else if (body.action === "locker-choose") {
      const l = await lockOf(tx, id, true); if (!l?.cards || l.taken || typeof body.pirate !== "string" || !l.cards.includes(body.pirate)) throw new RequestProblem(409, "They aren't in the Locker.");
      await tx.execute(sql`UPDATE davy_locker_days SET taken = ${body.pirate} WHERE account_id = ${id}::uuid AND day = ${l.day}::date`); await add(tx, id, body.pirate, LOCKER_NAME); await mend(tx, id, await crewOf(tx, id));
    } else if (body.action === "buy") {
      if (starting) throw new RequestProblem(409, "Open your starting packs first."); if (!isShopPack(body.rarity)) throw new RequestProblem(400, "Pick a pack to buy."); const price = PACK_PRICES[body.rarity];
      const { rows: [sold] } = await tx.execute(sql`INSERT INTO davy_shop (account_id, day, rarity, price) VALUES (${id}::uuid, ${todayKey()}::date, ${body.rarity}, ${price}) ON CONFLICT DO NOTHING RETURNING 1`); if (!sold) throw new RequestProblem(409, "You already bought that pack today. The shelves fill up again at midnight.");
      const { rows: [paid] } = await tx.execute(sql`UPDATE captain_accounts SET coins = coins - ${price} WHERE id = ${id}::uuid AND coins >= ${price} RETURNING coins`); if (!paid) throw new RequestProblem(402, "You don't have enough berries for that pack.");
      // A pack that was torn open and not chosen from stays first in line; this one goes to the front of the rest.
      const L = c.offer?.shop ? [c.bought[0], body.rarity, ...c.bought.slice(1)] : [body.rarity, ...c.bought]; await tx.execute(sql`UPDATE davy_captains SET bought = ${JSON.stringify(L)}::jsonb, updated_at = now() WHERE account_id = ${id}::uuid`);
    } else if (body.action === "forge") {
      if (starting) throw new RequestProblem(409, "Open your starting packs first.");
      const { rows } = await tx.execute<{ pirate: string; n: number }>(sql`SELECT pirate, n FROM davy_crew WHERE account_id = ${id}::uuid FOR UPDATE`), have = new Map(rows.filter((r) => PIRATES.has(r.pirate)).map((r) => [r.pirate, Number(r.n)])), why = forgeProblem(body.pirates, have); if (why) throw new RequestProblem(409, why);
      const ids = body.pirates as string[], uses = new Map<string, number>(); for (const p of ids) uses.set(p, (uses.get(p) ?? 0) + 1);
      // Nobody gets melted down while a captain who just won is still choosing who to take.
      const { rows: [hunted] } = await tx.execute<{ name: string }>(sql`SELECT a.username AS name FROM davy_plunder p JOIN captain_accounts a ON a.id = p.winner WHERE p.loser = ${id}::uuid AND p.taken IS NULL AND p.created_at > now() - interval '10 minutes' AND p.cards ?| ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify([...uses.keys()])}::jsonb)) LIMIT 1`); if (hunted) throw new RequestProblem(409, `${hunted.name} is still choosing who to take from you. Try again in a few minutes.`);
      for (const [p, n] of uses) await tx.execute(have.get(p)! > n ? sql`UPDATE davy_crew SET n = n - ${n} WHERE account_id = ${id}::uuid AND pirate = ${p}` : sql`DELETE FROM davy_crew WHERE account_id = ${id}::uuid AND pirate = ${p}`);
      made = forged(FORGE[PIRATES.get(ids[0])!.rarity]!.to, new Set(have.keys())); await add(tx, id, made, FORGE_NAME); await mend(tx, id, await crewOf(tx, id));
    } else throw new RequestProblem(400, "Unknown action.");
    return { ...(await read(tx, id, said)), ...(made ? { made } : {}) };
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
    const { rows: [d] } = id && (up ||= await there(tx)) ? await tx.execute<{ pirates: string[] }>(sql`SELECT d.pirates FROM davy_captains c JOIN davy_decks d ON d.account_id = c.account_id AND d.slot = c.equipped WHERE c.account_id = ${id}::uuid`) : { rows: [] };
    const ok = !!d && isDeck(d.pirates) && (await crewOf(tx, id!).then((c) => d.pirates.every((p) => c.has(p))));
    out.push(ok ? { pirates: d.pirates, borrowed: false } : { pirates: loanDeck(), borrowed: true });
  }
  return out;
}
/** Leaves the beaten crew waiting for the winner to choose from. Once a day between the same two captains, so nobody can empty a friend's or a second account's crew, and never
 * from a captain who has only just started: that keeps new captains safe, and keeps anybody from making new accounts for their starting packs. */
const SAFE_MATCHES = 5;
export const openPlunder = (tx: Run, match: string, winner: string, loser: string, cards: readonly string[]) => tx.execute(sql`INSERT INTO davy_plunder (match_id, winner, loser, cards) SELECT ${match}::uuid, ${winner}::uuid, ${loser}::uuid, ${JSON.stringify(cards)}::jsonb WHERE NOT EXISTS (SELECT 1 FROM davy_plunder WHERE winner = ${winner}::uuid AND loser = ${loser}::uuid AND created_at > now() - interval '1 day')
  AND (SELECT count(*) FROM (SELECT 1 FROM ranked_matches WHERE (player1_id = ${loser}::uuid OR player2_id = ${loser}::uuid) AND status = 'finished' AND id <> ${match}::uuid AND coalesce(state->>'mode', 'ranked') <> 'friendly' AND coalesce(state->'result'->>'reason', '') <> 'forfeit' LIMIT ${SAFE_MATCHES}) x) >= ${SAFE_MATCHES} ON CONFLICT DO NOTHING`);
/** Why a finished match left nobody to take: these two already settled one today, or the beaten captain is still new. */
export async function whyNoPlunder(id: string, match: string): Promise<"today" | "new"> {
  if (!UUID.test(match)) return "today";
  const { rows: [r] } = await db.execute<{ today: boolean }>(sql`SELECT EXISTS (SELECT 1 FROM davy_plunder p, ranked_matches m WHERE m.id = ${match}::uuid AND ${id}::uuid IN (m.player1_id, m.player2_id) AND p.match_id <> m.id AND p.created_at > m.updated_at - interval '1 day' AND p.winner = m.winner_id AND p.loser = CASE WHEN m.winner_id = m.player1_id THEN m.player2_id ELSE m.player1_id END) AS today`); return r?.today ? "today" : "new";
}
/** How one match's plunder stands, for either captain. */
export async function readPlunder(id: string, match: string): Promise<PlunderView | null> {
  await ensureDeckTables(); if (!UUID.test(match)) return null;
  const { rows: [p] } = await db.execute<{ winner: string; cards: string[]; hidden: string | null; taken: string | null; rival: string; still: string[]; age: number }>(sql`SELECT p.winner, p.cards, p.hidden, p.taken, a.username AS rival, (extract(epoch FROM now() - p.created_at) * 1000)::float8 AS age, ARRAY(SELECT c.pirate FROM davy_crew c WHERE c.account_id = p.loser) AS still FROM davy_plunder p JOIN captain_accounts a ON a.id = CASE WHEN p.winner = ${id}::uuid THEN p.loser ELSE p.winner END WHERE p.match_id = ${match}::uuid AND (p.winner = ${id}::uuid OR p.loser = ${id}::uuid)`);
  if (!p) return null; const won = p.winner === id, age = Number(p.age), cards = p.taken ? p.cards : p.cards.filter((c) => p.still.includes(c));
  // The winner waits the same two seconds longer that a late answer is given.
  return { won, rival: p.rival, cards, hidden: safe(cards, p.hidden, won ? age - 2000 : age), left: Math.max(0, HIDE_MS - age), taken: p.taken };
}
