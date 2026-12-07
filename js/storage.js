/* ============================================================
   SNAKE ARCADE – Retro Edition · storage.js
   LocalStorage persistence: settings, stats, history,
   leaderboard, achievements, daily challenge. No backend.
   ============================================================ */
'use strict';

const Store = (() => {
  const KEY = 'snakeArcade.v1';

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
  let fresh = true; // true until init() finds saved data

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function merge(base, extra) {
    if (Array.isArray(base)) return Array.isArray(extra) ? extra.slice() : base.slice();
    if (base && typeof base === 'object') {
      const out = {};
      for (const k of Object.keys(base)) {
        out[k] = extra && Object.prototype.hasOwnProperty.call(extra, k) ? merge(base[k], extra[k]) : clone(base[k]);
      }
      if (extra && typeof extra === 'object') {
        for (const k of Object.keys(extra)) {
          if (!Object.prototype.hasOwnProperty.call(out, k)) out[k] = clone(extra[k]);
        }
      }
      return out;
    }
    return extra === undefined ? base : extra;
  }

  function init() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
    fresh = !saved;
    data = merge(DEFAULTS, saved || {});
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
    const s = data.stats;
    s.games += 1;
    s.totalScore += result.score;
    s.food += result.food;
    s.totalTime += Math.round(result.timeSec || 0);
    s.bonus += result.bonus || 0;
    s.bestLength = Math.max(s.bestLength, result.length || 0);
    s.bestCombo = Math.max(s.bestCombo, result.comboMult || 1);
    s.bestLevel = Math.max(s.bestLevel, result.level || 1);
    if (result.mode === 'survival') s.bestSurvival = Math.max(s.bestSurvival, result.score);
    if (result.mode === 'timeattack') s.bestTimeAttack = Math.max(s.bestTimeAttack, result.score);
    if (result.mode === 'colorrush') s.colorRushBest = Math.max(s.colorRushBest, result.score);
    if (result.mode === 'treasure') s.treasureBest = Math.max(s.treasureBest, result.score);
    if (result.mode === 'speedrun' && result.reason === 'win') s.speedrunWins = (s.speedrunWins || 0) + 1;
    if (result.reason === 'win') s.wins = (s.wins || 0) + 1;
    if (result.mode && s.modesPlayed.indexOf(result.mode) === -1) s.modesPlayed.push(result.mode);

    const newBest = result.score > (s.best || 0);
    if (newBest) s.best = result.score;

    data.history.unshift({
      mode: result.mode, score: result.score, food: result.food,
      length: result.length || 0, level: result.level || 1,
      date: Date.now(), reason: result.reason || 'collision'
    });
    if (data.history.length > 20) data.history.length = 20;

    data.leaderboard.push({
      name: (data.settings.nickname || 'Player').slice(0, 16),
      score: result.score, mode: result.mode, date: Date.now()
    });
    data.leaderboard.sort((a, b) => b.score - a.score);
    if (data.leaderboard.length > 10) data.leaderboard.length = 10;

    save();
    return { newBest };
  }

  function resetProgress() {
    const keepDailyId = data.daily.id;
    const keepDailyDate = data.daily.date;
    data.stats = clone(DEFAULTS.stats);
    data.history = [];
    data.leaderboard = [];
    data.achievements = {};
    data.daily.completed = false;
    data.daily.attempts = 0;
    data.daily.id = keepDailyId;
    data.daily.date = keepDailyDate;
    save();
  }

  function resetSettings() {
    data.settings = clone(DEFAULTS.settings);
    save();
    return data.settings;
  }

  function recordSkinUse(skinId) {
    const s = data.stats;
    if (!Array.isArray(s.skinsUsed)) s.skinsUsed = [];
    if (skinId && s.skinsUsed.indexOf(skinId) === -1) { s.skinsUsed.push(skinId); save(); }
  }

  function recordDailyWin() {
    data.stats.dailyWins += 1;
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
