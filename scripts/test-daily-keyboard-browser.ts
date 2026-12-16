// Run with PREVIEW_BASE_URL=http://127.0.0.1:3000 npx tsx scripts/test-daily-keyboard-browser.ts
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { getDailyRun, tierCounts, checkGuess } from '../src/lib/daily';
const base=process.env.PREVIEW_BASE_URL||'http://127.0.0.1:3000';
// All API calls are mocked; no real voyage or account is modified.
const day = '2026-12-15', questions = getDailyRun(day);
async function mock(page: import('playwright').Page) {
 await page.addInitScript(()=>sessionStorage.setItem('luffillion-ranked-season-1-out-now','1'));
 await page.route('**/api/**', route => {
  const url = new URL(route.request().url());
  if (url.pathname === '/api/daily') return route.fulfill({json:{day,runId:day,questions:questions.map((q,index)=>({index,id:q.id,prompt:q.prompt,hint:q.hint,counts:tierCounts(q)})),seconds:60,maxPoints:1000,serverNow:Date.now(),nextRunInMs:86400000,captain:null,equippedCharacter:'luffy',newlyUnlocked:[],finished:null,checkpoint:null}});
  if (url.pathname === '/api/guess') {
   const body=route.request().postDataJSON(); if(body.warm) return route.fulfill({json:{ok:true}});
   const q=questions.find(q=>q.id===body.questionId), match=q&&checkGuess(q,body.guess);
   return route.fulfill({json:match ? {correct:true,name:match.name,tier:match.tier,points:match.points} : {correct:false,suggestion:null}});
  }
  return route.fulfill({status:404,json:{error:'Mocked'}});
 });
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
 try { for(const width of [320,390,430]){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true}),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const v=window.visualViewport!;const h=Object.getOwnPropertyDescriptor(VisualViewport.prototype,'height')!.get!,t=Object.getOwnPropertyDescriptor(VisualViewport.prototype,'offsetTop')!.get!;let fakeH:number|null=null,fakeT:number|null=null;Object.defineProperty(v,'height',{configurable:true,get(){return fakeH??h.call(v)}});Object.defineProperty(v,'offsetTop',{configurable:true,get(){return fakeT??t.call(v)}});(window as unknown as {keyboardTest:(height:number|null,top:number|null)=>void}).keyboardTest=(height,top)=>{fakeH=height;fakeT=top;v.dispatchEvent(new Event('resize'));v.dispatchEvent(new Event('scroll'))}});
  await mock(page);
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:90000});await page.getByRole('button',{name:/SET SAIL/}).click({timeout:60000});const input=page.getByRole('textbox',{name:'Your answer'});await input.waitFor();await input.focus();
  // iOS-style: layout height stays fixed; only visualViewport shrinks and pans.
  await page.evaluate(()=>((window as unknown as {keyboardTest:(h:number|null,t:number|null)=>void}).keyboardTest(400,45)));
  await page.locator('#game-root.is-mobile-keyboard-open').waitFor({timeout:5000});
  async function assertVisible(top:number,bottom:number){const coords=await page.evaluate(()=>{const prompt=document.querySelector('.voyage-prompt-card h2')!.getBoundingClientRect(),card=document.querySelector('.voyage-prompt-card')!.getBoundingClientRect(),input=document.querySelector<HTMLInputElement>('[aria-label="Your answer"]')!.getBoundingClientRect(),dock=document.querySelector('.voyage-answer-dock')!.getBoundingClientRect();return {prompt:{top:prompt.top,bottom:prompt.bottom},card:{top:card.top,bottom:card.bottom},input:{top:input.top,bottom:input.bottom},dock:{top:dock.top,bottom:dock.bottom}}});assert.ok(coords.prompt.top>=top&&coords.prompt.bottom<=bottom,`question stays visible: ${JSON.stringify(coords)}`);assert.ok(coords.input.top>=top&&coords.input.bottom<=bottom+1,`input stays above keyboard: ${JSON.stringify(coords)}`);assert.ok(coords.card.bottom<=coords.dock.top+1,`prompt does not overlap answer controls: ${JSON.stringify(coords)}`);}
  await assertVisible(45,445);
  await input.fill('xyz an incorrect answer');const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/guess'&&r.request().postDataJSON()?.guess==='xyz an incorrect answer');await input.press('Enter');await response;await page.waitForTimeout(250);await assertVisible(45,445);assert.equal(await input.evaluate(el=>document.activeElement===el),true,'answer input keeps focus after wrong answer');

  // A correct answer still advances normally; the next focused question also fits.

  const correct=getDailyRun(day)[0].tiers.common[0].split('|')[0];await input.fill(correct);
  const accepted=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/guess'&&r.request().postDataJSON()?.guess===correct);await input.press('Enter');assert.equal((await (await accepted).json()).correct,true);
  await page.waitForFunction(()=>!document.querySelector('#game-root.is-mobile-keyboard-open'));
  await page.getByRole('button',{name:/^NEXT/}).click({timeout:15000});await input.waitFor();await input.focus();await page.locator('#game-root.is-mobile-keyboard-open').waitFor({timeout:5000});await assertVisible(45,445);
  // Closing the keyboard restores the normal layout without changing the question or timer.
  await page.evaluate(()=>((window as unknown as {keyboardTest:(h:number|null,t:number|null)=>void}).keyboardTest(null,null)));await page.waitForFunction(()=>!document.querySelector('#game-root.is-mobile-keyboard-open'));assert.equal(await page.locator('.voyage-mobile-header').evaluate(el=>getComputedStyle(el).visibility),'visible');assert.equal(await input.count(),1);assert.deepEqual(errors,[]);console.log(`${width}px: panned keyboard viewport, question, input, wrong guess and restore passed`);await page.close();
 }
 // A landscape phone uses the desktop-width breakpoint but still has a touch keyboard.
 const landscape=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});await mock(landscape);await landscape.goto(base,{waitUntil:'domcontentloaded',timeout:90000});await landscape.getByRole('button',{name:/SET SAIL/}).click({timeout:60000});const landscapeInput=landscape.getByRole('textbox',{name:'Your answer'});await landscapeInput.waitFor();await landscapeInput.focus();await landscape.setViewportSize({width:844,height:230});await landscape.locator('#game-root.is-mobile-keyboard-open').waitFor({timeout:5000});const landscapeBounds=await landscape.evaluate(()=>{const q=document.querySelector('.voyage-prompt-card h2')!.getBoundingClientRect(),i=document.querySelector('[aria-label="Your answer"]')!.getBoundingClientRect();return {qTop:q.top,qBottom:q.bottom,iTop:i.top,iBottom:i.bottom}});assert.ok(landscapeBounds.qTop>=0&&landscapeBounds.qBottom<landscapeBounds.iTop&&landscapeBounds.iBottom<=230,JSON.stringify(landscapeBounds));assert.equal(await landscape.locator('.voyage-desktop-hud').evaluate(el=>getComputedStyle(el).visibility),'hidden');console.log('844px landscape: touch keyboard, prompt and answer stay visible');await landscape.close();
 // Android-style: the layout viewport itself shrinks when the keyboard opens.
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await mock(p);await p.goto(base,{waitUntil:'domcontentloaded',timeout:90000});await p.getByRole('button',{name:/SET SAIL/}).click({timeout:60000});const i=p.getByRole('textbox',{name:'Your answer'});await i.waitFor();await i.focus();await p.setViewportSize({width:390,height:420});await p.locator('#game-root.is-mobile-keyboard-open').waitFor({timeout:5000});const positions=await p.evaluate(()=>{const q=document.querySelector('.voyage-prompt-card h2')!.getBoundingClientRect(),i=document.querySelector('[aria-label="Your answer"]')!.getBoundingClientRect();return {qTop:q.top,qBottom:q.bottom,iTop:i.top,iBottom:i.bottom}});assert.ok(positions.qTop>=0&&positions.qBottom<positions.iTop&&positions.iBottom<=420,JSON.stringify(positions));await i.evaluate((el:HTMLInputElement)=>el.blur());await p.waitForFunction(()=>!document.querySelector('#game-root.is-mobile-keyboard-open'));await i.focus();await p.locator('#game-root.is-mobile-keyboard-open').waitFor({timeout:5000});await p.setViewportSize({width:390,height:844});await p.waitForFunction(()=>!document.querySelector('#game-root.is-mobile-keyboard-open'));console.log('390px: resized-layout keyboard and restore passed');await p.close();
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
