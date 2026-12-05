// Run against a local server on 8090. Both APIs are mocked.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox']});
 try {for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const card={accountId:'captain',username:'Tester',title:'Pirate',bounty:0,rankPoints:0,rankTier:'bronze',rankName:'Bronze',winStreak:0,wins:0,losses:0,draws:0,characterId:'luffy',lives:3,hintTokens:2};
  let locked=false,hints=0,guesses=0;const start=Date.now()-1000;
  const response=()=>({captain:{id:'captain',username:'Tester'},profile:card,inQueue:false,onlineCount:1,friends:[],searchResult:null,friendlyInvites:[],recentMatches:[],leaderboard:[],serverNow:Date.now(),partial:true,activeMatch:{id:'match-id',status:'active',mode:'ranked',youRole:'p1',you:card,opponent:{...card,username:'Opponent'},round:{roundNumber:1,prompt:'Test question',hint:'Test hint',phase:'answering',startsAt:start,endsAt:start+60000,bonusSeconds:0,yourPick:locked?{answer:'Luffy',tier:'common',answeredAt:Date.now()}:null,opponentLocked:false,showdown:false},lastReveal:null,history:[],showdownMeter:0,result:null}});
  await page.route('**/api/battle-pass',async route=>{
   if(route.request().method()!=='POST')return route.fulfill({json:{}});
   const data=route.request().postDataJSON();
   if(data.action==='peek_hint')return route.fulfill({json:{clue:null,answer:null}});
   if(data.action==='use_hint'){hints++;await new Promise(r=>setTimeout(r,700));return route.fulfill({json:{clue:'R1 · Luffy · Common',answer:'Luffy',hintTokens:1,alreadyUsed:false}})}
   return route.fulfill({json:{}});
  });
  await page.route('**/api/ranked**',async route=>{
   if(route.request().method()==='POST'){guesses++;assert.equal(route.request().postDataJSON().guess,'Luffy');locked=true;const data=response();data.feedback={kind:'correct',pick:data.activeMatch.round.yourPick};return route.fulfill({json:data})}
   return route.fulfill({json:response()}).catch(()=>{});
  });
  await page.goto('http://localhost:8090/ranked',{waitUntil:'domcontentloaded'});
  await page.getByText('Test question').waitFor();
  await page.getByRole('button',{name:/Suggest answer/}).click();
  await page.getByRole('button',{name:/Suggest answer/}).waitFor();
  assert.equal(await page.getByText('R1 · Luffy · Common').count(),0,'do not reveal before token spend is confirmed');
  await page.getByRole('button',{name:/SUBMIT ANSWER/}).click();
  await page.getByText('LOCKED IN! POWERING UP…').waitFor();
  assert.equal(hints,1);assert.equal(guesses,1);assert.deepEqual(errors,[]);
  console.log(`${width}px: hint waits for confirmation and submits once`);await context.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
