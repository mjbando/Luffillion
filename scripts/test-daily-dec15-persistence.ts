// Integration test: use a disposable local PostgreSQL database only.
// DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db node --import tsx scripts/test-daily-dec15-persistence.ts
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mock } from 'node:test';
import { eq } from 'drizzle-orm';
import { db, pool } from '../src/db';
import { accounts } from '../src/db/schema';
import { getDailyRun } from '../src/lib/daily';
import { readCheckpoint, saveCheckpoint, dailySave, finishVoyage, finishArchiveVoyage, archiveSave } from '../src/lib/voyage-server';
import { GET as reveal } from '../src/app/api/reveal/route';

async function main() {
  assert.ok(['localhost', '127.0.0.1', '::1'].includes(new URL(process.env.DATABASE_URL ?? '').hostname), 'Local PostgreSQL only');
  const day = '2026-12-15', questions = getDailyRun(day), ids = questions.map(q => q.id);
  const account = randomUUID(), archiveAccount = randomUUID();
  try {
    for (const id of [account, archiveAccount]) await db.insert(accounts).values({id, username:`Test_${id.slice(0,8)}`, usernameKey:`test-${id.slice(0,12)}`, passwordHash:'test'});
    mock.timers.enable({apis:['Date'], now: new Date('2026-12-15T15:00:00Z')});
    const checkpoint = readCheckpoint({day, ids, q:{0:{status:'solved', answer:'Liar Noland', tier:'luffillion', points:100, wrong:[], attempts:1}}});
    assert.deepEqual([checkpoint.q[0].answer, checkpoint.q[0].tier, checkpoint.q[0].points], ['Mont Blanc Noland','fake-luffillion',20]);
    await saveCheckpoint(account, checkpoint);
    const saved = await dailySave(day, {accountId:account, playerId:`account:${account}`});
    assert.equal(saved.checkpoint?.q[0].points, 20);
    assert.equal(saved.checkpoint?.q[0].tier, 'fake-luffillion');
    // An answer submitted at finish cannot replace the settled checkpoint.
    const daily = await finishVoyage({accountId:account, playerId:`account:${account}`}, day, ['Demalo Black','','','','','','']);
    assert.equal(daily.final?.score, 20);
    assert.equal(daily.final?.legs?.[0].tier, 'fake-luffillion');
    assert.equal(daily.final?.niche, 0);
    const reread = await dailySave(day, {accountId:account, playerId:`account:${account}`});
    assert.equal(reread.finished?.legs?.[0].points, 20);
    mock.timers.reset();
    mock.timers.enable({apis:['Date'], now: new Date('2026-12-16T15:00:00Z')});
    const archive = await finishArchiveVoyage(archiveAccount, day, ['Noland','','','','','','']);
    assert.equal(archive.finished.score, 20);
    assert.equal(archive.finished.legs?.[0].tier, 'fake-luffillion');
    assert.equal(archive.finished.niche, 0);
    const storedArchive = await archiveSave(day, archiveAccount);
    assert.equal(storedArchive.finished?.legs?.[0].points, 20);
    const response = await reveal(new Request(`http://localhost/api/reveal?day=${day}&all=1`));
    const body = await response.json();
    assert.equal(body.items[0].tiers['fake-luffillion'][0].name, 'Mont Blanc Noland');
    assert.equal(body.items[0].tiers['fake-luffillion'][0].points, 20);
    assert.equal(body.items[0].tiers.luffillion[0].name, 'Demalo Black');
    assert.ok(body.items.slice(1).every((q: {tiers: Record<string, unknown>}) => !Object.hasOwn(q.tiers, 'fake-luffillion')));
    console.log('Authoritative checkpoint, daily and archive persistence, and reveal grouping passed.');
  } finally {
    mock.timers.reset();
    for (const id of [account, archiveAccount]) await db.delete(accounts).where(eq(accounts.id,id));
    await pool.end();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
