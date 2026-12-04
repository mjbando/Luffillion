// Disposable local database accounts only; no production access.
// NEXT_PUBLIC_TREASURE_UPDATE=on DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db npx tsx scripts/test-pass-progress-preservation.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db, pool } from "../src/db";
import { accounts, achievementUnlocks, battlePassClaims, captainProgression, characterUnlocks, cosmeticUnlocks, rankedMatches, rankedProfiles, runs, xpLedger } from "../src/db/schema";
import { creditXp, ensureBattlePassTables, ensureCaptainXpBackfilled, loadBattlePassState } from "../src/lib/battle-pass-server";
import { calculatePlacementXp } from "../src/lib/level-placement";
import { computeLevelProgress, cumulativeXpForLevel } from "../src/data/battle-pass";
import type { RankedMatchState } from "../src/lib/ranked-types";

async function main() {
  assert.ok(["localhost", "127.0.0.1", "::1"].includes(new URL(process.env.DATABASE_URL ?? "").hostname), "Local database only");
  const lv15=cumulativeXpForLevel(15);
  const base={voyageXp:4000,adventureXp:0,rankedXp:2000,achievementXp:2000,games:30,wins:15,achievements:10,activeDays:10};
  assert.equal(calculatePlacementXp(base),lv15);
  for(const [key,value] of Object.entries({games:29,wins:14,achievements:9,activeDays:9}))
    assert.equal(calculatePlacementXp({...base,[key]:value}),lv15-1,`Level 15 requires ${key}`);
  assert.equal(calculatePlacementXp({...base,voyageXp:0,rankedXp:0,achievementXp:0}),0);
  assert.ok(calculatePlacementXp({...base,voyageXp:0,rankedXp:0,achievementXp:125})>0,'achievements contribute XP');

  await ensureBattlePassTables();
  const marker=await db.execute(sql`SELECT applied_at FROM battle_pass_migrations WHERE name='captain_levels_introduced_v3'`);
  const cutoff=new Date(String(marker.rows[0].applied_at));
  const old=new Date(cutoff.getTime()-86400000);
  const id=randomUUID(), veteran=randomUUID(), opponent=randomUUID();
  for(const accountId of [id,veteran,opponent]) await db.insert(accounts).values({id:accountId,username:'Safety test',usernameKey:`safe-${accountId.slice(0,12)}`,passwordHash:'test',equippedCharacter:accountId===id?'davy-jones':'luffy'});
  try {
    // Existing progress is re-placed once, but rewards and ledger are not erased.
    await db.insert(captainProgression).values({accountId:id,xp:9000,premiumS1:1,backfilledV2:1,placementV3:0,equippedVictory:'summon-kraken'});
    await db.insert(characterUnlocks).values({accountId:id,characterId:'davy-jones',source:'battle_pass'});
    await db.insert(cosmeticUnlocks).values({accountId:id,kind:'victory',itemId:'summon-kraken'});
    await db.insert(battlePassClaims).values({accountId:id,season:1,track:'paid',level:30});
    await db.insert(xpLedger).values({accountId:id,source:'daily',ref:'prior-test',amount:9000,createdAt:old});
    await Promise.all([
      ...Array.from({length:4},()=>ensureCaptainXpBackfilled(id)),
      db.transaction(tx=>creditXp(tx,id,{source:'daily',ref:'new-test',amount:90},false)),
    ]);
    const [p]=await db.select().from(captainProgression).where(eq(captainProgression.accountId,id));
    assert.equal(p.xp,90,'post-introduction XP survives concurrent placement');
    assert.equal(p.equippedVictory,'summon-kraken');
    assert.equal((await db.select().from(accounts).where(eq(accounts.id,id)))[0].equippedCharacter,'davy-jones');
    assert.equal((await db.select().from(characterUnlocks).where(eq(characterUnlocks.accountId,id))).length,1);
    assert.equal((await db.select().from(cosmeticUnlocks).where(eq(cosmeticUnlocks.accountId,id))).length,1);
    assert.equal((await db.select().from(battlePassClaims).where(eq(battlePassClaims.accountId,id))).length,1);
    const ledger=await db.select().from(xpLedger).where(eq(xpLedger.accountId,id));
    assert.ok(ledger.some(x=>x.ref==='prior-test'&&x.amount===9000));
    assert.equal(ledger.reduce((n,x)=>n+x.amount,0),90);
    await ensureCaptainXpBackfilled(id);
    assert.equal((await db.select().from(captainProgression).where(eq(captainProgression.accountId,id)))[0].xp,90,'placement only runs once');

    // Twenty historical voyages on separate days, ten PvP wins and ten completed achievements.
    await db.insert(captainProgression).values({accountId:veteran,xp:12000,premiumS1:1,backfilledV2:1});
    await db.insert(rankedProfiles).values({accountId:veteran,wins:10});
    for(let n=0;n<20;n++) {
      const at=new Date(cutoff.getTime()-(n+2)*86400000), day=at.toISOString().slice(0,10);
      await db.insert(runs).values({accountId:veteran,dayKey:day,playerId:`account:${veteran}`,score:700,solved:7,createdAt:at});
    }
    for(let n=0;n<10;n++) {
      const at=new Date(cutoff.getTime()-(n+2)*86400000);
      await db.insert(rankedMatches).values({id:randomUUID(),player1Id:veteran,player2Id:opponent,status:'finished',winnerId:veteran,state:{mode:'ranked',rounds:{}} as unknown as RankedMatchState,createdAt:at,updatedAt:at});
      await db.insert(achievementUnlocks).values({accountId:veteran,achievementId:`ranked-test-${n}`,unlockedAt:at});
    }
    await ensureCaptainXpBackfilled(veteran);
    const state=await loadBattlePassState(veteran);
    assert.equal(state.progress.totalXp,lv15);assert.equal(state.progress.captainLevel,15);
    assert.equal(computeLevelProgress(lv15,false).captainLevel,15);
    await db.transaction(tx=>creditXp(tx,veteran,{source:'daily',ref:'after-placement',amount:1000},false));
    await ensureCaptainXpBackfilled(veteran);
    assert.ok((await loadBattlePassState(veteran)).progress.captainLevel>15,'cap only applies at introduction');
    console.log('Placement: all recorded achievements and games, wins, consistency gate, Level 15 cap, one-time adjustment, concurrent new XP and owned rewards verified.');
  } finally {
    for(const accountId of [id,veteran,opponent])await db.delete(accounts).where(eq(accounts.id,accountId));
    await pool.end();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
