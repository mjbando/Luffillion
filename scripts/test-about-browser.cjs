// Tests the real Daily Voyage menu against an isolated local preview.
// LD_LIBRARY_PATH=/tmp/al2023/lib node scripts/test-about-browser.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const base = 'http://localhost:8097';
const fixture = path.join(process.cwd(), 'src/app/preview-about-test');

(async () => {
  if (fs.existsSync(fixture)) throw new Error('Temporary fixture path already exists');
  fs.mkdirSync(fixture);
  let browser;
  try {
    fs.writeFileSync(path.join(fixture, 'page.tsx'), `import { notFound } from 'next/navigation';
import Game from '@/components/Game';
export default function PreviewAboutTest() {
  if (process.env.NODE_ENV !== 'development' || process.env.ADVENTURE_PREVIEW !== '1') notFound();
  return <Game />;
}
`);
    browser = await chromium.launch({ executablePath: '/tmp/chromium', args: ['--no-sandbox'] });
    for (const width of [320, 390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 850 } });
      try {
        await context.addInitScript(() => sessionStorage.setItem('luffillion-ranked-season-1-out-now', '1'));
        const page = await context.newPage();
        const response = await page.request.get(`${base}/api/daily`);
        assert.equal(response.status(), 200);
        const payload = await response.json();
        await page.route('**/api/daily', route => route.fulfill({ json: payload }));
        await page.goto(`${base}/preview-about-test`);
        await page.getByRole('button', { name: 'Open game menu' }).filter({ visible: true }).click();
        assert.equal(await page.title(), 'Luffillion');
        const dialog = page.getByRole('dialog', { name: 'Game menu' });
        const tabs = dialog.getByRole('tab');
        assert.equal(await tabs.count(), 5);
        const about = dialog.getByRole('tab', { name: 'About' });
        await about.click();
        assert.equal(await about.getAttribute('aria-selected'), 'true');
        const panel = dialog.getByRole('tabpanel');
        await panel.getByRole('heading', { name: 'About Luffillion' }).waitFor();
        const text = await panel.innerText();
        assert.match(text, /One Piece is a registered trademark of Eiichiro Oda\/Shueisha, Fuji Television, Toei Animation, who do not endorse nor sponsor this project\./);
        assert.match(text, /I'm a college student who discovered a passion for making games/);
        assert.match(text, /donate using the red heart button/);
        assert.match(text, /Even the smallest donation helps keep the website alive/);
        const bounds = await tabs.evaluateAll(items => items.map(el => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, width: el.scrollWidth, client: el.clientWidth };
        }));
        assert.ok(bounds.every(b => b.left >= 0 && b.right <= width && b.width <= b.client), 'all tabs fit the viewport');
        await dialog.getByRole('tab', { name: 'Run Log' }).click();
        assert.equal(await dialog.getByRole('heading', { name: 'About Luffillion' }).count(), 0);
        await dialog.getByRole('tab', { name: 'Run Log' }).focus();
        await page.keyboard.press('End');
        assert.equal(await about.evaluate(el => document.activeElement === el), true);
        await page.keyboard.press('Enter');
        assert.equal(await about.getAttribute('aria-selected'), 'true');
        await page.keyboard.press('Escape');
        assert.equal(await dialog.count(), 0);
        console.log(`${width}px: title, About text, menu navigation and close passed`);
      } finally {
        await context.close();
      }
    }
  } finally {
    if (browser) await browser.close();
    fs.rmSync(fixture, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
