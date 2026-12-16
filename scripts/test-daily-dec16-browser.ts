// Browser test against the isolated guest preview. Daily and grading APIs are mocked;
// no account, paid transaction, or official daily result is written.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { checkGuess, getDailyRun, tierCounts } from '../src/lib/daily';

const base = process.env.PREVIEW_BASE_URL ?? 'http://127.0.0.1:8181';
const questions = getDailyRun('2026-12-16');
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', args:['--no-sandbox']});
  try {
    for (const width of [320, 390, 1440]) {
      const page = await browser.newPage({viewport:{width,height:844}});
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/api/daily*', route => route.fulfill({json:{
        day:'2026-12-16', runId:'2026-12-16', questions:questions.map((q,index)=>({index,id:q.id,prompt:q.prompt,hint:q.hint,counts:tierCounts(q)})),
        seconds:25,maxPoints:700,serverNow:Date.now(),nextRunInMs:86400000,captain:null,equippedCharacter:'luffy',newlyUnlocked:[],finished:null,checkpoint:null,
      }}));
      await page.route('**/api/guess', route => {
        const body=route.request().postDataJSON();
        if (body.warm) return route.fulfill({json:{ok:true}});
        const question=questions.find(q=>q.id===body.questionId);
        const match=question ? checkGuess(question,body.guess) : null;
        return route.fulfill({json:match ? {correct:true,name:match.name,tier:match.tier,points:match.points} : {correct:false,suggestion:null}});
      });
      await page.goto(`${base}/daily-voyage`,{waitUntil:'domcontentloaded',timeout:90000});
      await page.getByRole('button',{name:/SET SAIL/}).click({timeout:60000});
      for (let i=0;i<5;i++) {
        await page.getByRole('heading',{name:questions[i].prompt,exact:true}).waitFor({timeout:15000});
        const guess = ['Luffy','Sogeking','Gear Second','Shakky','Zolo'][i];
        const input=page.getByRole('textbox',{name:'Your answer'});
        await input.fill(guess);
        const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/guess'&&r.request().postDataJSON()?.guess===guess);
        await input.press('Enter'); assert.equal((await (await response).json()).correct,true,guess);
        await page.getByRole('button',{name:/^NEXT/}).click({timeout:15000});
      }
      await page.getByRole('heading',{name:questions[5].prompt,exact:true}).waitFor({timeout:15000});
      assert.deepEqual(errors,[]); console.log(`${width}px: December 16 question sequence and accepted answers passed`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
