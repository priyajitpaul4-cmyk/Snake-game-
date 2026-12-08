/* ============================================================
   SNAKE ARCADE – Retro Edition · app.js
   Phase 2 bootstrap: loader, nav, game flow, countdown, daily
   challenge, share, theme, achievements, fullscreen, and the
   full customization system (skins / boards / food / controls /
   sound / gameplay) with live preview.
   ============================================================ */
'use strict';

(function () {
  var game = null;
  var selectedMode = 'classic';
  var dailyActive = false;
  var countdownToken = 0;
  var countdownTimer = null;
  var lastScore = -1;

  var AVATARS = ['🐍', '😎', '🤠', '🤖', '👽', '🐯', '🦊', '💀'];
  var FOOD_CHOICES = ['apple', 'golden', 'strawberry', 'cherry', 'diamond', 'star', 'orb', 'rainbow', 'mystery', 'coin'];
  var FOOD_GLYPH = { apple: '🍎', golden: '🍏', strawberry: '🍓', cherry: '🍒', diamond: '💎', star: '⭐', orb: '🔮', rainbow: '🌈', mystery: '🎁', coin: '🪙' };
  var FOOD_FX = {
    apple: 'Balanced 10 pts', golden: '30 pts + golden burst', strawberry: '15 pts',
    cherry: '15 pts', diamond: 'Rare · 50 pts', star: '20 pts',
    orb: '25 pts · refreshes combo', rainbow: '40 pts', mystery: '10–80 pts · jackpot ×2 chance', coin: '25 pts · coin shower'
  };

  var DAILY_POOL = [
    { target: 80,  mode: 'classic',    desc: 'Score 80+ in Classic mode' },
    { target: 100, mode: 'wallless',   desc: 'Score 100+ in Wall-less mode' },
    { target: 60,  mode: 'speed',      desc: 'Score 60+ in Speed Challenge' },
    { target: 150, mode: 'timeattack', desc: 'Score 150+ in Time Attack (60 seconds)' },
    { target: 120, mode: 'survival',   desc: 'Score 120+ in Survival mode' },
    { target: 100, mode: 'obstacle',   desc: 'Score 100+ in Obstacle mode' },
    { target: 140, mode: 'endless',    desc: 'Score 140+ in Endless mode' },
    { target: 60,  mode: 'nokia',      desc: 'Score 60+ in Classic Nokia (retro LCD!)' },
    { target: 90,  mode: 'colorrush',  desc: 'Score 90+ in Color Rush' },
    { target: 150, mode: 'speedrun',   desc: 'Win a Speed Run (reach 150 pts)' },
    { target: 140, mode: 'treasure',   desc: 'Score 140+ in Treasure Hunt' }
  ];

  var pendingLook = null; // { skin, theme, custom:{bg1,bg2} } — previewed but not yet applied

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function dailyForToday() {
    var now = new Date();
    // Use calendar days in UTC for the index so DST changes cannot shift
    // or repeat a challenge; the displayed date still uses local time.
    var dayN = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / 86400000);
    var pick = DAILY_POOL[dayN % DAILY_POOL.length];
    return { id: 'd' + now.getFullYear() + '-' + dayN, date: todayKey(), target: pick.target, mode: pick.mode, desc: pick.desc };
  }

  function qs(s) { return UI.qs(s); }
  function qsa(s) { return UI.qsa(s); }

  function buzz(pattern) {
    var s = Store.getSettings();
    if (s.vibration && navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) { /* unsupported */ } }
  }

  /* ---------- Theme ---------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0B1220' : '#E9EFF7');
    var btn = qs('#themeBtn');
    if (btn) {
      btn.textContent = theme === 'dark' ? '☀️' : '🌙';
      btn.setAttribute('aria-pressed', String(theme === 'light'));
      btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    }
    var select = qs('#setTheme');
    if (select) select.value = theme;
  }

  function updateSoundIcon() {
    var s = Store.getSettings();
    var btn = qs('#soundBtn');
    if (btn) {
      var silent = s.muted || !s.sound;
      btn.textContent = silent ? '🔇' : '🔊';
      btn.setAttribute('aria-pressed', String(!!s.muted));
      btn.setAttribute('aria-label', s.muted ? 'Unmute sound' : 'Mute sound');
    }
  }

  /* ---------- Board frame styling ---------- */
  function applyBoardFrame() {
    var s = Store.getSettings();
    var wrap = qs('#boardWrap');
    if (!wrap) return;
    ['border-neon', 'border-bold', 'border-minimal', 'border-none'].forEach(function (c) { wrap.classList.remove(c); });
    wrap.classList.add('border-' + (s.boardBorder || 'neon'));
    wrap.setAttribute('data-board-theme', s.boardTheme || 'dark-arcade');
    if ((s.boardTheme || 'dark-arcade') === 'custom') {
      wrap.style.setProperty('--custom-bf', s.customBg1 || '#0D1526');
    } else {
      wrap.style.removeProperty('--custom-bf');
    }
  }

  /* ---------- Game config ---------- */
  function applyGameConfig() {
    var s = Store.getSettings();
    game.configure({
      mode: selectedMode,
      boardSize: s.boardSize,
      speed: s.speed,
      skin: s.skin,
      food: s.food,
      grid: s.grid,
      fx: s.fx || 'full',
      smooth: s.smooth !== false,
      boardTheme: s.boardTheme || 'dark-arcade',
      customColors: { bg1: s.customBg1, bg2: s.customBg2, grid: 'auto' }
    });
    applyBoardFrame();
  }

  /* Options that can change without restarting the current run. */
  function applyLiveGameOptions() {
    var s = Store.getSettings();
    // Visual and speed settings are safe mid-run. Mode, board size and
    // food selection are applied by applyGameConfig() at the next start.
    game.configure({
      speed: s.speed, skin: s.skin, grid: s.grid, fx: s.fx || 'full',
      smooth: s.smooth !== false, boardTheme: s.boardTheme || 'dark-arcade',
      customColors: { bg1: s.customBg1, bg2: s.customBg2, grid: 'auto' }
    });
  }

  function applyDpadVisibility() {
    var dpad = qs('#dpad');
    if (dpad) dpad.setAttribute('data-show', Store.getSettings().dpadShow || 'auto');
  }

  function themeName(id) {
    var t = window.BOARD_THEMES && window.BOARD_THEMES[id];
    return t ? t.name : 'Dark Arcade';
  }
  function skinName(id) {
    var k = window.SKINS && window.SKINS[id];
    return k ? k.name : 'Neon Green';
  }

  function syncGameOptions() {
    var s = Store.getSettings();
    var speedRange = qs('#speedRange');
    if (speedRange) { speedRange.value = s.speed; }
    qs('#speedVal').textContent = s.speed;
    qs('#speedHudVal').textContent = s.speed;
    qs('#setSpeed').value = s.speed;
    qs('#setSpeedVal').textContent = s.speed;
    qs('#boardVal').textContent = s.boardSize + ' × ' + s.boardSize;
    qs('#skinVal').textContent = skinName(s.skin);
    qs('#boardThemeVal').textContent = themeName(s.boardTheme);
    qs('#hudSkinChip').textContent = '🎨 ' + skinName(s.skin);
    qs('#hudThemeChip').textContent = '🧱 ' + themeName(s.boardTheme);
    qs('#modeSelect').value = selectedMode;
    var m = MODES.find(function (mo) { return mo.id === selectedMode; });
    qs('#modeName').textContent = m.name;
    qs('#modeDesc').textContent = m.desc;
    qs('#startModeName').textContent = m.emoji + ' ' + m.name;
    qs('#startModeDesc').textContent = m.desc;
  }

  function selectMode(id, quiet) {
    if (!MODES.some(function (m) { return m.id === id; })) id = 'classic';
    if (dailyActive && id !== dailyForToday().mode) {
      dailyActive = false;
      qs('#dailyBanner').hidden = true;
      if (!quiet) UI.toast('Daily challenge exited — this run will not count toward it.');
    }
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
    qs('#pauseBtn').disabled = true;
    var center = qs('#dpadCenter');
    if (center) { center.textContent = '⏸'; center.setAttribute('aria-label', 'Start game'); }
  }

  /* ---------- Countdown + start (with restart confirmation) ---------- */
  function startGame() {
    if (!game) return;
    var active = game.isActive();
    var curScore = active ? game.getState().score : 0;
    if (active && curScore >= 30) {
      // Hold the run while the question is on screen
      var wasPaused = game.isPaused();
      if (!wasPaused) game.setPaused(true);
      UI.confirmModal('Restart run?', 'Your current score of ' + curScore + ' will be lost. Restart anyway?').then(function (ok) {
        if (ok) doStart();
        else if (!wasPaused && game.isActive()) {
          game.setPaused(false);
          qs('#pauseBtn').textContent = '⏸ Pause';
        }
      });
      return;
    }
    doStart();
  }

  function doStart() {
    AudioEngine.ensureCtx();
    if (countdownTimer !== null) { window.clearInterval(countdownTimer); countdownTimer = null; }
    applyGameConfig();
    hideOverlays();
    qs('#pauseBtn').disabled = true;
    var el = qs('#countdownEl');
    el.hidden = false;
    var myToken = ++countdownToken;
    var n = 3;
    el.textContent = String(n);
    AudioEngine.play('count');
    countdownTimer = window.setInterval(function () {
      if (myToken !== countdownToken) { window.clearInterval(countdownTimer); countdownTimer = null; return; }
      n -= 1;
      if (n > 0) { el.textContent = String(n); AudioEngine.play('count'); }
      else if (n === 0) { el.textContent = 'GO!'; AudioEngine.play('go'); }
      else {
        window.clearInterval(countdownTimer);
        countdownTimer = null;
        el.hidden = true;
        var s = Store.getSettings();
        Store.recordSkinUse(s.skin); // only a run that actually started counts
        game.start();
        AudioEngine.play('start');
        qs('#pauseBtn').textContent = '⏸ Pause';
        qs('#pauseBtn').disabled = false;
        var center = qs('#dpadCenter');
        if (center) center.setAttribute('aria-label', 'Pause game');
        buzz(20);
        canvasFocus();
      }
    }, 620);
  }

  function canvasFocus() {
    try { qs('#gameCanvas').focus({ preventScroll: true }); } catch (e) { /* noop */ }
  }

  function updatePauseControls(paused) {
    qs('#overlayPause').hidden = !paused;
    qs('#pauseBtn').textContent = paused ? '▶ Resume' : '⏸ Pause';
    var center = qs('#dpadCenter');
    if (center) {
      center.textContent = paused ? '▶' : '⏸';
      center.setAttribute('aria-label', paused ? 'Resume game' : 'Pause game');
    }
  }

  function togglePause() {
    if (!game || !game.isActive()) return;
    var paused = game.pauseToggle();
    updatePauseControls(paused);
    if (paused) {
      try { qs('#resumeBtn').focus({ preventScroll: true }); } catch (e) { /* noop */ }
    } else canvasFocus();
    AudioEngine.play('click');
  }

  function handleEnter() {
    if (!qs('#overlayStart').hidden || !qs('#overlayOver').hidden) startGame();
    else if (!qs('#overlayPause').hidden) togglePause();
  }

  /* D-pad centre button: pause/resume during a run, otherwise start. */
  function handleCenter() {
    if (game && game.isActive()) togglePause();
    else handleEnter();
  }

  /* Stops a pending 3-2-1 countdown. Returns true if one was running. */
  function cancelCountdown() {
    var cd = qs('#countdownEl');
    if (!cd || cd.hidden) return false;
    countdownToken++;
    if (countdownTimer !== null) { window.clearInterval(countdownTimer); countdownTimer = null; }
    cd.hidden = true;
    showStartOverlay();
    return true;
  }

  /* Leaving the arena (or hiding the tab) mid-run holds the game: a pending
     countdown is cancelled and a live run is paused, so it never plays on unseen. */
  function holdRun() {
    if (!game) return;
    if (cancelCountdown()) return;
    if (!game.isActive() || game.isPaused()) return;
    game.setPaused(true);
    updatePauseControls(true);
  }

  /* ---------- Game callbacks ---------- */
  /* Writes one value into every element that mirrors it (HUD + mobile strip). */
  function put(ids, value) {
    for (var i = 0; i < ids.length; i++) {
      var el = qs(ids[i]);
      if (el) el.textContent = value;
    }
  }

  function onHud(h) {
    var scoreIncreased = h.score > lastScore;
    put(['#scoreVal', '#miniScore'], h.score);
    if (scoreIncreased && lastScore >= 0 && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      ['#scoreVal', '#miniScore'].forEach(function (sel) {
        var el = qs(sel);
        if (el && typeof el.animate === 'function') {
          el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)', color: '#FDE047' }, { transform: 'scale(1)' }], { duration: 180, easing: 'ease-out' });
        }
      });
    }
    lastScore = h.score;
    put(['#highVal', '#miniBest'], h.best);
    put(['#foodVal'], h.food);
    put(['#levelVal', '#miniLevel'], h.level);
    put(['#lengthVal'], h.length);
    put(['#comboVal', '#miniCombo'], '×' + h.comboMult);
    put(['#speedHudVal'], h.speed);

    var bar = qs('#comboBar');
    if (bar) bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, h.comboFrac || 0)).toFixed(3) + ')';

    var timed = h.timeLeft !== null && h.timeLeft !== undefined;
    qs('#timerRow').hidden = !timed;
    qs('#miniTimerWrap').hidden = !timed;
    if (timed) put(['#timerVal', '#miniTimer'], h.timeLeft);

    var chests = h.treasureLeft !== null && h.treasureLeft !== undefined;
    qs('#chestRow').hidden = !chests;
    if (chests) put(['#chestVal'], h.treasureLeft);

    if (h.boardTheme) qs('#hudThemeChip').textContent = '🧱 ' + themeName(h.boardTheme);
    if (h.skin) qs('#hudSkinChip').textContent = '🎨 ' + skinName(h.skin);

    var rush = qs('#rushChip');
    if (h.targetColor) {
      rush.hidden = false;
      qs('#rushTarget').textContent = h.targetColor;
      rush.style.background = h.targetColor === 'GREEN' ? '#4ADE80' : h.targetColor === 'YELLOW' ? '#FDE047' : '#F87171';
    } else {
      rush.hidden = true;
    }
  }

  function onEat(info) {
    var type = info && info.type;
    var wrong = info && info.wrong;
    AudioEngine.playEat(type, wrong);
    if (wrong) buzz([40, 40, 40]);
    else buzz(25);
  }

  function onCombo(mult) {
    AudioEngine.play('combo');
    if (mult >= 4) UI.toast('🔥 Combo <strong>×' + mult + '</strong> — keep it going!');
  }

  function onBonus() {
    AudioEngine.play('bonusAppear');
  }

  function onLevelUp(level) {
    AudioEngine.play('level');
    buzz([30, 30, 30]);
    UI.toast('⬆️ Level <strong>' + level + '</strong> — speed up!');
  }

  function overStat(label, value) {
    return '<div><small>' + label + '</small><strong>' + UI.escapeHtml(String(value)) + '</strong></div>';
  }

  function onGameOver(result) {
    var won = result.reason === 'win' || result.reason === 'clear';
    if (won) {
      buzz([30, 30, 30, 30, 30]);
      window.setTimeout(function () { AudioEngine.play('gameWin'); }, 150);
    } else {
      AudioEngine.play('hit');
      buzz([90, 60, 90]);
      window.setTimeout(function () { AudioEngine.play('over'); }, 450);
    }

    var rec = Store.recordGame(result);
    handleDailyResult(result);

    var newly = Achievements.checkAll();
    newly.forEach(function (a) {
      AudioEngine.play('unlock');
      UI.toast('🏆 Achievement unlocked: <strong>' + UI.escapeHtml(a.name) + '</strong>', 4500);
    });

    UI.renderAll();
    renderProfileStrip();

    qs('#overTitle').textContent = result.reason === 'clear' ? 'Board Cleared!'
      : result.reason === 'win' ? (result.mode === 'treasure' ? 'Treasure Hunt Complete!' : 'Speed Run Complete!')
      : result.reason === 'time' ? "Time's Up!" : 'Game Over';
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
    qs('#pauseBtn').disabled = true;
    var center = qs('#dpadCenter');
    if (center) { center.textContent = '⏸'; center.setAttribute('aria-label', 'Play again'); }
    try { qs('#overRestartBtn').focus({ preventScroll: true }); } catch (e) { /* noop */ }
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
    var today = dailyForToday();
    if (result.mode !== today.mode) {
      // Defensive guard: a mode change must never award another mode's challenge.
      dailyActive = false;
      qs('#dailyBanner').hidden = true;
      return;
    }
    var data = Store.get();
    ensureDailyRecord();
    data.daily.attempts = (data.daily.attempts || 0) + 1;
    var won = result.reason === 'win' || result.score >= today.target;
    if (won && !data.daily.completed) {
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
    renderProfileStrip();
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
  function syncFullscreenButton() {
    var active = !!(document.fullscreenElement || document.webkitFullscreenElement);
    var btn = qs('#fullscreenBtn');
    if (!btn) return;
    btn.textContent = active ? '⛶ Exit Fullscreen' : '⛶ Fullscreen';
    btn.setAttribute('aria-pressed', String(active));
    btn.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Enter fullscreen');
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (!exit) throw new Error('Fullscreen exit unsupported');
        await exit.call(document);
      } else {
        const root = document.documentElement;
        const request = root.requestFullscreen || root.webkitRequestFullscreen;
        if (!request) throw new Error('Fullscreen unsupported');
        await request.call(root);
      }
      syncFullscreenButton();
    } catch (e) {
      UI.toast('Fullscreen is not available in this browser.');
    }
  }

  /* ============================================================
     CUSTOMIZATION SYSTEM — pending look + live preview
     ============================================================ */
  function currentAppliedLook() {
    var s = Store.getSettings();
    return { skin: s.skin, theme: s.boardTheme || 'dark-arcade', custom: { bg1: s.customBg1, bg2: s.customBg2 } };
  }

  function ensurePending() {
    if (!pendingLook) pendingLook = currentAppliedLook();
    return pendingLook;
  }

  function resolveTheme(id, custom) {
    var t = window.BOARD_THEMES[id] || window.BOARD_THEMES['dark-arcade'];
    if (id === 'custom' && custom) {
      t = Object.assign({}, t, { bg1: custom.bg1, bg2: custom.bg2, grid: 'auto' });
    }
    return t;
  }

  function hexLerpLocal(a, b, t) {
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
    var g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
    var bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function drawPreview() {
    var canvas = qs('#previewCanvas');
    if (!canvas) return;
    var ctx2 = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    var look = ensurePending();
    var theme = resolveTheme(look.theme, look.custom);
    var skin = window.SKINS[look.skin] || window.SKINS.neon;

    // Board background
    var g0 = ctx2.createLinearGradient(0, 0, 0, H);
    g0.addColorStop(0, theme.bg1);
    g0.addColorStop(1, theme.bg2);
    ctx2.fillStyle = g0;
    ctx2.fillRect(0, 0, W, H);

    // Faint checker + grid
    ctx2.globalAlpha = 0.35;
    ctx2.fillStyle = theme.bg1;
    var cell = 40;
    for (var y = 0; y * cell < H; y++) for (var x = 0; x * cell < W; x++) {
      if ((x + y) % 2 === 0) ctx2.fillRect(x * cell, y * cell, cell, cell);
    }
    ctx2.globalAlpha = 1;
    var gridCol = theme.grid === 'auto' ? (isLightColor(theme.bg1) ? 'rgba(15,23,42,0.35)' : 'rgba(226,232,240,0.35)') : theme.grid;
    ctx2.strokeStyle = gridCol;
    ctx2.lineWidth = 1;
    for (var gx = cell; gx < W; gx += cell) { ctx2.beginPath(); ctx2.moveTo(gx, 0); ctx2.lineTo(gx, H); ctx2.stroke(); }
    for (var gy = cell; gy < H; gy += cell) { ctx2.beginPath(); ctx2.moveTo(0, gy); ctx2.lineTo(W, gy); ctx2.stroke(); }

    // Food (the favourite food if one is chosen, gently pulsing)
    var fav = Store.getSettings().food;
    var foodGlyph = (fav && fav !== 'random' && FOOD_GLYPH[fav]) || '🍎';
    ctx2.font = '34px serif';
    ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle';
    ctx2.shadowColor = theme.foodGlow || '#F87171';
    ctx2.shadowBlur = 14;
    ctx2.fillText(foodGlyph, W * 0.78, H * 0.32);
    ctx2.shadowBlur = 0;

    // Snake — six segments along a wavy path, head facing right
    var pts = [
      { x: W * 0.24, y: H * 0.68 }, { x: W * 0.19, y: H * 0.68 }, { x: W * 0.145, y: H * 0.60 },
      { x: W * 0.12, y: H * 0.49 }, { x: W * 0.175, y: H * 0.42 }, { x: W * 0.24, y: H * 0.42 }
    ];
    for (var i = pts.length - 1; i >= 0; i--) {
      var segR = i === 0 ? 21 : 17;
      var t = i / (pts.length - 1);
      ctx2.fillStyle = i === 0 ? skin.head : (skin.rainbow ? 'hsl(' + ((i * 60) % 360) + ',90%,62%)' : hexLerpLocal(skin.from, skin.to, t));
      ctx2.shadowColor = skin.glow;
      ctx2.shadowBlur = i === 0 ? 18 : 6;
      ctx2.beginPath();
      ctx2.arc(pts[i].x, pts[i].y, segR, 0, Math.PI * 2);
      ctx2.fill();
    }
    ctx2.shadowBlur = 0;
    // Eyes on head
    var hx = pts[0].x, hy = pts[0].y;
    ctx2.fillStyle = '#F8FAFC';
    ctx2.beginPath(); ctx2.arc(hx + 7, hy - 7, 5.2, 0, Math.PI * 2); ctx2.fill();
    ctx2.beginPath(); ctx2.arc(hx + 7, hy + 7, 5.2, 0, Math.PI * 2); ctx2.fill();
    ctx2.fillStyle = skin.eye;
    ctx2.beginPath(); ctx2.arc(hx + 9, hy - 7, 2.6, 0, Math.PI * 2); ctx2.fill();
    ctx2.beginPath(); ctx2.arc(hx + 9, hy + 7, 2.6, 0, Math.PI * 2); ctx2.fill();

    // Skin + theme name caption
    ctx2.fillStyle = 'rgba(2,6,23,0.55)';
    ctx2.fillRect(0, H - 30, W, 30);
    ctx2.fillStyle = '#F8FAFC';
    ctx2.font = 'bold 13px system-ui, sans-serif';
    ctx2.textAlign = 'left'; ctx2.textBaseline = 'middle';
    ctx2.fillText('🐍 ' + skin.name + '  ·  🧱 ' + (window.BOARD_THEMES[look.theme] || {}).name, 12, H - 14);
  }

  function isLightColor(hex) {
    try {
      var c = hex.replace('#', '');
      if (c.length === 3) c = c.split('').map(function (ch) { return ch + ch; }).join('');
      var r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
      return (0.299 * r + 0.587 * g + 0.114 * b) > 150;
    } catch (e) { return false; }
  }

  function renderSkinGallery() {
    var container = qs('#skinGallery');
    var applied = Store.getSettings().skin;
    var look = ensurePending();
    container.innerHTML = '';
    put(['#skinCount'], Object.keys(window.SKINS).length + ' designs');
    Object.keys(window.SKINS).forEach(function (id) {
      var skin = window.SKINS[id];
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'skin-card' + (look.skin === id ? ' is-previewing' : '') + (applied === id ? ' is-selected' : '');
      card.setAttribute('aria-pressed', String(look.skin === id));
      card.innerHTML =
        '<span class="skin-check" aria-hidden="true">✓</span>' +
        '<div class="skin-art fx-' + skin.fx + '" style="--from:' + skin.from + ';--to:' + skin.to + ';--head:' + skin.head + ';--glow:' + skin.glow + '"></div>' +
        '<h4>' + UI.escapeHtml(skin.name) + '</h4>' +
        '<p>' + UI.escapeHtml(skin.desc || '') + '</p>';
      card.addEventListener('click', function () {
        var lk = ensurePending();
        lk.skin = id;
        AudioEngine.play('skinSelect');
        renderSkinGallery();
        drawPreview();
      });
      container.appendChild(card);
    });
  }

  function renderThemeGallery() {
    var container = qs('#themeGallery');
    var applied = Store.getSettings().boardTheme || 'dark-arcade';
    var look = ensurePending();
    container.innerHTML = '';
    put(['#themeCount'], (Object.keys(window.BOARD_THEMES).length - 1) + ' themes + custom');
    Object.keys(window.BOARD_THEMES).forEach(function (id) {
      if (id === 'custom') return; // custom is activated via colour pickers
      var theme = window.BOARD_THEMES[id];
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'theme-card' + (look.theme === id ? ' is-previewing' : '') + (applied === id ? ' is-selected' : '');
      card.setAttribute('aria-pressed', String(look.theme === id));
      card.innerHTML =
        '<span class="theme-check" aria-hidden="true">✓</span>' +
        '<div class="theme-art" style="background:linear-gradient(160deg,' + theme.bg1 + ',' + theme.bg2 + ');--fg:' + (theme.foodGlow || '#F87171') + ';--gl:' + theme.grid + '"></div>' +
        '<h4>' + UI.escapeHtml(theme.name) + '</h4>' +
        '<p>' + UI.escapeHtml(theme.desc || '') + '</p>';
      card.addEventListener('click', function () {
        var lk = ensurePending();
        lk.theme = id;
        AudioEngine.play('themeSelect');
        renderThemeGallery();
        drawPreview();
      });
      container.appendChild(card);
    });
    // custom preview marker
    qs('#customBg1').value = ensurePending().custom.bg1;
    qs('#customBg2').value = ensurePending().custom.bg2;
  }

  function applyLook() {
    var lk = ensurePending();
    var s = Store.getSettings();
    s.skin = lk.skin;
    s.boardTheme = lk.theme;
    s.customBg1 = lk.custom.bg1;
    s.customBg2 = lk.custom.bg2;
    Store.save();
    applyLiveGameOptions();
    applyBoardFrame();
    syncGameOptions();
    renderSkinGallery();
    renderThemeGallery();
    drawPreview();
    AudioEngine.play('apply');
    UI.toast('✅ Look applied: <strong>' + UI.escapeHtml(skinName(s.skin)) + '</strong> on <strong>' + UI.escapeHtml(themeName(s.boardTheme)) + '</strong>');
  }

  function resetLook() {
    pendingLook = currentAppliedLook();
    renderSkinGallery();
    renderThemeGallery();
    drawPreview();
    AudioEngine.play('click');
  }

  /* Random skin + board in the preview; nothing is saved until Apply Look. */
  function surpriseMe() {
    var lk = ensurePending();
    var skins = Object.keys(window.SKINS);
    var themes = Object.keys(window.BOARD_THEMES).filter(function (id) { return id !== 'custom'; });
    lk.skin = skins[Math.floor(Math.random() * skins.length)];
    lk.theme = themes[Math.floor(Math.random() * themes.length)];
    AudioEngine.play('themeSelect');
    renderSkinGallery();
    renderThemeGallery();
    drawPreview();
    UI.toast('🎲 <strong>' + UI.escapeHtml(skinName(lk.skin)) + '</strong> on <strong>' + UI.escapeHtml(themeName(lk.theme)) + '</strong> — press Apply Look to keep it.');
  }

  function renderFoodGallery() {
    var container = qs('#foodGallery');
    if (!container) return;
    container.innerHTML = '';
    FOOD_CHOICES.forEach(function (id) {
      var def = window.FOODS[id];
      var div = document.createElement('div');
      div.className = 'food-item';
      var pts = id === 'mystery' ? '10–80' : String(def.pts);
      div.innerHTML =
        '<span class="food-emoji" aria-hidden="true">' + (FOOD_GLYPH[id] || '🍎') + '</span>' +
        '<div><h4>' + UI.escapeHtml(def.name) + ' <span class="food-pts">' + pts + ' PTS</span></h4>' +
        '<p>' + UI.escapeHtml(FOOD_FX[id] || '') + '</p></div>';
      container.appendChild(div);
    });
    var sel = qs('#setFood');
    if (sel) {
      var cur = Store.getSettings().food || 'random';
      sel.innerHTML = '<option value="random">🎲 Random — full menu every run</option>';
      FOOD_CHOICES.forEach(function (id) {
        var opt = document.createElement('option');
        opt.value = id;
        opt.textContent = (FOOD_GLYPH[id] || '🍎') + ' ' + window.FOODS[id].name + ' only';
        sel.appendChild(opt);
      });
      sel.value = (cur === 'random' || window.FOODS[cur]) ? cur : 'random';
    }
  }

  function syncProfileChip() {
    var st = Store.getSettings();
    var chip = qs('#profileChip');
    if (chip) {
      chip.childNodes[0].textContent = (st.avatar || '🐍') + ' ';
      qs('#chipName').textContent = st.nickname || 'Player';
    }
    qs('#profileAvatar').textContent = st.avatar || '🐍';
  }

  function renderAvatarRow() {
    var row = qs('#avatarRow');
    var cur = Store.getSettings().avatar || '🐍';
    row.innerHTML = '';
    AVATARS.forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'avatar-btn' + (a === cur ? ' selected' : '');
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(a === cur));
      b.setAttribute('aria-label', 'Avatar ' + a);
      b.textContent = a;
      b.addEventListener('click', function () {
        var s = Store.getSettings();
        s.avatar = a;
        Store.save();
        syncProfileChip();
        AudioEngine.play('skinSelect');
        renderAvatarRow();
      });
      row.appendChild(b);
    });
  }

  function renderProfileStrip() {
    var s = Store.getStats();
    qs('#profWins').textContent = s.wins || 0;
    qs('#profGames').textContent = s.games;
    qs('#profBest').textContent = s.best;
    qs('#profFood').textContent = s.food;
    qs('#profTime').textContent = UI.formatTime(s.totalTime);
    qs('#profAch').textContent = Achievements.unlockedCount();
    qs('#profileAvatar').textContent = Store.getSettings().avatar || '🐍';
  }

  /* ---------- Tabs ---------- */
  function initTabs() {
    var tabs = qsa('.tab-btn');
    function activate(btn, focus) {
      var target = btn.getAttribute('data-tab');
      tabs.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
        b.setAttribute('tabindex', active ? '0' : '-1');
      });
      qsa('.tab-panel').forEach(function (p) {
        p.hidden = p.id !== 'tab-' + target;
      });
      if (focus) btn.focus();
      AudioEngine.play('click');
    }
    tabs.forEach(function (btn, index) {
      btn.setAttribute('tabindex', btn.getAttribute('aria-selected') === 'true' ? '0' : '-1');
      btn.addEventListener('click', function () { activate(btn, false); });
      btn.addEventListener('keydown', function (event) {
        var next = null;
        if (event.code === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
        else if (event.code === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
        else if (event.code === 'Home') next = tabs[0];
        else if (event.code === 'End') next = tabs[tabs.length - 1];
        if (!next) return;
        event.preventDefault();
        activate(next, true);
      });
    });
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

  /* ---------- Settings apply/sync ---------- */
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
    s.grid = qs('#setGrid').checked;
    s.smooth = qs('#setSmooth').checked;
    s.boardBorder = qs('#setBorder').value;
    s.fx = qs('#setFx').value;
    s.food = qs('#setFood').value;
    var audio = readAudioSettings();
    s.sound = audio.sound; s.music = audio.music;
    s.sfxVol = Math.round(audio.sfxVol * 100);
    s.musicVol = Math.round(audio.musicVol * 100);
    s.theme = qs('#setTheme').value;
    s.dpadSize = qs('#setDpadSize').value;
    s.dpadShow = qs('#setDpadShow').value;
    s.vibration = qs('#setVibration').checked;
    Store.save();
    AudioEngine.configure(audio);
    applyTheme(s.theme);
    updateSoundIcon();
    var dpad = qs('#dpad');
    if (dpad) dpad.setAttribute('data-size', s.dpadSize);
    applyDpadVisibility();
    applyBoardFrame();
    applyLiveGameOptions();
    syncGameOptions();
  }

  function syncSettingsForm() {
    var s = Store.getSettings();
    qs('#setSpeed').value = s.speed;
    qs('#setSpeedVal').textContent = s.speed;
    qs('#setBoard').value = String(s.boardSize);
    qs('#setGrid').checked = !!s.grid;
    qs('#setSmooth').checked = s.smooth !== false;
    qs('#setBorder').value = s.boardBorder || 'neon';
    qs('#setFx').value = s.fx || 'full';
    qs('#setSound').checked = !!s.sound;
    qs('#setMusic').checked = !!s.music;
    qs('#setMusicVol').value = s.musicVol;
    qs('#setSfxVol').value = s.sfxVol;
    qs('#setTheme').value = s.theme;
    qs('#setDpadSize').value = s.dpadSize || 'normal';
    qs('#setDpadShow').value = s.dpadShow || 'auto';
    qs('#setVibration').checked = s.vibration !== false;
    qs('#setNickname').value = s.nickname;
    qs('#chipName').textContent = s.nickname;
    qs('#customBg1').value = s.customBg1 || '#0D1526';
    qs('#customBg2').value = s.customBg2 || '#101B30';
    var dpad = qs('#dpad');
    if (dpad) dpad.setAttribute('data-size', s.dpadSize || 'normal');
    applyDpadVisibility();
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

  /* ---------- Init ---------- */
  var initialized = false;
  function init() {
    if (initialized) return;
    initialized = true;
    try {
      Store.init();
      var s = Store.getSettings();

      // Honor the OS preference for new and returning players. A later
      // change to "reduce" also tones down effects without resetting progress.
      var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
      function honorReducedMotion() {
        if (!motionQuery || !motionQuery.matches) return;
        s.fx = 'low';
        s.smooth = false;
        Store.save();
      }
      honorReducedMotion();
      if (motionQuery && motionQuery.addEventListener) {
        motionQuery.addEventListener('change', function (event) {
          if (!event.matches) return;
          honorReducedMotion();
          if (game) applyLiveGameOptions();
          syncSettingsForm();
        });
      }

      // Reconcile badges earned before a crash, an older version, or an
      // interrupted save. This is silent on boot; gameplay unlocks still toast.
      Achievements.checkAll();

      applyTheme(s.theme);
      AudioEngine.configure({
        sfxVol: s.sfxVol / 100, musicVol: s.musicVol / 100,
        sound: s.sound, music: s.music, muted: s.muted
      });
      updateSoundIcon();

      game = createGame(qs('#gameCanvas'), {
        onHud: onHud,
        onEat: onEat,
        onCombo: onCombo,
        onBonus: onBonus,
        onLevelUp: onLevelUp,
        onGameOver: onGameOver,
        getBest: function () { return Store.getStats().best; }
      });
      // Test seam: lets the headless UI tests drive and inspect a run.
      if (window.__SNAKE_DEBUG__) window.__snakeGame = game;

      // Navigation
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
      document.addEventListener('fullscreenchange', syncFullscreenButton);
      document.addEventListener('webkitfullscreenchange', syncFullscreenButton);
      qs('#menuBtn').addEventListener('click', function () { UI.showView('modes'); });
      qs('#overMenuBtn').addEventListener('click', function () { UI.showView('modes'); });
      qs('#customizeBtn').addEventListener('click', function () {
        AudioEngine.ensureCtx();
        AudioEngine.play('click');
        pendingLook = currentAppliedLook();
        renderSkinGallery();
        renderThemeGallery();
        drawPreview();
        UI.showView('settings');
      });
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
        qs('#speedHudVal').textContent = v;
        qs('#setSpeed').value = v;
        qs('#setSpeedVal').textContent = v;
        game.configure({ speed: v }); // takes effect immediately, even mid-run
      });

      // Daily challenge
      qs('#dailyPlayBtn').addEventListener('click', playDaily);
      qs('#dailyExitBtn').addEventListener('click', function () {
        dailyActive = false;
        qs('#dailyBanner').hidden = true;
        UI.toast('Daily challenge exited — classic run continues next game.');
      });

      // Controls: keyboard + swipe + hold-to-repeat d-pad
      Controls.init({
        onDirection: function (x, y) { game.queueDirection(x, y); },
        onPause: togglePause,
        onStart: handleEnter,
        onCenter: handleCenter,
        onMute: toggleMute,
        onFullscreen: toggleFullscreen,
        vibration: function () { return Store.getSettings().vibration !== false; },
        onEscape: function () {
          // (dialogs handle their own Escape key)
          qs('#navLinks').classList.remove('open');
        }
      });

      // Auto-pause on tab switch
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) return;
        if (cancelCountdown()) return;
        if (game && game.isActive() && !game.isPaused()) {
          togglePause();
          UI.toast('⏸ Auto-paused while you were away.');
        }
      });

      // Leaving the arena through any link or button holds the run
      UI.onLeavePlay(holdRun);

      // Live settings wiring
      ['#setSpeed', '#setBoard', '#setGrid', '#setSmooth', '#setBorder', '#setFx', '#setFood',
       '#setSound', '#setMusic', '#setMusicVol', '#setSfxVol', '#setTheme',
       '#setDpadSize', '#setDpadShow', '#setVibration'].forEach(function (sel) {
        var el = qs(sel);
        if (!el) return;
        el.addEventListener('input', applySettingsFromUI);
        el.addEventListener('change', applySettingsFromUI);
      });

      // After a mouse/touch change, hand the keyboard back to the game:
      // arrow keys on a focused slider or select would otherwise not steer.
      qsa('#view-settings select, #view-settings input, #view-play select, #view-play input').forEach(function (el) {
        if (el.type === 'text') return;
        var usedPointer = false;
        el.addEventListener('pointerdown', function () { usedPointer = true; });
        el.addEventListener('keydown', function () { usedPointer = false; });
        el.addEventListener('change', function () {
          if (!usedPointer) return;
          usedPointer = false;
          el.blur();
        });
      });
      qs('#testSoundBtn').addEventListener('click', function () {
        AudioEngine.ensureCtx();
        AudioEngine.play('bonus');
        UI.toast('🔔 Test sound played.');
      });

      // Custom colors → custom theme
      ['#customBg1', '#customBg2'].forEach(function (sel) {
        qs(sel).addEventListener('input', function (e) {
          var lk = ensurePending();
          lk.theme = 'custom';
          lk.custom[sel === '#customBg1' ? 'bg1' : 'bg2'] = e.target.value;
          AudioEngine.play('themeSelect');
          renderThemeGallery();
          drawPreview();
        });
      });

      // Apply / reset / randomise look
      qs('#applyLookBtn').addEventListener('click', applyLook);
      qs('#resetLookBtn').addEventListener('click', resetLook);
      qs('#surpriseBtn').addEventListener('click', surpriseMe);

      // Tabs
      initTabs();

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
          renderProfileStrip();
          renderDaily();
          AudioEngine.play('whoosh');
          UI.toast('Statistics reset. Fresh start!');
        });
      });
      qs('#resetSettingsBtn').addEventListener('click', function () {
        UI.confirmModal('Reset settings?',
          'Gameplay, audio, theme, skins and board look return to defaults. Your progress is kept.'
        ).then(function (ok) {
          if (!ok) return;
          Store.resetSettings();
          syncSettingsForm();
          applySettingsFromUI();
          pendingLook = null;
          renderSkinGallery();
          renderThemeGallery();
          drawPreview();
          UI.toast('Settings restored to defaults.');
        });
      });
      qs('#exportBtn').addEventListener('click', exportStats);

      // Initial paint
      syncSettingsForm();
      renderFoodGallery();
      renderSkinGallery();
      renderThemeGallery();
      renderAvatarRow();
      syncProfileChip();
      renderProfileStrip();
      drawPreview();
      applyBoardFrame();
      syncGameOptions();
      showStartOverlay();
      UI.renderAll();
      renderDaily();
      UI.showView('home');
    } finally {
      // Loader always hides — even on error
      var loader = qs('#loader');
      if (loader) {
        loader.classList.add('done');
        window.setTimeout(function () { if (loader.parentNode) loader.parentNode.removeChild(loader); }, 650);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
