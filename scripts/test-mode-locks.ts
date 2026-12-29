/** Nobody plays Davy Back Fight without their own deck or Roulette without their own eight fruits, and a rival's answer is spent. Needs a local DATABASE_URL. `npx tsx scripts/test-mode-locks.ts` */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../src/db";
import { Theirs } from "../src/components/ranked/said";
import { arenaQuestions } from "../src/lib/arena-questions";
import { parseEntries } from "../src/lib/daily";
import { deckAction, readDecks } from "../src/lib/davy-deck-server";
import { readTree, treeAction } from "../src/lib/fruit-tree-server";
import { rankedAction } from "../src/lib/ranked-server";
import { advanceVote, openVote, RANKED_MODES, type VoteMode } from "../src/lib/ranked-vote";
void (async () => {
  if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? "")) throw new Error("local databases only");
  // However the vote goes, a locked battle never comes up, with a rival or a bot.
  for (const L of [{ p1: ["davyback", "roulette"], p2: [] }, { p1: [], p2: ["roulette"] }, { p1: ["roulette"], p2: ["davyback"] }, { p1: [], p2: [] }] as { p1: VoteMode[]; p2: VoteMode[] }[]) { const got = new Set<VoteMode>(); for (let i = 0; i < 3000; i++) { const v = openVote(0, i % 2 === 0, L); if (v.bot) assert.ok(![...L.p1, ...L.p2].includes(v.bot.mode)); if (i % 3 === 0) v.p1 = RANKED_MODES[i % 4].id; if (i % 5 === 0 && !v.bot) v.p2 = RANKED_MODES[(i >> 2) % 4].id; assert.ok(advanceVote(v, 1e9)); got.add(v.result!); } assert.deepEqual([...got].sort(), RANKED_MODES.map((m) => m.id).filter((m) => !L.p1.includes(m) && !L.p2.includes(m)).sort()); }
  const q = arenaQuestions(12, 72)[0], E = parseEntries(q), t = new Theirs(); t.add(q.id, E[0].name); assert.ok(t.has(q.id, E[0].name) && !t.has(q.id, E[1].name) && !t.has("other", E[0].name)); assert.ok(!t.fresh(q, new Set([E[1].name])).some((e) => e === E[0] || e === E[1] || e.name === E[0].name || e.name === E[1].name)); assert.deepEqual([...t.spent(q, new Set([E[1].name]))].sort(), [E[0].name, E[1].name].sort());
  const id = randomUUID(); await db.execute(sql`INSERT INTO captain_accounts (id, username, username_key, password_hash, coins) VALUES (${id}::uuid, ${"m" + id.slice(0, 8)}, ${"m" + id.slice(0, 8)}, 'x', 0)`);
  try {
    const open = async () => { await db.execute(sql`DELETE FROM ranked_matches WHERE player1_id = ${id}::uuid`); await rankedAction(id, { action: "queue" }); await db.execute(sql`UPDATE ranked_profiles SET queued_at = now() - interval '16 seconds', last_seen_at = now() WHERE account_id = ${id}::uuid`); return (await rankedAction(id, { action: "playBot" })).activeMatch!; }, vote = (m: string, mode: VoteMode) => rankedAction(id, { action: "vote", matchId: m, mode });
    let m = await open(); assert.deepEqual([...m.vote!.locked!.you].sort(), ["davyback", "roulette"]); await assert.rejects(vote(m.id, "davyback"), /Open your packs/); await assert.rejects(vote(m.id, "roulette"), /eight fruits/); assert.equal((await vote(m.id, "showdown")).activeMatch!.vote!.yours, "showdown");
    let d = await readDecks(id), n = 0; while (d.starting) { if (n === 7) assert.ok((await open()).vote!.locked!.you.includes("davyback"), "seven packs were enough"); d = await deckAction(id, { action: "open" }); d = await deckAction(id, { action: "choose", pirate: d.offer!.cards[0] }); n++; } assert.equal(n, 8); m = await open(); assert.deepEqual(m.vote!.locked!.you, ["roulette"]); assert.equal((await vote(m.id, "davyback")).activeMatch!.vote!.yours, "davyback");
    // Losing the only pirate for a job locks it again, until the free pack that comes for it is opened.
    const { PIRATES } = await import("../src/data/davy-roster"), job = PIRATES.get(d.decks[0].pirates[0])!.job; for (const c of d.crew) if (PIRATES.get(c.id)!.job === job) await db.execute(sql`DELETE FROM davy_crew WHERE account_id = ${id}::uuid AND pirate = ${c.id}`); assert.ok((await open()).vote!.locked!.you.includes("davyback")); d = await deckAction(id, { action: "open" }); assert.equal(d.offer!.rescue, job); d = await deckAction(id, { action: "choose", pirate: d.offer!.cards.find((c) => PIRATES.get(c)!.job === job)! }); assert.ok(d.decks[0].pirates.every((p) => d.crew.some((c) => c.id === p))); assert.ok(!(await open()).vote!.locked!.you.includes("davyback"));
    for (const slot of (await readTree(id)).waiting) { if (slot === 7) assert.ok((await open()).vote!.locked!.you.includes("roulette"), "seven fruits were enough"); const s = await treeAction(id, { action: "wake", slot }); await treeAction(id, { action: "choose", fruit: s.offer!.fruits[0] }); } m = await open(); assert.deepEqual(m.vote!.locked!.you, []); assert.equal((await vote(m.id, "roulette")).activeMatch!.vote!.yours, "roulette");
    console.log("Locked until all eight are open, and a rival's answer can't be given twice.");
  } finally { await db.execute(sql`DELETE FROM ranked_matches WHERE player1_id = ${id}::uuid`); await db.execute(sql`DELETE FROM captain_accounts WHERE id = ${id}::uuid`); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
