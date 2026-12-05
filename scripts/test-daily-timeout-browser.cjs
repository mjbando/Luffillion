// Simulates a slow request locally; never talks to the live site.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const BASE='http://localhost:8097';
(async()=>{
 // A temporary development-only route lets this test render the actual Game.
 const fixture=path.join(process.cwd(),'src/app/preview-daily');
 if(fs.existsSync(fixture))throw new Error('Temporary fixture path already exists');
 fs.mkdirSync(fixture);
 fs.writeFileSync(path.join(fixture,'page.tsx'),`import { notFound } from 'next/navigation';
import Game from '@/components/Game';
export default function PreviewDailyPage() {
 if(process.env.NODE_ENV !== 'development' || process.env.ADVENTURE_PREVIEW !== '1') notFound();
 return <Game />;
}
`);
 const browser=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox']});
 try {
  for(const scenario of ['timeout-then-success','signed-in-timeout','all-timeout','network-then-success']) {
   const c=await browser.newContext({viewport:{width:390,height:844}});
   await c.addInitScript(()=>{
    sessionStorage.setItem('luffillion-ranked-season-1-out-now','1');
    const nativeSetTimeout=window.setTimeout;
    window.setTimeout=function(fn,ms,...args){return nativeSetTimeout(fn,ms===15000?150:ms===500||ms===1000?15:ms,...args)};
   });
   const p=await c.newPage();
   const initial=await p.request.get(`${BASE}/api/daily`);assert.equal(initial.status(),200);
   const payload=await initial.json();
   if(scenario==='signed-in-timeout') payload.captain={id:'test-captain',username:'Test Captain'};
   let calls=0;const started=[];
   await p.route('**/api/daily',async route=>{
    calls++;started.push(Date.now());
    if(scenario==='all-timeout'||((scenario==='timeout-then-success'||scenario==='signed-in-timeout')&&Date.now()-started[0]<120)){
     await new Promise(resolve=>setTimeout(resolve,500));
     try{await route.fulfill({json:payload});}catch{};return;
    }
    if(scenario==='network-then-success'&&calls===1){await route.abort('failed');return;}
    await route.fulfill({json:payload});
   });
   await p.goto(`${BASE}/preview-daily`);
   if(scenario==='all-timeout'){
    await p.getByRole('alert').filter({hasText:'The server is taking too long'}).waitFor({timeout:8000});
    assert.ok(calls>=3&&calls<=4,'three attempts (plus an optional Strict Mode mount) before giving up');
   } else {
    try { await p.locator('text=READY TO SET SAIL').first().waitFor({state:'attached',timeout:8000}); } catch(e) {console.log('DEBUG',scenario,calls,(await p.locator('body').innerText()).slice(0,2000));throw e;}
    assert.ok(calls>=2,`${scenario} should retry`);
    if(scenario==='timeout-then-success'||scenario==='signed-in-timeout') assert.ok(started.some(t=>t-started[0]>=120),'retry followed a timeout, not only a duplicate mount');
    if(scenario==='signed-in-timeout') assert.match(await p.locator('body').textContent(),/Test Captain/,'signed-in session is preserved');
   }
   console.log(`${scenario}: ${calls} attempts, ${scenario==='all-timeout'?'clear error':'voyage restored'}`);
   await c.close();
  }
 } finally {await browser.close();fs.rmSync(fixture,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
