/* ============================================================
   SNAKE ARCADE – Retro Edition · game.js
   Canvas engine. Fixed-timestep logic + rAF rendering.
   Phase 2: 15 skins, 12 board themes, 10 food types,
   Color Rush / Treasure Hunt / Speed Run / Classic Nokia,
   particle FX, gradient bodies, death + level-up bursts.
   ============================================================ */
'use strict';

/* ---------- MODES (existing 7 preserved + 4 new) ---------- */
const MODES = [
  { id: 'classic',    name: 'Classic',         emoji: '🎮', tag: 'CLASSIC', walls: 'deadly', accel: 1.00, speedBonus: 0, timeLimit: 0,  scoreMult: 1,   bonus: true,  obstacles: false, endless: false, theme: null,      desc: 'The original. Solid walls, steady speed-up. One mistake ends the run.' },
  { id: 'wallless',   name: 'Wall-less',       emoji: '🌀', tag: 'WRAP',    walls: 'wrap',   accel: 1.00, speedBonus: 0, timeLimit: 0,  scoreMult: 1,   bonus: true,  obstacles: false, endless: false, theme: null,      desc: 'No walls — pass through the edges and wrap around the board.' },
  { id: 'speed',      name: 'Speed Challenge', emoji: '⚡', tag: 'FAST',    walls: 'deadly', accel: 1.55, speedBonus: 3, timeLimit: 0,  scoreMult: 1,   bonus: true,  obstacles: false, endless: false, theme: null,      desc: 'Starts at warp speed and accelerates hard. Nerves of steel only.' },
  { id: 'timeattack', name: 'Time Attack',     emoji: '⏱️', tag: '60 SEC',  walls: 'wrap',   accel: 1.10, speedBonus: 0, timeLimit: 60, scoreMult: 1,   bonus: true,  obstacles: false, endless: false, theme: null,      desc: '60 seconds, wrap-around board. Stack as many points as you can.' },
  { id: 'survival',   name: 'Survival',        emoji: '🛡️', tag: 'BRUTAL',  walls: 'deadly', accel: 1.80, speedBonus: 1, timeLimit: 0,  scoreMult: 1.5, bonus: false, obstacles: false, endless: false, theme: null,      desc: 'No bonus stars, brutal acceleration, 1.5× score. Endure.' },
  { id: 'obstacle',   name: 'Obstacle',        emoji: '🧱', tag: 'HAZARD',  walls: 'deadly', accel: 1.05, speedBonus: 0, timeLimit: 0,  scoreMult: 1,   bonus: true,  obstacles: true,  endless: false, theme: null,      desc: 'Deadly blocks scatter the board. Weave through the minefield.' },
  { id: 'endless',    name: 'Endless',         emoji: '♾️', tag: 'NO CAP',  walls: 'wrap',   accel: 1.15, speedBonus: 0, timeLimit: 0,  scoreMult: 1,   bonus: true,  obstacles: false, endless: true,  theme: null,      desc: 'Wrap-around board, no speed cap. Pure flow, forever.' },
  { id: 'nokia',      name: 'Classic Nokia',   emoji: '📺', tag: 'RETRO',   walls: 'deadly', accel: 0.75, speedBonus: -1, timeLimit: 0, scoreMult: 1,   bonus: false, obstacles: false, endless: false, theme: 'lcd',    slowStart: 1.25, desc: 'The 2000 vibe: monochrome LCD board, gentle pace, walls, no extras.' },
  { id: 'colorrush',  name: 'Color Rush',      emoji: '🎨', tag: 'RUSH',    walls: 'wrap',   accel: 1.20, speedBonus: 1, timeLimit: 0,  scoreMult: 1,   bonus: false, obstacles: false, endless: false, colorRush: true, desc: 'Eat only the target colour! Wrong fruit breaks your combo and costs points.' },
  { id: 'speedrun',   name: 'Speed Run',       emoji: '🏁', tag: 'RUN',     walls: 'deadly', accel: 1.00, speedBonus: 0, timeLimit: 0,  scoreMult: 1,   bonus: true,  obstacles: false, endless: false, winScore: 150, desc: 'First to 150 points wins. The clock keeps running — how fast can you get there?' },
  { id: 'treasure',   name: 'Treasure Hunt',   emoji: '💎', tag: 'LOOT',    walls: 'wrap',   accel: 1.10, speedBonus: 0, timeLimit: 0,  scoreMult: 1,   bonus: false, obstacles: false, endless: false, treasure: true, desc: 'Only treasure chests spawn — 70 points each. Collect all ten to win.' }
];

/* ---------- SKINS (15) ---------- */
const SKINS = {
  nokia:    { name: 'Classic Nokia Green', head: '#8BAC0F', from: '#8BAC0F', to: '#306230', eye: '#0F380F', glow: 'rgba(139,172,15,.55)', fx: 'matte',   particle: '#8BAC0F', desc: 'The monochrome legend. Green on green, like it never left 2000.' },
  neon:     { name: 'Neon Green',          head: '#A3E635', from: '#A3E635', to: '#16A34A', eye: '#0B1220', glow: 'rgba(163,230,53,.55)', fx: 'sheen',   particle: '#A3E635', desc: 'Arcade cabinet neon — bright, electric, impossible to ignore.' },
  blue:     { name: 'Electric Blue',       head: '#38BDF8', from: '#38BDF8', to: '#1D4ED8', eye: '#0B1220', glow: 'rgba(56,189,248,.6)',  fx: 'electric',particle: '#7DD3FC', trail: '#BAE6FD', desc: 'High-voltage cyan-blue with crackling energy arcs.' },
  fire:     { name: 'Fire Red',            head: '#F87171', from: '#FB7185', to: '#B91C1C', eye: '#1F0404', glow: 'rgba(248,113,113,.6)', fx: 'pulsing', particle: '#FCA5A5', trail: '#FDBA74', desc: 'A serpent of living flame. Flickers hotter as you grow.' },
  golden:   { name: 'Golden Snake',        head: '#FDE68A', from: '#FDE047', to: '#B45309', eye: '#451A03', glow: 'rgba(253,224,71,.65)', fx: 'sheen',   particle: '#FDE68A', desc: '24-karat scales with a blinding royal sheen.' },
  galaxy:   { name: 'Purple Galaxy',       head: '#C084FC', from: '#A855F7', to: '#4C1D95', eye: '#2E1065', glow: 'rgba(192,132,252,.6)', fx: 'pulsing', particle: '#E9D5FF', trail: '#E9D5FF', desc: 'Nebula swirls and stardust trailing every segment.' },
  rainbow:  { name: 'Rainbow Snake',       head: '#F8FAFC', from: '#F43F5E', to: '#3B82F6', eye: '#0B1220', glow: 'rgba(255,255,255,.5)', fx: 'rainbow', particle: '#F0ABFC', trail: 'rainbow', rainbow: true, desc: 'Full spectrum, endlessly shifting. Pure dopamine.' },
  cyan:     { name: 'Cyan Glow',           head: '#22D3EE', from: '#22D3EE', to: '#0E7490', eye: '#082F3A', glow: 'rgba(34,211,238,.65)', fx: 'sheen',   particle: '#A5F3FC', desc: 'Laboratory-grade cyan with a cool ice-blue halo.' },
  toxic:    { name: 'Toxic Snake',         head: '#D9F99D', from: '#84CC16', to: '#3F6212', eye: '#1A2E05', glow: 'rgba(132,204,22,.6)',  fx: 'pulsing', particle: '#D9F99D', trail: '#BEF264', desc: 'Radioactive venom drip. Handle with gloves.' },
  lava:     { name: 'Lava Snake',          head: '#FB923C', from: '#F97316', to: '#7C2D12', eye: '#2A0A02', glow: 'rgba(249,115,22,.65)', fx: 'lava',    particle: '#FDBA74', trail: '#FDE68A', desc: 'Molten core with magma veins. Burns the board.' },
  ice:      { name: 'Ice Snake',           head: '#E0F2FE', from: '#BAE6FD', to: '#0C4A6E', eye: '#082F3A', glow: 'rgba(186,230,253,.65)',fx: 'matte',   particle: '#E0F2FE', trail: '#F0F9FF', outline: 'rgba(15,23,42,0.38)', desc: 'Glacial scales that hum in sub-zero silence.' },
  candy:    { name: 'Pink Candy',          head: '#FDA4AF', from: '#F472B6', to: '#9D174D', eye: '#4A0421', glow: 'rgba(244,114,182,.6)', fx: 'sheen',   particle: '#FBCFE8', desc: 'Sugar-coated swirl straight from the candy store.' },
  chrome:   { name: 'Chrome Snake',        head: '#F1F5F9', from: '#CBD5E1', to: '#334155', eye: '#0F172A', glow: 'rgba(226,232,240,.55)',fx: 'chrome',  particle: '#E2E8F0', outline: 'rgba(15,23,42,0.38)', desc: 'Polished liquid metal. Reflects everything, feels nothing.' },
  gradient: { name: 'Galaxy Gradient',      head: '#818CF8', from: '#818CF8', to: '#EC4899', eye: '#1E1B4B', glow: 'rgba(129,140,248,.6)', fx: 'galaxy',  particle: '#C4B5FD', trail: '#C4B5FD', desc: 'Deep-space indigo melting into supernova pink.' },
  shadow:   { name: 'Shadow Snake',        head: '#475569', from: '#334155', to: '#020617', eye: '#E2E8F0', glow: 'rgba(2,6,23,.75)',     fx: 'matte',   particle: '#64748B', outline: 'rgba(148,163,184,0.5)', desc: 'A whisper of darkness. Eyes glowing in the void.' }
};

/* ---------- BOARD THEMES (12 + custom) ---------- */
const BOARD_THEMES = {
  lcd:         { name: 'Classic Nokia LCD', bg1: '#9BBC0F', bg2: '#8BAC0F', grid: 'rgba(15,56,15,0.18)',  gridStrong: 'rgba(15,56,15,0.35)', frame: 'lcd',      foodGlow: '#0F380F', pattern: 'scanlines', desc: 'Pea-green monochrome, chunky pixels, faint scanlines.' },
  'dark-arcade':{ name: 'Dark Arcade',      bg1: '#0D1526', bg2: '#101B30', grid: 'rgba(148,163,184,0.14)', gridStrong: 'rgba(163,230,53,0.35)', frame: 'neon',   foodGlow: '#F87171', pattern: 'none',      desc: 'Deep-space navy with phosphor-green grid lines.' },
  cyberpunk:   { name: 'Neon Cyberpunk',    bg1: '#160A2A', bg2: '#1E1038', grid: 'rgba(34,211,238,0.22)', gridStrong: 'rgba(244,114,182,0.45)', frame: 'cyber',  foodGlow: '#22D3EE', pattern: 'cyber',     desc: 'Magenta-and-cyan sprawl. The neon never sleeps.' },
  forest:      { name: 'Forest',            bg1: '#0E2A1A', bg2: '#143322', grid: 'rgba(163,230,53,0.14)', gridStrong: 'rgba(74,222,128,0.4)',  frame: 'nature',  foodGlow: '#FF6B6B', pattern: 'none',      desc: 'Mossy greens drifting over loamy earth.' },
  ocean:       { name: 'Ocean Blue',        bg1: '#071E33', bg2: '#0B2A44', grid: 'rgba(125,211,252,0.20)', gridStrong: 'rgba(56,189,248,0.45)', frame: 'ocean',  foodGlow: '#FDA4AF', pattern: 'none',      desc: 'Sunlit kelp depths in rolling blue.' },
  sunset:      { name: 'Sunset',            bg1: '#2B0F1E', bg2: '#3A1524', grid: 'rgba(251,191,36,0.16)', gridStrong: 'rgba(251,146,60,0.45)', frame: 'sunset',  foodGlow: '#FDE68A', pattern: 'none',      desc: 'Embers on the horizon, tangerine haze.' },
  galaxy:      { name: 'Purple Galaxy',     bg1: '#150B2E', bg2: '#1E1245', grid: 'rgba(196,181,253,0.20)', gridStrong: 'rgba(216,180,254,0.5)', frame: 'galaxy', foodGlow: '#E9D5FF', pattern: 'stars',     desc: 'A spiral arm of violet stardust.' },
  desert:      { name: 'Desert',            bg1: '#2A2110', bg2: '#332915', grid: 'rgba(217,180,106,0.22)', gridStrong: 'rgba(253,186,116,0.45)', frame: 'desert',  foodGlow: '#FCA5A5', pattern: 'none',      desc: 'Sunbaked dunes and heat shimmer.' },
  lava:        { name: 'Lava',              bg1: '#260A06', bg2: '#331008', grid: 'rgba(251,146,60,0.28)', gridStrong: 'rgba(248,113,113,0.55)', frame: 'lava',    foodGlow: '#FDE68A', pattern: 'embers',    desc: 'Rivers of magma under black basalt.' },
  ice:         { name: 'Ice World',         bg1: '#0A1E2A', bg2: '#123040', grid: 'rgba(186,230,253,0.26)', gridStrong: 'rgba(125,211,252,0.5)', frame: 'ice',     foodGlow: '#F0F9FF', pattern: 'none',      desc: 'Frozen silence and glittering frost.' },
  minimal:     { name: 'Minimal White',     bg1: '#F1F5F9', bg2: '#E2E8F0', grid: 'rgba(15,23,42,0.10)', gridStrong: 'rgba(15,23,42,0.25)',  frame: 'minimal', foodGlow: '#DC2626', pattern: 'none',      desc: 'Gallery-white calm. Nothing but play.' },
  retro:       { name: 'Retro Pixel',       bg1: '#1A1033', bg2: '#241245', grid: 'rgba(240,171,252,0.22)', gridStrong: 'rgba(240,171,252,0.5)', frame: 'retro',   foodGlow: '#F0ABFC', pattern: 'scanlines', desc: 'Chunky CRT pixels, magenta haze, VHS dream.' },
  custom:      { name: 'Custom…',           bg1: '#0D1526', bg2: '#101B30', grid: 'rgba(148,163,184,0.14)', gridStrong: 'rgba(163,230,53,0.35)', frame: 'neon',    foodGlow: '#F87171', pattern: 'none',      desc: 'Your palette. Your arcade.' }
};

/* ---------- FOODS (10 + treasure) ---------- */
const FOODS = {
  apple:     { name: 'Classic Apple', emoji: '🍎', pts: 10, weight: 16, desc: 'The trusty 10-pointer.' },
  golden:    { name: 'Golden Apple',  draw: 'golden', pts: 30, weight: 6, desc: '30 points of sunshine.' },
  strawberry:{ name: 'Strawberry',    emoji: '🍓', pts: 15, weight: 12, desc: 'Sweet 15 points.' },
  cherry:    { name: 'Cherry',        emoji: '🍒', pts: 15, weight: 12, desc: 'Twin cherries, 15 points.' },
  diamond:   { name: 'Diamond',       emoji: '💎', pts: 50, weight: 3,  desc: 'Rare. 50 points.' },
  star:      { name: 'Star',          emoji: '⭐', pts: 20, weight: 10, desc: 'Shooting star, 20 points.' },
  orb:       { name: 'Energy Orb',    emoji: '🔮', pts: 25, weight: 8,  special: 'combo', desc: '25 points and refreshes your combo timer.' },
  rainbow:   { name: 'Rainbow Fruit', draw: 'rainbow', pts: 40, weight: 5, desc: 'A spectrum on a stem. 40 points.' },
  mystery:   { name: 'Mystery Box',   emoji: '🎁', pts: 0,  weight: 8,  special: 'mystery', desc: '10–80 points. What could be inside?!' },
  coin:      { name: 'Bonus Coin',    emoji: '🪙', pts: 25, weight: 10, special: 'coin', desc: '25 points and a shower of coin sparks.' },
  /* internal types (not in the picker) */
  treasure:  { name: 'Treasure',      emoji: '🧰', pts: 70, weight: 0,  desc: 'Buried loot worth 70 points.' },
  rush:      { name: 'Rush Fruit',    draw: 'rush', pts: 20, weight: 0, colorRush: true, desc: 'Match the target colour.' }
};
const FOOD_CHOICES = ['apple','golden','strawberry','cherry','diamond','star','orb','rainbow','mystery','coin'];

/* ---------- Achievements-friendly skin list for builder ---------- */

function createGame(canvas, callbacks) {
  'use strict';
  const cb = callbacks || {};
  const LOGICAL = 600;
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  canvas.width = LOGICAL * dpr;
  canvas.height = LOGICAL * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const boardCaches = new Map(); // at most two static 600×600 board layers

  const state = {
    mode: MODES[0],
    grid: 20,
    snake: [], prevSnake: [], dir: { x: 1, y: 0 }, dirQueue: [],
    food: null, bonus: null,
    obstacles: new Set(),
    score: 0, foodEaten: 0, level: 1,
    comboStreak: 0, comboMult: 1, comboTimer: 0,
    bonusCollected: 0, foodsSinceBonus: 0,
    running: false, paused: false, over: false, destroyed: false,
    acc: 0, lastTs: 0, rafId: 0, clock: 0,
    stepMs: 150, baseStepMs: 150,
    elapsed: 0, timeLeft: 0,
    skin: 'neon', foodChoice: 'random', showGrid: true,
    boardTheme: 'dark-arcade',
    customColors: { bg1: '#0D1526', bg2: '#101B30', grid: 'auto' },
    fx: 'full',
    smooth: true,
    speedSetting: 4,
    particles: [], rings: [], trail: [], eatGhost: null,
    shake: 0, pulse: 0,
    levelFlash: 0, deathWave: 0, celebrate: 0, targetColor: null, rushStreak: 0,
    themeFade: 0, prevTheme: null
  };

  const COMBO_WINDOW = 2.6;
  const TREASURE_GOAL = 10; // chests needed to complete a Treasure Hunt
  const RUSH_COLORS = ['#4ADE80', '#FDE047', '#F87171']; // green, yellow, red
  const RUSH_NAMES = ['GREEN', 'YELLOW', 'RED'];
  // Particle speeds are in grid cells per second (negative = upwards).
  const POPUP_VY = -2.6, BURST_VY_MIN = -1.8, BURST_VY_SPREAD = 3, DEATH_VY_MIN = -3, DEATH_VY_SPREAD = 4, CONFETTI_VY = 6;

  function speedToMs(level) {
    const l = Math.min(10, Math.max(1, level));
    return Math.round(196 - l * 14.6); // 1→181ms … 10→50ms
  }

  function currentStepMs() {
    const drop = Math.pow(0.955 - (state.mode.accel - 1) * 0.05, state.level - 1);
    const floor = state.mode.endless ? 42 : 55;
    let ms = Math.max(floor, state.baseStepMs * drop);
    if (state.mode.slowStart) ms *= state.mode.slowStart;
    return Math.round(ms * 10) / 10;
  }

  /* Preserve fractional progress when speed changes so a slower setting
     cannot accidentally discharge several queued moves at once. */
  function setStepMs(next) {
    const previous = state.stepMs;
    state.stepMs = next;
    if (previous > 0 && next > 0 && previous !== next) {
      state.acc = Math.max(0, state.acc) * (next / previous);
    }
  }

  /* Perceived brightness of a #rgb / #rrggbb colour (0–255). */
  function luminance(hex) {
    if (typeof hex !== 'string' || hex.charAt(0) !== '#') return 0;
    let c = hex.slice(1);
    if (c.length === 3) c = c.split('').map(ch => ch + ch).join('');
    if (c.length !== 6) return 0;
    const r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return 0;
    return 0.299 * r + 0.587 * g + 0.114 * b;
  }

  /* Resolve active board theme (custom colors merged in).
     A custom board picks its own grid colour so lines stay readable
     on both dark and light palettes. */
  function activeTheme() {
    const t = BOARD_THEMES[state.boardTheme] || BOARD_THEMES['dark-arcade'];
    if (state.boardTheme === 'custom') {
      const bg1 = state.customColors.bg1 || t.bg1;
      const bg2 = state.customColors.bg2 || t.bg2;
      const light = (luminance(bg1) + luminance(bg2)) / 2 > 150;
      const grid = state.customColors.grid && state.customColors.grid !== 'auto'
        ? state.customColors.grid
        : (light ? 'rgba(15,23,42,0.16)' : 'rgba(226,232,240,0.18)');
      return Object.assign({}, t, {
        bg1: bg1, bg2: bg2, grid: grid,
        gridStrong: light ? 'rgba(15,23,42,0.4)' : 'rgba(163,230,53,0.4)'
      });
    }
    return t;
  }

  function reset() {
    const g = state.grid;
    const cy = Math.floor(g / 2);
    state.snake = [
      { x: Math.floor(g / 2) - 1, y: cy },
      { x: Math.floor(g / 2) - 2, y: cy },
      { x: Math.floor(g / 2) - 3, y: cy }
    ];
    state.prevSnake = state.snake.map(s => ({ x: s.x, y: s.y }));
    state.dir = { x: 1, y: 0 };
    state.dirQueue = [];
    state.score = 0; state.foodEaten = 0; state.level = 1;
    state.comboStreak = 0; state.comboMult = 1; state.comboTimer = 0;
    state.bonus = null; state.bonusCollected = 0; state.foodsSinceBonus = 0;
    state.elapsed = 0; state.timeLeft = state.mode.timeLimit;
    state.over = false; state.paused = false; state.acc = 0;
    timeHudAcc = 0;
    state.particles = []; state.rings = []; state.trail = []; state.eatGhost = null;
    state.shake = 0; state.pulse = 0;
    state.levelFlash = 0; state.deathWave = 0; state.celebrate = 0;
    state.rushStreak = 0;
    state.targetColor = state.mode.colorRush ? Math.floor(Math.random() * 3) : null;
    state.baseStepMs = speedToMs(Math.min(10, Math.max(1, state.speedSetting + (state.mode.speedBonus || 0))));
    state.stepMs = currentStepMs();
    state.obstacles = new Set();
    if (state.mode.obstacles) {
      const count = Math.floor(g * g * 0.07);
      let tries = 0;
      while (state.obstacles.size < count && tries < 800) {
        tries++;
        const x = Math.floor(Math.random() * g), y = Math.floor(Math.random() * g);
        if (Math.abs(x - Math.floor(g / 2)) < 4 && Math.abs(y - cy) < 4) continue;
        state.obstacles.add(x + ',' + y);
      }
    }
    spawnFood();
  }

  function freeCells(reachableOnly) {
    const g = state.grid, used = new Set(state.snake.map(s => s.x + ',' + s.y));
    state.obstacles.forEach(k => used.add(k));
    if (state.food) used.add(state.food.x + ',' + state.food.y);
    if (state.bonus) used.add(state.bonus.x + ',' + state.bonus.y);
    let reachable = null;
    if (reachableOnly && state.obstacles.size && state.snake.length) {
      // Obstacles are static, so flood-fill once and never spawn loot in
      // a sealed region the snake cannot reach.
      reachable = new Set();
      const queue = [state.snake[0]];
      reachable.add(queue[0].x + ',' + queue[0].y);
      for (let i = 0; i < queue.length; i++) {
        const p = queue[i];
        for (const d of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
          const x = p.x + d.x, y = p.y + d.y, key = x + ',' + y;
          if (x < 0 || y < 0 || x >= g || y >= g || state.obstacles.has(key) || reachable.has(key)) continue;
          reachable.add(key); queue.push({ x, y });
        }
      }
    }
    const cells = [];
    for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) {
      const key = x + ',' + y;
      if (!used.has(key) && (!reachable || reachable.has(key))) cells.push({ x, y });
    }
    return cells;
  }

  function pickFoodType() {
    if (state.mode.treasure) return 'treasure';
    if (state.mode.colorRush) return 'rush';
    const choice = state.foodChoice;
    if (choice && choice !== 'random' && FOODS[choice]) return choice;
    let total = 0;
    for (const id of FOOD_CHOICES) total += FOODS[id].weight;
    let r = Math.random() * total;
    for (const id of FOOD_CHOICES) { r -= FOODS[id].weight; if (r <= 0) return id; }
    return 'apple';
  }

  function spawnFood() {
    const cells = freeCells(true);
    if (!cells.length) { state.food = null; return; }
    const cell = cells[Math.floor(Math.random() * cells.length)];
    const type = pickFoodType();
    state.food = {
      x: cell.x, y: cell.y, type,
      color: state.mode.colorRush ? Math.floor(Math.random() * 3) : null,
      spawnAt: state.clock
    };
  }

  function spawnBonus() {
    if (!state.mode.bonus) return;
    const cells = freeCells(true);
    if (!cells.length) return;
    const cell = cells[Math.floor(Math.random() * cells.length)];
    state.bonus = { x: cell.x, y: cell.y, expires: state.elapsed + 7 };
    if (cb.onBonus) cb.onBonus();
  }

  function queueDirection(nx, ny) {
    if (state.destroyed || state.over || state.paused || !state.running) return;
    if (!Number.isInteger(nx) || !Number.isInteger(ny) || Math.abs(nx) + Math.abs(ny) !== 1) return;
    const last = state.dirQueue.length ? state.dirQueue[state.dirQueue.length - 1] : state.dir;
    if (last.x === nx && last.y === ny) return;
    if (last.x === -nx && last.y === -ny) return;
    if (state.dirQueue.length < 2) state.dirQueue.push({ x: nx, y: ny });
  }

  function particleCap() {
    return state.fx === 'low' ? 8 : (state.fx === 'medium' ? 16 : 30);
  }

  function addParticle(x, y, text, color, vy) {
    if (state.particles.length >= particleCap()) return;
    state.particles.push({ x, y, text, color: color || '#A3E635', life: 0.9, max: 0.9, vy: vy === undefined ? POPUP_VY : vy });
  }

  function burst(x, y, color, n) {
    const count = state.fx === 'low' ? Math.min(3, n) : (state.fx === 'medium' ? Math.ceil(n * 0.7) : n);
    for (let i = 0; i < count; i++) {
      const ox = (Math.random() - 0.5) * 1.4, oy = (Math.random() - 0.5) * 1.4;
      addParticle(x + ox, y + oy, ['✦', '•', '✧', '+'][Math.floor(Math.random() * 4)], color, BURST_VY_MIN - Math.random() * BURST_VY_SPREAD);
    }
  }

  /* Expanding ring that marks a bite. */
  function addRing(x, y, color, strength) {
    if (state.fx === 'low' || state.rings.length >= 10) return;
    const life = strength > 1 ? 0.6 : 0.45;
    state.rings.push({ x, y, color, life, max: life, strength: strength || 1 });
  }

  /* Fading motes shed by the tail of skins that leave a trail. */
  function addTrail(x, y, color) {
    if (state.fx === 'low' || state.trail.length >= 48) return;
    const life = 0.55 + Math.random() * 0.25;
    state.trail.push({
      x: x + (Math.random() - 0.5) * 0.5,
      y: y + (Math.random() - 0.5) * 0.5,
      color, life, max: life, hue: Math.random() * 360
    });
  }

  function step() {
    // Snapshot for smooth rendering: every segment slides from its
    // previous cell to its current one over the coming step.
    state.prevSnake = state.snake.map(s => ({ x: s.x, y: s.y }));
    if (state.dirQueue.length) state.dir = state.dirQueue.shift();

    let nx = state.snake[0].x + state.dir.x;
    let ny = state.snake[0].y + state.dir.y;
    const g = state.grid;
    const wrap = state.mode.walls === 'wrap';
    if (wrap) { nx = (nx + g) % g; ny = (ny + g) % g; }
    else if (nx < 0 || ny < 0 || nx >= g || ny >= g) return gameOver('wall');

    if (state.obstacles.has(nx + ',' + ny)) return gameOver('obstacle');

    const eating = state.food && state.food.x === nx && state.food.y === ny;
    const body = eating ? state.snake : state.snake.slice(0, -1);
    if (body.some(s => s.x === nx && s.y === ny)) return gameOver('self');

    state.snake.unshift({ x: nx, y: ny });
    const ateBonus = state.bonus && state.bonus.x === nx && state.bonus.y === ny;

    if (eating || ateBonus) {
      const prevMult = state.comboMult;
      if (state.comboTimer > 0) state.comboStreak += 1; else state.comboStreak = 1;
      state.comboTimer = COMBO_WINDOW;
      state.comboMult = Math.min(5, 1 + Math.floor(state.comboStreak / 2));
      if (state.comboMult > prevMult) {
        if (cb.onCombo) cb.onCombo(state.comboMult);
        addParticle(nx, ny - 0.9, 'COMBO ×' + state.comboMult, '#FDE047', POPUP_VY * 0.6);
      }

      let eatWrong = false;
      let eatenType = 'bonus';
      let ringColor = '#FBBF24';

      if (eating) {
        eatenType = state.food.type;
        // Keep the eaten food on its cell, shrinking, until the head is
        // drawn on top of it (the bite resolves one step early).
        state.eatGhost = {
          food: { x: state.food.x, y: state.food.y, type: eatenType, color: state.food.color },
          life: state.stepMs / 1000, max: state.stepMs / 1000
        };
        const def = FOODS[eatenType] || FOODS.apple;
        const big = eatenType === 'golden' || eatenType === 'mystery' || eatenType === 'diamond' || eatenType === 'treasure';
        let basePts = def.pts;
        let particleText = null;
        let particleColor = '#A3E635';
        let burstCount = big ? 10 : 6;

        if (state.mode.colorRush) {
          const target = state.targetColor;
          const match = state.food.color === target;
          if (match) {
            basePts = FOODS.rush.pts;
            state.rushStreak += 1;
            particleColor = RUSH_COLORS[target];
            particleText = '+' + Math.round(basePts * state.comboMult * state.mode.scoreMult);
            if (state.rushStreak % 3 === 0) state.targetColor = (state.targetColor + 1 + Math.floor(Math.random() * 2)) % 3;
          } else {
            state.score = Math.max(0, state.score - 15);
            state.comboStreak = 0; state.comboMult = 1; state.comboTimer = 0;
            particleText = '-15';
            particleColor = '#F87171';
            burstCount = 8;
            basePts = 0;
            eatWrong = true;
          }
        } else if (def.special === 'mystery') {
          const roll = Math.random();
          basePts = roll < 0.45 ? 10 : roll < 0.7 ? 20 : roll < 0.85 ? 30 : roll < 0.95 ? 50 : 80;
          if (Math.random() < 0.25) basePts *= 2; // jackpot
          particleColor = '#F0ABFC';
        } else if (def.special === 'combo') {
          state.comboTimer = COMBO_WINDOW; // orb keeps the streak alive
          particleColor = '#22D3EE';
        } else if (def.special === 'coin') {
          particleColor = '#FDE047';
        } else if (eatenType === 'golden') {
          particleColor = '#FDE68A';
        } else if (eatenType === 'diamond') {
          particleColor = '#BAE6FD';
        }

        const pts = Math.round(basePts * state.comboMult * state.mode.scoreMult);
        state.score += pts;
        state.foodEaten += 1;
        state.foodsSinceBonus += 1;
        if (!particleText) particleText = '+' + pts;
        addParticle(nx, ny, particleText, particleColor);
        burst(nx, ny, particleColor, burstCount);
        ringColor = particleColor;

        const foodsPerLevel = state.mode.treasure ? 3 : 5;
        const newLevel = Math.floor(state.foodEaten / foodsPerLevel) + 1;
        if (newLevel !== state.level) {
          state.level = newLevel;
          setStepMs(currentStepMs());
          state.levelFlash = 1;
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
        burst(nx, ny, '#FBBF24', 12);
      }

      addRing(nx, ny, ringColor, ateBonus ? 1.5 : 1);
      state.pulse = 1;
      if (cb.onEat) cb.onEat({ bonus: !!ateBonus, type: eating ? eatenType : 'bonus', wrong: eatWrong });

      // Win conditions are checked after the bite so the HUD, the eat
      // sound and the score popup are never skipped.
      if (eating) {
        if (state.mode.winScore && state.score >= state.mode.winScore) { emitHud(); return gameOver('win'); }
        if (state.mode.treasure && state.foodEaten >= TREASURE_GOAL) { emitHud(); return gameOver('win'); }
        if (!state.food) { emitHud(); return gameOver('clear'); } // the board is full
      }
    } else {
      state.snake.pop();
      const skin = SKINS[state.skin];
      if (skin && skin.trail) {
        const tail = state.prevSnake[state.prevSnake.length - 1];
        addTrail(tail.x, tail.y, skin.trail);
      }
    }

    if (state.bonus && state.elapsed >= state.bonus.expires) state.bonus = null;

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
      mode: state.mode.id,
      speed: state.speedSetting,
      boardTheme: state.boardTheme,
      skin: state.skin,
      comboFrac: state.comboTimer > 0 ? state.comboTimer / COMBO_WINDOW : 0,
      targetColor: state.mode.colorRush ? RUSH_NAMES[state.targetColor] : null,
      treasureLeft: state.mode.treasure ? Math.max(0, TREASURE_GOAL - state.foodEaten) : null
    });
  }

  function gameOver(reason) {
    if (state.over) return;
    const won = reason === 'win' || reason === 'clear';
    state.over = true;
    state.running = false;
    state.shake = (state.fx === 'low' || won) ? 0 : 1;
    state.deathWave = won ? 0 : 1;
    // Confetti for any win, and for a run that beat the stored best
    state.celebrate = (won || (cb.getBest && state.score > cb.getBest() && state.score > 0)) ? 2.5 : 0;
    // Body burst: one spark per remaining segment
    const skin = SKINS[state.skin] || SKINS.neon;
    const vyMin = won ? BURST_VY_MIN : DEATH_VY_MIN, vySpread = won ? BURST_VY_SPREAD : DEATH_VY_SPREAD;
    for (const seg of state.snake) {
      if (Math.random() < 0.8) addParticle(seg.x, seg.y, '✦', skin.particle, vyMin - Math.random() * vySpread);
    }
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
  let timeHudAcc = 0;

  function hasEffects() {
    return state.particles.length > 0 || state.rings.length > 0 || state.trail.length > 0 ||
      !!state.eatGhost || state.pulse > 0 || state.shake > 0 || state.levelFlash > 0 ||
      state.deathWave > 0 || state.themeFade > 0 || state.celebrate > 0;
  }

  function scheduleLoop(resetClock) {
    if (state.destroyed || state.rafId || state.paused || (!state.running && !hasEffects())) return;
    // Anchor to the current clock on start/resume. The next rAF timestamp
    // is then one normal frame later instead of replaying the whole pause.
    if (resetClock) state.lastTs = typeof performance !== 'undefined' ? performance.now() : 0;
    state.rafId = requestAnimationFrame(loop);
  }

  function cancelLoop() {
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = 0;
    state.lastTs = 0;
  }

  function loop(ts) {
    state.rafId = 0;
    if (state.destroyed) return;
    if (!state.lastTs) state.lastTs = ts;
    let dt = (ts - state.lastTs) / 1000;
    state.lastTs = ts;
    if (dt < 0) dt = 0;
    if (dt > 0.1) dt = 0.1;

    if (state.running && !state.paused && !state.over) {
      state.elapsed += dt;
      if (state.mode.timeLimit) {
        state.timeLeft = state.mode.timeLimit - state.elapsed;
        if (state.timeLeft <= 0) { state.timeLeft = 0; emitHud(); gameOver('time'); }
        else {
          timeHudAcc += dt;
          if (timeHudAcc >= 0.25) { timeHudAcc = 0; emitHud(); }
        }
      }
      if (!state.over) {
        if (state.bonus && state.elapsed >= state.bonus.expires) state.bonus = null;
        state.acc += dt * 1000;
        let guard = 0;
        while (state.acc >= state.stepMs && guard++ < 5) {
          state.acc -= state.stepMs;
          step();
          if (state.over) break;
        }
        // Defensive clamp after an unusually slow frame: never enter a
        // spiral where each frame tries to repay an unbounded backlog.
        if (state.acc > state.stepMs * 2) state.acc = state.stepMs * 2;
      }
    }

    // All motion is driven by dt, so effects look the same at any
    // refresh rate; a paused game freezes them in place.
    if (!state.paused) {
      state.clock += dt;

      for (const p of state.particles) { p.life -= dt; p.y += p.vy * dt; }
      state.particles = state.particles.filter(p => p.life > 0);
      for (const r of state.rings) r.life -= dt;
      state.rings = state.rings.filter(r => r.life > 0);
      for (const t of state.trail) t.life -= dt;
      state.trail = state.trail.filter(t => t.life > 0);
      if (state.eatGhost) {
        state.eatGhost.life -= dt;
        if (state.eatGhost.life <= 0) state.eatGhost = null;
      }

      state.pulse = Math.max(0, state.pulse - dt * 2.4);
      state.shake = Math.max(0, state.shake - dt * 1.6);
      state.levelFlash = Math.max(0, state.levelFlash - dt * 1.4);
      state.deathWave = Math.max(0, state.deathWave - dt * 0.9);
      state.themeFade = Math.max(0, state.themeFade - dt * 2.2);

      // Victory confetti
      if (state.over && state.celebrate > 0) {
        state.celebrate -= dt;
        const drops = state.fx === 'low' ? 1 : 2;
        for (let i = 0; i < drops; i++) {
          const x = Math.random() * state.grid;
          addParticle(x, -0.5, ['✦', '✧', '★'][Math.floor(Math.random() * 3)], ['#FDE68A', '#22D3EE', '#F0ABFC'][Math.floor(Math.random() * 3)], CONFETTI_VY);
        }
      }
    }

    render(state.clock);
    scheduleLoop(false);
  }

  /* ---------- Rendering ---------- */
  function hexLerp(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
    const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
    const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function segColor(skin, i, len, time) {
    if (skin.rainbow) {
      const hue = (i * 26 + time * 25) % 360;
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

  function glowStrength() {
    return state.fx === 'low' ? 0 : state.fx === 'medium' ? 8 : 16;
  }

  function easeOutBack(t) {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  /* Per-theme background atmosphere painted under everything else. */
  function renderPattern(theme, time, layerAlpha) {
    const t = theme;
    switch (t.pattern) {
      case 'scanlines':
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        for (let y = 0; y < LOGICAL; y += 4) ctx.fillRect(0, y, LOGICAL, 1);
        break;
      case 'stars': {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        const seedCount = 42;
        for (let i = 0; i < seedCount; i++) {
          const sx = ((i * 173.3) % 600), sy = ((i * 97.7) % 600);
          const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.8 + i));
          ctx.globalAlpha = tw * layerAlpha;
          ctx.fillRect(sx, sy, 2, 2);
        }
        break;
      }
      case 'embers': {
        const grd = ctx.createLinearGradient(0, LOGICAL, 0, LOGICAL * 0.55);
        grd.addColorStop(0, 'rgba(249,115,22,0.35)');
        grd.addColorStop(1, 'rgba(249,115,22,0)');
        ctx.fillStyle = grd;
        ctx.fillRect(0, LOGICAL * 0.55, LOGICAL, LOGICAL * 0.45);
        ctx.fillStyle = 'rgba(253,224,71,0.5)';
        for (let i = 0; i < 7; i++) {
          const ex = (i * 89 + Math.sin(time * 0.6 + i * 2) * 24 + 300) % 600;
          const ey = LOGICAL - ((time * 26 + i * 83) % 220);
          ctx.globalAlpha = Math.max(0, 1 - (LOGICAL - ey) / 220) * 0.8 * layerAlpha;
          ctx.fillRect(ex, ey, 3, 3);
        }
        break;
      }
      case 'cyber': {
        const grd = ctx.createLinearGradient(0, 0, LOGICAL, LOGICAL);
        grd.addColorStop(0, 'rgba(244,114,182,0.10)');
        grd.addColorStop(0.5, 'rgba(34,211,238,0.10)');
        grd.addColorStop(1, 'rgba(168,85,247,0.12)');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, LOGICAL, LOGICAL);
        break;
      }
      default: break; // 'none'
    }
    ctx.globalAlpha = layerAlpha;
  }

  /* Static board layers do not change between frames. Cache them so a
     28×28 LCD board does not redraw hundreds of checker/grid rectangles
     at 60–144 fps on a budget phone. Animated atmosphere stays live. */
  function boardCacheKey(theme) {
    return [state.grid, state.showGrid, theme.bg1, theme.bg2, theme.grid, theme.gridStrong, theme.frame, theme.pattern].join('|');
  }

  function drawBoardBase(target, theme) {
    const g = state.grid, cell = LOGICAL / g;
    const boardGrad = target.createLinearGradient(0, 0, 0, LOGICAL);
    boardGrad.addColorStop(0, theme.bg1);
    boardGrad.addColorStop(1, theme.bg2);
    target.globalAlpha = 1;
    target.fillStyle = boardGrad;
    target.fillRect(0, 0, LOGICAL, LOGICAL);

    target.fillStyle = theme.bg1;
    target.globalAlpha = 0.45;
    for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) {
      if ((x + y) % 2 === 0) target.fillRect(x * cell, y * cell, cell, cell);
    }
    target.globalAlpha = 1;

    if (state.showGrid) {
      if (theme.pattern === 'scanlines' && theme.frame === 'lcd') {
        target.strokeStyle = theme.grid;
        target.lineWidth = 1;
        for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) {
          if ((x + y) % 2 === 0) target.strokeRect(x * cell + 0.5, y * cell + 0.5, cell, cell);
        }
      } else {
        target.strokeStyle = theme.grid;
        target.lineWidth = 1;
        target.beginPath();
        for (let i = 1; i < g; i++) {
          target.moveTo(i * cell, 0); target.lineTo(i * cell, LOGICAL);
          target.moveTo(0, i * cell); target.lineTo(LOGICAL, i * cell);
        }
        target.stroke();
        target.strokeStyle = theme.gridStrong || theme.grid;
        target.lineWidth = 2;
        target.strokeRect(1, 1, LOGICAL - 2, LOGICAL - 2);
      }
    }
  }

  function getBoardCache(theme) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const key = boardCacheKey(theme);
    if (boardCaches.has(key)) return boardCaches.get(key);
    const layer = document.createElement('canvas');
    layer.width = LOGICAL; layer.height = LOGICAL;
    const target = layer.getContext('2d');
    if (!target) return null;
    drawBoardBase(target, theme);
    boardCaches.set(key, layer);
    while (boardCaches.size > 2) boardCaches.delete(boardCaches.keys().next().value);
    return layer;
  }

  /* Paints one complete board look: cached base, atmosphere and grid. */
  function paintBoard(theme, time, layerAlpha) {
    ctx.save();
    ctx.globalAlpha = layerAlpha;
    const cached = getBoardCache(theme);
    if (cached) ctx.drawImage(cached, 0, 0, LOGICAL, LOGICAL);
    else drawBoardBase(ctx, theme);
    renderPattern(theme, time, layerAlpha);
    ctx.restore();
  }

  /* Draws one food item at its cell, scaled by `pulse`. */
  function drawFood(f, pulse) {
    const cell = LOGICAL / state.grid;
    const fx = (f.x + 0.5) * cell, fy = (f.y + 0.5) * cell;
    const theme = activeTheme();
    const def = FOODS[f.type] || FOODS.apple;
    const rush = state.mode.colorRush && f.color !== null && f.color !== undefined;

    ctx.save();
    if (glowStrength() > 0) { ctx.shadowColor = theme.foodGlow; ctx.shadowBlur = glowStrength(); }

    if (rush) {
      // Colored rush orb with ring
      const R = cell * 0.36 * pulse;
      const col = RUSH_COLORS[f.color];
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(fx, fy, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = cell * 0.06;
      ctx.beginPath(); ctx.arc(fx, fy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(fx - R * 0.35, fy - R * 0.35, R * 0.3, 0, Math.PI * 2); ctx.fill();
    } else if (def.draw === 'golden') {
      const R = cell * 0.40 * pulse;
      const grad = ctx.createRadialGradient(fx - R * 0.35, fy - R * 0.4, R * 0.15, fx, fy, R);
      grad.addColorStop(0, '#FFFBEA'); grad.addColorStop(0.45, '#FDE047'); grad.addColorStop(1, '#B45309');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(fx, fy, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#92400E'; ctx.lineWidth = cell * 0.05; ctx.stroke();
      ctx.strokeStyle = '#78350F'; ctx.lineWidth = cell * 0.05;
      ctx.beginPath(); ctx.moveTo(fx, fy - R); ctx.quadraticCurveTo(fx + cell * 0.1, fy - R - cell * 0.22, fx + cell * 0.26, fy - R - cell * 0.18); ctx.stroke();
    } else if (def.draw === 'rainbow') {
      const R = cell * 0.38 * pulse;
      const grad = ctx.createLinearGradient(fx - R, fy - R, fx + R, fy + R);
      grad.addColorStop(0, '#F43F5E'); grad.addColorStop(0.25, '#F97316'); grad.addColorStop(0.45, '#FDE047');
      grad.addColorStop(0.65, '#4ADE80'); grad.addColorStop(0.85, '#38BDF8'); grad.addColorStop(1, '#A78BFA');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(fx, fy, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = cell * 0.06; ctx.stroke();
    } else if (def.emoji) {
      ctx.font = Math.max(6, Math.floor(cell * (f.type === 'diamond' ? 0.78 : 0.7) * pulse)) + 'px serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(def.emoji, fx, fy + 1);
    }
    ctx.restore();
  }

  /* Four-point sparkle orbiting the high-value foods. */
  function drawTwinkle(fx, fy, cell, time) {
    if (state.fx === 'low') return;
    const a = time * 1.6;
    const tx = fx + Math.cos(a) * cell * 0.42, ty = fy + Math.sin(a) * cell * 0.42;
    const tw = Math.abs(Math.sin(time * 6));
    const s = cell * (0.1 + 0.07 * tw);
    const q = s * 0.28;
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.45 * tw;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(tx, ty - s); ctx.lineTo(tx + q, ty - q);
    ctx.lineTo(tx + s, ty); ctx.lineTo(tx + q, ty + q);
    ctx.lineTo(tx, ty + s); ctx.lineTo(tx - q, ty + q);
    ctx.lineTo(tx - s, ty); ctx.lineTo(tx - q, ty - q);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function renderFood(time) {
    const cell = LOGICAL / state.grid;
    const f = state.food;
    if (f) {
      // Pop in when spawned, then breathe; a bite gives a brief kick
      const age = state.clock - (f.spawnAt === undefined ? -10 : f.spawnAt);
      const pop = easeOutBack(Math.min(1, Math.max(0, age / 0.28)));
      drawFood(f, (1 + Math.sin(time * 5) * 0.12 + state.pulse * 0.3) * pop);

      const def = FOODS[f.type] || FOODS.apple;
      const rush = state.mode.colorRush && f.color !== null && f.color !== undefined;
      if (!rush && pop >= 1 && (def.pts >= 30 || def.special)) {
        drawTwinkle((f.x + 0.5) * cell, (f.y + 0.5) * cell, cell, time);
      }
    }
    // The bite is resolved one step before the head is drawn over the
    // cell, so the eaten food keeps shrinking there until it arrives.
    const ghost = state.eatGhost;
    if (ghost) {
      const k = Math.max(0, ghost.life / ghost.max);
      drawFood(ghost.food, k * k);
    }
  }

  function renderBody(time, alpha) {
    const skin = SKINS[state.skin] || SKINS.neon;
    const cell = LOGICAL / state.grid;
    const g = state.grid;
    const len = state.snake.length;
    const prev = state.prevSnake && state.prevSnake.length ? state.prevSnake : state.snake;
    const glow = glowStrength();
    // Sheen sweep position 0..1 along the snake
    const sheen = (time * 0.55) % 1.6 - 0.3;

    /* One segment at grid position (gx, gy) — fractional while the
       snake is sliding between cells. */
    function drawSegment(gx, gy, i) {
      const idxNorm = len <= 1 ? 0 : i / (len - 1);
      const pad = cell * (i === 0 ? 0.06 : 0.10);
      const size = cell - pad * 2;
      const x = gx * cell + pad, y = gy * cell + pad;
      const r = cell * (i === 0 ? 0.32 : 0.26);

      ctx.save();

      // Gradient body: color shifts along length (galaxy/rainbow handled specially)
      let fillStyle = i === 0 ? skin.head : segColor(skin, i, len, time);
      if (skin.fx === 'galaxy' || skin.fx === 'gradient') {
        const segGrad = ctx.createLinearGradient(x, y, x + size, y + size);
        segGrad.addColorStop(0, hexLerp(skin.from, skin.to, idxNorm));
        segGrad.addColorStop(1, hexLerp(skin.from, skin.to, Math.min(1, idxNorm + 0.35)));
        fillStyle = segGrad;
      } else if (skin.fx === 'chrome') {
        const segGrad = ctx.createLinearGradient(x, y, x, y + size);
        if (i === 0) { segGrad.addColorStop(0, '#FFFFFF'); segGrad.addColorStop(0.5, skin.from); segGrad.addColorStop(1, '#64748B'); }
        else { segGrad.addColorStop(0, '#E2E8F0'); segGrad.addColorStop(0.5, hexLerp(skin.from, skin.to, idxNorm)); segGrad.addColorStop(1, '#1E293B'); }
        fillStyle = segGrad;
      } else if (skin.fx === 'lava') {
        const pulseAmt = 1 + Math.sin(time * 3.2 - i * 0.5) * 0.12;
        const segGrad = ctx.createRadialGradient(x + size / 2, y + size / 2, size * 0.1, x + size / 2, y + size / 2, size * 0.75);
        segGrad.addColorStop(0, '#FDE68A');
        segGrad.addColorStop(0.35, skin.from);
        segGrad.addColorStop(1, skin.to);
        fillStyle = segGrad;
        ctx.globalAlpha = Math.max(0.75, Math.min(1, pulseAmt * 0.8));
      }

      if (i === 0 && glow > 0) { ctx.shadowColor = skin.glow; ctx.shadowBlur = glow + 4; }
      else if (skin.fx === 'electric' && glow > 0) { ctx.shadowColor = skin.glow; ctx.shadowBlur = glow; }

      ctx.fillStyle = fillStyle;
      roundRect(x, y, size, size, r);
      ctx.fill();

      // Rim light for skins that would otherwise vanish into the board
      if (skin.outline) {
        ctx.strokeStyle = skin.outline;
        ctx.lineWidth = Math.max(1, cell * 0.05);
        roundRect(x, y, size, size, r);
        ctx.stroke();
      }

      // Pulsing skins: a soft highlight wave travels down the body
      if (skin.fx === 'pulsing') {
        ctx.globalAlpha = (Math.sin(time * 3.2 - i * 0.5) + 1) * 0.11;
        ctx.fillStyle = '#FFFFFF';
        roundRect(x, y, size, size, r);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Sheen / chrome sweep highlight band
      if ((skin.fx === 'sheen' || skin.fx === 'chrome') && glow > 0) {
        const band = (sheen - idxNorm + 1.6) % 1.6;
        if (band < 0.32 && band > 0) {
          ctx.globalAlpha = 0.5 * (1 - band / 0.32);
          ctx.fillStyle = '#FFFFFF';
          roundRect(x + size * 0.14, y + size * 0.14, size * 0.28, size * 0.72, r);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      // Electric arc flicker on some segments
      if (skin.fx === 'electric' && ((i * 7 + Math.floor(time * 6)) % 11) === 0 && glow > 0) {
        ctx.strokeStyle = '#E0F2FE'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + size * 0.15, y + size * (0.3 + Math.random() * 0.4));
        ctx.lineTo(x + size * 0.45, y + size * (0.3 + Math.random() * 0.4));
        ctx.lineTo(x + size * 0.75, y + size * (0.3 + Math.random() * 0.4));
        ctx.stroke();
      }

      ctx.restore();

      if (i === 0) drawEyes(gx, gy, cell, skin, time);
    }

    for (let i = len - 1; i >= 0; i--) {
      const s = state.snake[i];
      const p = prev[i] || s;
      // Slide from the previous cell to the current one. A gap of more
      // than one cell means the segment crossed an edge (wrap-around).
      let px = p.x, py = p.y;
      const ddx = s.x - p.x, ddy = s.y - p.y;
      if (ddx > 1) px += g; else if (ddx < -1) px -= g;
      if (ddy > 1) py += g; else if (ddy < -1) py -= g;
      const gx = px + (s.x - px) * alpha;
      const gy = py + (s.y - py) * alpha;

      drawSegment(gx, gy, i);
      // While wrapping, the part leaving one edge re-enters on the other
      if (gx < 0) drawSegment(gx + g, gy, i);
      else if (gx > g - 1) drawSegment(gx - g, gy, i);
      if (gy < 0) drawSegment(gx, gy + g, i);
      else if (gy > g - 1) drawSegment(gx, gy - g, i);
    }
  }

  /* Fading motes left behind by trail skins. */
  function renderTrail() {
    if (!state.trail.length) return;
    const cell = LOGICAL / state.grid;
    for (const t of state.trail) {
      const a = Math.max(0, t.life / t.max);
      ctx.globalAlpha = a * 0.7;
      ctx.fillStyle = t.color === 'rainbow'
        ? 'hsl(' + ((t.hue + state.clock * 120) % 360) + ',90%,62%)'
        : t.color;
      ctx.beginPath();
      ctx.arc((t.x + 0.5) * cell, (t.y + 0.5) * cell, cell * (0.06 + 0.1 * a), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* Expanding rings that mark each bite. */
  function renderRings() {
    if (!state.rings.length) return;
    const cell = LOGICAL / state.grid;
    for (const r of state.rings) {
      const k = 1 - Math.max(0, r.life / r.max); // 0 → 1 as the ring expands
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = cell * 0.09 * (1 - k * 0.6);
      ctx.beginPath();
      ctx.arc((r.x + 0.5) * cell, (r.y + 0.5) * cell, cell * (0.35 + k * 0.9 * r.strength), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawEyes(gx, gy, cell, skin, time) {
    const cx = (gx + 0.5) * cell, cy = (gy + 0.5) * cell;
    const dx = state.dir.x, dy = state.dir.y;
    const eyeOffset = cell * 0.19, baseR = cell * 0.115;
    const blink = (Math.sin(time * 1.7) > 0.985) ? 0.18 : 1; // occasional blink
    const px = dy, py = -dx;
    const fwd = cell * 0.10;
    for (const side of [-1, 1]) {
      const ex = cx + px * eyeOffset * side + dx * fwd;
      const ey = cy + py * eyeOffset * side + dy * fwd;
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath(); ctx.ellipse(ex, ey, baseR, baseR * blink, 0, 0, Math.PI * 2); ctx.fill();
      if (blink > 0.5) {
        ctx.fillStyle = skin.eye;
        ctx.beginPath(); ctx.arc(ex + dx * baseR * 0.45, ey + dy * baseR * 0.45, baseR * 0.52, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(ex + dx * baseR * 0.45 - baseR * 0.15, ey + dy * baseR * 0.45 - baseR * 0.15, baseR * 0.16, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Head rotation indicator: small tongue flick when facing right/left occasionally
    if (Math.sin(time * 2.3) > 0.96 && (dx !== 0 || dy !== 0)) {
      ctx.strokeStyle = '#FB7185'; ctx.lineWidth = cell * 0.05; ctx.lineCap = 'round';
      const tx = cx + dx * cell * 0.46, ty = cy + dy * cell * 0.46;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + dx * cell * 0.22 + px * cell * 0.06 * Math.sin(time * 22), ty + dy * cell * 0.22 + py * cell * 0.06 * Math.sin(time * 22)); ctx.stroke();
    }
  }

  function render(time) {
    const g = state.grid, cell = LOGICAL / g;
    const skin = SKINS[state.skin] || SKINS.neon;
    const theme = activeTheme();

    ctx.save();
    // Clear the overscan area too, so screen shake never leaves trails.
    ctx.fillStyle = theme.bg1;
    ctx.fillRect(-16, -16, LOGICAL + 32, LOGICAL + 32);
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 10 * state.shake, (Math.random() - 0.5) * 10 * state.shake);
    }

    // Board look — cross-fades from the previous theme when it changes
    if (state.themeFade > 0 && state.prevTheme) {
      paintBoard(state.prevTheme, time, 1);
      paintBoard(theme, time, 1 - state.themeFade);
    } else {
      paintBoard(theme, time, 1);
    }

    // Obstacles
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

    // Trail, food + bonus
    renderTrail();
    renderFood(time);

    if (state.bonus) {
      const bx = (state.bonus.x + 0.5) * cell, by = (state.bonus.y + 0.5) * cell;
      const remaining = Math.max(0, state.bonus.expires - state.elapsed);
      const frac = remaining / 7;
      const bpulse = 1 + Math.sin(time * 6) * 0.15;
      ctx.save();
      if (glowStrength() > 0) { ctx.shadowColor = '#FBBF24'; ctx.shadowBlur = glowStrength() + 4; }
      ctx.font = Math.floor(cell * 0.72 * bpulse) + 'px serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('⭐', bx, by + 1);
      ctx.restore();
      ctx.strokeStyle = 'rgba(251,191,36,0.9)';
      ctx.lineWidth = Math.max(2, cell * 0.06);
      ctx.beginPath();
      ctx.arc(bx, by, cell * 0.44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
    }

    // Snake — while a run is live each segment slides between cells
    const sliding = state.smooth && state.running && !state.over;
    const alpha = sliding ? Math.min(1, Math.max(0, state.acc / state.stepMs)) : 1;
    renderBody(time, alpha);

    renderRings();

    // Particles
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

    // Level-up ring flash
    if (state.levelFlash > 0) {
      const head = state.snake[0];
      const hx = (head.x + 0.5) * cell, hy = (head.y + 0.5) * cell;
      const rr = (1 - state.levelFlash) * cell * 4 + cell;
      ctx.save();
      ctx.globalAlpha = state.levelFlash;
      ctx.strokeStyle = skin.head;
      ctx.lineWidth = cell * 0.14;
      if (glowStrength() > 0) { ctx.shadowColor = skin.glow; ctx.shadowBlur = glowStrength(); }
      ctx.beginPath(); ctx.arc(hx, hy, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Death vignette
    if (state.over && state.deathWave > 0) {
      ctx.save();
      ctx.globalAlpha = state.deathWave * 0.45;
      ctx.fillStyle = '#F87171';
      ctx.fillRect(-16, -16, LOGICAL + 32, LOGICAL + 32);
      ctx.restore();
    }

    ctx.restore();
  }

  function start() {
    if (state.destroyed) return;
    reset();
    state.running = true;
    state.paused = false;
    emitHud();
    scheduleLoop(true);
  }

  function pauseToggle() {
    if (!state.running || state.over) return state.paused;
    state.paused = !state.paused;
    if (state.paused) { state.dirQueue = []; cancelLoop(); }
    else scheduleLoop(true);
    return state.paused;
  }

  function setPaused(value) {
    if (!state.running || state.over) return;
    const next = !!value;
    if (state.paused === next) return;
    state.paused = next;
    if (next) { state.dirQueue = []; cancelLoop(); }
    else scheduleLoop(true);
  }

  function destroy() {
    state.destroyed = true;
    state.running = false;
    state.paused = false;
    cancelLoop();
    boardCaches.clear();
    state.particles = []; state.rings = []; state.trail = []; state.eatGhost = null;
  }

  function configure(opts) {
    if (state.destroyed) return;
    opts = opts || {};
    const before = activeTheme();

    if (opts.mode) state.mode = MODES.find(m => m.id === opts.mode) || MODES[0];
    if (opts.boardSize) state.grid = Math.max(10, Math.min(32, opts.boardSize | 0));
    if (opts.speed) {
      state.speedSetting = Math.min(10, Math.max(1, opts.speed | 0));
      // Takes effect immediately, even mid-run
      state.baseStepMs = speedToMs(Math.min(10, Math.max(1, state.speedSetting + (state.mode.speedBonus || 0))));
      setStepMs(currentStepMs());
    }
    if (opts.skin && SKINS[opts.skin]) state.skin = opts.skin;
    if (opts.food) state.foodChoice = FOODS[opts.food] ? opts.food : 'random';
    if (opts.grid !== undefined) state.showGrid = !!opts.grid;
    if (opts.smooth !== undefined) state.smooth = !!opts.smooth;
    if (opts.fx && ['low', 'medium', 'full'].indexOf(opts.fx) !== -1) state.fx = opts.fx;
    if (opts.boardTheme) state.boardTheme = BOARD_THEMES[opts.boardTheme] ? opts.boardTheme : 'dark-arcade';
    if (opts.customColors) {
      state.customColors = {
        bg1: opts.customColors.bg1 || '#0D1526',
        bg2: opts.customColors.bg2 || '#101B30',
        grid: opts.customColors.grid || 'auto'
      };
    }
    // Mode-forced theme (Classic Nokia) wins over user choice
    if (state.mode && state.mode.theme) state.boardTheme = state.mode.theme;

    // Cross-fade whenever the board look actually changes
    const after = activeTheme();
    if (state.fx !== 'low' && (before.bg1 !== after.bg1 || before.bg2 !== after.bg2 || before.grid !== after.grid)) {
      state.prevTheme = before;
      state.themeFade = 1;
    }
    // Idle and paused boards are render-on-demand rather than burning a
    // permanent animation frame. Finished effects may still need to settle.
    if (!state.running || state.paused) {
      render(state.clock);
      if (!state.paused) scheduleLoop(false);
    }
  }

  function isActive() { return state.running && !state.over; }
  function isPaused() { return state.paused; }
  function getState() { return { mode: state.mode.id, score: state.score, over: state.over, running: state.running }; }

  // Initial paint so the board isn't blank behind overlays. No idle rAF
  // is scheduled until a run or a visible effect actually needs one.
  reset();
  state.running = false;
  render(state.clock);

  const api = { start, pauseToggle, setPaused, configure, queueDirection, destroy, isActive, isPaused, getState, MODES, SKINS, BOARD_THEMES, FOODS };
  // Test seam: the live state is exposed only when explicitly requested.
  if (typeof window !== 'undefined' && window.__SNAKE_DEBUG__) api._state = state;
  return api;
}

if (typeof window !== 'undefined') {
  window.createGame = createGame;
  window.MODES = MODES;
  window.SKINS = SKINS;
  window.BOARD_THEMES = BOARD_THEMES;
  window.FOODS = FOODS;
}
