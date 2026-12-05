// Run against the isolated development preview; all Ranked requests are mocked.
// LD_LIBRARY_PATH=/tmp/al2023/lib node scripts/test-ranked-timeout-browser.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const base = 'http://localhost:8097';
const fixture = path.join(process.cwd(), 'src/app/preview-ranked-timeout');

(async () => {
  if (fs.existsSync(fixture)) throw new Error('Temporary fixture path already exists');
  fs.mkdirSync(fixture);
  let browser;
  try {
    fs.writeFileSync(path.join(fixture, 'page.tsx'), `import { notFound } from 'next/navigation';
import Ranked from '@/components/ranked/Ranked';
export default function PreviewRankedTimeout() {
  if (process.env.NODE_ENV !== 'development' || process.env.ADVENTURE_PREVIEW !== '1') notFound();
  return <Ranked />;
}
`);
    browser = await chromium.launch({ executablePath: '/tmp/chromium', args: ['--no-sandbox'] });
    for (const scenario of ['timeout-then-success', 'signed-in-timeout', 'all-timeout', 'network-then-success']) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      try {
        await context.addInitScript(() => {
          sessionStorage.setItem('luffillion-ranked-season-1-out-now', '1');
          const nativeTimeout = window.setTimeout;
          window.setTimeout = function (fn, ms, ...args) {
            return nativeTimeout(fn, ms === 15000 ? 150 : ms === 350 ? 15 : ms, ...args);
          };
        });
        const page = await context.newPage();
        const payload = {
          captain: scenario === 'signed-in-timeout' ? { id: 'test-captain', username: 'Test Captain' } : null,
          profile: null, inQueue: false, onlineCount: 0, friends: [], searchResult: null,
          friendlyInvites: [], activeMatch: null, recentMatches: [], leaderboard: [], serverNow: Date.now(),
        };
        const times = [];
        await page.route('**/api/ranked', async route => {
          times.push(Date.now());
          const call = times.length;
          if (scenario === 'all-timeout' || ((scenario === 'timeout-then-success' || scenario === 'signed-in-timeout') && Date.now() - times[0] < 120)) {
            await new Promise(resolve => setTimeout(resolve, 500));
            await route.fulfill({ json: payload }).catch(() => {});
          } else if (scenario === 'network-then-success' && call === 1) {
            await route.abort('failed');
          } else {
            await route.fulfill({ json: payload });
          }
        });
        await page.goto(`${base}/preview-ranked-timeout`);
        if (scenario === 'all-timeout') {
          await page.getByRole('alert').getByText('Ranked is taking too long to respond. Please try again.').waitFor({ timeout: 12000 });
          assert.ok(times.length >= 2 && times.length <= 3, 'two attempts, plus an optional Strict Mode mount');
          assert.ok(times.some(t => t - times[0] >= 120), 'retried after a timeout');
          assert.equal(await page.getByRole('button', { name: 'Try again' }).count(), 1);
        } else {
          await page.getByRole('heading', { name: 'Ranked Battle Arena' }).waitFor({ timeout: 12000 });
          assert.ok(times.length >= 2, `${scenario} should retry`);
          if (scenario.includes('timeout')) assert.ok(times.some(t => t - times[0] >= 120), 'retry followed a timeout');
          if (scenario === 'signed-in-timeout') assert.match(await page.locator('body').textContent(), /Test Captain/);
        }
        console.log(`${scenario}: ${times.length} requests, ${scenario === 'all-timeout' ? 'clear error' : 'lobby restored'}`);
      } finally {
        await context.close();
      }
    }
  } finally {
    if (browser) await browser.close();
    fs.rmSync(fixture, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
