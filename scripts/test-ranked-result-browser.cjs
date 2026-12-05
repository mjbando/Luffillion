// Run against a locally built server on 8090. Every Ranked response is synthetic.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox']});
  try {
    for (const width of [390,1440]) {
      const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
      const page=await context.newPage();
      const errors=[]; page.on('pageerror',e=>errors.push(e.message));
      const card={accountId:'captain',username:'Tester',title:'Pirate',bounty:0,rankPoints:0,rankTier:'bronze',rankName:'Bronze',winStreak:0,wins:0,losses:0,draws:0,characterId:'luffy',lives:3};
      const delta={oldPoints:0,newPoints:0,delta:0,baseDelta:0,streakBonus:0,oldStreak:0,newStreak:0,oldTier:'bronze',newTier:'bronze'};
      const start=Date.now()-1000; let finish=false, battle=false; const matchUrls=[];
      const match=()=>({id:'match-id',status:finish?'finished':'active',mode:'ranked',youRole:'p1',you:card,opponent:{...card,username:'Opponent'},round:finish?null:{roundNumber:1,prompt:'Test question',hint:'Test hint',phase:'answering',startsAt:start,endsAt:start+60000,bonusSeconds:0,yourPick:null,opponentLocked:false,showdown:false},lastReveal:null,history:[],showdownMeter:0,result:finish?{outcome:'loss',reason:'knockout',you:delta,opponent:delta,rewards:[]}:null});
      await page.route('**/api/ranked**',async route=>{
        const url=new URL(route.request().url());
        if (url.searchParams.has('q')) battle=true;
        if (url.searchParams.has('match')) matchUrls.push(url);
        await route.fulfill({json:{captain:{id:'captain',username:'Tester'},profile:card,inQueue:false,onlineCount:1,friends:[],searchResult:null,friendlyInvites:[],recentMatches:[],leaderboard:[],serverNow:Date.now(),partial:battle,activeMatch:battle?match():null}}).catch(()=>{});
      });
      await page.goto('http://localhost:8090/ranked',{waitUntil:'domcontentloaded'});
      await page.getByLabel('Find a captain by exact username').fill('Friend');
      await page.getByText('Test question').waitFor();
      await page.waitForFunction(()=>document.body.textContent.includes('Test question'));
      await page.waitForTimeout(650);
      assert.ok(matchUrls.length>0,'battle polling started');
      assert.ok(matchUrls.every(url=>!url.searchParams.has('q')),'lobby search must not slow match polling');
      finish=true;
      await page.getByRole('heading',{name:'DEFEAT'}).waitFor({timeout:2500});
      assert.deepEqual(errors,[]);
      console.log(`${width}px: search-free match polls and immediate finished result passed`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exit(1)});
