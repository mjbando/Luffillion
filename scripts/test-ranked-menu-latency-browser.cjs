// Synthetic slow network; run against the locally built site on port 8090.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: '/tmp/chromium', args: ['--no-sandbox'] });
  try {
    for (const width of [390, 1440]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      const page = await ctx.newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const captain = { id:'e6f613f0-37f7-4e3c-91e9-16146557a3fa', username:'Menu Tester' };
      const profile = { accountId:captain.id,username:captain.username,title:'Pirate',bounty:0,rankPoints:0,rankTier:'bronze',rankName:'Bronze',winStreak:0,wins:0,losses:0,draws:0,characterId:'luffy',lives:3 };
      const lobby = {captain,profile,inQueue:false,onlineCount:1,friends:[],searchResult:null,friendlyInvites:[],activeMatch:null,recentMatches:[],leaderboard:[],serverNow:Date.now()};
      const report = {achievements:[],newlyUnlocked:[],equippedCharacter:'luffy',chestUnlockedCharacterIds:[],ownedCharacterIds:['luffy'],bounty:0,berries:42,ranked:[],rankedBerryAchievements:[{id:'test-wins',title:'Test achievement',description:'Win a battle',goal:'wins',target:1,progress:0,unlocked:false,claimed:false,berries:50}],milestones:{bounty:0,milestones:[]},unopenedChests:[]};
      let achievementRequests=0, queueRequests=0, queued=false;
      const queuePollUrls=[];
      await page.route('**/api/account/achievements', async route => {
        achievementRequests++;
        await new Promise(r=>setTimeout(r,1800));
        await route.fulfill({json:report}).catch(()=>{});
      });
      await page.route('**/api/ranked**', async route => {
        if (route.request().method()==='POST') {
          const data=route.request().postDataJSON();
          if (data.action==='queue') {
            queueRequests++;
            await new Promise(r=>setTimeout(r,1200));
            if (queueRequests===1) return route.fulfill({status:503,json:{error:'Queue unavailable'}}).catch(()=>{});
            queued=true;
          } else if (data.action==='unqueue') queued=false;
          return route.fulfill({json:{...lobby,partial:true,inQueue:queued,serverNow:Date.now()}}).catch(()=>{});
        }
        if (new URL(route.request().url()).searchParams.has('queue')) queuePollUrls.push(new URL(route.request().url()));
        return route.fulfill({json:{...lobby,inQueue:queued,serverNow:Date.now()}}).catch(()=>{});
      });
      await page.goto('http://127.0.0.1:8090/ranked',{waitUntil:'domcontentloaded'});
      const menu=page.locator('[data-ranked-menu="achievements"]'); await menu.waitFor();
      await menu.click();
      await page.getByRole('dialog',{name:'Ranked Achievements'}).waitFor({timeout:1000});
      await page.getByText('Reading your achievements and crew…').waitFor({timeout:1000});
      await page.waitForTimeout(300);
      assert.equal(achievementRequests,1,'opening a still-loading menu must share the prefetch');
      await page.getByText('Test achievement').waitFor({timeout:4000});
      await page.getByRole('button',{name:'Close ranked menu'}).click();
      await menu.click();
      await page.getByText('Test achievement').waitFor({timeout:1000});
      assert.equal(await page.getByText('Reading your achievements and crew…').count(),0,'cached data should be shown during refresh');
      await page.waitForTimeout(300); assert.equal(achievementRequests,2,'refresh and reopen must share a request');
      await page.getByRole('button',{name:'Close ranked menu'}).click();
      await page.getByLabel('Find a captain by exact username').fill('Old search');
      await page.getByRole('button',{name:'FIND MATCH'}).click();
      const pending=page.getByRole('button',{name:'STARTING SEARCH…'});
      await pending.waitFor({timeout:1000}); assert.equal(await pending.isDisabled(),true);
      assert.equal(await page.getByText('SEARCHING THE SEAS').count(),0,'do not claim the server queued us before confirmation');
      await page.getByText('Queue unavailable').waitFor({timeout:3000});
      await page.getByRole('button',{name:'FIND MATCH'}).click();
      await page.getByRole('button',{name:'STARTING SEARCH…'}).waitFor({timeout:1000});
      await page.getByText('SEARCHING THE SEAS').waitFor({timeout:3000});
      await page.waitForTimeout(350);
      assert.ok(queuePollUrls.length>0,'queue polling should start');
      assert.ok(queuePollUrls.every(url=>!url.searchParams.has('q')),'lobby search must not slow queue polling');
      await page.getByRole('button',{name:'CANCEL SEARCH'}).click();
      await page.getByRole('button',{name:'FIND MATCH'}).waitFor({timeout:3000});
      assert.deepEqual(errors,[]);
      console.log(`${width}px: immediate menu and pending feedback, deduplicated fetch, warm reopen, failure recovery and queue/cancel passed.`);
      await ctx.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1)});
