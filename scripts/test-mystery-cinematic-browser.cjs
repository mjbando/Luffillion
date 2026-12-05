// Synthetic rewards, so the preview captain's inventory is never changed.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox']});
 try {for(const width of [390,1440]) {
  const c=await browser.newContext({viewport:{width,height:width===390?844:900},reducedMotion:'no-preference'});
  await c.addInitScript(()=>{
   sessionStorage.setItem('luffillion-ranked-season-1-out-now','1');localStorage.setItem('luffillion:muted','0');
   window.__freq=[];const set=AudioParam.prototype.setValueAtTime;
   AudioParam.prototype.setValueAtTime=function(v,t){window.__freq.push(v);return set.call(this,v,t)};
  });
  const p=await c.newPage();
  await p.route('**/api/adventure**',r=>r.fulfill({json:{captain:{id:'captain',username:'Tester'},equippedCharacter:'luffy',profile:{completed:10,unlockedThrough:11,clears:[],badges:[],ultimate:{id:'adventure-pirate-king',title:'Pirate King',earned:false}},attempt:null,pendingMystery:{level:10,reward:{kind:'berries',amount:500,label:'500 Berries',sublabel:'Credited to your pouch',rarity:'rare'}},serverNow:Date.now(),hintTokens:0}}));
  await p.goto('http://localhost:8097/adventure');
  const opening=p.locator('.bp-vault-cinematic');await opening.waitFor();
  const vaultArt=p.locator('.bp-vault-treasure svg[data-mystery-box-art]');
  assert.equal(await vaultArt.count(),1,'opening uses the shared Battle Pass Mystery Box artwork');
  assert.equal(await vaultArt.getAttribute('viewBox'),'0 0 24 24');
  assert.equal(await p.getByRole('button',{name:/COLLECT REWARD/}).count(),0);
  await p.waitForTimeout(1800);await p.screenshot({path:`/tmp/vault-new-charge-${width}.png`});
  const lock=await p.locator('.bp-vault-treasure .pc-lock').evaluate(el=>getComputedStyle(el).transform);
  assert.equal(lock,'matrix(1, 0, 0, 1, 0, 0)','lock stays attached during charging');
  await p.waitForTimeout(2600);await p.screenshot({path:`/tmp/vault-new-burst-${width}.png`});
  await p.locator('.bp-mystery-track').waitFor();
  assert.equal(await p.locator('.bp-mystery-chest svg[data-mystery-box-art]').count(),1,'reel uses the same Mystery Box artwork');
  await p.getByRole('button',{name:/COLLECT REWARD/}).waitFor({timeout:20000});
  const freq=await p.evaluate(()=>window.__freq);
  for(const answerTone of [523.25,659.25,783.99,1046.5,130.81,140]) assert.ok(!freq.includes(answerTone),`no correct answer fanfare tone ${answerTone}`);
  assert.ok(freq.includes(290),'mechanical spin sound remains');
  console.log(`${width}px: full-screen opening, spin, prize and no correct-answer fanfare`);
  await c.close();
 }} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
