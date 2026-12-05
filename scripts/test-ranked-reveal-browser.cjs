// Local server only. Ranked API replies are synthetic; no live match is affected.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.BASE_URL || 'http://localhost:8096';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) throw new Error('Local server only');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/tmp/chromium',args:['--no-sandbox']});
  try {
    for (const width of [390,1440]) for (const scenario of ['first','second','cannon','plank','drown','showdown','final']) {
      const context = await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
      const page = await context.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      const card={accountId:'captain',username:'Tester',title:'Pirate',bounty:0,rankPoints:0,rankTier:'bronze',rankName:'Bronze',winStreak:0,wins:0,losses:0,draws:0,characterId:'luffy',lives:3,cosmetics:{death:['cannon','plank','drown'].includes(scenario)?scenario:'default'}};
      const delta={oldPoints:0,newPoints:0,delta:0,baseDelta:0,streakBonus:0,oldStreak:0,newStreak:0,oldTier:'bronze',newTier:'bronze'};
      const firstStart=Date.now()-1000;
      const pick={answer:'Luffy',tier:'rare',answeredAt:Date.now()};
      let stage='answer', revealStart=0;
      const reveal=()=>({roundNumber:1,prompt:'First question',yourPick:pick,opponentPick:null,loser:'opponent',showdown:false,decidedBy:null,startedAt:firstStart});
      const match=()=>{
        const finished=stage==='finished';
        const inReveal=stage==='reveal' && Date.now()<revealStart;
        return {id:'match-id',status:finished?'finished':'active',mode:'ranked',youRole:'p1',you:card,opponent:{...card,accountId:'opp',username:'Opponent',lives:finished?0:2},
          round:finished?null:stage==='answer'||stage==='locked'
            ?{roundNumber:1,prompt:'First question',hint:'Test hint',phase:'answering',startsAt:firstStart,endsAt:firstStart+60000,bonusSeconds:0,yourPick:stage==='locked'?pick:null,opponentLocked:scenario!=='first',showdown:false}
            :{roundNumber:2,prompt:'Second question',hint:'Next hint',phase:inReveal?'reveal':'answering',startsAt:revealStart,endsAt:revealStart+60000,bonusSeconds:3,yourPick:null,opponentLocked:false,showdown:scenario==='showdown'},
          lastReveal:stage==='reveal'||finished?reveal():null,history:stage==='reveal'||finished?[reveal()]:[],showdownMeter:0,
          result:finished?{outcome:'win',reason:'knockout',you:delta,opponent:delta,rewards:[]}:null};
      };
      await page.route('**/api/ranked**',async route=>{
        let feedback;
        if(route.request().method()==='POST') {
          feedback={kind:'correct',pick};
          if(scenario==='first') stage='locked';
          else if(scenario==='final') stage='finished';
          else {stage='reveal';revealStart=Date.now()+(scenario==='showdown'?4200:3200);}
        }
        await route.fulfill({json:{captain:{id:'captain',username:'Tester'},profile:card,inQueue:false,onlineCount:1,friends:[],searchResult:null,friendlyInvites:[],recentMatches:[],leaderboard:[],serverNow:Date.now(),partial:true,activeMatch:match(),feedback}}).catch(()=>{});
      });
      await page.goto(`${base}/ranked`,{waitUntil:'domcontentloaded'});
      await page.getByRole('heading',{name:'First question'}).waitFor();
      await page.getByLabel('Ranked answer').fill('Luffy');
      await page.getByRole('button',{name:/ATTACK/}).click();
      await page.locator('.rk-shout').filter({hasText:'RARE!'}).waitFor({timeout:2000});
      if(scenario==='first') { stage='reveal';revealStart=Date.now()+(scenario==='showdown'?4200:3200); }
      if(scenario!=='final') {
        await page.getByText('ROUND 1 RESULT').waitFor({timeout:2000});
        assert.ok(await page.getByText(/Next round in/).count(), 'round countdown is displayed');
        assert.ok(await page.locator(scenario==='plank'?'.rk-body.pose-plank-enforcer':'.rk-body.pose-attack').count(), 'attack pose plays during reveal');
        const deathFx={cannon:'.rk-cannon-stage',plank:'.rk-plank-board',drown:'.rk-drown-sea'}[scenario];
        if(deathFx) assert.ok(await page.locator(deathFx).count(), `${scenario} death animation plays`);
        if(scenario==='showdown') {
          await page.getByText(/SHOWDOWN NEXT/).waitFor();
          await page.locator('.rk-showdown-title').getByText('SHOWDOWN',{exact:true}).waitFor({timeout:4000});
        } else {
          await page.locator('.rk-callout.is-round').filter({hasText:'ROUND 2'}).waitFor({timeout:4000});
        }
        await page.getByRole('heading',{name:'Second question'}).waitFor({timeout:6000});
        await page.getByText(/ROUND 2 ·/).waitFor();
        assert.equal(await page.locator('.rk-shout').count(),0,'previous answer effect must not appear on next question');
      } else {
        await page.getByRole('heading',{name:'VICTORY!'}).waitFor();
      }
      assert.deepEqual(errors,[]);
      console.log(`${width}px ${scenario}: rare popup and ${scenario==='final'?'final result':'round reveal'} verified`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1)});
