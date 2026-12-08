/* ============================================================
   SNAKE ARCADE — persistence regression tests (no dependencies).
   ============================================================ */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SOURCE = fs.readFileSync(path.join(__dirname, '..', 'js', 'storage.js'), 'utf8');

function boot(saved) {
  const values = new Map();
  if (saved !== undefined) values.set('snakeArcade.v1', typeof saved === 'string' ? saved : JSON.stringify(saved));
  const localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
  const warnings = [];
  const Store = new Function('localStorage', 'window', 'console', SOURCE + '\n;return Store;')(
    localStorage, {}, { warn: (...args) => warnings.push(args.join(' ')), error: () => {}, log: () => {} }
  );
  Store.init();
  return { Store, values, warnings, saved: () => JSON.parse(values.get('snakeArcade.v1')) };
}

const validResult = {
  mode: 'classic', score: 40, food: 3, length: 6, level: 2,
  comboMult: 2, bonus: 1, timeSec: 12, reason: 'wall'
};

test('storage: malformed JSON falls back safely and warns', () => {
  const t = boot('{broken json');
  assert.equal(t.Store.getStats().games, 0);
  assert.equal(t.saved().settings.skin, 'neon');
  assert.ok(t.warnings.some((line) => /could not read|invalid|reset/i.test(line)));
});

test('storage: hostile saved shapes are normalized instead of trusted', () => {
  const t = boot({
    settings: { speed: 'fast', boardSize: 999, skin: 'missing', grid: 'yes', musicVol: -20, nickname: 42 },
    stats: { games: 'many', best: -5, totalScore: null, skinsUsed: 'neon', modesPlayed: [null, 4] },
    history: [null, { score: '999', date: 'yesterday' }],
    leaderboard: [null, { name: { html: '<img>' }, score: 'high' }],
    achievements: []
  });
  const s = t.Store.getSettings();
  assert.equal(s.speed, 4);
  assert.equal(s.boardSize, 20);
  assert.equal(s.skin, 'neon');
  assert.equal(s.grid, true);
  assert.equal(s.musicVol, 0);
  assert.equal(s.nickname, 'Player');
  assert.equal(t.Store.getStats().games, 0);
  assert.equal(t.Store.getStats().best, 0);
  assert.deepEqual(t.Store.getStats().skinsUsed, []);
  assert.deepEqual(t.Store.getStats().modesPlayed, []);
  assert.equal(t.Store.get().history.length, 0);
  assert.equal(t.Store.get().leaderboard.length, 0);
  assert.equal(Object.getPrototypeOf(t.Store.get()), Object.prototype);
});

test('storage: prototype-pollution keys are discarded', () => {
  const raw = '{"settings":{"skin":"neon"},"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}}}';
  const t = boot(raw);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(t.Store.get(), '__proto__'), false);
  assert.equal(Object.getPrototypeOf(t.Store.get()), Object.prototype);
});

test('storage: completed runs persist bounded history and a sorted top 10', () => {
  const t = boot();
  for (let i = 0; i < 25; i++) t.Store.recordGame({ ...validResult, score: i * 10 });
  const data = t.Store.get();
  assert.equal(data.stats.games, 25);
  assert.equal(data.stats.best, 240);
  assert.equal(data.history.length, 20);
  assert.equal(data.leaderboard.length, 10);
  assert.equal(data.leaderboard[0].score, 240);
  assert.equal(data.history[0].score, 240);
  assert.equal(t.saved().stats.games, 25, 'the saved document is updated');
});

test('storage: board clears count as wins, but ordinary high scores do not', () => {
  const t = boot();
  t.Store.recordGame({ ...validResult, reason: 'clear' });
  t.Store.recordGame({ ...validResult, reason: 'wall' });
  assert.equal(t.Store.getStats().wins, 1);
});

test('storage: invalid run numbers cannot poison cumulative statistics', () => {
  const t = boot();
  t.Store.recordGame({ ...validResult, score: NaN, food: -4, timeSec: Infinity, length: 'bad' });
  const s = t.Store.getStats();
  assert.equal(s.games, 1);
  assert.equal(s.best, 0);
  assert.equal(s.totalScore, 0);
  assert.equal(s.food, 0);
  assert.equal(s.totalTime, 0);
  assert.equal(s.bestLength, 3);
});

test('storage: reset progress keeps settings and the current daily challenge', () => {
  const t = boot();
  t.Store.getSettings().nickname = 'Arcade Kid';
  t.Store.get().daily = { date: '2026-12-08', id: 'today', target: 80, mode: 'classic', completed: true, attempts: 3 };
  t.Store.recordGame(validResult);
  t.Store.recordDailyWin();
  t.Store.resetProgress();
  assert.equal(t.Store.getSettings().nickname, 'Arcade Kid');
  assert.equal(t.Store.getStats().games, 0);
  assert.equal(t.Store.get().history.length, 0);
  assert.equal(t.Store.get().leaderboard.length, 0);
  assert.deepEqual(t.Store.get().achievements, {});
  assert.equal(t.Store.get().daily.id, 'today');
  assert.equal(t.Store.get().daily.completed, false);
  assert.equal(t.Store.get().daily.attempts, 0);
});
