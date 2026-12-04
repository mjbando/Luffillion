// Creates and drops ONLY a fresh temporary localhost PostgreSQL database.
// DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db NEXT_PUBLIC_TREASURE_UPDATE=on npx tsx scripts/test-pass-migration-isolation.ts
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Client } from "pg";

async function main() {
  const url=new URL(process.env.DATABASE_URL??"");
  assert.ok(["127.0.0.1","localhost","::1"].includes(url.hostname),"Local PostgreSQL only");
  const name=`luffillion_test_${randomBytes(6).toString('hex')}`;
  const adminUrl=new URL(url);adminUrl.pathname='/postgres';
  const admin=new Client({connectionString:adminUrl.toString()});await admin.connect();
  let created=false, testClient:Client|undefined;
  try {
    await admin.query(`CREATE DATABASE "${name}"`);created=true;
    url.pathname=`/${name}`;testClient=new Client({connectionString:url.toString()});await testClient.connect();
    // Setup runs only in the newly-created empty database, never the shared local preview or production.
    await testClient.query(await readFile('scripts/supabase-setup.sql','utf8'));
    await testClient.query(`
      CREATE TABLE captain_progression (
        account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
        xp integer NOT NULL DEFAULT 0, premium_s1 integer NOT NULL DEFAULT 0, premium_unlocked_at timestamptz,
        hint_tokens integer NOT NULL DEFAULT 0,double_xp_tokens integer NOT NULL DEFAULT 0,double_xp_until timestamptz,
        equipped_name_color varchar(32) NOT NULL DEFAULT 'default',equipped_frame varchar(32) NOT NULL DEFAULT 'default',
        equipped_banner varchar(32) NOT NULL DEFAULT 'default',equipped_victory varchar(32) NOT NULL DEFAULT 'default',
        backfilled_v1 integer NOT NULL DEFAULT 0,updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE battle_pass_claims (account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
        season integer NOT NULL,level integer NOT NULL,track varchar(8) NOT NULL,claimed_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (account_id,season,level,track));
      CREATE TABLE cosmetic_unlocks (account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
        kind varchar(16) NOT NULL,item_id varchar(32) NOT NULL,unlocked_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY (account_id,kind,item_id));
    `);
    const id=randomUUID();
    await testClient.query("INSERT INTO captain_accounts(id,username,username_key,password_hash,equipped_character,coins) VALUES ($1,'Legacy captain','legacy-captain','test','davy-jones',1000)",[id]);
    await testClient.query("INSERT INTO captain_progression(account_id,xp,premium_s1,equipped_name_color,equipped_victory) VALUES ($1,1000,1,'celestial-violet','legacy-victory')",[id]);
    await testClient.query("INSERT INTO cosmetic_unlocks(account_id,kind,item_id) VALUES ($1,'name_color','celestial-violet'),($1,'victory','legacy-victory')",[id]);
    await testClient.query("INSERT INTO character_unlocks(account_id,character_id,source) VALUES ($1,'davy-jones','battle_pass')",[id]);
    await testClient.query("INSERT INTO battle_pass_claims(account_id,season,level,track) VALUES ($1,1,2,'paid'),($1,1,4,'paid')",[id]);
    process.env.DATABASE_URL=url.toString();
    const { ensureBattlePassTables,claimBattlePassReward,loadBattlePassState }=await import('../src/lib/battle-pass-server');
    const {pool}=await import('../src/db');
    const {redeemCode}=await import('../src/lib/codes-server');
    try {
      await ensureBattlePassTables();
      let q=await testClient.query('SELECT xp,equipped_name_color,equipped_victory FROM captain_progression WHERE account_id=$1',[id]);
      assert.deepEqual(q.rows[0],{xp:1000,equipped_name_color:'celestial-violet',equipped_victory:'legacy-victory'});
      assert.equal((await testClient.query('SELECT * FROM cosmetic_unlocks WHERE account_id=$1',[id])).rowCount,2);
      assert.equal((await testClient.query('SELECT * FROM character_unlocks WHERE account_id=$1',[id])).rowCount,1);
      assert.equal((await testClient.query('SELECT * FROM battle_pass_claims WHERE account_id=$1',[id])).rowCount,2);
      assert.equal((await testClient.query('SELECT * FROM battle_pass_reward_replacements WHERE account_id=$1 AND claimed_at IS NULL',[id])).rowCount,2);
      await testClient.query('UPDATE captain_progression SET placement_v3=1 WHERE account_id=$1',[id]);
      const before=await loadBattlePassState(id);assert.ok(!before.claimedPaid.includes(2));
      const results=await Promise.all([claimBattlePassReward(id,2,'paid'),claimBattlePassReward(id,2,'paid')]);
      assert.equal(results.filter(r=>r.claimed==='Koleniko').length,1);
      assert.equal((await testClient.query("SELECT * FROM character_unlocks WHERE account_id=$1 AND character_id='koleniko'",[id])).rowCount,1);
      assert.equal((await testClient.query("SELECT * FROM battle_pass_claims WHERE account_id=$1 AND level=2 AND track='paid'",[id])).rowCount,1);
      assert.equal((await testClient.query("SELECT * FROM battle_pass_reward_replacements WHERE account_id=$1 AND level=2 AND track='paid' AND claimed_at IS NOT NULL",[id])).rowCount,1);
      assert.ok((await loadBattlePassState(id)).claimedPaid.includes(2));
      // A failed pass grant must roll back the code redemption and every other reward.
      const recipient=randomUUID();
      await testClient.query("INSERT INTO captain_accounts(id,username,username_key,password_hash) VALUES ($1,'Code captain','code-captain','test')",[recipient]);
      await testClient.query("INSERT INTO redeem_codes(code,berries,character_id,max_uses) VALUES ('LOCAL-PASS',50,'__battle_pass_s1__',1)");
      await testClient.query(`CREATE FUNCTION fail_test_purchase() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'simulated pass failure'; END $$;
        CREATE TRIGGER fail_test_purchase_trigger BEFORE INSERT ON battle_pass_purchases FOR EACH ROW EXECUTE FUNCTION fail_test_purchase();`);
      await assert.rejects(redeemCode(recipient,'LOCAL-PASS'));
      assert.equal((await testClient.query("SELECT uses FROM redeem_codes WHERE code='LOCAL-PASS'")).rows[0].uses,0);
      assert.equal((await testClient.query('SELECT * FROM code_redemptions WHERE account_id=$1',[recipient])).rowCount,0);
      assert.equal((await testClient.query('SELECT coins FROM captain_accounts WHERE id=$1',[recipient])).rows[0].coins,0);
      await testClient.query('DROP TRIGGER fail_test_purchase_trigger ON battle_pass_purchases');
      const result=await redeemCode(recipient,'LOCAL-PASS');assert.equal(result.unlockedBattlePass,true);
      assert.equal((await testClient.query('SELECT premium_s1 FROM captain_progression WHERE account_id=$1',[recipient])).rows[0].premium_s1,1);
      assert.equal((await testClient.query('SELECT coins FROM captain_accounts WHERE id=$1',[recipient])).rows[0].coins,50);
      await assert.rejects(redeemCode(recipient,'LOCAL-PASS'));
      console.log('Fresh-database migration preserves claims, characters and cosmetics; replacement claims and code grants are atomic and one-time.');
    } finally {await pool.end();}
  } finally {
    await testClient?.end();
    if(created)await admin.query(`DROP DATABASE "${name}"`);
    await admin.end();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
