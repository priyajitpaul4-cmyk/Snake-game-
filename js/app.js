/* ============================================================
   SNAKE ARCADE – Retro Edition · app.js
   Bootstrap + wiring: nav, game flow, countdown, daily challenge,
   settings, share, theme, achievements, fullscreen.
   ============================================================ */
'use strict';

(function () {
  var game = null;
  var selectedMode = 'classic';
  var dailyActive = false;
  var countdownToken = 0;

  var DAILY_POOL = [
    { target: 80,  mode: 'classic',    desc: 'Score 80+ in Classic mode' },
    { target: 100, mode: 'wallless',   desc: 'Score 100+ in Wall-less mode' },
    { target: 60,  mode: 'speed',      desc: 'Score 60+ in Speed Challenge' },
    { target: 150, mode: 'timeattack', desc: 'Score 150+ in Time Attack (60 seconds)' },
    { target: 120, mode: 'survival',   desc: 'Score 120+ in Survival mode' },
    { target: 100, mode: 'obstacle',   desc: 'Score 100+ in Obstacle mode' },
    { target: 140, mode: 'endless',    desc: 'Score 140+ in Endless mode' }
  ];

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function dailyForToday() {
    var now = new Date();
    var start = new Date(now.getFullYear(), 0, 0);
    var dayN = Math.floor((now - start) / 86400000);
    var pick = DAILY_POOL[dayN % DAILY_POOL.length];
    return { id: 'd' + now.getFullYear() + '-' + dayN, date: todayKey(), target: pick.target, mode: pick.mode, desc: pick.desc };
  }

  function qs(s) { return UI.qs(s); }
  function qsa(s) { return UI.qsa(s); }

  /* ---------- Theme ---------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0B1220' : '#E9EFF7');
    var btn = qs('#themeBtn');
    if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    var select = qs('#setTheme');
    if (select) select.value = theme;
  }

  function updateSoundIcon() {
    var s = Store.getSettings();
    var btn = qs('#soundBtn');
    if (btn) btn.textContent = (s.muted || !s.sound) ? '🔇' : '🔊';
  }

  /* ---------- Game config ---------- */
  function applyGameConfig() {
    var s = Store.getSettings();
    game.configure({ mode: selectedMode, boardSize: s.boardSize, speed: s.speed, skin: s.skin, food: s.food, grid: s.grid });
  }

  function syncGameOptions() {
    var s = Store.getSettings();
    var speedRange = qs('#speedRange');
    speedRange.value = s.speed;
    qs('#speedVal').textContent = s.speed;
    qs('#setSpeed').value = s.speed;
    qs('#setSpeedVal').textContent = s.speed;
    qs('#boardVal').textContent = s.boardSize + ' × ' + s.boardSize;
    qs('#skinVal').textContent = (SKINS[s.skin] || SKINS.neon).name;
    qs('#modeSelect').value = selectedMode;
    var m = MODES.find(function (mo) { return mo.id === selectedMode; });
    qs('#modeName').textContent = m.name;
    qs('#modeDesc').textContent = m.desc;
    qs('#startModeName').textContent = m.emoji + ' ' + m.name;
    qs('#startModeDesc').textContent = m.desc;
  }

  function selectMode(id, quiet) {
    if (!MODES.some(function (m) { return m.id === id; })) id = 'classic';
    selectedMode = id;
    syncGameOptions();
    if (!quiet && game && game.isActive()) UI.toast('Mode saved — applies from your next game.');
  }

  function playMode(id) {
    dailyActive = false;
    qs('#dailyBanner').hidden = true;
    selectMode(id, true);
    UI.showView('play');
    startGame();
  }

  /* ---------- Overlays ---------- */
  function hideOverlays() {
    qs('#overlayStart').hidden = true;
    qs('#overlayPause').hidden = true;
    qs('#overlayOver').hidden = true;
  }

  function showStartOverlay() {
    hideOverlays();
    qs('#overlayStart').hidden = false;
    qs('#pauseBtn').textContent = '⏸ Pause';
  }

  /* ---------- Countdown + start ---------- */
  function startGame() {
    if (!game) return;
    AudioEngine.ensureCtx();
    applyGameConfig();
    hideOverlays();
    var el = qs('#countdownEl');
    el.hidden = false;
    var myToken = ++countdownToken;
    var n = 3;
    el.textContent = String(n);
    AudioEngine.play('count');
    var tick = window.setInterval(function () {
      if (myToken !== countdownToken) { window.clearInterval(tick); return; }
      n -= 1;
      if (n > 0) { el.textContent = String(n); AudioEngine.play('count'); }
      else if (n === 0) { el.textContent = 'GO!'; AudioEngine.play('go'); }
      else {
        window.clearInterval(tick);
        el.hidden = true;
        game.start();
        qs('#pauseBtn').textContent = '⏸ Pause';
        canvasFocus();
      }
    }, 620);
  }

  function canvasFocus() {
    try { qs('#gameCanvas').focus({ preventScroll: true }); } catch (e) { /* noop */ }
  }

  function togglePause() {
    if (!game) return;
    if (!game.isActive()) return;
    var paused = game.pauseToggle();
    qs('#overlayPause').hidden = !paused;
    qs('#pauseBtn').textContent = paused ? '▶ Resume' : '⏸ Pause';
    AudioEngine.play('click');
  }

  function handleEnter() {
    if (!qs('#overlayStart').hidden || !qs('#overlayOver').hidden) startGame();
    else if (!qs('#overlayPause').hidden) togglePause();
  }

  /* ---------- Game callbacks ---------- */
  function onHud(h) {
    qs('#scoreVal').textContent = h.score;
    qs('#highVal').textContent = h.best;
    qs('#foodVal').textContent = h.food;
    qs('#levelVal').textContent = h.level;
    qs('#lengthVal').textContent = h.length;
    qs('#comboVal').textContent = '×' + h.comboMult;
    var row = qs('#timerRow');
    if (h.timeLeft === null || h.timeLeft === undefined) { row.hidden = true; }
    else { row.hidden = false; qs('#timerVal').textContent = h.timeLeft; }
  }

  function onEat(info) {
    AudioEngine.play(info && info.bonus ? 'bonus' : 'food');
  }

  function onLevelUp(level) {
    AudioEngine.play('level');
    UI.toast('⬆️ Level <strong>' + level + '</strong> — speed up!');
  }

  function overStat(label, value) {
    return '<div><small>' + label + '</small><strong>' + UI.escapeHtml(String(value)) + '</strong></div>';
  }

  function onGameOver(result) {
    AudioEngine.play('hit');
    window.setTimeout(function () { AudioEngine.play('over'); }, 450);

    var rec = Store.recordGame(result);
    handleDailyResult(result);

    var newly = Achievements.checkAll();
    newly.forEach(function (a) {
      AudioEngine.play('unlock');
      UI.toast('🏆 Achievement unlocked: <strong>' + UI.escapeHtml(a.name) + '</strong>', 4500);
    });

    UI.renderAll();

    qs('#overTitle').textContent = result.reason === 'time' ? "Time's Up!" : 'Game Over';
    qs('#newBestBadge').hidden = !rec.newBest;
    qs('#overStats').innerHTML =
      overStat('Score', result.score) +
      overStat('Best', Store.getStats().best) +
      overStat('Food', result.food) +
      overStat('Length', result.length) +
      overStat('Level', result.level) +
      overStat('Time', UI.formatTime(result.timeSec));
    qs('#overlayOver').hidden = false;
    qs('#pauseBtn').textContent = '⏸ Pause';
  }

  /* ---------- Daily challenge ---------- */
  function ensureDailyRecord() {
    var data = Store.get();
    var today = dailyForToday();
    if (!data.daily || data.daily.date !== today.date) {
      data.daily = { date: today.date, id: today.id, target: today.target, mode: today.mode, completed: false, attempts: 0 };
      Store.save();
    }
    return data.daily;
  }

  function renderDaily() {
    var today = dailyForToday();
    var rec = ensureDailyRecord();
    var txt = today.desc + ' — target: <strong>' + today.target + ' pts</strong>.';
    if (rec.completed) txt += ' ✅ <strong>Completed today!</strong>';
    qs('#dailyText').innerHTML = txt;
    qs('#dailyPlayBtn').textContent = rec.completed ? '▶ Play Again' : '▶ Play Challenge';
    qs('#dailyBanner').hidden = !dailyActive;
  }

  function playDaily() {
    var today = dailyForToday();
    dailyActive = true;
    selectMode(today.mode, true);
    qs('#dailyBanner').hidden = false;
    UI.showView('play');
    startGame();
  }

  function handleDailyResult(result) {
    if (!dailyActive) return;
    var data = Store.get();
    var rec = ensureDailyRecord();
    var today = dailyForToday();
    rec.attempts = (rec.attempts || 0) + 1;
    var won = result.score >= today.target;
    if (won && !rec.completed) {
      data.daily.completed = true;
      Store.recordDailyWin();
      UI.toast('📅 <strong>Daily Challenge complete!</strong> Great run!', 4500);
      AudioEngine.play('gameWin');
    } else {
      Store.save();
      if (!won) UI.toast('📅 Daily target was ' + today.target + ' pts — so close!', 4000);
    }
    dailyActive = false;
    qs('#dailyBanner').hidden = true;
    renderDaily();
  }

  /* ---------- Share ---------- */
  async function shareScore() {
    var s = Store.getStats();
    var name = (Store.getSettings().nickname || 'Player');
    var text = '🐍 ' + name + ' scored ' + s.best + ' on SNAKE ARCADE – Retro Edition! Can you beat me?';
    var url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: 'SNAKE ARCADE – Retro Edition', text: text, url: url }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    var payload = text + ' ' + url;
    try {
      await navigator.clipboard.writeText(payload);
      UI.toast('📋 Score copied to clipboard!');
    } catch (e) {
      var ta = document.createElement('textarea');
      ta.value = payload;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); UI.toast('📋 Score copied to clipboard!'); }
      catch (err) { UI.toast('Could not copy automatically. Your score: <strong>' + s.best + '</strong>', 5000); }
      ta.remove();
    }
  }

  /* ---------- Fullscreen ---------- */
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (e) {
      UI.toast('Fullscreen is not available in this browser.');
    }
  }

  /* ---------- Settings ---------- */
  function readAudioSettings() {
    return {
      sound: qs('#setSound').checked,
      music: qs('#setMusic').checked,
      sfxVol: (+qs('#setSfxVol').value) / 100,
      musicVol: (+qs('#setMusicVol').value) / 100,
      muted: Store.getSettings().muted
    };
  }

  function applySettingsFromUI() {
    var s = Store.getSettings();
    s.speed = +qs('#setSpeed').value;
    s.boardSize = +qs('#setBoard').value;
    s.skin = qs('#setSkin').value;
    s.food = qs('#setFood').value;
    s.grid = qs('#setGrid').checked;
    var audio = readAudioSettings();
    s.sound = audio.sound; s.music = audio.music;
    s.sfxVol = Math.round(audio.sfxVol * 100);
    s.musicVol = Math.round(audio.musicVol * 100);
    s.theme = qs('#setTheme').value;
    Store.save();
    AudioEngine.configure(audio);
    applyTheme(s.theme);
    updateSoundIcon();
    syncGameOptions();
  }

  function syncSettingsForm() {
    var s = Store.getSettings();
    qs('#setSpeed').value = s.speed;
    qs('#setSpeedVal').textContent = s.speed;
    qs('#setBoard').value = String(s.boardSize);
    qs('#setSkin').value = s.skin;
    qs('#setFood').value = s.food;
    qs('#setGrid').checked = !!s.grid;
    qs('#setSound').checked = !!s.sound;
    qs('#setMusic').checked = !!s.music;
    qs('#setMusicVol').value = s.musicVol;
    qs('#setSfxVol').value = s.sfxVol;
    qs('#setTheme').value = s.theme;
    qs('#setNickname').value = s.nickname;
    qs('#chipName').textContent = s.nickname;
  }

  function exportStats() {
    var blob = new Blob([Store.exportJSON()], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'snake-arcade-stats.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    UI.toast('⬇️ Statistics exported as JSON.');
  }

  /* ---------- Mute ---------- */
  function toggleMute() {
    var s = Store.getSettings();
    s.muted = !s.muted;
    Store.save();
    AudioEngine.configure({ muted: s.muted });
    updateSoundIcon();
    UI.toast(s.muted ? '🔇 Sound muted' : '🔊 Sound unmuted');
  }

  /* ---------- Init ---------- */
  function init() {
    Store.init();
    var s = Store.getSettings();

    applyTheme(s.theme);
    AudioEngine.configure({
      sfxVol: s.sfxVol / 100, musicVol: s.musicVol / 100,
      sound: s.sound, music: s.music, muted: s.muted
    });
    updateSoundIcon();

    // Create game engine
    game = createGame(qs('#gameCanvas'), {
      onHud: onHud,
      onEat: onEat,
      onLevelUp: onLevelUp,
      onGameOver: onGameOver,
      getBest: function () { return Store.getStats().best; }
    });

    // Navigation (all [data-nav] triggers + mobile toggle)
    qsa('[data-nav]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        AudioEngine.ensureCtx();
        AudioEngine.play('click');
        UI.showView(el.getAttribute('data-nav'));
      });
    });
    qsa('[data-goto]').forEach(function (el) {
      el.addEventListener('click', function () {
        AudioEngine.ensureCtx();
        AudioEngine.play('click');
        UI.showView(el.getAttribute('data-goto'));
      });
    });
    qs('#navToggle').addEventListener('click', function () {
      var open = qs('#navLinks').classList.toggle('open');
      qs('#navToggle').setAttribute('aria-expanded', String(open));
    });

    // Mode cards + select
    UI.buildModeCards(qs('#homeModes'), playMode);
    UI.buildModeCards(qs('#allModes'), playMode);
    UI.fillModeSelect(qs('#modeSelect'));
    selectMode('classic', true);

    // Arena buttons
    qs('#startBtn').addEventListener('click', startGame);
    qs('#restartBtn').addEventListener('click', startGame);
    qs('#pauseRestartBtn').addEventListener('click', startGame);
    qs('#overRestartBtn').addEventListener('click', startGame);
    qs('#resumeBtn').addEventListener('click', togglePause);
    qs('#pauseBtn').addEventListener('click', togglePause);
    qs('#fullscreenBtn').addEventListener('click', toggleFullscreen);
    qs('#menuBtn').addEventListener('click', function () { UI.showView('modes'); });
    qs('#overMenuBtn').addEventListener('click', function () { UI.showView('modes'); });
    qs('#shareBtn').addEventListener('click', shareScore);
    qs('#overShareBtn').addEventListener('click', shareScore);
    qs('#themeBtn').addEventListener('click', function () {
      var st = Store.getSettings();
      st.theme = st.theme === 'dark' ? 'light' : 'dark';
      Store.save();
      applyTheme(st.theme);
      AudioEngine.play('click');
    });
    qs('#soundBtn').addEventListener('click', toggleMute);
    qs('#profileChip').addEventListener('click', function () {
      UI.showView('settings');
      var input = qs('#setNickname');
      if (input) input.focus({ preventScroll: false });
    });

    // Game options panel
    qs('#modeSelect').addEventListener('change', function (e) { selectMode(e.target.value); });
    qs('#speedRange').addEventListener('input', function (e) {
      var v = +e.target.value;
      var st = Store.getSettings();
      st.speed = v; Store.save();
      qs('#speedVal').textContent = v;
      qs('#setSpeed').value = v;
      qs('#setSpeedVal').textContent = v;
    });

    // Daily challenge
    qs('#dailyPlayBtn').addEventListener('click', playDaily);
    qs('#dailyExitBtn').addEventListener('click', function () {
      dailyActive = false;
      qs('#dailyBanner').hidden = true;
      UI.toast('Daily challenge exited — classic run continues next game.');
    });

    // Keyboard + swipe + d-pad
    Controls.init({
      onDirection: function (x, y) { game.queueDirection(x, y); },
      onPause: togglePause,
      onStart: handleEnter,
      onMute: toggleMute,
      onFullscreen: toggleFullscreen,
      onEscape: function () {
        qs('#navLinks').classList.remove('open');
        qs('#modalOverlay').hidden = true;
      }
    });

    // Auto-pause when the tab is hidden
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && game && game.isActive() && !game.isPaused()) {
        togglePause();
        UI.toast('⏸ Auto-paused while you were away.');
      }
    });

    // Settings: gameplay + audio forms (live apply)
    ['#setSpeed', '#setBoard', '#setSkin', '#setFood', '#setGrid',
     '#setSound', '#setMusic', '#setMusicVol', '#setSfxVol', '#setTheme'].forEach(function (sel) {
      var el = qs(sel);
      el.addEventListener('input', applySettingsFromUI);
      el.addEventListener('change', applySettingsFromUI);
    });
    qs('#testSoundBtn').addEventListener('click', function () {
      AudioEngine.ensureCtx();
      AudioEngine.play('bonus');
      UI.toast('🔔 Test sound played.');
    });

    // Profile form
    qs('#profileForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var st = Store.getSettings();
      var name = qs('#setNickname').value.trim().slice(0, 16) || 'Player';
      st.nickname = name;
      Store.save();
      qs('#chipName').textContent = name;
      AudioEngine.play('click');
      UI.toast('👤 Profile saved as <strong>' + UI.escapeHtml(name) + '</strong>.');
    });

    // Danger zone
    qs('#resetStatsBtn').addEventListener('click', function () {
      UI.confirmModal('Reset all statistics?',
        'This erases your scores, achievements, leaderboard and game history. Your settings and nickname are kept. This cannot be undone.'
      ).then(function (ok) {
        if (!ok) return;
        Store.resetProgress();
        UI.renderAll();
        renderDaily();
        UI.toast('Statistics reset. Fresh start!');
      });
    });
    qs('#resetSettingsBtn').addEventListener('click', function () {
      UI.confirmModal('Reset settings?',
        'Gameplay, audio and theme settings return to defaults. Your progress is kept.'
      ).then(function (ok) {
        if (!ok) return;
        Store.resetSettings();
        syncSettingsForm();
        applySettingsFromUI();
        UI.toast('Settings restored to defaults.');
      });
    });
    qs('#exportBtn').addEventListener('click', exportStats);

    // Initial paint
    syncSettingsForm();
    syncGameOptions();
    showStartOverlay();
    UI.renderAll();
    renderDaily();
    UI.showView('home');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
