/* ============================================================
   SNAKE ARCADE — optional real-Chromium smoke test.

   Skipped unless Playwright is available. In this workspace it uses
   @sparticuz/chromium; elsewhere set CHROMIUM_PATH or use a locally
   installed Playwright Chromium.

   npm install --no-save playwright-core @sparticuz/chromium
   node --test tests/browser.test.js
   ============================================================ */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

let playwright = null, chromiumModule = null, serverlessChromium = null;
try { playwright = require('playwright-core'); } catch (e) { /* optional browser tooling */ }
try {
  chromiumModule = require('@sparticuz/chromium');
  serverlessChromium = chromiumModule.default;
} catch (e) { /* optional serverless browser tooling */ }
const skip = !playwright && 'Playwright is not installed';
const ROOT = path.resolve(__dirname, '..');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png'
};

function startServer() {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.resolve(ROOT, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end(); return; }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(data);
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function launchBrowser() {
  if (process.env.CHROMIUM_PATH) return playwright.chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true });
  if (chromiumModule && process.platform === 'linux') {
    // The package extracts its bundled Linux runtime beside node_modules/bin.
    // Respect a custom Chromium when supplied; otherwise inflate once, here.
    await chromiumModule.inflate(path.join(path.dirname(require.resolve('@sparticuz/chromium')), '..', '..', 'bin', 'al2023.tar.br'));
    chromiumModule.setupLambdaEnvironment('/tmp/al2023/lib');
    return playwright.chromium.launch({ executablePath: await serverlessChromium.executablePath(), args: serverlessChromium.args, headless: true });
  }
  return playwright.chromium.launch({ headless: true });
}

async function openPlay(page, base) {
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !document.getElementById('loader'));
  if (await page.locator('#navToggle').isVisible()) await page.click('#navToggle');
  await page.click('[data-nav="play"]');
}

test('browser: real Chromium gameplay, layout, accessibility and persistence', { skip, timeout: 120000 }, async (t) => {
  const server = await startServer();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await launchBrowser();
  t.after(async () => { await browser.close(); await new Promise((resolve) => server.close(resolve)); });

  await t.test('responsive views have no horizontal overflow and controls keep touch targets', async (ct) => {
    for (const [name, width, height] of [['desktop', 1366, 768], ['tablet', 820, 1180], ['phone', 390, 844], ['small-phone', 320, 568], ['landscape', 667, 375]]) {
      const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 900, hasTouch: width < 900 });
      const page = await context.newPage();
      ct.after(() => context.close());
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await openPlay(page, base);
      for (const view of ['home', 'play', 'modes', 'howto', 'achievements', 'stats', 'leaderboard', 'settings', 'about']) {
        await page.evaluate((v) => window.UI.showView(v), view);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(overflow <= 1, name + ' / ' + view + ' overflows by ' + overflow + 'px');
      }
      await page.evaluate(() => window.UI.showView('play'));
      const smallTargets = await page.locator('button').evaluateAll((buttons) => buttons.filter((b) => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (r.width < 44 || r.height < 44);
      }).map((b) => b.id || b.className || b.textContent.trim()));
      assert.deepEqual(smallTargets, [], name + ' has undersized visible buttons');
      const unnamed = await page.locator('button').evaluateAll((buttons) => buttons.filter((b) => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && !(b.getAttribute('aria-label') || b.textContent.trim() || b.getAttribute('title'));
      }).map((b) => b.id || b.className));
      assert.deepEqual(unnamed, [], name + ' has unnamed buttons');
      assert.deepEqual(errors, [], name + ' logged browser errors');
      await context.close();
    }
  });

  await t.test('countdown, keyboard, swipe, D-pad, pause and one-loop lifecycle', async (ct) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    ct.after(() => context.close());
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript(() => {
      window.__SNAKE_DEBUG__ = true;
      const requested = window.requestAnimationFrame.bind(window);
      const cancelled = window.cancelAnimationFrame.bind(window);
      const callbacks = new Map();
      let id = 0;
      window.requestAnimationFrame = (cb) => {
        const key = requested((ts) => { callbacks.delete(key); cb(ts); });
        callbacks.set(key, cb);
        return key;
      };
      window.cancelAnimationFrame = (key) => { callbacks.delete(key); cancelled(key); };
      window.__activeRaf = () => callbacks.size;
    });
    await openPlay(page, base);
    assert.equal(await page.evaluate(() => window.__activeRaf()), 0, 'idle board has no animation loop');
    await page.click('#startBtn');
    assert.equal(await page.evaluate(() => window.__activeRaf()), 0, 'countdown does not start the engine early');
    await page.waitForFunction(() => window.__snakeGame && window.__snakeGame.isActive() && document.getElementById('countdownEl').hidden, null, { timeout: 8000 });
    assert.equal(await page.evaluate(() => window.__activeRaf()), 1, 'exactly one engine loop is active');

    const before = await page.evaluate(() => ({ ...window.__snakeGame._state.snake[0] }));
    await page.keyboard.press('ArrowUp');
    await page.waitForFunction((y) => window.__snakeGame._state.snake[0].y < y, before.y);
    assert.equal(await page.evaluate(() => window.__snakeGame._state.dir.y), -1);

    await page.keyboard.press('Space');
    assert.equal(await page.locator('#overlayPause').isVisible(), true);
    assert.equal(await page.evaluate(() => window.__activeRaf()), 0, 'pause releases the frame loop');
    const paused = await page.evaluate(() => JSON.stringify(window.__snakeGame._state.snake));
    await page.waitForTimeout(350);
    assert.equal(await page.evaluate(() => JSON.stringify(window.__snakeGame._state.snake)), paused);
    await page.click('#resumeBtn');
    assert.equal(await page.evaluate(() => window.__activeRaf()), 1);

    // A real mouse drag produces standard pointer events, just like touch.
    const box = await page.locator('#gameCanvas').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 70, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    await page.waitForFunction(() => window.__snakeGame._state.dir.x === -1);

    await page.locator('.dpad-down').dispatchEvent('pointerdown', { pointerId: 7, pointerType: 'touch', isPrimary: true });
    await page.locator('.dpad-down').dispatchEvent('pointerup', { pointerId: 7, pointerType: 'touch', isPrimary: true });
    await page.waitForFunction(() => window.__snakeGame._state.dir.y === 1);
    assert.deepEqual(errors, []);
    await context.close();
  });

  await t.test('fullscreen, game-over persistence and reduced motion', async (ct) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    ct.after(() => context.close());
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript(() => { window.__SNAKE_DEBUG__ = true; });
    await openPlay(page, base);
    const settings = await page.evaluate(() => window.Store.getSettings());
    assert.equal(settings.fx, 'low');
    assert.equal(settings.smooth, false);

    await page.click('#fullscreenBtn');
    await page.waitForFunction(() => !!document.fullscreenElement);
    assert.equal(await page.locator('#fullscreenBtn').getAttribute('aria-pressed'), 'true');
    await page.click('#fullscreenBtn');
    await page.waitForFunction(() => !document.fullscreenElement);

    await page.click('#startBtn');
    await page.waitForFunction(() => window.__snakeGame.isActive() && document.getElementById('countdownEl').hidden, null, { timeout: 8000 });
    await page.evaluate(() => {
      const st = window.__snakeGame._state;
      st.score = 40;
      st.snake = [{ x: 19, y: 10 }, { x: 18, y: 10 }, { x: 17, y: 10 }];
      st.prevSnake = st.snake.map((s) => ({ ...s }));
      st.dir = { x: 1, y: 0 }; st.dirQueue = []; st.food = null;
    });
    await page.waitForFunction(() => !document.getElementById('overlayOver').hidden);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('snakeArcade.v1')));
    assert.equal(saved.stats.games, 1);
    assert.equal(saved.history.length, 1);
    assert.equal(saved.leaderboard.length, 1);
    await page.reload({ waitUntil: 'networkidle' });
    const reloaded = await page.evaluate(() => JSON.parse(localStorage.getItem('snakeArcade.v1')));
    assert.equal(reloaded.stats.games, 1, 'progress survives a reload');
    assert.deepEqual(errors, []);
    await context.close();
  });

  await t.test('corrupt LocalStorage is recovered without a boot error', async (ct) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    ct.after(() => context.close());
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript(() => localStorage.setItem('snakeArcade.v1', '{broken json'));
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.getElementById('loader'));
    assert.equal(await page.evaluate(() => window.Store.getStats().games), 0);
    assert.deepEqual(errors, []);
    await context.close();
  });
});
