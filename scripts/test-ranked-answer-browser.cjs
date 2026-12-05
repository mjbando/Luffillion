// Run against a local server on 8090. All API responses below are synthetic.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({executablePath: '/tmp/chromium', args: ['--no-sandbox']});
  try {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({viewport: {width, height: 900}, reducedMotion: 'reduce'});
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const card = {accountId:'captain',username:'Tester',title:'Pirate',bounty:0,rankPoints:0,rankTier:'bronze',rankName:'Bronze',winStreak:0,wins:0,losses:0,draws:0,characterId:'luffy',lives:3};
      const start = Date.now()-1000;
      let locked = false, posts = 0;
      const response = () => ({captain:{id:'captain',username:'Tester'},profile:card,inQueue:false,onlineCount:1,friends:[],searchResult:null,friendlyInvites:[],recentMatches:[],leaderboard:[],serverNow:Date.now(),partial:true,activeMatch:{id:'match-id',status:'active',mode:'ranked',youRole:'p1',you:card,opponent:{...card,username:'Opponent'},round:{roundNumber:1,prompt:'Test question',hint:'Test hint',phase:'answering',startsAt:start,endsAt:start+60000,bonusSeconds:0,yourPick:locked?{answer:'Luffy',tier:'common',answeredAt:Date.now()}:null,opponentLocked:false,showdown:false},lastReveal:null,history:[],showdownMeter:0,result:null}});
      await page.route('**/api/ranked**', async route => {
        if (route.request().method() !== 'POST') return route.fulfill({json:response()}).catch(()=>{});
        posts++;
        const n = posts;
        await new Promise(r=>setTimeout(r,1100));
        if (n === 2) return route.fulfill({status:503,json:{error:'Connection failed. Try again.'}});
        if (n === 3) locked = true;
        const data = response();
        data.feedback = locked ? {kind:'correct',pick:data.activeMatch.round.yourPick} : {kind:'wrong',suggestion:null};
        return route.fulfill({json:data});
      });
      await page.goto('http://localhost:8090/ranked',{waitUntil:'domcontentloaded'});
      await page.getByText('Test question').waitFor();
      const input = page.getByLabel('Ranked answer');
      await input.fill('wrong');
      await page.getByRole('button',{name:/ATTACK/}).click();
      await page.getByRole('status').getByText('Checking your answer…').waitFor();
      assert.equal(await page.getByText('LOCKED IN! POWERING UP…').count(),0,'do not predict correctness');
      await input.fill('new answer');
      await page.getByText('Missed! Keep swinging!').waitFor();
      assert.equal(await input.inputValue(),'new answer','editing during a request must be preserved');
      await page.getByRole('button',{name:/ATTACK/}).click();
      await page.getByText('Connection failed. Try again.').waitFor();
      assert.equal(await input.inputValue(),'new answer','a failed request must preserve the answer');
      await input.fill('Luffy');
      await page.getByRole('button',{name:/ATTACK/}).click();
      await page.getByText('LOCKED IN! POWERING UP…').waitFor();
      assert.equal(posts,3);
      assert.deepEqual(errors,[]);
      console.log(`${width}px: pending, editing, failure recovery and authoritative lock passed`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exit(1); });
