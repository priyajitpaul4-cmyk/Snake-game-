/* ============================================================
   SNAKE ARCADE — input regression tests (optional jsdom).
   ============================================================ */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

let JSDOM = null;
try { ({ JSDOM } = require('jsdom')); } catch (e) { /* optional */ }
const skip = !JSDOM && 'jsdom is not installed';
const SOURCE = fs.readFileSync(path.join(__dirname, '..', 'js', 'controls.js'), 'utf8');

function boot() {
  const dom = new JSDOM(`<!doctype html><body>
    <section id="view-play" class="active"></section>
    <div id="boardWrap"><canvas id="gameCanvas" tabindex="0"></canvas></div>
    <div id="dpad">
      <button class="dpad-btn" data-dir="up">▲</button>
      <button class="dpad-btn" data-dir="left">◀</button>
      <button class="dpad-btn dpad-center" id="dpadCenter">⏸</button>
      <button class="dpad-btn" data-dir="right">▶</button>
      <button class="dpad-btn" data-dir="down">▼</button>
    </div>
    <button id="normalButton">Normal</button>
    <input id="textInput">
    <div id="modalOverlay" hidden></div>
  </body>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.test/' });
  const { window } = dom;
  // jsdom does not implement PointerEvent; the app uses the standard
  // pointer-event API supported by current Android/iOS/desktop browsers.
  if (!window.PointerEvent) window.PointerEvent = window.Event;
  const directions = [];
  let pauses = 0, starts = 0, centers = 0, mutes = 0, fullscreens = 0, escapes = 0;
  window.eval(SOURCE);
  window.Controls.init({
    onDirection: (x, y) => directions.push({ x, y }),
    onPause: () => pauses++, onStart: () => starts++, onCenter: () => centers++,
    onMute: () => mutes++, onFullscreen: () => fullscreens++, onEscape: () => escapes++,
    vibration: () => false
  });
  const pointer = (el, type, pointerId = 1, x = 20, y = 20) => {
    const ev = new window.Event(type, { bubbles: true, cancelable: true });
    Object.defineProperties(ev, {
      pointerId: { value: pointerId }, clientX: { value: x }, clientY: { value: y },
      pointerType: { value: 'touch' }, isPrimary: { value: pointerId === 1 }
    });
    el.dispatchEvent(ev);
    return ev;
  };
  return { dom, window, directions, pointer, counts: () => ({ pauses, starts, centers, mutes, fullscreens, escapes }) };
}

test('controls: a pointer swipe turns once, before lift, without a duplicate touch event', { skip }, (ctx) => {
  const t = boot();
  ctx.after(() => t.dom.window.close());
  const board = t.window.document.getElementById('boardWrap');
  t.pointer(board, 'pointerdown', 1, 80, 90);
  t.pointer(board, 'pointermove', 1, 20, 90);
  assert.deepEqual(t.directions, [{ x: -1, y: 0 }], 'direction fires as soon as the threshold is crossed');
  t.pointer(board, 'pointerup', 1, 20, 90);
  assert.deepEqual(t.directions, [{ x: -1, y: 0 }], 'lift does not fire a second turn');
});

test('controls: tiny drags and diagonal-dominant swipes are handled predictably', { skip }, (ctx) => {
  const t = boot();
  ctx.after(() => t.dom.window.close());
  const board = t.window.document.getElementById('boardWrap');
  t.pointer(board, 'pointerdown', 1, 80, 90);
  t.pointer(board, 'pointermove', 1, 75, 88);
  t.pointer(board, 'pointerup', 1, 75, 88);
  assert.deepEqual(t.directions, []);
  t.pointer(board, 'pointerdown', 1, 80, 90);
  t.pointer(board, 'pointermove', 1, 20, 30);
  t.pointer(board, 'pointerup', 1, 20, 30);
  assert.deepEqual(t.directions, [{ x: -1, y: 0 }], 'horizontal wins the tie');
});

test('controls: an unrelated second finger cannot cancel the active D-pad hold', { skip }, (ctx) => {
  const t = boot();
  ctx.after(() => t.dom.window.close());
  const up = t.window.document.querySelector('[data-dir="up"]');
  t.pointer(up, 'pointerdown', 1);
  t.pointer(up, 'pointerdown', 2); // ignored: one active pointer per button
  t.pointer(up, 'pointerup', 2);
  assert.equal(up.classList.contains('is-held'), true, 'pointer 1 still owns the hold');
  t.pointer(up, 'pointercancel', 1);
  assert.equal(up.classList.contains('is-held'), false);
  assert.deepEqual(t.directions, [{ x: 0, y: -1 }]);
});

test('controls: keyboard ignores typing, dialogs, and native button activation', { skip }, (ctx) => {
  const t = boot();
  ctx.after(() => t.dom.window.close());
  const key = (code, target = t.window) => target.dispatchEvent(new t.window.KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));
  key('ArrowUp', t.window.document.getElementById('textInput'));
  assert.deepEqual(t.directions, []);
  t.window.document.getElementById('modalOverlay').hidden = false;
  key('Space');
  assert.deepEqual(t.counts(), { pauses: 0, starts: 0, centers: 0, mutes: 0, fullscreens: 0, escapes: 0 });
  t.window.document.getElementById('modalOverlay').hidden = true;
  key('Space', t.window.document.getElementById('normalButton'));
  assert.equal(t.counts().pauses, 0, 'native button Space is not intercepted');
  key('ArrowUp', t.window.document.getElementById('gameCanvas'));
  assert.deepEqual(t.directions, [{ x: 0, y: -1 }]);
});
