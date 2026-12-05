// Local server only. Synthetic Adventure responses keep real accounts untouched.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.BASE_URL || 'http://localhost:8096';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) throw new Error('Local server only');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/tmp/chromium', args:['--no-sandbox'] });
  try {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({viewport:{width,height:width===390?844:900}, reducedMotion:'reduce'});
      const page = await context.newPage();
      await page.addInitScript(() => sessionStorage.setItem('luffillion-ranked-season-1-out-now','1'));
      const errors = []; page.on('pageerror', e=>errors.push(e.message));
      let signedIn = false, attempt = null, startedLevel = null, resumed = false;
      const profile = {completed:9,unlockedThrough:10,clears:[],badges:[],ultimate:{id:'adventure-pirate-king',title:'Pirate King',earned:false}};
      const reply = () => ({captain:signedIn?{id:'captain',username:'Tester'}:null,equippedCharacter:'luffy',profile,attempt,serverNow:Date.now(),hintTokens:0});
      await page.route('**/api/adventure**', async route=>{
        const body=route.request().method()==='POST'?route.request().postDataJSON():null;
        if (body?.action==='start') {
          startedLevel=body.level;
          attempt={id:'test-attempt',level:body.level,status:'active',cursor:0,score:0,correct:0,deadline:null,outcomes:Array(7).fill(null),question:null,lastResult:null,recap:null};
        }
        if (route.request().url().includes('?attempt=')) resumed=true;
        await route.fulfill({json:reply()});
      });
      await page.goto(`${base}/adventure`,{waitUntil:'domcontentloaded'});
      await page.getByRole('heading',{name:/GRAND LINE ADVENTURE/}).waitFor();
      assert.equal(await page.getByRole('button',{name:/SIGN IN TO SET SAIL/}).count(),1);
      assert.equal(await page.getByRole('progressbar',{name:'Adventure islands cleared'}).getAttribute('aria-valuenow'),'9');
      assert.equal(await page.getByText('NEXT DESTINATION · LV 10').count(),1);
      if (process.env.SCREENSHOTS) await page.screenshot({path:`/tmp/adventure-menu-${width}.png`});
      await page.getByRole('button',{name:/VIEW SEA CHART/}).click();
      assert.ok(await page.getByRole('button',{name:/Level 10:.*Available/}).isVisible());
      const mysteryNav=page.getByRole('navigation',{name:'Jump to saga'}).getByRole('button',{name:/Saga 2: locked/});
      assert.ok(await mysteryNav.isEnabled(),'future saga map can still be explored');
      await mysteryNav.click();
      assert.equal(await mysteryNav.getAttribute('aria-pressed'),'true');
      assert.ok(await page.locator('#adventure-level-11').isDisabled(),'future levels remain unplayable');
      assert.equal(await page.getByText('Alabasta',{exact:true}).count(),0,'future saga name is concealed');
      assert.equal(await page.locator('#adventure-saga-2 .adv-mystery-mark').count(),10);
      assert.equal(await page.locator('#adventure-saga-2 .adv-island-figure').count(),10);
      assert.equal(await page.locator('#adventure-level-11').getAttribute('aria-label'),'Level 11: unknown, locked.');
      assert.ok(await page.getByText('Clear level 10 to reveal this saga.').isVisible());
      assert.equal(await page.getByRole('progressbar',{name:'East Blue levels cleared'}).getAttribute('aria-valuenow'),'9');
      assert.equal(await page.locator('[data-current=true]').count(),1);
      assert.equal(await page.locator('[data-current=true]').getAttribute('data-level'),'10');
      if (process.env.SCREENSHOTS) await page.screenshot({path:`/tmp/adventure-mystery-${width}.png`});
      // Check the boundaries between sagas, including a fully completed voyage.
      for (const completed of [0,9,10,19,20,99,100]) {
        profile.completed=completed; profile.unlockedThrough=Math.min(100,completed+1);
        await page.reload();
        await page.getByRole('heading',{name:'GRAND LINE ADVENTURE',exact:true}).waitFor();
        const currentSaga=Math.min(10,Math.floor(completed/10)+1);
        const buttons=page.getByRole('navigation',{name:'Jump to saga'}).locator('button');
        for(let i=1;i<=10;i++) assert.equal(await buttons.nth(i-1).isDisabled(),false,`saga ${i} map is explorable after ${completed} clears`);
        assert.equal(await page.locator('.adv-saga.is-mystery').count(),10-currentSaga);
        assert.equal(await page.locator('[data-level]').count(),100);
        for (let i=currentSaga+1;i<=10;i++) {
          assert.equal(await page.locator(`#adventure-saga-${i} .adv-mystery-mark`).count(),10,'future map has ten question-mark silhouettes');
          assert.equal(await page.locator(`#adventure-saga-${i} .adv-level:disabled`).count(),10,'future levels cannot be played');
          assert.equal((await buttons.nth(i-1).innerText()).includes('???'),true,'future saga name is concealed in navigation');
        }
        if(completed<100) assert.equal(await page.locator('[data-current=true]').getAttribute('data-level'),String(completed+1));
        if(completed>0) assert.equal(await page.locator('#adventure-level-1').getAttribute('data-state'),'cleared','past levels stay playable');
        if(completed<99 && (completed+1)%10!==0) assert.equal(await page.locator(`#adventure-level-${completed+2}`).getAttribute('data-state'),'locked','current saga remains sequential');
      }
      profile.completed=9;profile.unlockedThrough=10;
      signedIn=true; await page.reload();
      await page.getByRole('button',{name:'SET SAIL ➜'}).click();
      await page.getByRole('heading',{name:'Ready for a real challenge?'}).waitFor();
      assert.equal(startedLevel,10,'launches next unlocked level');
      await page.getByRole('button',{name:'Island map'}).click();
      await page.getByRole('button',{name:'RESUME VOYAGE ➜'}).click();
      await page.getByRole('heading',{name:'Ready for a real challenge?'}).waitFor();
      assert.equal(resumed,true,'resumes active attempt instead of starting a new one');
      assert.deepEqual(errors,[]);
      console.log(`${width}px: guest menu, progress, map, launch and resume passed`);
      await context.close();
      // Simulate actual server responses for a new clear, replay, failure, and final boss.
      for (const scenario of [
        {before:9,level:10,after:10,status:'passed',show:true},
        {before:10,level:10,after:10,status:'passed',show:false},
        {before:9,level:10,after:9,status:'failed',show:false},
        {before:8,level:9,after:9,status:'passed',show:false},
        {before:99,level:100,after:100,status:'passed',show:false},
      ]) {
        const motion=scenario.show&&width===1440?'no-preference':'reduce';
        const c=await browser.newContext({viewport:{width,height:width===390?844:900},reducedMotion:motion});
        const p=await c.newPage();
        await p.addInitScript(()=>{
          sessionStorage.setItem('luffillion-ranked-season-1-out-now','1');
          window.__bossAudioFrequencies=[];
          const original=AudioParam.prototype.setValueAtTime;
          AudioParam.prototype.setValueAtTime=function(value,time){window.__bossAudioFrequencies.push(value);return original.call(this,value,time);};
        });
        let completed=scenario.before, run=null, pending=null, opens=0, acknowledgements=0;
        await p.route('**/api/adventure**',async route=>{
          const body=route.request().method()==='POST'?route.request().postDataJSON():null;
          if(body?.action==='start') run={id:'unlock-attempt',level:scenario.level,status:'active',cursor:6,score:600,correct:6,deadline:null,outcomes:['solved','solved','solved','solved','solved','solved',null],question:null,lastResult:null,recap:null};
          if(body?.action==='begin') { run.question={id:'test',prompt:'Final question?',hint:'A hint',depth:1};run.deadline=Date.now()+25000; }
          if(body?.action==='guess') {
            completed=scenario.after;run={...run,status:scenario.status,cursor:7,score:scenario.status==='passed'?700:0,question:null,deadline:null,lastResult:{depth:3,prompt:'Final question?',answer:'test',accepted:['test'],correct:true,points:100,attempts:1}};
            if(scenario.status==='passed' && scenario.after>scenario.before && scenario.level%10===0) pending={level:scenario.level,reward:null};
          }
          if(body?.action==='open_mystery') { opens++;pending={...pending,reward:{kind:'berries',amount:500,label:'500 Berries',sublabel:'Credited to your Berry pouch',rarity:'rare'}}; }
          if(body?.action==='ack_mystery') { acknowledgements++;pending=null; }
          await route.fulfill({json:{captain:{id:'captain',username:'Tester'},equippedCharacter:'luffy',profile:{completed,unlockedThrough:Math.min(100,completed+1),clears:[],badges:[],ultimate:{id:'adventure-pirate-king',title:'Pirate King',earned:false}},attempt:run,pendingMystery:pending,feedback:body?.action==='guess'?{kind:'correct'}:undefined,serverNow:Date.now(),hintTokens:0}});
        });
        await p.goto(`${base}/adventure`,{waitUntil:'domcontentloaded'});
        if(scenario.before===10) {
          await p.getByRole('button',{name:/VIEW SEA CHART/}).click();
          await p.getByRole('button',{name:/Level 10:.*Cleared/}).click();
        } else await p.getByRole('button',{name:'SET SAIL ➜'}).click();
        await p.getByRole('button',{name:/SET SAIL ▸/}).click();
        await p.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Adventure answer');
        await p.getByRole('textbox',{name:'Adventure answer'}).fill('test');
        await p.getByRole('button',{name:'ANSWER ▸'}).click();
        await p.getByRole('heading',{name:scenario.status==='passed'?(scenario.level===100?'You are the Pirate King!':scenario.level%10===0?'Boss defeated!':'Onward, captain.'):'Another voyage awaits.'}).waitFor();
        const dialog=p.getByRole('dialog',{name:'Alabasta'});
        assert.equal(await dialog.count(),scenario.show?1:0,`unlock celebration for ${JSON.stringify(scenario)}`);
        if(scenario.show) {
          assert.ok(await dialog.isVisible());
          assert.ok(await dialog.getByText('SAGA 02 UNLOCKED',{exact:false}).isVisible());
          if(motion==='reduce') assert.equal(await p.locator('.adv-unlock-shadow').evaluate(el=>getComputedStyle(el).display),'none');
          else {
            assert.equal(await p.locator('.adv-unlock-shadow').evaluate(el=>getComputedStyle(el).animationName),'adv-unlock-shadow');
            await p.waitForTimeout(3000);
          }
          assert.equal(opens,0,'box does not open before saga animation is dismissed');
          if(process.env.SCREENSHOTS) await p.screenshot({path:`/tmp/adventure-unlock-${width}.png`});
          await dialog.getByRole('button',{name:'CONTINUE THE VOYAGE ▸'}).click();
          assert.equal(await dialog.count(),0,'celebration closes');
          const box=p.getByRole('dialog',{name:/MYSTERY REWARD UNLOCKED|ROLLING GRAND LINE VAULT|UNSEALING THE MYSTERY BOX/});
          await box.waitFor();
          assert.equal(opens,1,'boss box opens only after saga reveal');
          const frequencies=await p.evaluate(()=>window.__bossAudioFrequencies);
          assert.equal(frequencies.filter(f=>f===130.81).length,0,'final boss answer does not play the answer fanfare');
          assert.equal(frequencies.filter(f=>f===140).length,0,'Mystery Box does not play the correct-answer fanfare');
          if(motion==='no-preference') {
            assert.equal(await box.getByRole('button',{name:'COLLECT REWARD ▸'}).count(),0,'opening is still running');
            assert.equal(await p.locator('.bp-vault-cinematic').count(),1,'full-screen cinematic is present');
            assert.equal(await p.locator('.bp-vault-treasure .pc-lid').count(),1,'cinematic chest has an animated lid');
            if(process.env.SCREENSHOTS) { await p.waitForTimeout(2200); await p.screenshot({path:`/tmp/adventure-vault-charge-${width}.png`}); await p.waitForTimeout(2000); await p.screenshot({path:`/tmp/adventure-vault-burst-${width}.png`}); }
            await p.locator('.bp-mystery-track').waitFor({timeout:10000});
            assert.equal(await p.locator('.bp-mystery-track').evaluate(el=>getComputedStyle(el).animationDuration),'15s');
            assert.equal(await p.locator('.bp-mystery-track').evaluate(el=>getComputedStyle(el).animationDelay),'0s');
            assert.equal(await p.locator('.bp-mystery-chest .pc-lid').count(),1,'animated chest lid is present');
            if(process.env.SCREENSHOTS) { await p.screenshot({path:`/tmp/adventure-box-intro-${width}.png`}); await p.waitForTimeout(3500); await p.screenshot({path:`/tmp/adventure-box-spin-${width}.png`}); }
          }
          await box.getByRole('button',{name:'COLLECT REWARD ▸'}).waitFor({timeout:30000});
          if(process.env.SCREENSHOTS) await p.screenshot({path:`/tmp/adventure-box-${width}.png`});
          if(width===390) {
            await p.reload();
            await p.getByRole('dialog',{name:/MYSTERY REWARD UNLOCKED|ROLLING GRAND LINE VAULT|UNSEALING THE MYSTERY BOX/}).waitFor();
            assert.equal(opens,1,'refresh preserves the already-rolled reward');
            assert.equal(await p.locator('.adv-unlock').count(),0,'saga reveal does not repeat on refresh');
          }
          await box.getByRole('button',{name:'COLLECT REWARD ▸'}).click({timeout:30000});
          await box.waitFor({state:'detached'});
          assert.equal(acknowledgements,1);
          if(width!==390) await p.getByRole('button',{name:'VIEW MAP'}).click();
          assert.equal(await p.locator('#adventure-level-11').getAttribute('data-state'),'available');
          await p.reload();
          await p.getByRole('heading',{name:'GRAND LINE ADVENTURE',exact:true}).waitFor();
          assert.equal(await p.locator('.adv-unlock').count(),0,'does not replay on reload');
        }
        if(scenario.level===100) {
          const box=p.getByRole('dialog',{name:/MYSTERY REWARD UNLOCKED|ROLLING GRAND LINE VAULT|UNSEALING THE MYSTERY BOX/});
          await box.waitFor();assert.equal(opens,1,'final boss box opens without a next saga');
          await box.getByRole('button',{name:'COLLECT REWARD ▸'}).click();
          await box.waitFor({state:'detached'});
        }
        if(!scenario.show&&scenario.level!==100) assert.equal(opens,0,'no box for replay, loss or ordinary level');
        await c.close();
      }
      // Previous boss clears are presented in order, and a refresh retains their roll.
      {
        const c=await browser.newContext({viewport:{width,height:width===390?844:900},reducedMotion:'reduce'});
        const p=await c.newPage();await p.addInitScript(()=>sessionStorage.setItem('luffillion-ranked-season-1-out-now','1'));
        const queue=[{level:10,reward:null},{level:20,reward:null}];let opened=0;
        await p.route('**/api/adventure**',async route=>{
          const body=route.request().method()==='POST'?route.request().postDataJSON():null;
          if(body?.action==='open_mystery'){opened++;queue[0].reward={kind:'hint_token',amount:1,label:'1× Hint Token',sublabel:'Suggested answers',rarity:'common'};}
          if(body?.action==='ack_mystery') queue.shift();
          await route.fulfill({json:{captain:{id:'captain',username:'Tester'},equippedCharacter:'luffy',profile:{completed:20,unlockedThrough:21,clears:[],badges:[],ultimate:{id:'adventure-pirate-king',title:'Pirate King',earned:false}},attempt:null,pendingMystery:queue[0]??null,serverNow:Date.now(),hintTokens:0}});
        });
        await p.goto(`${base}/adventure`);
        for(let i=0;i<2;i++){
          const box=p.getByRole('dialog',{name:/MYSTERY REWARD UNLOCKED|ROLLING GRAND LINE VAULT|UNSEALING THE MYSTERY BOX/});
          await box.getByRole('button',{name:'COLLECT REWARD ▸'}).click();
          await p.waitForFunction(n=>document.querySelectorAll('.bp-mystery-modal').length===0||document.querySelector('.bp-mystery-modal')?.textContent?.includes('1× Hint Token'),i);
        }
        await p.locator('.bp-mystery-modal').waitFor({state:'detached'});
        assert.equal(opened,2,'one opening per previously earned boss box');
        await c.close();
      }
      // The spinning reel makes ratchet sounds, but respects the game's mute setting.
      if(width===390) for(const muted of [false,true]){
        const c=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'no-preference'});
        await c.addInitScript(({muted})=>{
          sessionStorage.setItem('luffillion-ranked-season-1-out-now','1');
          localStorage.setItem('luffillion:muted',muted?'1':'0');
          window.__mysteryOscillators=0;window.__mysteryFrequencies=[];
          const setValue=AudioParam.prototype.setValueAtTime;
          AudioParam.prototype.setValueAtTime=function(value,time){window.__mysteryFrequencies.push(value);return setValue.call(this,value,time);};
          const original=AudioContext.prototype.createOscillator;
          AudioContext.prototype.createOscillator=function(){window.__mysteryOscillators++;return original.call(this);};
        },{muted});
        const p=await c.newPage();
        await p.route('**/api/adventure**',route=>route.fulfill({json:{captain:{id:'captain',username:'Tester'},equippedCharacter:'luffy',profile:{completed:10,unlockedThrough:11,clears:[],badges:[],ultimate:{id:'adventure-pirate-king',title:'Pirate King',earned:false}},attempt:null,pendingMystery:{level:10,reward:{kind:'berries',amount:500,label:'500 Berries',sublabel:'Credited to your Berry pouch',rarity:'rare'}},serverNow:Date.now(),hintTokens:0}}));
        await p.goto(`${base}/adventure`);
        await p.locator('.bp-mystery-track').waitFor();
        const initial=await p.evaluate(()=>window.__mysteryOscillators);
        await p.waitForTimeout(3500);
        const after=await p.evaluate(()=>window.__mysteryOscillators);
        if(muted) assert.equal(after,0,'mute suppresses Mystery Box sounds');
        else { assert.ok(after>initial,'ratchet sounds are played while the reel spins');assert.ok(await p.evaluate(()=>window.__mysteryFrequencies.includes(290)),'reel produces its distinct mechanical tick'); }
        await c.close();
      }
      console.log(`${width}px: new saga celebration, saved boss boxes, replay and boundary cases passed`);
    }
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exit(1)});
