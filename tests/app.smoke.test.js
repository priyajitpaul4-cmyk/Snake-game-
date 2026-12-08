/* ============================================================
   SNAKE ARCADE – whole-page smoke test.

   Boots index.html with every script, then drives the real UI the
   way a player would: navigation, tabs, skin/board picker, D-pad,
   keyboard, settings, a full run and the game-over flow.

   Requires jsdom (optional):  npm i --no-save jsdom
   Run with:                  node --test
   ============================================================ */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { makeCanvas, ROOT } = require('./helpers/engine');

let JSDOM = null;
let VirtualConsole = null;
try { ({ JSDOM, VirtualConsole } = require('jsdom')); } catch (e) { /* jsdom is optional */ }

const SCRIPTS = ['storage.js', 'audio.js', 'achievements.js', 'game.js', 'controls.js', 'ui.js', 'app.js'];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function boot(options) {
  options = options || {};
  const errors = [];
  const scrollCalls = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => { if (!/Not implemented/.test(e.message)) errors.push(e); });
  vc.on('error', (...args) => errors.push(args.join(' ')));

  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const dom = new JSDOM(html, {
    url: 'https://example.test/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole: vc
  });
  const { window } = dom;
  window.scrollTo = (arg) => scrollCalls.push(arg);
  window.__SNAKE_DEBUG__ = true;
  if (options.saved) window.localStorage.setItem('snakeArcade.v1', JSON.stringify(options.saved));
  window.matchMedia = options.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }));

  // Every <canvas> gets a validating 2D context (see helpers/engine.js)
  const canvases = new Map();
  window.HTMLCanvasElement.prototype.getContext = function () {
    if (!canvases.has(this)) canvases.set(this, makeCanvas());
    return canvases.get(this).ctx;
  };

  for (const file of SCRIPTS) {
    window.eval(fs.readFileSync(path.join(ROOT, 'js', file), 'utf8'));
  }
  // Dispatch synchronously so boot is complete when boot() returns. The
  // production init guard makes jsdom's later native event a no-op.
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));

  const $ = (sel) => window.document.querySelector(sel);
  const $$ = (sel) => Array.from(window.document.querySelectorAll(sel));
  const saved = () => JSON.parse(window.localStorage.getItem('snakeArcade.v1'));
  const fire = (el, type, init) => el.dispatchEvent(new window.Event(type, Object.assign({ bubbles: true }, init || {})));
  const key = (code, target) => (target || window).dispatchEvent(new window.KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));
  const canvasOf = (sel) => canvases.get($(sel));

  /** Grid position of the snake's head as last drawn on the game canvas. */
  const head = () => {
    const eyes = canvasOf('#gameCanvas').calls.filter((c) => c.name === 'ellipse');
    const last = eyes.at(-1).args;
    return { x: last[0] / 30 - 0.5, y: last[1] / 30 - 0.5 };
  };

  return { dom, window, errors, scrollCalls, $, $$, saved, fire, key, head, canvasOf };
}

test('app: boots cleanly and renders every existing section', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const t = await boot();
  ctx.after(() => t.dom.window.close());
  assert.deepEqual(t.errors, [], 'no script errors during boot');

  assert.equal(t.$$('.view').length, 9, 'nine views');
  assert.equal(t.$$('.nav-link').length, 9, 'nine nav links');
  assert.equal(t.$$('#homeModes .mode-card').length, 11);
  assert.equal(t.$$('#allModes .mode-card').length, 11);
  assert.equal(t.$$('#modeSelect option').length, 11);
  assert.equal(t.$$('#skinGallery .skin-card').length, 15);
  assert.equal(t.$$('#themeGallery .theme-card').length, 12, 'custom theme is chosen with the colour pickers');
  assert.equal(t.$$('#foodGallery .food-item').length, 10);
  assert.equal(t.$$('#avatarRow .avatar-btn').length, 8);
  assert.equal(t.$$('#achGrid .ach-card').length, 18);
  assert.equal(t.$('#view-home').classList.contains('active'), true);
  assert.equal(t.$('#overlayStart').hidden, false, 'start overlay is showing');
  assert.ok(t.canvasOf('#previewCanvas').calls.length > 0, 'the live preview was painted');
  assert.ok(t.canvasOf('#gameCanvas').calls.length > 0, 'the board was painted');
});

test('app: navigation, tabs and the look picker work end to end', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const t = await boot();
  ctx.after(() => t.dom.window.close());

  t.$('[data-nav="settings"]').click();
  assert.equal(t.$('#view-settings').classList.contains('active'), true);

  t.$('#tabbtn-boards').click();
  assert.equal(t.$('#tab-boards').hidden, false);
  assert.equal(t.$('#tab-skins').hidden, true);
  t.$('#tabbtn-skins').click();
  assert.equal(t.$('#tab-skins').hidden, false);

  // pick the third skin and the second board, then apply
  // (the galleries re-render on every pick, so always re-query the cards)
  const skinCard = () => t.$$('#skinGallery .skin-card')[2];
  const themeCard = () => t.$$('#themeGallery .theme-card')[1];
  const skinName = skinCard().querySelector('h4').textContent;
  const themeName = themeCard().querySelector('h4').textContent;
  skinCard().click();
  themeCard().click();
  assert.equal(skinCard().classList.contains('is-previewing'), true);
  assert.equal(themeCard().classList.contains('is-previewing'), true);
  assert.equal(t.saved().settings.skin, 'neon', 'nothing is saved before Apply Look');

  t.$('#applyLookBtn').click();
  const applied = t.saved().settings;
  assert.equal(t.window.SKINS[applied.skin].name, skinName, 'the picked skin was saved');
  assert.equal(t.window.BOARD_THEMES[applied.boardTheme].name, themeName, 'the picked board was saved');
  assert.equal(t.$('#skinVal').textContent, skinName);
  assert.equal(t.$('#boardThemeVal').textContent, themeName);
  assert.equal(t.$('#hudSkinChip').textContent, '🎨 ' + skinName);
  assert.ok(skinCard().classList.contains('is-selected'));
  assert.ok(themeCard().classList.contains('is-selected'));

  // custom colours activate the custom theme
  t.$('#customBg1').value = '#ffffff';
  t.fire(t.$('#customBg1'), 'input');
  t.$('#applyLookBtn').click();
  assert.equal(t.saved().settings.boardTheme, 'custom');
  assert.equal(t.saved().settings.customBg1, '#ffffff');

  // randomise, then reset: the saved look must not change
  const before = t.saved().settings;
  t.$('#surpriseBtn').click();
  t.$('#resetLookBtn').click();
  assert.equal(t.saved().settings.skin, before.skin);
  assert.equal(t.saved().settings.boardTheme, before.boardTheme);
  assert.deepEqual(t.errors, []);
});

test('app: settings persist and D-pad visibility follows the setting', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const t = await boot();
  ctx.after(() => t.dom.window.close());
  t.$('[data-nav="settings"]').click();

  t.$('#setSmooth').checked = false;
  t.fire(t.$('#setSmooth'), 'change');
  assert.equal(t.saved().settings.smooth, false);

  t.$('#setDpadShow').value = 'always';
  t.fire(t.$('#setDpadShow'), 'change');
  assert.equal(t.$('#dpad').getAttribute('data-show'), 'always');

  t.$('#setDpadShow').value = 'never';
  t.fire(t.$('#setDpadShow'), 'change');
  assert.equal(t.$('#dpad').getAttribute('data-show'), 'never');

  t.$('#setDpadShow').value = 'auto';
  t.fire(t.$('#setDpadShow'), 'change');
  assert.equal(t.$('#dpad').getAttribute('data-show'), 'auto');

  t.$('#setBoard').value = '28';
  t.fire(t.$('#setBoard'), 'change');
  assert.equal(t.saved().settings.boardSize, 28);
  assert.equal(t.$('#boardVal').textContent, '28 × 28');
  assert.deepEqual(t.errors, []);
});

test('app: typing in a form control never triggers game shortcuts', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const t = await boot();
  ctx.after(() => t.dom.window.close());
  const soundBefore = t.$('#soundBtn').textContent;
  const keys = ['KeyF', 'KeyM', 'KeyP', 'Space', 'ArrowLeft', 'Enter'];

  // In the arena: a focused select must not steer the snake, pause, mute or start
  t.$('[data-nav="play"]').click();
  const select = t.$('#modeSelect');
  select.focus();
  assert.equal(t.window.document.activeElement, select);
  for (const code of keys) t.key(code, select);
  assert.equal(t.$('#soundBtn').textContent, soundBefore, 'M did not mute');
  assert.equal(t.$('#overlayStart').hidden, false, 'Enter did not start a game');
  assert.equal(t.$('#countdownEl').hidden, true, 'no countdown was started');

  // On the settings page: the nickname field behaves the same
  const input = t.$('#setNickname');
  input.focus();
  for (const code of keys) t.key(code, input);
  assert.equal(t.$('#soundBtn').textContent, soundBefore, 'M did not mute');
  assert.equal(t.$('#countdownEl').hidden, true, 'no countdown was started');
  assert.deepEqual(t.errors, []);
});

test('app: a full run — start, steer with D-pad and keys, pause, crash, results', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const t = await boot();
  ctx.after(() => t.dom.window.close());

  t.$('[data-nav="play"]').click();
  t.$('#startBtn').click();
  assert.equal(t.$('#countdownEl').hidden, false, 'countdown is running');
  await wait(2700);
  assert.equal(t.$('#countdownEl').hidden, true, 'countdown finished');
  assert.equal(t.$('#overlayStart').hidden, true);

  // D-pad: turn up, then check the head climbed
  await wait(350);
  const before = t.head();
  t.fire(t.$('.dpad-up'), 'pointerdown');
  t.fire(t.$('.dpad-up'), 'pointerup');
  await wait(450);
  const after = t.head();
  assert.ok(after.y < before.y - 0.5, 'D-pad up moved the snake up (' + before.y + ' → ' + after.y + ')');

  // D-pad centre pauses and resumes
  t.fire(t.$('#dpadCenter'), 'pointerdown');
  assert.equal(t.$('#overlayPause').hidden, false, 'centre button paused');
  t.fire(t.$('#dpadCenter'), 'pointerdown');
  assert.equal(t.$('#overlayPause').hidden, true, 'centre button resumed');

  // Keyboard: turn left (the snake is heading up)
  const mid = t.head();
  t.key('ArrowLeft');
  await wait(450);
  assert.ok(t.head().x < mid.x - 0.5, 'ArrowLeft moved the snake left');

  // Let it run into the wall
  await wait(2600);
  assert.equal(t.$('#overlayOver').hidden, false, 'game over overlay is showing');
  assert.equal(t.$('#overTitle').textContent, 'Game Over');

  const data = t.saved();
  assert.equal(data.stats.games, 1);
  assert.equal(data.history.length, 1);
  assert.equal(data.leaderboard.length, 1);
  assert.equal(t.$('#statGames').textContent, '1');
  assert.equal(t.$$('#lbBody tr').length, 1);
  assert.equal(t.$$('#historyList li').length, 1);
  assert.ok(t.$('#overStats').textContent.includes('Score'));

  // Reset statistics through the confirm dialog
  t.$('#resetStatsBtn').click();
  assert.equal(t.$('#modalOverlay').hidden, false);
  t.$('#modalConfirm').click();
  await wait(30); // the dialog resolves a promise
  assert.equal(t.$('#modalOverlay').hidden, true);
  assert.equal(t.saved().stats.games, 0);
  assert.equal(t.$('#statGames').textContent, '0');
  assert.deepEqual(t.errors, []);
});

test('app: leaving the arena holds the run, and game keys are inert elsewhere', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const t = await boot();
  ctx.after(() => t.dom.window.close());

  // Home view: Enter must not start a game behind the scenes
  t.key('Enter');
  await wait(80);
  assert.equal(t.$('#countdownEl').hidden, true, 'Enter on the home view does nothing');

  // Start a run
  t.$('[data-nav="play"]').click();
  t.$('#startBtn').click();
  await wait(2700);
  assert.equal(t.$('#overlayStart').hidden, true, 'run started');
  assert.equal(t.$('#overlayPause').hidden, true);

  // Leave mid-run: the game is held, not left running unseen
  t.$('[data-nav="settings"]').click();
  assert.equal(t.$('#view-settings').classList.contains('active'), true);
  assert.equal(t.$('#overlayPause').hidden, false, 'run is paused on leaving');
  const score = t.$('#scoreVal').textContent;
  const pos = t.head();
  await wait(500);
  assert.equal(t.$('#scoreVal').textContent, score, 'score does not change while away');
  assert.deepEqual(t.head(), pos, 'snake does not move while away');
  assert.equal(t.saved().stats.games, 0, 'the run did not end in the background');

  // Come back: still paused, keyboard focus is on the board, Space resumes
  t.$('[data-nav="play"]').click();
  assert.equal(t.$('#overlayPause').hidden, false, 'still paused when coming back');
  assert.equal(t.window.document.activeElement.id, 'gameCanvas', 'keyboard focus returned to the board');
  t.key('Space');
  assert.equal(t.$('#overlayPause').hidden, true, 'Space resumed the run');

  // A focused button keeps its native Space / Enter behaviour (no double toggle)
  t.$('#pauseBtn').focus();
  t.key('Space', t.$('#pauseBtn'));
  assert.equal(t.$('#overlayPause').hidden, true, 'the key handler did not also toggle pause');
  t.$('#pauseBtn').blur();
  t.key('Space');
  assert.equal(t.$('#overlayPause').hidden, false, 'Space pauses again once focus is off the button');
  assert.deepEqual(t.errors, []);
});

test('app: leaving during the countdown cancels it', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const t = await boot();
  ctx.after(() => t.dom.window.close());

  t.$('[data-nav="play"]').click();
  t.$('#startBtn').click();
  await wait(300);
  assert.equal(t.$('#countdownEl').hidden, false, 'countdown is running');

  t.$('[data-nav="stats"]').click();
  assert.equal(t.$('#countdownEl').hidden, true, 'countdown cancelled');
  assert.equal(t.$('#overlayStart').hidden, false, 'start overlay is back');

  await wait(2600);
  assert.equal(t.$('#overlayStart').hidden, false, 'the game did not start in the background');
  assert.equal(t.$('#overlayOver').hidden, true);
  assert.equal(t.saved().stats.games, 0);
  assert.deepEqual(t.errors, []);
});

test('app: restarting a long run asks first and holds the game meanwhile', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const t = await boot();
  ctx.after(() => t.dom.window.close());
  const game = t.window.__snakeGame;

  t.$('[data-nav="play"]').click();
  t.$('#speedRange').value = '1';           // a slow snake leaves plenty of time
  t.fire(t.$('#speedRange'), 'input');
  t.$('#startBtn').click();
  await wait(2700);
  t.key('ArrowUp');
  await wait(250);
  game._state.score = 40;                   // long enough to trigger the confirmation
  const pos = t.head();

  // Restart -> the run is held while the question is on screen
  t.$('#restartBtn').click();
  assert.equal(t.$('#modalOverlay').hidden, false, 'confirmation is showing');
  assert.equal(game.isPaused(), true, 'the run is held while the question is on screen');
  await wait(400);
  assert.deepEqual(t.head(), pos, 'snake does not move behind the dialog');

  // Cancel -> the run carries on, no restart
  t.$('#modalCancel').click();
  await wait(30);
  assert.equal(t.$('#modalOverlay').hidden, true);
  assert.equal(game.isPaused(), false, 'cancelling resumes the run');
  assert.equal(game.isActive(), true);
  assert.equal(t.$('#overlayStart').hidden, true, 'the run was not restarted');
  assert.equal(t.$('#countdownEl').hidden, true);

  // Enter on the Cancel button must not confirm
  t.$('#restartBtn').click();
  t.$('#modalCancel').focus();
  t.key('Enter', t.$('#modalCancel'));
  await wait(30);
  assert.equal(t.$('#countdownEl').hidden, true, 'Enter on Cancel did not confirm');
  assert.equal(game.isActive(), true, 'the run is still live');
  t.$('#modalCancel').click();              // a real browser turns Enter into this click
  await wait(30);
  assert.equal(t.$('#modalOverlay').hidden, true, 'dialog closed by Cancel');
  assert.equal(t.$('#countdownEl').hidden, true, 'still no restart');
  assert.equal(game.isActive(), true, 'the run is still live');

  // Escape cancels too (the key goes to the focused button, as in a browser)
  t.$('#restartBtn').click();
  assert.equal(t.window.document.activeElement.id, 'modalConfirm', 'the dialog takes the focus');
  t.key('Escape', t.$('#modalConfirm'));
  await wait(30);
  assert.equal(t.$('#modalOverlay').hidden, true, 'Escape closed the dialog');
  assert.equal(t.$('#countdownEl').hidden, true, 'Escape did not restart');
  assert.equal(game.isActive(), true);

  // Confirm -> a fresh countdown
  t.$('#restartBtn').click();
  t.$('#modalConfirm').click();
  await wait(30);
  assert.equal(t.$('#countdownEl').hidden, false, 'confirming starts a new countdown');
  assert.deepEqual(t.errors, []);
});

test('app: reduced motion is honored for both new and existing players', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const media = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
  const first = await boot({ matchMedia: media });
  const returning = await boot({ matchMedia: media, saved: { settings: { fx: 'full', smooth: true } } });
  ctx.after(() => { first.dom.window.close(); returning.dom.window.close(); });
  assert.equal(first.saved().settings.fx, 'low');
  assert.equal(first.saved().settings.smooth, false);
  assert.equal(returning.saved().settings.fx, 'low');
  assert.equal(returning.saved().settings.smooth, false);
  assert.deepEqual(first.errors, []);
  assert.deepEqual(returning.errors, []);
});

test('app: earned achievements are reconciled on boot', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const t = await boot({ saved: { stats: { food: 1 }, achievements: {} } });
  ctx.after(() => t.dom.window.close());
  assert.ok(t.saved().achievements.first_bite, 'a previously earned badge is restored');
  assert.equal(t.$$('#achGrid .ach-card.unlocked').length, 1);
  assert.deepEqual(t.errors, []);
});

test('app: canceling a countdown does not count as playing with a skin', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const t = await boot();
  ctx.after(() => t.dom.window.close());
  t.$('[data-nav="play"]').click();
  t.$('#startBtn').click();
  t.$('[data-nav="settings"]').click();
  assert.equal(t.$('#countdownEl').hidden, true);
  assert.deepEqual(t.saved().stats.skinsUsed, [], 'no run actually started');
  assert.deepEqual(t.errors, []);
});

test('app: mobile navigation closes accessibly and tabs support arrow keys', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const t = await boot();
  ctx.after(() => t.dom.window.close());
  t.$('#navToggle').click();
  assert.equal(t.$('#navToggle').getAttribute('aria-expanded'), 'true');
  t.$('[data-nav="settings"]').click();
  assert.equal(t.$('#navToggle').getAttribute('aria-expanded'), 'false', 'menu state follows view changes');
  assert.equal(t.$('#navLinks').classList.contains('open'), false);

  t.$('#tabbtn-skins').click();
  t.$('#tabbtn-skins').dispatchEvent(new t.window.KeyboardEvent('keydown', { code: 'ArrowRight', bubbles: true, cancelable: true }));
  assert.equal(t.$('#tabbtn-boards').getAttribute('aria-selected'), 'true');
  assert.equal(t.$('#tab-boards').hidden, false);
  assert.equal(t.window.document.activeElement.id, 'tabbtn-boards');
  assert.deepEqual(t.errors, []);
});

test('app: confirmation dialogs trap focus and restore it to the opener', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const t = await boot();
  ctx.after(() => t.dom.window.close());
  t.$('[data-nav="settings"]').click();
  t.$('#resetStatsBtn').focus(); // a real pointer click focuses its button first
  t.$('#resetStatsBtn').click();
  assert.equal(t.window.document.activeElement.id, 'modalConfirm');
  t.key('Tab', t.$('#modalConfirm'));
  assert.equal(t.window.document.activeElement.id, 'modalCancel');
  t.key('Tab', t.$('#modalCancel'));
  assert.equal(t.window.document.activeElement.id, 'modalConfirm');
  t.key('Escape', t.$('#modalConfirm'));
  await wait(30);
  assert.equal(t.window.document.activeElement.id, 'resetStatsBtn');
  assert.deepEqual(t.errors, []);
});

test('app: resetting settings also restores the live visual configuration', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const t = await boot();
  ctx.after(() => t.dom.window.close());
  const game = t.window.__snakeGame;
  game.configure({ skin: 'fire', boardTheme: 'lava' });
  const settings = t.window.Store.getSettings();
  settings.skin = 'fire'; settings.boardTheme = 'lava';
  t.window.Store.save();
  t.$('[data-nav="settings"]').click();
  t.$('#resetSettingsBtn').click();
  t.$('#modalConfirm').click();
  await wait(30);
  assert.equal(game._state.skin, 'neon');
  assert.equal(game._state.boardTheme, 'dark-arcade');
  assert.equal(t.saved().settings.skin, 'neon');
  assert.deepEqual(t.errors, []);
});

test('app: finishing in another mode cannot complete the daily challenge', { skip: !JSDOM && 'jsdom is not installed' }, async (ctx) => {
  const t = await boot();
  ctx.after(() => t.dom.window.close());
  const dailyMode = t.saved().daily.mode;
  const wrongMode = dailyMode === 'classic' ? 'wallless' : 'classic';
  t.$('#dailyPlayBtn').click();
  t.$('[data-nav="settings"]').click(); // cancel the countdown, retain the pending daily selection
  t.$('[data-nav="play"]').click();
  t.$('#modeSelect').value = wrongMode;
  t.fire(t.$('#modeSelect'), 'change');
  t.$('#startBtn').click();
  await wait(2700);
  const game = t.window.__snakeGame;
  game._state.score = 1000;
  game._state.snake = [{ x: 19, y: 10 }, { x: 18, y: 10 }, { x: 17, y: 10 }];
  game._state.prevSnake = game._state.snake.map((s) => ({ ...s }));
  game._state.dir = { x: 1, y: 0 }; game._state.dirQueue = []; game._state.food = null;
  await wait(300);
  assert.equal(t.$('#overlayOver').hidden, false);
  assert.equal(t.saved().daily.completed, false, 'the target only counts in its designated mode');
  assert.deepEqual(t.errors, []);
});
