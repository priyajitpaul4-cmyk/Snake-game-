/* ============================================================
   SNAKE ARCADE – test helper: loads js/game.js in isolation.

   The engine only needs a canvas, requestAnimationFrame, a clock
   and Math.random, so it can run headless under plain Node with
   no dependencies. The fake 2D context records every call and
   throws on non-finite numbers or malformed colours, which
   catches the rendering bugs a real browser would silently
   ignore (NaN coordinates, "rgb(NaN,...)" fills, alpha > 1).
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const ENGINE_PATH = path.join(ROOT, 'js', 'game.js');

const STATEFUL_PROPS = new Set([
  'fillStyle', 'strokeStyle', 'shadowColor', 'font', 'globalAlpha',
  'lineWidth', 'lineCap', 'lineJoin', 'textAlign', 'textBaseline',
  'shadowBlur', 'globalCompositeOperation', 'filter', 'lineDashOffset'
]);

function assertFinite(args, where) {
  for (const a of args) {
    if (typeof a === 'number' && !Number.isFinite(a)) {
      throw new Error('Non-finite number passed to ctx.' + where + ': ' + String(a));
    }
  }
}

function assertColor(value, prop) {
  if (typeof value !== 'string') {
    if (value && typeof value === 'object' && typeof value.addColorStop === 'function') return;
    throw new Error('ctx.' + prop + ' must be a string or gradient, got ' + typeof value);
  }
  if (/NaN|undefined|null/.test(value)) {
    throw new Error('Malformed colour assigned to ctx.' + prop + ': ' + value);
  }
}

/** A canvas stand-in whose 2D context validates every argument. */
function makeCanvas() {
  const calls = [];
  const sets = [];
  const store = {};
  const ctx = new Proxy(store, {
    get(target, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
        return (...args) => {
          assertFinite(args, prop);
          return {
            addColorStop(offset, color) {
              assertFinite([offset], prop + '.addColorStop');
              assertColor(color, prop + '.addColorStop');
            }
          };
        };
      }
      if (prop === 'measureText') return () => ({ width: 10 });
      if (prop === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (prop === 'canvas') return canvas;
      if (prop in target) return target[prop];
      return (...args) => {
        calls.push({ name: String(prop), args });
        assertFinite(args, String(prop));
        return undefined;
      };
    },
    set(target, prop, value) {
      sets.push({ prop: String(prop), value });
      if (STATEFUL_PROPS.has(prop)) {
        if (prop === 'globalAlpha') {
          if (!(value >= 0 && value <= 1)) throw new Error('ctx.globalAlpha out of range: ' + value);
        } else if (prop === 'fillStyle' || prop === 'strokeStyle' || prop === 'shadowColor') {
          assertColor(value, prop);
        } else if (typeof value === 'number') {
          assertFinite([value], prop);
        }
      }
      target[prop] = value;
      return true;
    }
  });
  const canvas = {
    width: 0,
    height: 0,
    calls,
    sets,
    ctx,
    getContext: () => ctx,
    focus() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 600, height: 600 })
  };
  return canvas;
}

/**
 * Load the engine. Returns the engine exports plus a tiny driver:
 *   tick(ms)        – run one animation frame, advancing the clock by ms
 *   advance(ms)     – run as many frames as needed to cover ms (≤50 ms each)
 *   stepOnce(game)  – advance exactly one logic step
 *   setRandom(fn)   – replace Math.random inside the engine
 */
function loadEngine(opts) {
  const src = fs.readFileSync(ENGINE_PATH, 'utf8');
  // A real canvas (e.g. @napi-rs/canvas) can be supplied to render actual frames
  const canvas = (opts && opts.canvas) || makeCanvas();
  const win = { devicePixelRatio: 1, __SNAKE_DEBUG__: true };

  let rafCb = null;
  let rafId = 0;
  let rafRequests = 0;
  let now = 1000; // non-zero: the engine treats a zero timestamp as "first frame"

  const randomHolder = { fn: Math.random };
  const mathProxy = Object.create(Math);
  Object.defineProperty(mathProxy, 'random', {
    get() { return randomHolder.fn; },
    set(v) { randomHolder.fn = v; }
  });

  const factory = new Function(
    'window', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame', 'Math',
    src + '\n;return { createGame: createGame, MODES: MODES, SKINS: SKINS, BOARD_THEMES: BOARD_THEMES, FOODS: FOODS };'
  );

  const exports = factory(
    win,
    { now: () => now },
    (cb) => { rafRequests += 1; rafCb = cb; return ++rafId; },
    () => { rafCb = null; },
    mathProxy
  );

  function tick(ms) {
    now += ms === undefined ? 16.667 : ms;
    const cb = rafCb;
    rafCb = null;
    if (cb) cb(now);
  }

  function advance(ms) {
    let left = ms;
    while (left > 1e-9) {
      const chunk = Math.min(50, left);
      tick(chunk);
      left -= chunk;
    }
  }

  function stepOnce(game) {
    advance(game._state.stepMs + 0.5);
  }

  return {
    createGame: exports.createGame,
    MODES: exports.MODES,
    SKINS: exports.SKINS,
    BOARD_THEMES: exports.BOARD_THEMES,
    FOODS: exports.FOODS,
    canvas,
    window: win,
    tick,
    advance,
    stepOnce,
    setRandom(fn) { randomHolder.fn = fn || Math.random; },
    pendingFrames() { return rafCb ? 1 : 0; },
    rafRequestCount() { return rafRequests; }
  };
}

module.exports = { loadEngine, makeCanvas, ROOT };
