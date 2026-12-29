/** Classic Showdown: with the same rarity, whoever answered first wins, on any life. Needs a local DATABASE_URL. `npx tsx scripts/test-showdown-tie.ts` */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../src/db";
import { rankedAction } from "../src/lib/ranked-server";
void (async () => {
  if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? "")) throw new Error("local databases only");
  const ids = [randomUUID(), randomUUID()], made: string[] = []; for (const id of ids) { await db.execute(sql`INSERT INTO captain_accounts (id, username, username_key, password_hash) VALUES (${id}::uuid, ${"t" + id.slice(0, 8)}, ${"t" + id.slice(0, 8)}, 'x')`); await db.execute(sql`INSERT INTO ranked_profiles (account_id) VALUES (${id}::uuid) ON CONFLICT DO NOTHING`); }
  try {
    for (const [l1, l2] of [[3, 3], [2, 1], [1, 2], [1, 1]]) for (const first of ["p1", "p2"] as const) for (const [t1, t2] of [["common", "common"], ["epic", "epic"], ["rare", "common"], ["common", "rare"]]) {
      const id = randomUUID(), now = Date.now(); made.push(id); const card = (a: string, lives: number) => ({ accountId: a, id: a, username: "t" + a.slice(0, 8), characterId: "luffy", rankPoints: 0, rankTier: "bronze", rankName: "Bronze", lives, winStreak: 0, wins: 0, losses: 0, draws: 0, bounty: 0, title: "" }), pick = (tier: string, at: number) => ({ answer: "Nami", tier, answeredAt: at });
      const state = { mode: "ranked", gameMode: "classic", roundIndex: 0, bothAnsweredStreak: 5, questionIds: ["characters", "devil-fruits"], roundStartAt: now - 6000, roundEndAt: now + 4000, p1: card(ids[0], l1), p2: card(ids[1], l2), rounds: { 0: { questionId: "characters", startedAt: now - 6000, endsAt: now + 4000, p1EndsAt: now + 4000, p2EndsAt: now + 4000, showdown: true, p1BonusSeconds: 0, p2BonusSeconds: 0, p1Attempts: 0, p2Attempts: 0, p1: pick(t1, now - (first === "p1" ? 3000 : 2999)), p2: pick(t2, now - (first === "p2" ? 3000 : 2999)) } } };
      await db.execute(sql`INSERT INTO ranked_matches (id, player1_id, player2_id, status, state) VALUES (${id}::uuid, ${ids[0]}::uuid, ${ids[1]}::uuid, 'active', ${JSON.stringify(state)}::jsonb)`); await rankedAction(ids[0], { action: "vote", matchId: id, mode: "classic" });
      const { rows: [m] } = await db.execute<{ status: string; winner: string | null; s: { rounds: Record<string, { loser: string; decidedBy: string }> } }>(sql`SELECT status, winner_id AS winner, state AS s FROM ranked_matches WHERE id = ${id}::uuid`), win = t1 === t2 ? first : t1 === "rare" ? "p1" : "p2", lose = win === "p1" ? "p2" : "p1", say = `${l1}-${l2} ${first} first ${t1}/${t2}`;
      assert.equal(m.s.rounds[0].loser, lose, say); assert.equal(m.s.rounds[0].decidedBy, t1 === t2 ? "speed" : "tier", say); const over = (lose === "p1" ? l1 : l2) === 1; assert.equal(m.status, over ? "finished" : "active", say); if (over) assert.equal(m.winner, ids[win === "p1" ? 0 : 1], say); await db.execute(sql`UPDATE ranked_matches SET status = 'finished' WHERE id = ${id}::uuid`);
    }
    console.log("Same rarity goes to whoever answered first, last life or not.");
  } finally { for (const id of made) await db.execute(sql`DELETE FROM ranked_matches WHERE id = ${id}::uuid`); for (const id of ids) await db.execute(sql`DELETE FROM captain_accounts WHERE id = ${id}::uuid`); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
