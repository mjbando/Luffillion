// Standalone browser smoke test of the actual Daily Voyage canvas, without accounts or a database.
// Set CHROMIUM_PATH if Playwright's bundled browser is not installed; VOYAGE_SHOTS saves previews.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const { chromium } = require('playwright');

(async () => {
  const root = path.resolve(__dirname, '..');
  const bundle = await esbuild.build({
    stdin: { resolveDir: root, loader: 'tsx', contents: `
      import React from 'react';
      import { createRoot } from 'react-dom/client';
      import PixelWorld from './src/components/PixelWorld';
      import { SAGAS, SAGA_LENGTH } from './src/data/arcs';
      import { SAGA_SCENES } from './src/components/pixel/sagas';
      import { SAGA_FX } from './src/components/pixel/saga-fx';
      import { drawWanoDragon } from './src/components/pixel/wano-dragon';
      import { wanoDragonX } from './src/components/pixel/voyage-motion';
      import { drawVoyageScene } from './src/components/pixel/voyage-scene';
      (window as any).dragonEyes = (width: number, t: number) => {
        const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = 225;
        const c = canvas.getContext('2d')!; let eyeShapes = 0;
        const fillRect = c.fillRect.bind(c);
        c.fillRect = (x, y, w, h) => { if (c.fillStyle === '#f2c55a') eyeShapes++; fillRect(x, y, w, h); };
        drawWanoDragon({ c, W: width, H: 225, gy: 167, cam: 0, t });
        const x = wanoDragonX(width, t);
        const y = Math.max(34, 167 * 0.25) + Math.sin(t / 2200) * 1.5;
        const pixel = (dx: number) => Array.from(c.getImageData(Math.round(x + dx), Math.round(y - 8), 1, 1).data);
        return { x, eyeShapes, left: pixel(-9), right: pixel(8) };
      };
      (window as any).marineBoundarySafe = (cam: number) => {
        const W = 360, H = 225, gy = 167;
        const boundary = 60 + SAGAS[6].at * 12;
        const make = (both: boolean) => {
          const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
          const c = cv.getContext('2d')!;
          for (const k of (both ? [5, 6] : [5])) {
            const start = 60 + SAGAS[k].at * 12, end = start + SAGA_LENGTH * 12;
            const left = Math.max(0, Math.round(start - cam)), right = Math.min(W, Math.round(end - cam));
            if (right <= left) continue;
            c.save(); c.beginPath(); c.rect(left, 0, right - left, H); c.clip();
            drawVoyageScene(k, { c, W, H, gy, cam, t: 5000, seaKing: true }, start, end);
            c.restore();
          }
          const marineWidth = Math.max(0, Math.min(W, Math.round(boundary - cam)));
          return Array.from(c.getImageData(0, 0, marineWidth, H).data).join(',');
        };
        return make(false) === make(true);
      };
      (window as any).laughIsland = (cam: number, t: number) => {
        const W = 360, H = 225, gy = 167;
        const start = 60 + SAGAS[11].at * 12;
        const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
        const c = canvas.getContext('2d')!; const glow: number[] = [], chests: number[] = [];
        const arc = c.arc.bind(c), fillRect = c.fillRect.bind(c);
        c.arc = (x, y, r, a, b, ccw) => {
          if (r === 19 && c.fillStyle === '#ae7845') glow.push(x);
          arc(x, y, r, a, b, ccw);
        };
        c.fillRect = (x, y, w, h) => {
          if (c.fillStyle === '#e9bd64' && w === 10 && h === 10) chests.push(x + 5);
          fillRect(x, y, w, h);
        };
        SAGA_SCENES[11].far({ c, W, H, gy, cam, t, sagaStart: start, sagaEnd: 20000 });
        return { glow, chests };
      };
      (window as any).fishDome = (cam: number) => {
        const W = 360, H = 225, gy = 167;
        const start = 60 + SAGAS[6].at * 12, end = start + SAGA_LENGTH * 12;
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
        const c = cv.getContext('2d')!; const arcs: any[] = [];
        const arc = c.arc.bind(c);
        c.arc = (x, y, r, a, b, ccw) => { if (r === 108) arcs.push({ x, y, r }); arc(x, y, r, a, b, ccw); };
        SAGA_SCENES[6].far({ c, W, H, gy, cam, t: 0, sagaStart: start, sagaEnd: end });
        return { start, end, arcs };
      };
      (window as any).seaKingDrawn = (enabled: boolean) => {
        const cv = document.createElement('canvas'); cv.width = 360; cv.height = 225;
        const c = cv.getContext('2d')!; let shapes = 0;
        const fill = c.fill.bind(c);
        c.fill = (...args: any[]) => { if (c.fillStyle === '#174d68') shapes++; (fill as any)(...args); };
        SAGA_FX[6].back?.({ c, W: 360, H: 225, gy: 167, cam: 0, t: 5000, seaKing: enabled });
        return shapes;
      };
      (window as any).elbaphHelmetPixel = (offset: number) => {
        const canvas = document.createElement('canvas'); canvas.width = 360; canvas.height = 225;
        const c = canvas.getContext('2d')!;
        const start = 60 + SAGAS[10].at * 12, end = start + SAGA_LENGTH * 12;
        const hx = start + (end - start) * 0.515;
        const cam = Math.floor(hx - offset);
        SAGA_SCENES[10].near({ c, W: 360, H: 225, gy: 167, cam, t: 0 }, start, end);
        return Array.from(c.getImageData(Math.round(hx - cam - 10), 145, 1, 1).data);
      };
      (window as any).elbaphWarriorShapes = (cam: number) => {
        const canvas = document.createElement('canvas'); canvas.width = 360; canvas.height = 225;
        const c = canvas.getContext('2d')!; let n = 0;
        const fillRect = c.fillRect.bind(c);
        c.fillRect = (x, y, w, h) => { if (c.fillStyle === '#456f88' || c.fillStyle === '#9b4b3a') n++; fillRect(x, y, w, h); };
        const e = { c, W: 360, H: 225, gy: 167, cam, t: 0 };
        SAGA_SCENES[10].far(e); SAGA_SCENES[10].near(e, 5400, 6100); SAGA_FX[10].mid?.(e);
        return n;
      };
      (window as any).skyIslandLayers = (t: number) => {
        const canvas = document.createElement('canvas'); canvas.width = 360; canvas.height = 225;
        const c = canvas.getContext('2d')!;
        const e = { c, W: 360, H: 225, gy: 167, cam: 1200, t };
        SAGA_SCENES[2].sky(e); SAGA_FX[2].back?.(e); SAGA_SCENES[2].far(e);
        SAGA_FX[2].mid?.(e); SAGA_SCENES[2].near(e, 0, 3000); SAGA_FX[2].grade?.(e);
        return canvas.toDataURL();
      };
      (window as any).thrillerGrade = (t: number) => {
        const canvas = document.createElement('canvas'); canvas.width = 360; canvas.height = 225;
        const c = canvas.getContext('2d')!; c.fillStyle = '#463255'; c.fillRect(0, 0, 360, 225);
        SAGA_FX[4].grade?.({ c, W: 360, H: 225, gy: 167, cam: 0, t });
        return canvas.toDataURL();
      };
      (window as any).fishPalaceFoot = () => {
        const canvas = document.createElement('canvas'); canvas.width = 360; canvas.height = 225;
        const c = canvas.getContext('2d')!;
        SAGA_SCENES[6].far({ c, W: 360, H: 225, gy: 167, cam: 0, t: 0 });
        return Array.from(c.getImageData(285, 166, 1, 1).data);
      };
      (window as any).skyGroundProps = (cam: number) => {
        const canvas = document.createElement('canvas'); canvas.width = 360; canvas.height = 225;
        const c = canvas.getContext('2d')!;
        SAGA_SCENES[2].near({ c, W: 360, H: 225, gy: 167, cam, t: 0 }, 1150, 1696);
        // World positions 1320 and 1430 contain a palm and a stone column.
        const pixel = (x: number) => Array.from(c.getImageData(x, 162, 1, 1).data);
        return { tree: pixel(Math.round(1320 - cam) + 7), column: pixel(Math.round(1430 - cam) + 1) };
      };
      const root = createRoot(document.getElementById('root')!);
      let serial = 0, position = 0;
      const render = (signal: any) => root.render(<PixelWorld key={serial} initialPos={position} signal={signal}
        onStatus={status => { (window as any).voyageStatus = status; }} />);
      (window as any).sagas = SAGAS;
      (window as any).length = SAGA_LENGTH;
      (window as any).renderVoyage = (next: number) => {
        (window as any).voyageStatus = null;
        position = next;
        serial++;
        render(null);
      };
      (window as any).runVoyage = (to: number) => render({ id: 1, to, ms: 350, tier: null });
    ` },
    bundle: true, write: false, platform: 'browser', format: 'iife',
    alias: { '@': path.join(root, 'src') },
    define: { 'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_TREASURE_UPDATE': '"off"' },
  });
  const executablePath = process.env.CHROMIUM_PATH || undefined;
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      const page = await browser.newPage({ viewport });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.setContent('<style>html,body{margin:0}canvas{position:fixed;inset:0;width:100vw;height:100vh;image-rendering:pixelated}</style><div id="root"></div>');
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      // The sky, landmarks, ground props and grade stay still across former
      // lightning cycles; the separately drawn ambient sparkles may still drift.
      const stableSky = await page.evaluate(() => {
        const baseline = window.skyIslandLayers(0);
        return [100, 2600, 5200, 5300].every(t => window.skyIslandLayers(t) === baseline);
      });
      assert.ok(stableSky, 'Sky Island scenery or lighting changes over time');
      const stableThriller = await page.evaluate(() => {
        const baseline = window.thrillerGrade(0);
        return [900, 5200, 6100, 6200, 12200].every(t => window.thrillerGrade(t) === baseline);
      });
      assert.ok(stableThriller, 'Thriller Bark lighting flashes');
      assert.deepEqual(await page.evaluate(() => window.fishPalaceFoot()), [240, 101, 149, 255], 'Palace foundation must reach the seabed');
      for (const width of [98, 360]) for (const t of [0, 1500, 5000, 11000]) {
        const dragon = await page.evaluate(([width, t]) => window.dragonEyes(width, t), [width, t]);
        assert.equal(dragon.eyeShapes, 2, 'Wano should contain one dragon face');
        if (dragon.x > 15 && dragon.x < width - 15) {
          assert.deepEqual(dragon.left, [242, 197, 90, 255], 'Left dragon eye should be visible');
          assert.deepEqual(dragon.right, [242, 197, 90, 255], 'Right dragon eye should be visible');
        }
      }
      const boundary = await page.evaluate(() => 60 + window.sagas[6].at * 12);
      for (const offset of [15, 80, 180, 300]) {
        assert.ok(await page.evaluate(cam => window.marineBoundarySafe(cam), boundary - offset), 'Fish-Man scenery leaked into Marineford');
      }
      for (const cam of [boundary, boundary + 50, boundary + 120, boundary + 220]) {
        const dome = await page.evaluate(cam => window.fishDome(cam), cam);
        assert.equal(dome.arcs.length, 1, 'Expected one stable Fish-Man dome');
        const center = dome.arcs[0].x + cam;
        assert.ok(Math.abs(center - (dome.start + dome.end) / 2) < 0.001, 'Dome moved relative to the world');
        assert.ok(center - dome.arcs[0].r > dome.start && center + dome.arcs[0].r < dome.end, 'Dome extends beyond Fish-Man Island');
      }
      const laughStart = await page.evaluate(() => 60 + window.sagas[11].at * 12);
      const laughCam = laughStart + 170 - 108;
      const island = await page.evaluate(cam => window.laughIsland(cam, 0), laughCam);
      assert.equal(island.glow.length, 1, 'Laugh Tale should have one island');
      assert.equal(island.chests.length, 1, 'Laugh Tale should have one symbolic treasure chest');
      assert.deepEqual(await page.evaluate(cam => window.laughIsland(cam, 10000), laughCam), island, 'Laugh Tale island must not flicker over time');
      const moved = await page.evaluate(cam => window.laughIsland(cam, 5000), laughCam + 50);
      assert.equal(moved.glow.length, 1, 'Laugh Tale island vanished while panning');
      assert.equal(moved.chests.length, 1, 'Laugh Tale chest vanished while panning');
      assert.ok(Math.abs(moved.glow[0] - island.glow[0] + 10) <= 1, 'Laugh Tale island must pan continuously');
      assert.ok(Math.abs(moved.chests[0] - island.chests[0] + 10) <= 1, 'Treasure must move with the island');
      assert.equal(await page.evaluate(() => window.seaKingDrawn(false)), 0, 'Sea King appeared on an unselected voyage');
      assert.ok(await page.evaluate(() => window.seaKingDrawn(true)) > 0, 'Selected voyage should draw a Sea King');
      for (const offset of [45, 80, 150, 270]) {
        assert.deepEqual(await page.evaluate(offset => window.elbaphHelmetPixel(offset), offset), [169, 184, 189, 255], 'Elbaph helmet must stay anchored while panning');
      }
      for (const cam of [5400, 5500, 5700, 5900]) {
        assert.equal(await page.evaluate(cam => window.elbaphWarriorShapes(cam), cam), 0, 'Elbaph warriors should not be drawn');
      }
      for (let cam = 1160; cam <= 1300; cam += 2) {
        const props = await page.evaluate(cam => window.skyGroundProps(cam), cam);
        assert.deepEqual(props.tree, [139, 90, 43, 255], `Sky Island palm vanished at camera ${cam}`);
        assert.deepEqual(props.column, [207, 190, 148, 255], `Sky Island column vanished at camera ${cam}`);
      }
      for (let k = 0; k < 12; k++) {
        await page.evaluate(k => window.renderVoyage(window.sagas[k].at + window.length * 0.48), k);
        await page.waitForFunction(k => window.voyageStatus?.saga === k, k, { timeout: 5000 }).catch(async e => { console.error({ k, status: await page.evaluate(() => window.voyageStatus), errors }); throw e; });
        const metrics = await page.locator('canvas').evaluate(canvas => {
          const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
          const data = c.getImageData(0, 0, w, h).data;
          const colors = new Set(); let transparent = 0, red = 0;
          // Luffy is at 30% of the screen and must retain his exact ungraded shirt color.
          const cx = Math.round(w * 0.3), gy = Math.round(h * 0.74);
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            if (data[i + 3] !== 255) transparent++;
            colors.add(`${data[i]},${data[i + 1]},${data[i + 2]}`);
            if (Math.abs(x - cx) < 10 && y >= gy - 18 && y <= gy && data[i] === 224 && data[i + 1] === 48 && data[i + 2] === 58) red++;
          }
          return { transparent, colors: colors.size, red };
        });
        assert.equal(metrics.transparent, 0, `saga ${k} contains unpainted pixels`);
        assert.ok(metrics.colors > 25, `saga ${k} lacks scenery`);
        assert.ok(metrics.red >= 15, `saga ${k} obscures the runner: ${metrics.red} red pixels`);
        if (process.env.VOYAGE_SHOTS) {
          fs.mkdirSync(process.env.VOYAGE_SHOTS, { recursive: true });
          await page.screenshot({ path: path.join(process.env.VOYAGE_SHOTS, `${viewport.width}-${k}.png`) });
        }
      }
      // At each seam, both clipped scenes should paint the full canvas.
      for (let k = 1; k < 12; k++) {
        await page.evaluate(k => window.renderVoyage(window.sagas[k].at), k);
        await page.waitForFunction(k => window.voyageStatus?.saga === k, k, { timeout: 5000 }).catch(async e => { console.error({ k, status: await page.evaluate(() => window.voyageStatus), errors }); throw e; });
        const transparent = await page.locator('canvas').evaluate(canvas => {
          const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
          let n = 0; for (let i = 3; i < data.length; i += 4) if (data[i] !== 255) n++;
          return n;
        });
        assert.equal(transparent, 0, `unpainted pixels at saga boundary ${k}`);
      }
      // A real run crosses a boundary and reports both the moving and resting state.
      await page.evaluate(() => window.renderVoyage(window.length * 0.8));
      await page.waitForFunction(() => window.voyageStatus?.saga === 0);
      await page.evaluate(() => window.runVoyage(window.length * 1.2));
      await page.waitForFunction(() => window.voyageStatus?.running === true);
      await page.waitForFunction(() => window.voyageStatus?.saga === 1 && !window.voyageStatus.running);
      // Exercise an actual run from near the beginning to the end of Sky Island.
      await page.evaluate(() => window.renderVoyage(window.sagas[2].at + 2));
      await page.waitForFunction(() => window.voyageStatus?.saga === 2);
      await page.evaluate(() => window.runVoyage(window.sagas[2].at + window.length - 2));
      await page.waitForFunction(() => window.voyageStatus?.running === true);
      await page.waitForFunction(() => window.voyageStatus?.saga === 2 && !window.voyageStatus.running);
      // Cross into Laugh Tale and verify the welcome is actually drawn.
      await page.evaluate(() => {
        window.arrivalStarCount = 0;
        const original = CanvasRenderingContext2D.prototype.fillRect;
        CanvasRenderingContext2D.prototype.fillRect = function(x, y, w, h) {
          if (this.fillStyle === '#ffe3a1') window.arrivalStarCount++;
          return original.call(this, x, y, w, h);
        };
        window.renderVoyage(window.sagas[11].at - 1);
      });
      await page.waitForFunction(() => window.voyageStatus?.saga === 10);
      await page.evaluate(() => window.runVoyage(window.sagas[11].at + 30));
      await page.waitForFunction(() => window.voyageStatus?.running === true);
      await page.waitForFunction(() => window.voyageStatus?.saga === 11 && !window.voyageStatus.running);
      await page.waitForFunction(() => window.arrivalStarCount > 0);
      // Reduced-motion players still get the scene but not the extra reveal.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.evaluate(() => { window.arrivalStarCount = 0; window.renderVoyage(window.sagas[11].at - 1); });
      await page.waitForFunction(() => window.voyageStatus?.saga === 10);
      await page.evaluate(() => window.runVoyage(window.sagas[11].at + 30));
      await page.waitForFunction(() => window.voyageStatus?.saga === 11 && !window.voyageStatus.running);
      await page.waitForTimeout(150);
      assert.equal(await page.evaluate(() => window.arrivalStarCount), 0, 'Arrival effect should respect reduced motion');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      // The canvas must resize with the window without losing its character.
      await page.setViewportSize({ width: viewport.width - 20, height: viewport.height - 20 });
      await page.waitForFunction(width => document.querySelector('canvas').width === Math.ceil(width / 4), viewport.width - 20);
      assert.equal(await page.locator('canvas').getAttribute('data-character'), 'luffy');
      assert.deepEqual(errors, []);
      console.log(`${viewport.width}x${viewport.height}: 12 sagas, 11 boundaries, running and resize passed`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
