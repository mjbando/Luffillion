// Browser smoke test for the isolated COLOSSEUM_PREVIEW=1 server.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = `http://127.0.0.1:${process.env.COLOSSEUM_PREVIEW_PORT || '3113'}`;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || '/tmp/chromium', args: ['--no-sandbox'] });
  try {
    // Default preview root must start with Afro Luffy + Updated Colosseum Boxing (Victory Animation) already equipped.
    const def = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await def.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
    await def.locator('.rk-colosseum-lobby').waitFor();
    assert.equal(await def.locator('[data-boxing-preview-version="boxing-victory-arena-13"]').count(), 1, 'root redirects to latest colosseum rewards & badge preview');
    // Verify Colosseum placement rewards (Top 3 + 4-10 Legendary + 11-25 Epic) and zero TBD copy.
    const rewardsText = await def.locator('.cr-rewards').innerText();
    assert.match(rewardsText, /Each of the top three wins all four\./);
    assert.match(rewardsText, /COLOSSEUM WINNER BADGE/);
    assert.match(rewardsText, /PLACES 4–10[\s\S]*1× LEGENDARY CHEST[\s\S]*\+ 500 BERRIES/);
    assert.match(rewardsText, /PLACES 11–25[\s\S]*1× EPIC CHEST[\s\S]*\+ 500 BERRIES/);
    assert.doesNotMatch(rewardsText, /TBD/i, 'runner-up prizes are no longer TBD');
    // Verify Top 3 Winner badge on Captain Card & Nameplate.
    assert.ok(await def.locator('.rk-captain [data-colosseum-winner-badge="true"]').count() >= 1, 'Captain Card displays Colosseum Tournament Winner showcase badge');
    assert.ok(await def.locator('[data-colosseum-winner-tag="true"]').count() >= 3, 'Top 3 gladiators display Colosseum Winner nameplate badge');
    // Verify Player Card modal shows Colosseum Tournament Winner showcase + achievement ONLY for Top 3 winners.
    await def.getByRole('button', { name: /#2 StrawHatKing: view player card/ }).click();
    await def.locator('[role="dialog"] [data-colosseum-winner-badge="true"]').waitFor();
    assert.equal(await def.locator('[role="dialog"] [data-profile-achievement="colosseum-champion"]').count(), 1, 'Top 3 player profile shows Colosseum Champion achievement');
    await def.getByRole('button', { name: 'Close player card' }).click();
    await def.getByRole('button', { name: /#4 SaboFlame: view player card/ }).click();
    await def.locator('[role="dialog"] #profile-achievements-title').waitFor();
    assert.equal(await def.locator('[role="dialog"] [data-colosseum-winner-badge="true"]').count(), 0, '4th-place player does not get Top 3 Winner badge');
    assert.equal(await def.locator('[role="dialog"] [data-profile-achievement="colosseum-champion"]').count(), 0, '4th-place player does not get Colosseum Champion achievement');
    await def.getByRole('button', { name: 'Close player card' }).click();
    // Verify Ranked Achievements panel shows Tournament Honors (Colosseum Champion) + Colosseum placement chests.
    await def.locator('[data-ranked-menu="achievements"]').click();
    await def.locator('[data-ranked-achievement="colosseum-champion"]').waitFor();
    assert.equal(await def.locator('[data-ranked-achievement="colosseum-champion"]').getAttribute('data-earned'), 'true');
    assert.match(await def.locator('.uc-wrap').innerText(), /Colosseum Tournament · #4/);
    assert.match(await def.locator('.uc-wrap').innerText(), /Colosseum Tournament · #12/);
    await def.getByRole('button', { name: 'Close ranked menu' }).click();
    await def.locator('[data-ranked-menu="locker"]').click();
    await def.locator('[data-victory-fx="colosseum-boxing"]').getByRole('button', { name: 'EQUIPPED' }).waitFor();
    assert.equal(await def.locator('[data-victory-fx="colosseum-boxing"]').getByRole('button', { name: 'EQUIPPED' }).count(), 1, 'equipped under Match Victory Animations on root');
    assert.equal(await def.locator('[data-death-fx="colosseum-boxing"]').count(), 0, 'no longer listed under Round Death Animations');
    await def.close();

    for (const viewport of [{ width: 1440, height: 1000 }, { width: 680, height: 850 }, { width: 390, height: 844 }, { width: 320, height: 750 }]) {
      const page = await browser.newPage({ viewport });
      const errors = [];
      await page.addInitScript(() => {
        window.__bellNotes = [];
        window.__punchNotes = [];
        const original = AudioParam.prototype.setValueAtTime;
        AudioParam.prototype.setValueAtTime = function (value, time) {
          if (value === 1047) window.__bellNotes.push(time);
          if ([550, 620, 710, 780, 845, 915].includes(value)) window.__punchNotes.push(time);
          return original.call(this, value, time);
        };
      });
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(`${base}/preview-colosseum?boxing=standard`, { waitUntil: 'domcontentloaded' });
      await page.locator('.rk-colosseum-lobby').waitFor();
      assert.equal(await page.locator('[data-boxing-preview-version="boxing-victory-arena-13"]').count(), 1, 'the restarted server presents the latest colosseum rewards & badge preview');
      assert.equal(await page.locator('[data-colosseum-scene="lobby"] svg').count(), 1);
      assert.equal(await page.locator('[data-colosseum-scene="lobby"] image').count(), 0, 'lobby scenery is drawn, not a picture');
      assert.ok(await page.locator('.cr-scene-flag').count() >= 6, 'animated pennants');
      assert.equal(await page.locator('.cr-podium-card').count(), 3);
      assert.equal(await page.locator('.cr-rewards [data-portrait="afro-luffy"]').count(), 1);
      const before = await page.locator('.cr-clock-digits').innerText();
      await page.waitForTimeout(1200);
      assert.notEqual(await page.locator('.cr-clock-digits').innerText(), before, 'countdown ticks');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'no horizontal overflow');
      // Use the real Ranked locker UI (Match Victory Animations) and the demo's in-memory equip API.
      await page.locator('[data-ranked-menu="locker"]').click();
      const boxer = page.locator('[data-victory-fx="colosseum-boxing"]');
      const standard = page.locator('[data-victory-fx="default"]');
      await boxer.getByText('K.O.', { exact: true }).waitFor();
      assert.equal(await standard.getByRole('button', { name: 'EQUIPPED' }).count(), 1, 'preview starts with standard victory animation');
      await boxer.getByRole('button', { name: 'EQUIP ▸' }).click();
      await boxer.getByRole('button', { name: 'EQUIPPED' }).waitFor();
      await standard.getByRole('button', { name: 'EQUIP ▸' }).click();
      await standard.getByRole('button', { name: 'EQUIPPED' }).waitFor();
      await boxer.getByRole('button', { name: 'EQUIP ▸' }).click();
      await boxer.getByRole('button', { name: 'EQUIPPED' }).waitFor();
      await page.getByRole('button', { name: 'Close ranked menu' }).click();
      await page.locator('[data-ranked-menu="locker"]').click();
      await boxer.getByRole('button', { name: 'EQUIPPED' }).waitFor();
      await page.getByRole('button', { name: 'Close ranked menu' }).click();
      await page.getByRole('button', { name: /FIND MATCH/ }).click();
      await page.locator('.rk-stage.is-colosseum').waitFor();
      assert.equal(await page.locator('[data-colosseum-scene="battle"] svg').count(), 1);
      assert.equal(await page.locator('[data-colosseum-scene="battle"] image').count(), 0, 'battle scenery is drawn, not a picture');
      await page.locator('input').first().fill('Luffy');
      await page.evaluate(() => { window.__bellNotes = []; window.__punchNotes = []; });
      await page.locator('input').first().press('Enter');
      await page.locator('.rk-stage.is-boxing-arena .rk-boxing-fx').waitFor();
      // Verify the spawned Championship Boxing Arena encloses both fighters inside the ring.
      assert.equal(await page.locator('.rk-boxing-arena-back').count(), 1, 'back boxing arena layer spawns');
      assert.equal(await page.locator('.rk-boxing-arena-front').count(), 1, 'front boxing arena layer spawns');
      assert.equal(await page.locator('.rk-boxing-post').count(), 4, 'four corner ring posts surround the ring');
      assert.equal(await page.locator('.rk-boxing-beam').count(), 4, 'four overhead stadium spotlights illuminate the ring');
      assert.equal(await page.locator('.rk-boxing-jumbotron').count(), 1, 'championship jumbotron hangs overhead');
      assert.ok(await page.locator('.rk-boxing-paparazzi i').count() >= 12, 'stadium crowd camera flashes');
      const insideRing = await page.locator('.rk-stage').evaluate(el => {
        const stage = el.getBoundingClientRect();
        const leftFighter = el.querySelector('.rk-fighter-slot.is-left').getBoundingClientRect();
        const rightFighter = el.querySelector('.rk-fighter-slot.is-right').getBoundingClientRect();
        const backZ = Number(getComputedStyle(el.querySelector('.rk-boxing-arena-back')).zIndex);
        const frontZ = Number(getComputedStyle(el.querySelector('.rk-boxing-arena-front')).zIndex);
        return backZ === 2 && frontZ === 5 &&
          leftFighter.left >= stage.left && rightFighter.right <= stage.right &&
          leftFighter.bottom <= stage.bottom && rightFighter.bottom <= stage.bottom;
      });
      assert.ok(insideRing, `both fighters sit inside the 3D-layered boxing ring at ${viewport.width}px`);
      await page.waitForFunction(() => window.__bellNotes.length >= 6, null, { timeout: 5000 });
      const bellNotes = await page.evaluate(() => window.__bellNotes);
      const rings = [...new Set(bellNotes.map(time => time.toFixed(3)))].map(Number);
      assert.equal(rings.length, 3, 'exactly three opening bell strikes');
      assert.ok(rings[2] - rings[0] < 0.4, 'the three bells ring together');
      const punches = await page.evaluate(() => window.__punchNotes);
      assert.ok(punches.length >= 6 && Math.min(...punches) > rings[2], 'all three bells precede the punches');
      assert.ok(Math.max(...punches) - Math.min(...punches) < 0.72, 'six hits land as a fast flurry');
      assert.equal(await page.locator('.rk-fighter-slot.is-left .pose-boxing-attacker').count(), 1, 'winning player attacks');
      assert.equal(await page.locator('.rk-fighter-slot.is-right .pose-colosseum-boxing').count(), 1, 'opponent reacts');
      assert.equal(await page.locator('.pose-boxing-attacker .rk-afro-fight-frame').count(), 15, 'distinct full-body drawings, not extra overlaid hands');
      assert.equal(await page.locator('.rk-boxer-glove, .rk-afro-punch-arm').count(), 0, 'no invented arms or third gloves');
      for (const [time, expected] of [[100, 'front'], [350, 'turn'], [650, 'step'], [900, 'guard'], [1050, 'jab-prep'], [1140, 'jab'], [1190, 'jab-retract'], [1210, 'cross-prep'], [1280, 'cross'], [1325, 'slip'], [1350, 'jab-prep'], [1420, 'body-shot'], [1465, 'jab-retract'], [1500, 'cross-prep'], [1560, 'hook'], [1610, 'slip'], [1640, 'jab-prep'], [1700, 'jab'], [1750, 'jab-retract'], [1785, 'cross-prep'], [1840, 'cross'], [1900, 'slip'], [2000, 'windup'], [2210, 'upper-rise'], [2340, 'uppercut'], [2600, 'upper-follow'], [3000, 'guard'], [4000, 'front']]) {
        await page.locator('.rk-stage').evaluate((el, time) => {
          for (const anim of el.getAnimations({ subtree: true })) { anim.pause(); anim.currentTime = time; }
        }, time);
        const visible = await page.locator('.pose-boxing-attacker').evaluate(el => {
          const frames = [...el.querySelectorAll('.rk-afro-fight-frame')]
            .filter(node => getComputedStyle(node).opacity === '1').map(node => node.dataset.boxingFrame);
          if (getComputedStyle(el.querySelector('.rk-afro-fight-front')).opacity === '1') frames.push('front');
          const frontAuraOpacity = getComputedStyle(el.querySelector('.rk-afro-rig-aura')).opacity;
          const activeAuras = [...el.querySelectorAll('.aura-layer:not(.aura-boost) .rk-afro-fight-aura')]
            .filter(node => getComputedStyle(node).opacity === '1')
            .map(node => [...node.classList].find(c => c.startsWith('is-'))?.slice(3));
          return { frames, frontAuraOpacity, activeAuras };
        });
        assert.deepEqual(visible.frames, [expected], `at ${time}ms show only the ${expected} pose`);
        if (expected === 'front') {
          assert.equal(visible.frontAuraOpacity, '1', `at ${time}ms front aura matches front pose`);
          assert.deepEqual(visible.activeAuras, [], `at ${time}ms no side aura overlaps front pose`);
        } else {
          assert.equal(visible.frontAuraOpacity, '0', `at ${time}ms front aura never lingers behind turned body`);
          assert.deepEqual(visible.activeAuras, [expected], `at ${time}ms Mythic aura follows ${expected} pose`);
        }
        if ([1140, 1280, 1420, 1560, 1700, 1840, 2340].includes(time)) {
          const contact = await page.locator('.rk-stage').evaluate(el => {
            const frame = [...el.querySelectorAll('.rk-afro-fight-frame')].find(node => getComputedStyle(node).opacity === '1');
            const tip = new DOMPoint(Number(frame.getAttribute('x')) + 110, Number(frame.getAttribute('y')) + 32).matrixTransform(frame.getScreenCTM());
            const foe = el.querySelector('.pose-colosseum-boxing svg').getBoundingClientRect();
            return tip.x >= foe.left + foe.width * 0.40 && tip.x <= foe.left + foe.width * 0.78 && tip.y >= foe.top + foe.height * 0.15 && tip.y <= foe.bottom - foe.height * 0.15;
          });
          assert.ok(contact, `glove reaches opponent at ${time}ms at ${viewport.width}px`);
        }
      }
      await page.locator('.rk-stage').evaluate(el => {
        for (const anim of el.getAnimations({ subtree: true })) { anim.pause(); anim.currentTime = 2420; }
      });
      assert.ok(Number(await page.locator('.rk-boxing-final-impact').evaluate(el => getComputedStyle(el).opacity)) > 0, 'knockout burst appears');
      assert.ok(Number(await page.locator('.rk-boxing-lightning').evaluate(el => getComputedStyle(el).opacity)) > 0, 'knockout lightning appears');
      assert.equal(Number(await page.locator('.rk-result-banner').evaluate(el => getComputedStyle(el).opacity)), 0, 'result waits for the knockout');
      await page.getByRole('button', { name: 'BACK TO LOBBY' }).click();
      await page.waitForTimeout(8500);
      assert.match(await page.locator('.is-place-3').innerText(), /19 WINS/);
      assert.deepEqual(errors, []);
      await page.close();
    }

    // Exercise the mirrored choreography when an Afro Luffy opponent wins the match.
    const mirrored = await browser.newPage({ viewport: { width: 320, height: 750 } });
    await mirrored.goto(`${base}/preview-colosseum?boxing=opponent`, { waitUntil: 'domcontentloaded' });
    await mirrored.getByRole('button', { name: /FIND MATCH/ }).click();
    await mirrored.locator('.rk-stage').waitFor();
    await mirrored.locator('input').first().fill('Luffy');
    await mirrored.locator('input').first().press('Enter');
    await mirrored.locator('.rk-stage.is-boxing-arena .rk-boxing-fx.is-left').waitFor();
    assert.equal(await mirrored.locator('.rk-boxing-arena-back').count(), 1, 'mirrored match win spawns boxing arena');
    assert.equal(await mirrored.locator('.rk-fighter-slot.is-right .pose-boxing-attacker').count(), 1, 'winning Afro Luffy opponent attacks from the right');
    assert.equal(await mirrored.locator('.rk-fighter-slot.is-left .pose-colosseum-boxing').count(), 1, 'losing player reacts on the left');
    assert.equal(await mirrored.locator('.rk-fighter-slot.is-right .rk-afro-fight-frame').count(), 15, 'side-on boxing poses work when mirrored');
    assert.equal(await mirrored.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'mirrored finisher has no overflow');
    await mirrored.close();

    // Reduced motion spawns the still boxing arena on match win, preserves the regular portrait, and shows static K.O.
    const reduced = await browser.newPage({ reducedMotion: 'reduce' });
    await reduced.goto(`${base}/preview-colosseum`, { waitUntil: 'domcontentloaded' });
    await reduced.getByRole('button', { name: /FIND MATCH/ }).click();
    await reduced.locator('input').first().fill('Luffy');
    await reduced.locator('input').first().press('Enter');
    await reduced.locator('.rk-stage.is-boxing-arena .rk-boxing-fx').waitFor();
    assert.equal(await reduced.locator('.rk-boxing-arena-back').evaluate(el => getComputedStyle(el).opacity), '1');
    assert.equal(await reduced.locator('.rk-stage-inner.is-boxing-impact').evaluate(el => getComputedStyle(el).animationName), 'none');
    assert.equal(await reduced.locator('.rk-afro-fight-front').evaluate(el => getComputedStyle(el).opacity), '1');
    await reduced.locator('.rk-stage').evaluate(el => {
      for (const anim of el.getAnimations({ subtree: true })) { anim.pause(); anim.currentTime = 3500; }
    });
    assert.equal(await reduced.locator('.rk-boxing-ko').evaluate(el => getComputedStyle(el).opacity), '1');
    await reduced.close();

    // Intermediate rounds (normal round & approaching showdown) must NEVER trigger the victory boxing arena.
    for (const mode of ['round', 'showdown']) {
      const round = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await round.addInitScript(() => {
        window.__bellNotes = [];
        const original = AudioParam.prototype.setValueAtTime;
        AudioParam.prototype.setValueAtTime = function (value, time) {
          if (value === 1047) window.__bellNotes.push(time);
          return original.call(this, value, time);
        };
      });
      await round.goto(`${base}/preview-colosseum?boxing=${mode}`, { waitUntil: 'domcontentloaded' });
      await round.getByRole('button', { name: /FIND MATCH/ }).click();
      await round.locator('.rk-stage').waitFor();
      await round.locator('input').first().fill('Luffy');
      await round.evaluate(() => { window.__bellNotes = []; });
      await round.locator('input').first().press('Enter');
      await round.waitForTimeout(900);
      assert.equal(await round.locator('.rk-boxing-fx, .rk-boxing-arena-back, .pose-boxing-attacker').count(), 0, `${mode}: intermediate round never plays victory boxing`);
      assert.deepEqual(await round.evaluate(() => window.__bellNotes), [], `${mode}: intermediate round never rings boxing bell`);
      await round.close();
    }

    // Losing the match as Afro Luffy must NEVER trigger the victory boxing arena.
    const loss = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await loss.addInitScript(() => {
      window.__bellNotes = [];
      const original = AudioParam.prototype.setValueAtTime;
      AudioParam.prototype.setValueAtTime = function (value, time) {
        if (value === 1047) window.__bellNotes.push(time);
        return original.call(this, value, time);
      };
    });
    await loss.goto(`${base}/preview-colosseum?boxing=loss`, { waitUntil: 'domcontentloaded' });
    await loss.getByRole('button', { name: /FIND MATCH/ }).click();
    await loss.locator('.rk-stage').waitFor();
    await loss.locator('input').first().fill('Luffy');
    await loss.evaluate(() => { window.__bellNotes = []; });
    await loss.locator('input').first().press('Enter');
    await loss.getByRole('button', { name: 'BACK TO LOBBY' }).waitFor();
    assert.equal(await loss.locator('.rk-boxing-fx, .rk-boxing-arena-back, .pose-boxing-attacker').count(), 0, 'losing Afro Luffy player does not play victory boxing');
    assert.deepEqual(await loss.evaluate(() => window.__bellNotes), [], 'losing Afro Luffy player does not ring boxing bell');
    await loss.close();

    // Default remains selectable, and the demo refuses boxing with the wrong skin.
    const equipment = await browser.newPage();
    await equipment.goto(`${base}/preview-colosseum?boxing=standard`, { waitUntil: 'domcontentloaded' });
    await equipment.locator('.rk-colosseum-lobby').waitFor();
    const states = await equipment.evaluate(async () => {
      const equip = (kind, itemId) => fetch('/api/battle-pass', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'equip', kind, itemId }) });
      const equipped = await (await equip('victory', 'colosseum-boxing')).json();
      const changed = await (await equip('character', 'luffy')).json();
      const rejected = await equip('victory', 'colosseum-boxing');
      const reset = await (await equip('victory', 'default')).json();
      return { equipped: equipped.state.equipped, changed: changed.state.equipped, rejected: rejected.status, reset: reset.state.equipped };
    });
    assert.equal(states.equipped.victory, 'colosseum-boxing');
    assert.equal(states.changed.character, 'luffy');
    assert.equal(states.rejected, 400, 'cannot newly equip boxing without Afro Luffy');
    assert.equal(states.reset.victory, 'default');
    await equipment.getByRole('button', { name: /FIND MATCH/ }).click();
    await equipment.locator('.rk-stage').waitFor();
    await equipment.locator('input').first().fill('Luffy');
    await equipment.locator('input').first().press('Enter');
    await equipment.getByRole('button', { name: 'BACK TO LOBBY' }).waitFor();
    assert.equal(await equipment.locator('.rk-boxing-fx, .rk-boxing-arena-back').count(), 0, 'choosing standard does not spawn boxing arena');
    await equipment.close();

    // A stale equipped cosmetic must never trigger with another character.
    const noSkin = await browser.newPage();
    await noSkin.addInitScript(() => {
      window.__bellNotes = [];
      const original = AudioParam.prototype.setValueAtTime;
      AudioParam.prototype.setValueAtTime = function (value, time) {
        if (value === 1047) window.__bellNotes.push(time);
        return original.call(this, value, time);
      };
    });
    await noSkin.goto(`${base}/preview-colosseum?boxing=noskin`, { waitUntil: 'domcontentloaded' });
    await noSkin.getByRole('button', { name: /FIND MATCH/ }).click();
    await noSkin.locator('.rk-stage').waitFor();
    await noSkin.locator('input').first().fill('Luffy');
    await noSkin.evaluate(() => { window.__bellNotes = []; });
    await noSkin.locator('input').first().press('Enter');
    await noSkin.getByRole('button', { name: 'BACK TO LOBBY' }).waitFor();
    assert.equal(await noSkin.locator('.rk-boxing-fx, .rk-boxing-arena-back, .pose-boxing-attacker, .rk-afro-fight-frame').count(), 0, 'boxing is disabled without Afro Luffy');
    assert.deepEqual(await noSkin.evaluate(() => window.__bellNotes), [], 'boxing bell does not play without Afro Luffy');
    await noSkin.close();

    const page = await browser.newPage();
    await page.goto(`${base}/preview-colosseum?seconds=4`, { waitUntil: 'domcontentloaded' });
    await page.locator('.rk-colosseum-lobby').waitFor();
    await page.locator('.rk-dj').waitFor({ timeout: 10000 });
    assert.equal(await page.locator('.cr-event').count(), 0, 'the takeover disappears at the deadline');
    assert.equal(await page.locator('.rk-port-title').innerText(), 'Ranked Battle Arena');
    await page.close();
    console.log('Dressrosa preview: championship boxing victory arena, direct punch contact, gating and deadline reversion pass on desktop and mobile.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
