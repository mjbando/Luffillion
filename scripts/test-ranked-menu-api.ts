// Production-like HTTP check with a disposable local account and local PostgreSQL.
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { request } from "@playwright/test";
import { eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import { accounts, characterUnlocks, rankedProfiles } from "../src/db/schema";
import { CHARACTER_POOLS } from "../src/lib/treasure";

async function main() {
  assert.ok(["localhost","127.0.0.1","::1"].includes(new URL(process.env.DATABASE_URL ?? "").hostname));
  const base=process.env.LOCAL_TEST_BASE_URL ?? "http://127.0.0.1:8090";
  assert.equal(new URL(base).protocol,"http:");
  assert.ok(["localhost","127.0.0.1","::1"].includes(new URL(base).hostname));
  const id=randomUUID(), token=randomBytes(32).toString("base64url");
  const ctx=await request.newContext({baseURL:base,extraHTTPHeaders:{origin:base,cookie:`luffillion_session=${token}`}});
  await db.insert(accounts).values({id,username:"Menu API Test",usernameKey:`mat-${id.slice(0,12)}`,passwordHash:"test",coins:4321});
  try {
    await pool.query("INSERT INTO captain_sessions(account_id,token_hash,expires_at) VALUES ($1,$2,now()+interval '1 day')",[id,createHash("sha256").update(token).digest("hex")]);
    await db.insert(rankedProfiles).values({accountId:id,points:600,bounty:12345,wins:7});
    const crew=[...new Set(Object.values(CHARACTER_POOLS).flat())].slice(0,12);
    await db.insert(characterUnlocks).values(crew.map(characterId=>({accountId:id,characterId,source:"chest"})));
    for (let i=0;i<2;i++) {
      const res=await ctx.get('/api/account/achievements'); assert.equal(res.status(),200,await res.text());
      const data=await res.json();
      assert.equal(data.berries,4321); assert.equal(data.bounty,12345); assert.equal(data.milestones.bounty,data.bounty);
      assert.ok(crew.every(c=>data.ownedCharacterIds.includes(c)));
      assert.equal(data.rankedBerryAchievements.find((a:{id:string})=>a.id==='crew-10').unlocked,true);
      const unlocked=data.ranked.filter((r:{unlocked:boolean})=>r.unlocked);
      assert.ok(unlocked.length>=2);
      for (const rank of unlocked) assert.ok(data.unopenedChests.some((c:{id:string})=>c.id===rank.unopenedChestId), 'granted rank chest must be in the same response');
      assert.equal(new Set(data.unopenedChests.map((c:{id:string})=>c.id)).size,data.unopenedChests.length);
    }
    console.log('Achievements API: owned crew, unlocks, balances, milestones and same-response rank chest grants verified twice.');
  } finally { await ctx.dispose(); await db.delete(accounts).where(eq(accounts.id,id)); await pool.end(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});
