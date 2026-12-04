// Run against a locally built server on 8090; all ranked responses are synthetic.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({executablePath: '/tmp/chromium', args: ['--no-sandbox']});
  try {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({viewport: {width, height: 900}, reducedMotion: 'reduce'});
      const page = await context.newPage();
      const errors = [], starts = [];
      page.on('pageerror', e => errors.push(e.message));
      const card = {accountId:'captain',username:'Tester',title:'Pirate',bounty:0,rankPoints:0,rankTier:'bronze',rankName:'Bronze',winStreak:0,wins:0,losses:0,draws:0,characterId:'luffy',lives:3};
      const start = Date.now()-1000;
      let locked = false, activeRequests = 0, maxActive = 0;
      const response = () => ({captain:{id:'captain',username:'Tester'},profile:card,inQueue:false,onlineCount:1,friends:[],searchResult:null,friendlyInvites:[],recentMatches:[],leaderboard:[],serverNow:Date.now(),partial:true,activeMatch:{id:'match-id',status:'active',mode:'ranked',youRole:'p1',you:card,opponent:{...card,username:'Opponent'},round:{roundNumber:1,prompt:'Test question',hint:'Test hint',phase:'answering',startsAt:start,endsAt:start+60000,bonusSeconds:0,yourPick:locked?{answer:'Luffy',tier:'common',answeredAt:Date.now()}:null,opponentLocked:false,showdown:false},lastReveal:null,history:[],showdownMeter:0,result:null}});
      await page.route('**/api/ranked**', async route => {
        if (route.request().method() === 'POST') {
          locked = true;
          const data = response(); data.feedback = {kind:'correct',pick:data.activeMatch.round.yourPick};
          return route.fulfill({json:data});
        }
        const data = response();
        if (new URL(route.request().url()).searchParams.has('match')) {
          starts.push(Date.now()); activeRequests++; maxActive=Math.max(maxActive,activeRequests);
          await new Promise(r=>setTimeout(r,700)); activeRequests--;
          data.serverNow=Date.now();
        }
        await route.fulfill({json:data}).catch(()=>{});
      });
      await page.goto('http://127.0.0.1:8090/ranked',{waitUntil:'domcontentloaded'});
      await page.getByText('Test question').waitFor();
      await page.waitForTimeout(2400);
      assert(starts.length>=3, `expected at least 3 slow match polls, got ${starts.length}`);
      assert(starts[1]-starts[0] < 950, `slow poll added an entire extra interval: ${starts[1]-starts[0]}ms`);
      assert.equal(maxActive,1,'no overlapping regular match polls');
      await page.getByLabel('Ranked answer').fill('Luffy');
      await page.getByRole('button',{name:/ATTACK/}).click();
      await page.getByText('LOCKED IN! POWERING UP…').waitFor();
      await page.waitForTimeout(900);
      assert.equal(await page.getByText('LOCKED IN! POWERING UP…').count(),1,'an older poll must not overwrite the accepted answer');
      assert.deepEqual(errors,[]);
      console.log(`${width}px: slow polling, no overlap, answer feedback and stale-poll protection passed; interval ${starts[1]-starts[0]}ms`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exit(1); });
