// Synthetic network failures; run only against a local production-mode server.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.BASE_URL || 'http://localhost:8096';
assert(['localhost','127.0.0.1','::1'].includes(new URL(base).hostname),'local only');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:390,height:900},reducedMotion:'reduce'});
 try {
  const page=await context.newPage();let treasureCalls=0,passCalls=0,releaseTreasure,releasePass,lockerActive=false;
  const captain={id:'e6f613f0-37f7-4e3c-91e9-16146557a3fa',username:'Tester'};
  const profile={accountId:captain.id,username:captain.username,title:'Pirate',bounty:0,rankPoints:0,rankTier:'bronze',rankName:'Bronze',winStreak:0,wins:0,losses:0,draws:0,characterId:'luffy',lives:3};
  const lobby={captain,profile,inQueue:false,onlineCount:1,friends:[],searchResult:null,friendlyInvites:[],activeMatch:null,recentMatches:[],leaderboard:[],serverNow:Date.now()};
  await page.route('**/api/ranked**',route=>route.fulfill({json:lobby}));
  await page.route('**/api/account/achievements',route=>route.fulfill({status:503,json:{error:'Offline'}}));
  await page.route('**/api/treasure',async route=>{
   treasureCalls++;
   if(treasureCalls===1) {await new Promise(r=>{releaseTreasure=r});return route.abort().catch(()=>{});}
   return route.fulfill({json:{coins:123,unlockedCharacterIds:[],recentOpenings:[],unopenedChests:[],dailyShop:{day:'test',serverNow:Date.now(),nextRotationInMs:86400000,offers:[]}}}).catch(()=>{});
  });
  await page.route('**/api/battle-pass',async route=>{
   if (!lockerActive) return route.continue().catch(()=>{});
   passCalls++;
   if(passCalls===1) {await new Promise(r=>{releasePass=r});return route.abort().catch(()=>{});}
   const res=await route.fetch(); // Local guest response gives the complete shape needed for rendering.
   return route.fulfill({response:res}).catch(()=>{});
  });
  await page.goto(base+'/ranked',{waitUntil:'domcontentloaded'});
  await page.locator('[data-ranked-menu="shop"]').click({timeout:10000});
  await page.getByRole('alert').getByText('The shop is taking too long to respond.').waitFor({timeout:15000});
  releaseTreasure();
  await page.getByRole('alert').getByRole('button',{name:'Try again'}).click();
  await page.getByText('123',{exact:false}).first().waitFor({timeout:5000}).catch(async e=>{console.log('calls',treasureCalls,'body',await page.locator('[role=dialog]').innerText());throw e;});
  lockerActive=true;
  await page.getByRole('tab',{name:/BOOSTS & FX/}).click();
  await page.getByRole('alert').getByText('Boosts & FX is taking too long to respond.').waitFor({timeout:15000}).catch(async e=>{console.log('passCalls',passCalls,'body',await page.locator('[role=dialog]').innerText());throw e;});
  releasePass();
  await page.getByRole('alert').getByRole('button',{name:'Try again'}).click();
  await page.getByText('ROUND DEATH ANIMATIONS').waitFor({timeout:8000});
  assert.equal(await page.getByRole('dialog',{name:'Boosts & FX'}).getByRole('alert').count(),0);
  assert.ok(treasureCalls>=2 && passCalls>=2);
  console.log('Shop and Boosts & FX recover from stalled requests with explicit retries.');
 } finally {await context.close();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
