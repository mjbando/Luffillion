// Browser UI test; all game APIs are stubbed locally, with real matcher data.
const path = require('node:path');
const assert = require('node:assert/strict');
const Module = require('node:module');
const esbuild = require('esbuild');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const compiled = esbuild.buildSync({stdin:{contents:'export {getDailyRun, checkGuess, parseEntries, tierCounts} from "./src/lib/daily"', resolveDir:root,loader:'ts'},alias:{'@':path.join(root,'src')},bundle:true,platform:'node',format:'cjs',write:false});
const mod = new Module(path.join(root,'dec15-browser-test.cjs'), module); mod.filename = path.join(root,'dec15-browser-test.cjs'); mod.paths = module.paths; mod._compile(compiled.outputFiles[0].text, mod.filename);
const {getDailyRun, checkGuess, parseEntries, tierCounts} = mod.exports;
const day='2026-12-15', questions=getDailyRun(day);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/tmp/chromium',args:['--no-sandbox']});
 try {
  for (const [answer,expected,points,viewport,reduce] of [['Noland','NOT ONE IN A LUFFILLION',20,{width:375,height:812},false],['Demalo Black','ONE IN A LUFFILLION',100,{width:1440,height:900},false],['Noland','NOT ONE IN A LUFFILLION',20,{width:390,height:844},true]]) {
   const page=await browser.newPage({viewport,reducedMotion:reduce?'reduce':'no-preference'}); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
    window.__confetti={whole:0,frayed:0,dust:0,darkLarge:0,shrunk:0};
    const starts=new WeakMap();
    const moveTo=CanvasRenderingContext2D.prototype.moveTo;
    CanvasRenderingContext2D.prototype.moveTo=function(x,y){starts.set(this,[x,y]);return moveTo.apply(this,arguments)};
    const fill=CanvasRenderingContext2D.prototype.fill;
    CanvasRenderingContext2D.prototype.fill=function(rule){
     if(this.canvas.classList.contains('fx-canvas') && rule==='nonzero') window.__confetti.dust++;
     if(this.canvas.classList.contains('fx-canvas') && rule==='evenodd') {
      const [x,y]=starts.get(this)||[0,0], color=this.fillStyle;
      window.__confetti.frayed++;
      if(-2*x<9.99 || -2*y<15.99) window.__confetti.shrunk++;
      if(-2*x>=9 && -2*y>=14 && typeof color==='string' && /^#[0-9a-f]{6}$/i.test(color) && [1,3,5].every(i=>parseInt(color.slice(i,i+2),16)<55)) window.__confetti.darkLarge++;
     }
     return fill.apply(this,arguments);
    };
    const fillRect=CanvasRenderingContext2D.prototype.fillRect;
    CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){
     if(this.canvas.classList.contains('fx-canvas') && w===10 && h===16) window.__confetti.whole++;
     return fillRect.apply(this,arguments);
    };
   });
   await page.route('**/api/**',async route=>{
    const url=new URL(route.request().url()), req=route.request(); let data={};
    if(url.pathname==='/api/daily') data={day,runId:day,questions:questions.map((q,index)=>({index,id:q.id,prompt:q.prompt,hint:q.hint,counts:tierCounts(q)})),seconds:25,maxPoints:700,serverNow:Date.now(),nextRunInMs:86400000,captain:null,equippedCharacter:'luffy',newlyUnlocked:[],finished:null,checkpoint:null};
    else if(url.pathname==='/api/guess' && req.method()==='POST') {const body=req.postDataJSON(); const q=questions.find(q=>q.id===body.questionId); data=body.warm?{ok:true}:(()=>{const hit=q && checkGuess(q,body.guess);return hit?{correct:true,...hit}:{correct:false}})();}
    else if(url.pathname==='/api/reveal') {const items=questions.map(q=>{const entries=parseEntries(q),tiers={common:[],uncommon:[],rare:[],epic:[],luffillion:[]}; for(const e of entries)(tiers[e.tier]??=[]).push({name:e.name,points:e.points,found:0});return {questionId:q.id,prompt:q.prompt,total:entries.length,totalFound:0,tiers}});data=url.searchParams.get('all')==='1'?{day,items}:items.find(x=>x.questionId===url.searchParams.get('q'))||{};}
    await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
   });
   await page.goto((process.env.PREVIEW_BASE_URL||'http://127.0.0.1:3160')+'/',{waitUntil:'domcontentloaded'});
   await page.getByText('Ready to Set Sail?').waitFor({timeout:90000});
   await page.getByRole('button',{name:/SET SAIL/}).click();
   const input=page.getByLabel('Your answer'); await input.fill(answer); await input.press('Enter');
   await page.locator('.fx-banner').getByText(answer === 'Noland' ? 'NOT ONE IN A LUFFILLION!' : 'ONE IN A LUFFILLION!', {exact:true}).waitFor({timeout:60000});
   await page.getByText(`+${points} pts`,{exact:true}).first().waitFor({timeout:30000});
   if (answer === 'Noland') assert.equal(await page.getByText('+100 pts',{exact:true}).count(),0);
   assert.ok(await page.getByText(expected,{exact:true}).count());
   if(answer==='Noland') {
    assert.ok(await page.getByText(/Noland’s reputation as a liar was undeserved/).count());
    assert.ok(await page.getByText(/Sorry!/).count());
    assert.ok(await page.getByText('Mont Blanc Noland',{exact:true}).count());
   }
   await page.waitForTimeout(2200);
   const confetti=await page.evaluate(()=>window.__confetti);
   if(reduce) assert.deepEqual(confetti,{whole:0,frayed:0,dust:0,darkLarge:0,shrunk:0},'reduced motion disables canvas confetti');
   else if(answer==='Noland') assert.ok(confetti.whole>0 && confetti.frayed>0 && confetti.dust>0 && confetti.darkLarge>0 && confetti.shrunk>0,'existing pieces darken, fray and dissolve into ash');
   else assert.ok(confetti.whole>0 && confetti.frayed===0 && confetti.dust===0,'genuine celebration is unchanged');
   assert.deepEqual(errors,[]); console.log(`${answer}: ${expected}, ${points} points rendered at ${viewport.width}px`); await page.close();
  }
 } finally {await browser.close();}
})().catch(error=>{console.error(error); process.exitCode=1;});
