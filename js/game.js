/* ============================================================
   SNAKE ARCADE – Retro Edition · game.js
   Canvas game engine. Fixed-timestep logic + rAF rendering.
   ============================================================ */
'use strict';

const MODES = [
  { id: 'classic',    name: 'Classic',         emoji: '🎮', tag: 'CLASSIC', walls: 'deadly', accel: 1.00, speedBonus: 0, timeLimit: 0,  scoreMult: 1,   bonus: true,  obstacles: false, endless: false, desc: 'The original. Solid walls, steady speed-up. One mistake ends the run.' },
  { id: 'wallless',   name: 'Wall-less',       emoji: '🌀', tag: 'WRAP',    walls: 'wrap',   accel: 1.00, speedBonus: 0, timeLimit: 0,  scoreMult: 1,   bonus: true,  obstacles: false, endless: false, desc: 'No walls — pass through the edges and wrap around the board.' },
  { id: 'speed',      name: 'Speed Challenge', emoji: '⚡', tag: 'FAST',    walls: 'deadly', accel: 1.55, speedBonus: 3, timeLimit: 0,  scoreMult: 1,   bonus: true,  obstacles: false, endless: false, desc: 'Starts at warp speed and accelerates hard. Nerves of steel only.' },
  { id: 'timeattack', name: 'Time Attack',     emoji: '⏱️', tag: '60 SEC',  walls: 'wrap',   accel: 1.10, speedBonus: 0, timeLimit: 60, scoreMult: 1,   bonus: true,  obstacles: false, endless: false, desc: '60 seconds, wrap-around board. Stack as many points as you can.' },
  { id: 'survival',   name: 'Survival',        emoji: '🛡️', tag: 'BRUTAL',  walls: 'deadly', accel: 1.80, speedBonus: 1, timeLimit: 0,  scoreMult: 1.5, bonus: false, obstacles: false, endless: false, desc: 'No bonus stars, brutal acceleration, 1.5× score. Endure.' },
  { id: 'obstacle',   name: 'Obstacle',        emoji: '🧱', tag: 'HAZARD',  walls: 'deadly', accel: 1.05, speedBonus: 0, timeLimit: 0,  scoreMult: 1,   bonus: true,  obstacles: true,  endless: false, desc: 'Deadly blocks scatter the board. Weave through the minefield.' },
  { id: 'endless',    name: 'Endless',         emoji: '♾️', tag: 'NO CAP',  walls: 'wrap',   accel: 1.15, speedBonus: 0, timeLimit: 0,  scoreMult: 1,   bonus: true,  obstacles: false, endless: true,  desc: 'Wrap-around board, no speed cap. Pure flow, forever.' }
];

const SKINS = {
  neon:    { name: 'Neon Green',  head: '#A3E635', from: '#A3E635', to: '#16A34A', eye: '#0B1220', glow: 'rgba(163,230,53,.55)' },
  cyan:    { name: 'Electric Cyan', head: '#22D3EE', from: '#22D3EE', to: '#0E7490', eye: '#0B1220', glow: 'rgba(34,211,238,.55)' },
  magenta: { name: 'Magenta Pulse', head: '#F472B6', from: '#F472B6', to: '#A21CAF', eye: '#0B1220', glow: 'rgba(244,114,182,.55)' },
  amber:   { name: 'Amber Blaze', head: '#FBBF24', from: '#FBBF24', to: '#C2410C', eye: '#0B1220', glow: 'rgba(251,191,36,.55)' },
  violet:  { name: 'Violet Storm', head: '#A78BFA', from: '#A78BFA', to: '#6D28D9', eye: '#0B1220', glow: 'rgba(167,139,250,.55)' },
  rainbow: { name: 'Rainbow',     head: '#F8FAFC', from: '#F43F5E', to: '#3B82F6', eye: '#0B1220', glow: 'rgba(255,255,255,.5)', rainbow: true }
};

const FOODS = {
  apple: { name: 'Apple',       emoji: '🍎' },
  berry: { name: 'Berry',       emoji: '🫐' },
  star:  { name: 'Star',        emoji: '⭐' },
  orb:   { name: 'Energy Orb',  emoji: '🔮' },
  pixel: { name: 'Retro Pixel', emoji: null }
};

function createGame(canvas, callbacks) {
  'use strict';
  const cb = callbacks || {};
  const LOGICAL = 600;
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  canvas.width = LOGICAL * dpr;
  canvas.height = LOGICAL * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const state = {
    mode: MODES[0],
    grid: 20,
    snake: [], dir: { x: 1, y: 0 }, dirQueue: [],
    food: null, bonus: null,
    obstacles: new Set(),
    score: 0, foodEaten: 0, level: 1,
    comboStreak: 0, comboMult: 1, comboTimer: 0,
    bonusCollected: 0, foodsSinceBonus: 0,
    running: false, paused: false, over: false,
    acc: 0, lastTs: 0, rafId: 0,
    stepMs: 150, baseStepMs: 150,
    elapsed: 0, timeLeft: 0,
    skin: 'neon', foodDesign: 'apple', showGrid: true,
    speedSetting: 4,
    particles: [], shake: 0, pulse: 0
  };

  const COMBO_WINDOW = 2.6;

  function speedToMs(level) {
    const l = Math.min(10, Math.max(1, level));
    return Math.round(196 - l * 14.6); // 1→181ms … 10→50ms
  }

  function currentStepMs() {
    const drop = Math.pow(0.955 - (state.mode.accel - 1) * 0.05, state.level - 1);
    const floor = state.mode.endless ? 42 : 55;
    return Math.max(floor, state.baseStepMs * drop);
  }

  function reset() {
    const g = state.grid;
    const cy = Math.floor(g / 2);
    state.snake = [
      { x: Math.floor(g / 2) - 1, y: cy },
      { x: Math.floor(g / 2) - 2, y: cy },
      { x: Math.floor(g / 2) - 3, y: cy }
    ];
    state.dir = { x: 1, y: 0 };
    state.dirQueue = [];
    state.score = 0; state.foodEaten = 0; state.level = 1;
    state.comboStreak = 0; state.comboMult = 1; state.comboTimer = 0;
    state.bonus = null; state.bonusCollected = 0; state.foodsSinceBonus = 0;
    state.elapsed = 0; state.timeLeft = state.mode.timeLimit;
    state.over = false; state.paused = false; state.acc = 0;
    state.particles = []; state.shake = 0; state.pulse = 0;
    state.baseStepMs = speedToMs(Math.min(10, state.speedSetting + (state.mode.speedBonus || 0)));
    state.stepMs = currentStepMs();
    state.obstacles = new Set();
    if (state.mode.obstacles) {
      const count = Math.floor(g * g * 0.07);
      let tries = 0;
      while (state.obstacles.size < count && tries < 800) {
        tries++;
        const x = Math.floor(Math.random() * g), y = Math.floor(Math.random() * g);
        if (Math.abs(x - Math.floor(g / 2)) < 4 && Math.abs(y - cy) < 4) continue; // keep spawn zone clear
        state.obstacles.add(x + ',' + y);
      }
    }
    spawnFood();
  }

  function freeCells() {
    const g = state.grid, used = new Set(state.snake.map(s => s.x + ',' + s.y));
    state.obstacles.forEach(k => used.add(k));
    if (state.food) used.add(state.food.x + ',' + state.food.y);
    if (state.bonus) used.add(state.bonus.x + ',' + state.bonus.y);
    const cells = [];
    for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) {
      if (!used.has(x + ',' + y)) cells.push({ x, y });
    }
    return cells;
  }

  function spawnFood() {
    const cells = freeCells();
    state.food = cells.length ? cells[Math.floor(Math.random() * cells.length)] : null;
  }

  function spawnBonus() {
    if (!state.mode.bonus) return;
    const cells = freeCells();
    if (!cells.length) return;
    const cell = cells[Math.floor(Math.random() * cells.length)];
    state.bonus = { x: cell.x, y: cell.y, expires: state.elapsed + 7 };
  }

  function queueDirection(nx, ny) {
    if (state.over || !state.running) return;
    const last = state.dirQueue.length ? state.dirQueue[state.dirQueue.length - 1] : state.dir;
    if (last.x === nx && last.y === ny) return;           // same direction
    if (last.x === -nx && last.y === -ny) return;          // direct reverse — reject
    if (state.dirQueue.length < 2) state.dirQueue.push({ x: nx, y: ny });
  }

  function addParticle(x, y, text, color) {
    state.particles.push({ x, y, text, color: color || '#A3E635', life: 0.9, max: 0.9 });
  }

  function step() {
    if (state.dirQueue.length) state.dir = state.dirQueue.shift();

    let nx = state.snake[0].x + state.dir.x;
    let ny = state.snake[0].y + state.dir.y;
    const g = state.grid;
    const wrap = state.mode.walls === 'wrap';
    if (wrap) { nx = (nx + g) % g; ny = (ny + g) % g; }
    else if (nx < 0 || ny < 0 || nx >= g || ny >= g) return gameOver('wall');

    if (state.obstacles.has(nx + ',' + ny)) return gameOver('obstacle');

    // Head moving into the tail cell is legal if the tail moves away (and not eating)
    const eating = state.food && state.food.x === nx && state.food.y === ny;
    const body = eating ? state.snake : state.snake.slice(0, -1);
    if (body.some(s => s.x === nx && s.y === ny)) return gameOver('self');

    state.snake.unshift({ x: nx, y: ny });

    const ateBonus = state.bonus && state.bonus.x === nx && state.bonus.y === ny;
    if (eating || ateBonus) {
      // combo bookkeeping
      if (state.comboTimer > 0) state.comboStreak += 1; else state.comboStreak = 1;
      state.comboTimer = COMBO_WINDOW;
      state.comboMult = Math.min(5, 1 + Math.floor(state.comboStreak / 2));

      if (eating) {
        const pts = Math.round(10 * state.comboMult * state.mode.scoreMult);
        state.score += pts;
        state.foodEaten += 1;
        state.foodsSinceBonus += 1;
        addParticle(nx, ny, '+' + pts, '#A3E635');
        state.pulse = 1;
        const newLevel = Math.floor(state.foodEaten / 5) + 1;
        if (newLevel !== state.level) {
          state.level = newLevel;
          state.stepMs = currentStepMs();
          if (cb.onLevelUp) cb.onLevelUp(newLevel);
        }
        spawnFood();
        if (state.foodsSinceBonus >= 6 && state.mode.bonus && !state.bonus) {
          state.foodsSinceBonus = 0;
          spawnBonus();
        }
      }
      if (ateBonus) {
        const pts = Math.round(50 * state.comboMult * state.mode.scoreMult);
        state.score += pts;
        state.bonusCollected += 1;
        state.bonus = null;
        addParticle(nx, ny, '+' + pts + ' ★', '#FBBF24');
        state.pulse = 1;
      }
      if (cb.onEat) cb.onEat({ bonus: !!ateBonus });
    } else {
      state.snake.pop();
    }

    // expire bonus star
    if (state.bonus && state.elapsed >= state.bonus.expires) state.bonus = null;

    // combo decay
    if (state.comboTimer > 0) {
      state.comboTimer = Math.max(0, state.comboTimer - state.stepMs / 1000);
      if (state.comboTimer === 0) { state.comboStreak = 0; state.comboMult = 1; }
    }

    emitHud();
  }

  function emitHud() {
    if (!cb.onHud) return;
    cb.onHud({
      score: state.score,
      best: cb.getBest ? Math.max(cb.getBest(), state.score) : state.score,
      food: state.foodEaten,
      level: state.level,
      length: state.snake.length,
      comboMult: state.comboMult,
      timeLeft: state.mode.timeLimit ? Math.max(0, Math.ceil(state.timeLeft)) : null,
      mode: state.mode.id
    });
  }

  function gameOver(reason) {
    state.over = true;
    state.running = false;
    state.shake = 1;
    if (cb.onGameOver) {
      cb.onGameOver({
        mode: state.mode.id,
        score: state.score,
        food: state.foodEaten,
        length: state.snake.length,
        level: state.level,
        comboMult: state.comboMult,
        bonus: state.bonusCollected,
        timeSec: Math.round(state.elapsed),
        reason: reason || 'collision'
      });
    }
  }

  /* ---------- Main loop ---------- */
  function loop(ts) {
    state.rafId = requestAnimationFrame(loop);
    if (!state.lastTs) state.lastTs = ts;
    let dt = (ts - state.lastTs) / 1000;
    state.lastTs = ts;
    if (dt > 0.1) dt = 0.1; // tab-switch guard

    if (state.running && !state.paused && !state.over) {
      state.elapsed += dt;
      if (state.mode.timeLimit) {
        state.timeLeft = state.mode.timeLimit - state.elapsed;
        if (state.timeLeft <= 0) { state.timeLeft = 0; emitHud(); return gameOver('time'); }
        emitHudTime();
      }
      if (state.bonus && state.elapsed >= state.bonus.expires) { state.bonus = null; }
      state.acc += dt * 1000;
      let guard = 0;
      while (state.acc >= state.stepMs && guard++ < 5) {
        state.acc -= state.stepMs;
        step();
        if (state.over) break;
      }
    }

    // particles & pulse decay run in real time (even paused is fine, looks alive)
    for (const p of state.particles) { p.life -= dt; p.y -= dt * 26; }
    state.particles = state.particles.filter(p => p.life > 0);
    state.pulse = Math.max(0, state.pulse - dt * 2.4);
    state.shake = Math.max(0, state.shake - dt * 1.6);

    render(ts / 1000);
  }

  let timeHudAcc = 0;
  function emitHudTime() {
    // cheap throttle so HUD doesn't spam DOM every frame
    timeHudAcc += 1;
    if (timeHudAcc % 6 === 0) emitHud();
  }

  /* ---------- Rendering ---------- */
  function hexLerp(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
    const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
    const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function segColor(skin, i, len) {
    if (skin.rainbow) {
      const hue = (i * 26 + performance.now() / 40) % 360;
      return 'hsl(' + hue + ',90%,62%)';
    }
    return hexLerp(skin.from, skin.to, len <= 1 ? 0 : i / (len - 1));
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function render(time) {
    const g = state.grid, cell = LOGICAL / g;
    const skin = SKINS[state.skin] || SKINS.neon;

    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 10 * state.shake, (Math.random() - 0.5) * 10 * state.shake);
    }

    // board background — subtle checker
    ctx.fillStyle = getCss('--board', '#0D1526');
    ctx.fillRect(-12, -12, LOGICAL + 24, LOGICAL + 24);
    const cellAlt = getCss('--board2', '#101B30');
    ctx.fillStyle = cellAlt;
    for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) {
      if ((x + y) % 2 === 0) ctx.fillRect(x * cell, y * cell, cell, cell);
    }

    // grid lines
    if (state.showGrid) {
      ctx.strokeStyle = 'rgba(148,163,184,0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 1; i < g; i++) {
        ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, LOGICAL);
        ctx.moveTo(0, i * cell); ctx.lineTo(LOGICAL, i * cell);
      }
      ctx.stroke();
    }

    // obstacles
    for (const key of state.obstacles) {
      const parts = key.split(','); const ox = +parts[0], oy = +parts[1];
      const pad = cell * 0.12;
      ctx.fillStyle = '#2A3B58';
      roundRect(ox * cell + pad, oy * cell + pad, cell - pad * 2, cell - pad * 2, cell * 0.16);
      ctx.fill();
      ctx.fillStyle = 'rgba(34,211,238,0.35)';
      roundRect(ox * cell + pad, oy * cell + pad, cell - pad * 2, cell * 0.22, cell * 0.16);
      ctx.fill();
    }

    // food
    if (state.food) {
      const pulse = 1 + Math.sin(time * 5) * 0.12 + state.pulse * 0.3;
      const fx = (state.food.x + 0.5) * cell, fy = (state.food.y + 0.5) * cell;
      drawFood(fx, fy, cell * 0.42 * pulse);
    }

    // bonus star with countdown ring
    if (state.bonus) {
      const fx = (state.bonus.x + 0.5) * cell;
      const by = (state.bonus.y + 0.5) * cell;
      const remaining = Math.max(0, state.bonus.expires - state.elapsed);
      const frac = remaining / 7;
      ctx.save();
      ctx.shadowColor = '#FBBF24'; ctx.shadowBlur = 18;
      ctx.font = Math.floor(cell * 0.72) + 'px serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('⭐', fx, by + 1);
      ctx.restore();
      ctx.strokeStyle = 'rgba(251,191,36,0.9)';
      ctx.lineWidth = Math.max(2, cell * 0.06);
      ctx.beginPath();
      ctx.arc(fx, by, cell * 0.44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
    }

    // snake
    const len = state.snake.length;
    for (let i = len - 1; i >= 0; i--) {
      const s = state.snake[i];
      const t = len <= 1 ? 0 : i / (len - 1);
      const pad = cell * (i === 0 ? 0.06 : 0.10);
      const size = cell - pad * 2;
      ctx.save();
      if (i === 0) { ctx.shadowColor = skin.glow; ctx.shadowBlur = 18; }
      ctx.fillStyle = i === 0 ? skin.head : segColor(skin, i, len);
      roundRect(s.x * cell + pad, s.y * cell + pad, size, size, cell * (i === 0 ? 0.32 : 0.26));
      ctx.fill();
      ctx.restore();

      if (i === 0) drawEyes(s, cell, skin);
    }

    // particles
    for (const p of state.particles) {
      const a = Math.max(0, p.life / p.max);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.font = 'bold ' + Math.floor(cell * 0.42) + 'px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.text, (p.x + 0.5) * cell, (p.y + 0.5) * cell);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawEyes(head, cell, skin) {
    const cx = (head.x + 0.5) * cell, cy = (head.y + 0.5) * cell;
    const dx = state.dir.x, dy = state.dir.y;
    const eyeOffset = cell * 0.19, eyeR = cell * 0.11, pupilR = cell * 0.055;
    // perpendicular offsets for the two eyes
    const px = dy, py = -dx;
    const fwd = cell * 0.10;
    for (const side of [-1, 1]) {
      const ex = cx + px * eyeOffset * side + dx * fwd;
      const ey = cy + py * eyeOffset * side + dy * fwd;
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath(); ctx.arc(ex, ey, eyeR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = skin.eye;
      ctx.beginPath(); ctx.arc(ex + dx * pupilR * 0.7, ey + dy * pupilR * 0.7, pupilR, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawFood(fx, fy, radius) {
    const design = FOODS[state.foodDesign] || FOODS.apple;
    if (design.emoji) {
      ctx.save();
      ctx.shadowColor = 'rgba(248,113,113,.7)'; ctx.shadowBlur = 12;
      ctx.font = Math.floor(radius * 2) + 'px serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(design.emoji, fx, fy + 1);
      ctx.restore();
    } else {
      // Retro pixel apple — drawn procedurally
      ctx.save();
      ctx.shadowColor = 'rgba(248,113,113,.8)'; ctx.shadowBlur = 12;
      ctx.fillStyle = '#EF4444';
      const u = radius * 0.5;
      const blocks = [[-1,-0.2,2,1.6],[-0.6,-1,1.2,0.9],[-1.5,0.3,0.9,0.9],[0.6,0.3,0.9,0.9]];
      for (const b of blocks) ctx.fillRect(fx + b[0]*u, fy + b[1]*u, b[2]*u, b[3]*u);
      ctx.fillStyle = '#84CC16';
      ctx.fillRect(fx - 0.1*u, fy - 1.5*u, 0.5*u, 0.7*u);
      ctx.restore();
    }
  }

  function getCss(name, fallback) {
    if (typeof window === 'undefined' || typeof document === 'undefined' || typeof window.getComputedStyle !== 'function') return fallback;
    try {
      const v = window.getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fallback;
    } catch (e) { return fallback; }
  }

  function start() {
    reset();
    state.running = true;
    state.lastTs = 0;
    state.acc = 0;
    emitHud();
    if (!state.rafId) state.rafId = requestAnimationFrame(loop);
  }

  function pauseToggle() {
    if (!state.running || state.over) return state.paused;
    state.paused = !state.paused;
    return state.paused;
  }

  function setPaused(value) {
    if (state.running && !state.over) state.paused = !!value;
  }

  function configure(opts) {
    if (opts.mode) state.mode = MODES.find(m => m.id === opts.mode) || MODES[0];
    if (opts.boardSize) state.grid = Math.max(10, Math.min(32, opts.boardSize | 0));
    if (opts.speed) state.speedSetting = Math.max(1, Math.min(10, opts.speed | 0));
    if (opts.skin && SKINS[opts.skin]) state.skin = opts.skin;
    if (opts.food && FOODS[opts.food]) state.foodDesign = opts.food;
    if (opts.grid !== undefined) state.showGrid = !!opts.grid;
  }

  function isActive() { return state.running && !state.over; }
  function isPaused() { return state.paused; }
  function getState() {
    return { mode: state.mode.id, score: state.score, over: state.over, running: state.running };
  }

  // initial paint so the board isn't blank behind overlays
  reset();
  state.running = false;
  state.rafId = requestAnimationFrame(loop);

  return { start, pauseToggle, setPaused, configure, queueDirection, isActive, isPaused, getState, MODES };
}

if (typeof window !== 'undefined') window.createGame = createGame;
