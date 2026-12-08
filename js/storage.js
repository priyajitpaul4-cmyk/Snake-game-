/* ============================================================
   SNAKE ARCADE – Retro Edition · storage.js
   LocalStorage persistence: settings, stats, history,
   leaderboard, achievements, daily challenge. No backend.

   Saved data is untrusted input: normalize it on read so a stale,
   edited or partially-written save cannot break the whole app.
   ============================================================ */
'use strict';

const Store = (() => {
  const KEY = 'snakeArcade.v1';
  const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
  const MODE_IDS = ['classic', 'wallless', 'speed', 'timeattack', 'survival', 'obstacle', 'endless', 'nokia', 'colorrush', 'speedrun', 'treasure'];
  const SKIN_IDS = ['nokia', 'neon', 'blue', 'fire', 'golden', 'galaxy', 'rainbow', 'cyan', 'toxic', 'lava', 'ice', 'candy', 'chrome', 'gradient', 'shadow'];
  const BOARD_IDS = ['lcd', 'dark-arcade', 'cyberpunk', 'forest', 'ocean', 'sunset', 'galaxy', 'desert', 'lava', 'ice', 'minimal', 'retro', 'custom'];
  const FOOD_IDS = ['apple', 'golden', 'strawberry', 'cherry', 'diamond', 'star', 'orb', 'rainbow', 'mystery', 'coin'];
  const REASONS = ['wall', 'self', 'obstacle', 'time', 'win', 'clear', 'collision'];

  const DEFAULTS = {
    settings: {
      speed: 4,
      boardSize: 20,
      skin: 'neon',
      food: 'random',
      grid: true,
      sound: true,
      music: true,
      musicVol: 50,
      sfxVol: 70,
      theme: 'dark',
      nickname: 'Player',
      avatar: '🐍',
      muted: false,
      boardTheme: 'dark-arcade',
      boardBorder: 'neon',
      fx: 'full',
      smooth: true,
      vibration: true,
      dpadSize: 'normal',
      dpadShow: 'auto',
      customBg1: '#0D1526',
      customBg2: '#101B30',
      customGrid: 'auto'
    },
    stats: {
      games: 0,
      best: 0,
      totalScore: 0,
      food: 0,
      bestLength: 3,
      totalTime: 0,
      bonus: 0,
      bestCombo: 1,
      bestLevel: 1,
      bestSurvival: 0,
      bestTimeAttack: 0,
      dailyWins: 0,
      colorRushBest: 0,
      treasureBest: 0,
      speedrunWins: 0,
      wins: 0,
      skinsUsed: [],
      modesPlayed: []
    },
    history: [],
    leaderboard: [],
    achievements: {},
    daily: { date: '', id: '', target: 0, mode: 'classic', completed: false, attempts: 0 }
  };

  let data = null;
  let fresh = true; // true until init() finds a usable save

  function isObject(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
  }

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  /* Safe deep merge: defaults fill missing fields, while unknown future
     fields survive unless their key could alter an object's prototype. */
  function merge(base, extra) {
    if (Array.isArray(base)) return Array.isArray(extra) ? extra.slice() : base.slice();
    if (isObject(base)) {
      const out = {};
      for (const k of Object.keys(base)) {
        if (UNSAFE_KEYS.has(k)) continue;
        out[k] = isObject(extra) && Object.prototype.hasOwnProperty.call(extra, k) ? merge(base[k], extra[k]) : clone(base[k]);
      }
      if (isObject(extra)) {
        for (const k of Object.keys(extra)) {
          if (!UNSAFE_KEYS.has(k) && !Object.prototype.hasOwnProperty.call(out, k)) out[k] = clone(extra[k]);
        }
      }
      return out;
    }
    return extra === undefined ? base : extra;
  }

  function intIn(value, min, max, fallback) {
    return Number.isInteger(value) ? Math.max(min, Math.min(max, value)) : fallback;
  }

  function count(value, fallback = 0) {
    return Number.isFinite(value) ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.round(value))) : fallback;
  }

  function bool(value, fallback) { return typeof value === 'boolean' ? value : fallback; }
  function oneOf(value, allowed, fallback) { return allowed.includes(value) ? value : fallback; }
  function text(value, fallback, maxLength = 64) {
    return typeof value === 'string' && value.trim() ? Array.from(value.trim()).slice(0, maxLength).join('') : fallback;
  }
  function hex(value, fallback) { return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback; }
  function uniqueValid(value, allowed) {
    return Array.isArray(value) ? [...new Set(value.filter((id) => allowed.includes(id)))] : [];
  }

  function normalizeSettings(input) {
    const s = isObject(input) ? input : {};
    const d = DEFAULTS.settings;
    return {
      speed: intIn(s.speed, 1, 10, d.speed),
      boardSize: Number.isInteger(s.boardSize) && s.boardSize >= 10 && s.boardSize <= 32 ? s.boardSize : d.boardSize,
      skin: oneOf(s.skin, SKIN_IDS, d.skin),
      food: s.food === 'random' || FOOD_IDS.includes(s.food) ? s.food : d.food,
      grid: bool(s.grid, d.grid),
      sound: bool(s.sound, d.sound),
      music: bool(s.music, d.music),
      musicVol: intIn(s.musicVol, 0, 100, d.musicVol),
      sfxVol: intIn(s.sfxVol, 0, 100, d.sfxVol),
      theme: oneOf(s.theme, ['dark', 'light'], d.theme),
      nickname: text(s.nickname, d.nickname, 16),
      avatar: text(s.avatar, d.avatar, 8),
      muted: bool(s.muted, d.muted),
      boardTheme: oneOf(s.boardTheme, BOARD_IDS, d.boardTheme),
      boardBorder: oneOf(s.boardBorder, ['neon', 'bold', 'minimal', 'none'], d.boardBorder),
      fx: oneOf(s.fx, ['low', 'medium', 'full'], d.fx),
      smooth: bool(s.smooth, d.smooth),
      vibration: bool(s.vibration, d.vibration),
      dpadSize: oneOf(s.dpadSize, ['normal', 'large'], d.dpadSize),
      dpadShow: oneOf(s.dpadShow, ['auto', 'always', 'never'], d.dpadShow),
      customBg1: hex(s.customBg1, d.customBg1),
      customBg2: hex(s.customBg2, d.customBg2),
      customGrid: s.customGrid === 'auto' || hex(s.customGrid, '') ? s.customGrid : d.customGrid
    };
  }

  function normalizeStats(input) {
    const s = isObject(input) ? input : {};
    const d = DEFAULTS.stats;
    return {
      games: count(s.games), best: count(s.best), totalScore: count(s.totalScore),
      food: count(s.food), bestLength: Math.max(3, count(s.bestLength, 3)),
      totalTime: count(s.totalTime), bonus: count(s.bonus),
      bestCombo: Math.max(1, count(s.bestCombo, 1)), bestLevel: Math.max(1, count(s.bestLevel, 1)),
      bestSurvival: count(s.bestSurvival), bestTimeAttack: count(s.bestTimeAttack),
      dailyWins: count(s.dailyWins), colorRushBest: count(s.colorRushBest),
      treasureBest: count(s.treasureBest), speedrunWins: count(s.speedrunWins), wins: count(s.wins),
      skinsUsed: uniqueValid(s.skinsUsed, SKIN_IDS), modesPlayed: uniqueValid(s.modesPlayed, MODE_IDS)
    };
  }

  function normalizeHistory(input) {
    if (!Array.isArray(input)) return [];
    return input.filter((h) => isObject(h) && MODE_IDS.includes(h.mode) && Number.isFinite(h.score) && Number.isFinite(h.date)).slice(0, 20).map((h) => ({
      mode: h.mode, score: count(h.score), food: count(h.food), length: count(h.length),
      level: Math.max(1, count(h.level, 1)), date: count(h.date), reason: oneOf(h.reason, REASONS, 'collision')
    }));
  }

  function normalizeLeaderboard(input) {
    if (!Array.isArray(input)) return [];
    return input.filter((r) => isObject(r) && MODE_IDS.includes(r.mode) && Number.isFinite(r.score) && Number.isFinite(r.date)).map((r) => ({
      name: text(r.name, 'Player', 16), score: count(r.score), mode: r.mode, date: count(r.date)
    })).sort((a, b) => b.score - a.score).slice(0, 10);
  }

  function normalizeAchievements(input) {
    const out = {};
    if (!isObject(input)) return out;
    for (const id of Object.keys(input)) {
      if (UNSAFE_KEYS.has(id) || !/^[a-z0-9_]+$/.test(id) || !Number.isFinite(input[id]) || input[id] <= 0) continue;
      out[id] = input[id];
    }
    return out;
  }

  function normalizeDaily(input) {
    const d = isObject(input) ? input : {};
    return {
      date: typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : DEFAULTS.daily.date,
      id: text(d.id, DEFAULTS.daily.id),
      target: count(d.target),
      mode: oneOf(d.mode, MODE_IDS, 'classic'),
      completed: bool(d.completed, false),
      attempts: count(d.attempts)
    };
  }

  function normalize(input) {
    const src = isObject(input) ? input : {};
    const out = merge(DEFAULTS, src);
    out.settings = normalizeSettings(src.settings);
    out.stats = normalizeStats(src.stats);
    out.history = normalizeHistory(src.history);
    out.leaderboard = normalizeLeaderboard(src.leaderboard);
    out.achievements = normalizeAchievements(src.achievements);
    out.daily = normalizeDaily(src.daily);
    return out;
  }

  function init() {
    let saved = null;
    let raw = null;
    try {
      raw = localStorage.getItem(KEY);
      if (raw) saved = JSON.parse(raw);
      if (raw && !isObject(saved)) {
        console.warn('SNAKE ARCADE: invalid save shape; restored defaults.');
        saved = null;
      }
    } catch (e) {
      console.warn('SNAKE ARCADE: could not read saved data; restored defaults.', e);
      saved = null;
    }
    fresh = !saved;
    data = normalize(saved || {});
    save();
    return data;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); }
    catch (e) { console.warn('SNAKE ARCADE: could not persist data (storage full?)', e); }
  }

  function get() { return data; }
  function getSettings() { return data.settings; }
  function getStats() { return data.stats; }
  function isFresh() { return fresh; }

  /* Record a finished game. Returns { newBest:boolean }. */
  function recordGame(result) {
    result = isObject(result) ? result : {};
    const s = data.stats;
    const score = count(result.score), food = count(result.food), length = count(result.length);
    const mode = oneOf(result.mode, MODE_IDS, 'classic');
    const reason = oneOf(result.reason, REASONS, 'collision');
    const won = reason === 'win' || reason === 'clear';

    s.games = count(s.games + 1);
    s.totalScore = count(s.totalScore + score);
    s.food = count(s.food + food);
    s.totalTime = count(s.totalTime + count(result.timeSec));
    s.bonus = count(s.bonus + count(result.bonus));
    s.bestLength = Math.max(s.bestLength, length);
    s.bestCombo = Math.max(s.bestCombo, count(result.comboMult, 1));
    s.bestLevel = Math.max(s.bestLevel, count(result.level, 1));
    if (mode === 'survival') s.bestSurvival = Math.max(s.bestSurvival, score);
    if (mode === 'timeattack') s.bestTimeAttack = Math.max(s.bestTimeAttack, score);
    if (mode === 'colorrush') s.colorRushBest = Math.max(s.colorRushBest, score);
    if (mode === 'treasure') s.treasureBest = Math.max(s.treasureBest, score);
    if (mode === 'speedrun' && reason === 'win') s.speedrunWins = count(s.speedrunWins + 1);
    if (won) s.wins = count(s.wins + 1);
    if (s.modesPlayed.indexOf(mode) === -1) s.modesPlayed.push(mode);

    const newBest = score > s.best;
    if (newBest) s.best = score;

    data.history.unshift({
      mode, score, food, length, level: Math.max(1, count(result.level, 1)),
      date: Date.now(), reason
    });
    if (data.history.length > 20) data.history.length = 20;

    data.leaderboard.push({
      name: text(data.settings.nickname, 'Player', 16), score, mode, date: Date.now()
    });
    data.leaderboard.sort((a, b) => b.score - a.score);
    if (data.leaderboard.length > 10) data.leaderboard.length = 10;

    save();
    return { newBest };
  }

  function resetProgress() {
    const daily = normalizeDaily(data.daily);
    data.stats = clone(DEFAULTS.stats);
    data.history = [];
    data.leaderboard = [];
    data.achievements = {};
    data.daily = Object.assign(clone(DEFAULTS.daily), daily, { completed: false, attempts: 0 });
    save();
  }

  function resetSettings() {
    data.settings = clone(DEFAULTS.settings);
    save();
    return data.settings;
  }

  function recordSkinUse(skinId) {
    if (!SKIN_IDS.includes(skinId)) return;
    const s = data.stats;
    if (!Array.isArray(s.skinsUsed)) s.skinsUsed = [];
    if (s.skinsUsed.indexOf(skinId) === -1) { s.skinsUsed.push(skinId); save(); }
  }

  function recordDailyWin() {
    data.stats.dailyWins = count(data.stats.dailyWins + 1);
    data.daily.completed = true;
    save();
  }

  function exportJSON() {
    const payload = { exportedAt: new Date().toISOString(), stats: data.stats, history: data.history, leaderboard: data.leaderboard, achievements: Object.keys(data.achievements) };
    return JSON.stringify(payload, null, 2);
  }

  return { init, save, get, getSettings, getStats, isFresh, recordGame, resetProgress, resetSettings, recordDailyWin, recordSkinUse, exportJSON, DEFAULTS };
})();

if (typeof window !== 'undefined') window.Store = Store;
