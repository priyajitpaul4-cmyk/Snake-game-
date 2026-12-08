/* ============================================================
   SNAKE ARCADE – engine tests (no dependencies, run with:
     node --test
   ============================================================ */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEngine } = require('./helpers/engine');

/* ---------- helpers ---------- */

function fresh(opts, cbOverrides) {
  const env = loadEngine();
  const events = [];
  const game = env.createGame(env.canvas, Object.assign({
    onHud: (h) => events.push({ type: 'hud', data: h }),
    onEat: (i) => events.push({ type: 'eat', data: i }),
    onLevelUp: (l) => events.push({ type: 'level', data: l }),
    onGameOver: (r) => events.push({ type: 'over', data: r }),
    onBonus: () => events.push({ type: 'bonus' }),
    onCombo: (m) => events.push({ type: 'combo', data: m }),
    getBest: () => 0
  }, cbOverrides || {}));
  if (opts) game.configure(opts);
  game.start();
  env.tick(0); // prime the frame clock (the first frame after start() has dt = 0)
  return {
    env, game, events, st: game._state,
    of: (type) => events.filter((e) => e.type === type).map((e) => e.data)
  };
}

function head(st) { return st.snake[0]; }

/** Put a food item directly in front of the snake's head. */
function placeFood(st, type, color) {
  st.food = { x: head(st).x + st.dir.x, y: head(st).y + st.dir.y, type: type || 'apple', color: color === undefined ? null : color };
}

/** Re-shape the snake on the fly (used for collision scenarios). */
function setSnake(st, cells, dir) {
  st.snake = cells.map((c) => ({ x: c[0], y: c[1] }));
  st.prevSnake = st.snake.map((c) => ({ x: c.x, y: c.y }));
  if (dir) st.dir = { x: dir[0], y: dir[1] };
  st.dirQueue = [];
}

/* ---------- content ---------- */

test('content: 11 modes, 15 skins, 12 board themes + custom, 10 pickable foods', () => {
  const env = loadEngine();
  const modeIds = env.MODES.map((m) => m.id);
  assert.deepEqual(modeIds, [
    'classic', 'wallless', 'speed', 'timeattack', 'survival', 'obstacle', 'endless',
    'nokia', 'colorrush', 'speedrun', 'treasure'
  ]);
  assert.equal(Object.keys(env.SKINS).length, 15);
  assert.equal(Object.keys(env.BOARD_THEMES).length, 13);
  assert.ok(env.BOARD_THEMES.custom, 'custom board theme exists');
  const pickable = Object.keys(env.FOODS).filter((id) => env.FOODS[id].weight > 0);
  assert.equal(pickable.length, 10);

  for (const skin of Object.values(env.SKINS)) {
    for (const key of ['name', 'head', 'from', 'to', 'eye', 'glow', 'fx', 'particle']) {
      assert.ok(skin[key], 'skin ' + skin.name + ' has ' + key);
    }
    assert.match(skin.from, /^#[0-9A-Fa-f]{6}$/, skin.name + '.from is a hex colour');
    assert.match(skin.to, /^#[0-9A-Fa-f]{6}$/, skin.name + '.to is a hex colour');
  }
  for (const theme of Object.values(env.BOARD_THEMES)) {
    for (const key of ['name', 'bg1', 'bg2', 'grid', 'frame', 'foodGlow']) {
      assert.ok(theme[key], 'theme ' + theme.name + ' has ' + key);
    }
  }
});

/* ---------- core loop ---------- */

test('start: three-segment snake in the middle, moving right', () => {
  const { game, st } = fresh();
  assert.equal(game.isActive(), true);
  assert.equal(st.snake.length, 3);
  assert.deepEqual(head(st), { x: 9, y: 10 });
  assert.deepEqual(st.dir, { x: 1, y: 0 });
  assert.equal(st.score, 0);
});

test('movement: one logic step moves the head exactly one cell', () => {
  const { env, game, st } = fresh();
  env.stepOnce(game);
  assert.deepEqual(head(st), { x: 10, y: 10 });
  assert.equal(st.snake.length, 3);
});

test('input: 180° reversal is rejected, two quick turns are queued in order', () => {
  const { env, game, st } = fresh();
  game.queueDirection(-1, 0); // opposite of current direction
  assert.equal(st.dirQueue.length, 0);

  game.queueDirection(0, -1); // up
  game.queueDirection(-1, 0); // left (legal after up)
  game.queueDirection(0, 1);  // third input is dropped (queue holds 2)
  assert.equal(st.dirQueue.length, 2);

  env.stepOnce(game);
  assert.deepEqual(st.dir, { x: 0, y: -1 });
  env.stepOnce(game);
  assert.deepEqual(st.dir, { x: -1, y: 0 });
});

test('input: directions are ignored before the run starts', () => {
  const env = loadEngine();
  const game = env.createGame(env.canvas, {});
  game.queueDirection(0, -1);
  assert.equal(game._state.dirQueue.length, 0);
});

test('classic: hitting a wall ends the run', () => {
  const { env, game, st, of } = fresh({ mode: 'classic' });
  for (let i = 0; i < 40 && !st.over; i++) env.stepOnce(game);
  assert.equal(st.over, true);
  assert.equal(of('over').length, 1);
  assert.equal(of('over')[0].reason, 'wall');
  assert.equal(game.isActive(), false);
});

test('wall-less: the snake wraps around the edges', () => {
  const { env, game, st } = fresh({ mode: 'wallless' });
  for (let i = 0; i < 12; i++) env.stepOnce(game);
  assert.equal(st.over, false);
  assert.deepEqual(head(st), { x: 1, y: 10 });
});

test('collision: running into the snake\'s own body ends the run', () => {
  const { env, game, st, of } = fresh();
  setSnake(st, [[5, 5], [4, 5], [4, 6], [5, 6], [6, 6], [6, 5]], [0, 1]);
  st.food = null;
  env.stepOnce(game);
  assert.equal(st.over, true);
  assert.equal(of('over')[0].reason, 'self');
});

test('obstacle mode: blocks are generated and are deadly', () => {
  const { env, game, st, of } = fresh({ mode: 'obstacle' });
  assert.ok(st.obstacles.size >= 10, 'obstacles were placed');

  const free = (x, y) => !st.obstacles.has(x + ',' + y);
  const target = [...st.obstacles]
    .map((k) => k.split(',').map(Number))
    .find(([x, y]) => x >= 3 && free(x - 1, y) && free(x - 2, y) && free(x - 3, y));
  assert.ok(target, 'found an obstacle with a clear run-up');

  setSnake(st, [[target[0] - 1, target[1]], [target[0] - 2, target[1]], [target[0] - 3, target[1]]], [1, 0]);
  st.food = null;
  env.stepOnce(game);
  assert.equal(of('over')[0].reason, 'obstacle');
});

/* ---------- eating, scoring, combos ---------- */

test('eating: score, length and the eat event all reflect the food that was eaten', () => {
  const { env, game, st, of } = fresh();
  env.setRandom(() => 0.99); // next spawn resolves to a non-apple food
  placeFood(st, 'apple');
  env.stepOnce(game);

  assert.equal(st.score, 10);
  assert.equal(st.foodEaten, 1);
  assert.equal(st.snake.length, 4);
  assert.deepEqual(of('eat'), [{ bonus: false, type: 'apple', wrong: false }]);
  assert.ok(st.food && st.food.x !== head(st).x - st.dir.x, 'a new food was spawned');
});

test('combo: eating again inside the combo window raises the multiplier', () => {
  const { env, game, st, of } = fresh();
  env.setRandom(() => 0.99);
  placeFood(st, 'apple'); env.stepOnce(game);
  placeFood(st, 'apple'); env.stepOnce(game);

  assert.equal(st.comboStreak, 2);
  assert.equal(st.comboMult, 2);
  assert.equal(st.score, 30); // 10 + 10×2
  assert.deepEqual(of('combo'), [2]);
});

test('combo: the multiplier resets once the window closes', () => {
  const { env, game, st } = fresh({ mode: 'wallless' });
  env.setRandom(() => 0.99);
  placeFood(st, 'apple'); env.stepOnce(game);
  assert.equal(st.comboStreak, 1);
  env.advance(3000); // 3 s > 2.6 s combo window
  assert.equal(st.comboMult, 1);
  assert.equal(st.comboStreak, 0);
});

test('levelling: every five foods speeds the snake up', () => {
  const { env, game, st, of } = fresh();
  env.setRandom(() => 0.99);
  const before = st.stepMs;
  for (let i = 0; i < 5; i++) { placeFood(st, 'apple'); env.stepOnce(game); }
  assert.equal(st.level, 2);
  assert.deepEqual(of('level'), [2]);
  assert.ok(st.stepMs < before, 'step time dropped');
});

test('bonus star: worth 50 × combo and counted', () => {
  const { env, game, st, of } = fresh();
  st.food = null;
  st.bonus = { x: head(st).x + 1, y: head(st).y, expires: st.elapsed + 7 };
  env.stepOnce(game);
  assert.equal(st.score, 50);
  assert.equal(st.bonusCollected, 1);
  assert.equal(st.bonus, null);
  assert.deepEqual(of('eat'), [{ bonus: true, type: 'bonus', wrong: false }]);
});

test('bonus star: appears after six foods and expires after seven seconds', () => {
  const { env, game, st, of } = fresh();
  env.setRandom(() => 0.99);
  for (let i = 0; i < 6; i++) { placeFood(st, 'apple'); env.stepOnce(game); }
  assert.ok(st.bonus, 'bonus star spawned');
  assert.equal(of('bonus').length, 1);

  // steer away from the star, then wait for it to expire
  st.bonus = { x: 0, y: 0, expires: st.elapsed + 1 };
  setSnake(st, [[10, 10], [9, 10], [8, 10]], [1, 0]);
  env.advance(1500);
  assert.equal(st.bonus, null);
});

test('foods: each type scores as advertised', () => {
  const expected = { apple: 10, golden: 30, strawberry: 15, cherry: 15, diamond: 50, star: 20, orb: 25, rainbow: 40, coin: 25 };
  for (const [type, pts] of Object.entries(expected)) {
    const { env, game, st, of } = fresh();
    env.setRandom(() => 0.99);
    placeFood(st, type);
    env.stepOnce(game);
    assert.equal(st.score, pts, type + ' is worth ' + pts);
    assert.equal(of('eat')[0].type, type);
  }
});

test('foods: mystery box pays between 10 and 160', () => {
  for (let i = 0; i < 40; i++) {
    const { env, game, st, of } = fresh();
    placeFood(st, 'mystery');
    env.stepOnce(game);
    assert.ok(st.score >= 10 && st.score <= 160, 'mystery paid ' + st.score);
    assert.equal(of('eat')[0].type, 'mystery');
  }
});

test('foods: the favourite-food setting restricts spawns', () => {
  const { env, game, st } = fresh({ food: 'diamond' });
  env.setRandom(() => 0.5);
  placeFood(st, 'apple');
  env.stepOnce(game);
  assert.equal(st.food.type, 'diamond');
});

/* ---------- modes ---------- */

test('color rush: wrong colour costs points and the combo, right colour scores', () => {
  const { env, game, st, of } = fresh({ mode: 'colorrush' });
  const target = st.targetColor;

  placeFood(st, 'rush', (target + 1) % 3);
  env.stepOnce(game);
  assert.equal(st.score, 0);
  assert.equal(st.comboMult, 1);
  assert.deepEqual(of('eat')[0], { bonus: false, type: 'rush', wrong: true });

  placeFood(st, 'rush', st.targetColor);
  env.stepOnce(game);
  assert.equal(st.score, 20);
  assert.equal(of('eat')[1].wrong, false);
});

test('speed run: reaching 150 points wins the run', () => {
  const { env, game, st, of } = fresh({ mode: 'speedrun' });
  st.score = 140;
  placeFood(st, 'apple');
  env.stepOnce(game);
  assert.equal(st.score, 150);
  assert.equal(st.over, true);
  assert.equal(of('over')[0].reason, 'win');
  assert.equal(of('eat').length, 1, 'the final bite still reports an eat');
});

test('treasure hunt: only chests spawn and the tenth chest completes the hunt', () => {
  const { env, game, st, of } = fresh({ mode: 'treasure' });
  env.setRandom(() => 0.99);
  for (let i = 0; i < 10 && !st.over; i++) { placeFood(st, 'treasure'); env.stepOnce(game); }

  assert.equal(of('eat').length, 10);
  assert.ok(of('eat').every((e) => e.type === 'treasure'));
  assert.equal(st.over, true);
  assert.equal(of('over')[0].reason, 'win');
  // 70 points per chest, scaled by the combo multiplier built up on the way
  let expected = 0;
  for (let streak = 1; streak <= 10; streak++) expected += 70 * Math.min(5, 1 + Math.floor(streak / 2));
  assert.equal(st.score, expected);
  assert.equal(of('hud').at(-1).treasureLeft, 0);
});

test('time attack: the clock runs out after 60 seconds', () => {
  const { env, game, st, of } = fresh({ mode: 'timeattack' });
  for (let i = 0; i < 760; i++) env.tick(40); // 30.4 s
  assert.equal(st.over, false);
  assert.equal(of('hud').at(-1).timeLeft, 30);
  env.advance(31000);
  assert.equal(st.over, true);
  assert.equal(of('over')[0].reason, 'time');
});

test('survival: 1.5× points and no bonus stars', () => {
  const { env, game, st } = fresh({ mode: 'survival' });
  placeFood(st, 'apple');
  env.stepOnce(game);
  assert.equal(st.score, 15);
  for (let i = 0; i < 6; i++) { placeFood(st, 'apple'); env.stepOnce(game); }
  assert.equal(st.bonus, null);
});

test('nokia: the mode forces the LCD board and runs slower', () => {
  const classic = fresh({ mode: 'classic', speed: 4 });
  const nokia = fresh({ mode: 'nokia', boardTheme: 'ocean', speed: 4 });
  assert.equal(nokia.st.boardTheme, 'lcd');
  assert.ok(nokia.st.stepMs > classic.st.stepMs, 'nokia starts slower');
});

test('filling the board is a win, not a dead end', () => {
  const { env, game, st, of } = fresh({ boardSize: 10 });
  const cells = [];
  for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) cells.push([x, y]);
  const last = cells.pop(); // (9, 9)
  setSnake(st, cells.reverse(), [1, 0]);
  st.food = { x: last[0], y: last[1], type: 'apple', color: null };
  env.stepOnce(game);

  assert.equal(st.snake.length, 100);
  assert.equal(st.over, true);
  assert.equal(of('over')[0].reason, 'clear');
});

/* ---------- pause ---------- */

test('pause: freezes the simulation and resumes cleanly', () => {
  const { env, game, st } = fresh();
  assert.equal(game.pauseToggle(), true);
  const frozen = JSON.stringify(st.snake);
  env.advance(1000);
  assert.equal(JSON.stringify(st.snake), frozen);

  assert.equal(game.pauseToggle(), false);
  env.stepOnce(game);
  assert.notEqual(JSON.stringify(st.snake), frozen);
});

test('pause: setPaused(true) pauses, and pausing a finished game is a no-op', () => {
  const { env, game, st } = fresh();
  game.setPaused(true);
  assert.equal(game.isPaused(), true);
  game.setPaused(false);
  assert.equal(game.isPaused(), false);

  for (let i = 0; i < 40 && !st.over; i++) env.stepOnce(game);
  assert.equal(st.over, true);
  game.setPaused(true);
  assert.equal(game.isPaused(), false);
});

/* ---------- configuration ---------- */

test('configure: applies valid options and falls back on invalid ones', () => {
  const env = loadEngine();
  const game = env.createGame(env.canvas, {});
  const st = game._state;

  game.configure({
    mode: 'speedrun', boardSize: 24, speed: 7, skin: 'rainbow', food: 'coin',
    grid: false, fx: 'medium', boardTheme: 'lava',
    customColors: { bg1: '#123456', bg2: '#654321', grid: 'auto' }
  });
  assert.equal(st.mode.id, 'speedrun');
  assert.equal(st.grid, 24);
  assert.equal(st.speedSetting, 7);
  assert.equal(st.skin, 'rainbow');
  assert.equal(st.foodChoice, 'coin');
  assert.equal(st.showGrid, false);
  assert.equal(st.fx, 'medium');
  assert.equal(st.boardTheme, 'lava');
  assert.deepEqual(st.customColors, { bg1: '#123456', bg2: '#654321', grid: 'auto' });

  game.configure({
    mode: 'nope', boardSize: 999, speed: 999, skin: 'nope', food: 'nope',
    fx: 'nope', boardTheme: 'nope'
  });
  assert.equal(st.mode.id, 'classic');
  assert.equal(st.grid, 32);
  assert.equal(st.speedSetting, 10);
  assert.equal(st.skin, 'rainbow', 'an unknown skin is ignored, the current one is kept');
  assert.equal(st.foodChoice, 'random', 'an unknown food falls back to the full menu');
  assert.equal(st.fx, 'medium', 'an unknown fx level is ignored');
  assert.equal(st.boardTheme, 'dark-arcade');
});

test('configure: a fresh engine stays on its defaults when handed junk', () => {
  const env = loadEngine();
  const game = env.createGame(env.canvas, {});
  const st = game._state;
  game.configure({
    mode: 'nope', boardSize: 1, speed: -5, skin: 'nope', food: 'nope',
    fx: 'nope', boardTheme: 'nope', customColors: {}
  });
  assert.equal(st.mode.id, 'classic');
  assert.equal(st.grid, 10);
  assert.equal(st.speedSetting, 1);
  assert.equal(st.skin, 'neon');
  assert.equal(st.foodChoice, 'random');
  assert.equal(st.fx, 'full');
  assert.equal(st.boardTheme, 'dark-arcade');
  assert.deepEqual(st.customColors, { bg1: '#0D1526', bg2: '#101B30', grid: 'auto' });
});

test('configure: the effective board theme is reported for the HUD', () => {
  const { of } = fresh({ mode: 'nokia', boardTheme: 'ocean' });
  assert.equal(of('hud')[0].boardTheme, 'lcd');
});

/* ---------- rendering ---------- */

test('render: every skin on every board theme draws without invalid arguments', () => {
  const env = loadEngine();
  const game = env.createGame(env.canvas, {});
  const st = game._state;
  game.configure({ mode: 'classic' });
  game.start();

  for (const skin of Object.keys(env.SKINS)) {
    for (const theme of Object.keys(env.BOARD_THEMES)) {
      game.configure({
        skin, boardTheme: theme,
        customColors: { bg1: '#F8FAFC', bg2: '#0F172A', grid: 'auto' }
      });
      st.food = { x: 14, y: 4, type: 'apple', color: null };
      st.bonus = { x: 3, y: 3, expires: st.elapsed + 5 };
      st.levelFlash = 0.6; st.shake = 0.6; st.deathWave = 0.6; st.pulse = 0.8;
      env.tick(16);
    }
  }
  assert.ok(env.canvas.calls.length > 1000, 'the renderer issued draw calls');
});

test('render: every food type, fx level and grid setting draws cleanly', () => {
  const env = loadEngine();
  const game = env.createGame(env.canvas, {});
  const st = game._state;
  game.configure({ mode: 'classic' });
  game.start();

  for (const fx of ['low', 'medium', 'full']) {
    for (const grid of [true, false]) {
      game.configure({ fx, grid });
      for (const type of Object.keys(env.FOODS)) {
        st.food = { x: 14, y: 4, type, color: 0 };
        env.tick(16);
      }
      st.food = null;
      env.tick(16);
    }
  }

  // colour-rush foods take their own drawing path
  game.configure({ mode: 'colorrush' });
  game.start();
  for (let c = 0; c < 3; c++) {
    st.food = { x: 14, y: 4, type: 'rush', color: c };
    env.tick(16);
  }
});

test('render: eating, dying and celebrating all animate', () => {
  const { env, game, st } = fresh();
  env.setRandom(() => 0.99);
  placeFood(st, 'apple');
  env.stepOnce(game);
  assert.ok(st.particles.length > 0, 'eat burst spawned particles');

  st.score = 120; // beats getBest() → confetti on death
  for (let i = 0; i < 40 && !st.over; i++) env.stepOnce(game);
  assert.equal(st.over, true);
  assert.ok(st.celebrate > 0, 'new-best celebration is running');
  for (let i = 0; i < 20; i++) env.tick(50);
  assert.ok(env.canvas.calls.some((c) => c.name === 'fillText'), 'text was drawn');
});

test('render: animation is frame-rate independent (same result at 30 and 144 fps)', () => {
  const run = (fps) => {
    const { env, game, st } = fresh();
    env.setRandom(() => 0.99);
    placeFood(st, 'apple');
    env.stepOnce(game);
    const frames = Math.round(fps * 0.5);
    for (let i = 0; i < frames; i++) env.tick(1000 / fps);
    return st.particles.map((p) => p.y.toFixed(3)).join(',');
  };
  assert.equal(run(30), run(144));
});

/* ---------- Phase 2 animation ---------- */

/** Grid x of the head as it was last drawn (read from the eye positions). */
function drawnHeadX(env) {
  const eyes = env.canvas.calls.filter((c) => c.name === 'ellipse');
  assert.ok(eyes.length >= 2, 'the head was drawn');
  return (eyes.at(-1).args[0] - 3) / 30 - 0.5; // 30px cells, eyes sit 3px ahead of centre
}

test('smooth movement: the head slides between cells instead of jumping', () => {
  const { env, game, st } = fresh();
  assert.equal(drawnHeadX(env), 9);

  env.stepOnce(game); // one logic step: head is now logically on x=10, drawn leaving x=9
  assert.ok(Math.abs(drawnHeadX(env) - 9) < 0.02, 'start of the slide: ' + drawnHeadX(env));

  env.advance(st.stepMs / 2);
  assert.ok(Math.abs(drawnHeadX(env) - 9.5) < 0.02, 'half a step → half a cell: ' + drawnHeadX(env));

  env.advance(st.stepMs / 2);
  assert.ok(Math.abs(drawnHeadX(env) - 10) < 0.02, 'end of the slide: ' + drawnHeadX(env));
});

test('smooth movement: can be switched off for classic cell-by-cell motion', () => {
  const { env, game, st } = fresh();
  game.configure({ smooth: false });
  env.stepOnce(game);
  assert.equal(drawnHeadX(env), 10);
  env.advance(st.stepMs / 2);
  assert.equal(drawnHeadX(env), 10);
  env.stepOnce(game);
  assert.equal(drawnHeadX(env), 11);
});

test('smooth movement: wrapping draws the head on both edges at once', () => {
  const { env, game, st } = fresh({ mode: 'wallless' });
  setSnake(st, [[19, 10], [18, 10], [17, 10]], [1, 0]);
  env.advance(st.stepMs / 2);
  env.advance(st.stepMs / 2 + 1); // head crosses from x=19 to x=0

  const eyes = env.canvas.calls.filter((c) => c.name === 'ellipse').slice(-4).map((c) => c.args[0]);
  assert.ok(eyes.some((x) => x < 0), 'entering copy on the left edge: ' + eyes.join(','));
  assert.ok(eyes.some((x) => x > 570), 'leaving copy on the right edge: ' + eyes.join(','));
});

test('smooth movement: a paused game keeps the snake where it was', () => {
  const { env, game, st } = fresh();
  env.advance(st.stepMs / 2);
  const mid = drawnHeadX(env);
  game.pauseToggle();
  env.advance(500);
  assert.equal(drawnHeadX(env), mid);
});

test('food: pops in when it spawns and leaves a shrinking ghost when eaten', () => {
  const { env, game, st } = fresh();
  env.setRandom(() => 0.99);
  placeFood(st, 'apple');
  env.stepOnce(game);

  assert.ok(st.eatGhost, 'ghost food is present right after the bite');
  assert.equal(st.eatGhost.food.type, 'apple');
  assert.ok(st.rings.length >= 1, 'a bite ring was added');

  env.advance(st.stepMs + 5);
  assert.equal(st.eatGhost, null, 'the ghost is gone once the head has arrived');
  env.advance(700);
  assert.equal(st.rings.length, 0, 'the ring has finished expanding');
  assert.ok(st.food.spawnAt !== undefined, 'spawned food records when it appeared');
});

test('skins: trail skins shed motes, plain skins do not, low fx disables trails', () => {
  const run = (skin, fx) => {
    const { env, game, st } = fresh({ skin, fx });
    env.advance(1000);
    return st.trail.length;
  };
  assert.ok(run('fire', 'full') > 0, 'fire leaves embers');
  assert.ok(run('rainbow', 'full') > 0, 'rainbow leaves colour');
  assert.equal(run('neon', 'full'), 0, 'neon has no trail');
  assert.equal(run('fire', 'low'), 0, 'low fx disables trails');
});

test('board themes: a look change cross-fades instead of snapping', () => {
  const { env, game, st } = fresh({ boardTheme: 'dark-arcade' });
  assert.equal(st.themeFade, 0);

  game.configure({ boardTheme: 'lava' });
  assert.equal(st.themeFade, 1);
  assert.equal(st.prevTheme.bg1, '#0D1526');

  env.advance(250);
  assert.ok(st.themeFade > 0 && st.themeFade < 1, 'mid-fade: ' + st.themeFade);
  env.advance(400);
  assert.equal(st.themeFade, 0);

  game.configure({ boardTheme: 'ocean', fx: 'low' });
  assert.equal(st.themeFade, 0, 'low fx skips the fade');
});

test('board themes: a custom board picks a readable grid colour', () => {
  const gridColour = (bg1, bg2) => {
    const env = loadEngine();
    const game = env.createGame(env.canvas, {});
    game.configure({ mode: 'classic', boardTheme: 'custom', customColors: { bg1, bg2, grid: 'auto' } });
    game.start();
    env.tick(16);
    const strokes = env.canvas.sets.filter((s) => s.prop === 'strokeStyle').map((s) => s.value);
    return strokes;
  };
  assert.ok(gridColour('#FFFFFF', '#F1F5F9').includes('rgba(15,23,42,0.16)'), 'dark grid on a light board');
  assert.ok(gridColour('#0D1526', '#101B30').includes('rgba(226,232,240,0.18)'), 'light grid on a dark board');
});

test('food: high-value foods sparkle', () => {
  const sparkleLines = (type) => {
    const { env, st } = fresh({ grid: false }); // grid lines also use lineTo
    st.food = { x: 14, y: 4, type, color: null };
    const before = env.canvas.calls.length;
    env.tick(16);
    return env.canvas.calls.slice(before).filter((c) => c.name === 'lineTo').length;
  };
  assert.equal(sparkleLines('apple'), 0);
  assert.equal(sparkleLines('diamond'), 7); // 8-point sparkle: moveTo + 7 lineTo
  assert.equal(sparkleLines('mystery'), 7);
});

test('speed: the slider setting applies immediately, even mid-run', () => {
  const { env, game, st } = fresh({ speed: 4 });
  const before = st.stepMs;
  game.configure({ speed: 9 });
  assert.ok(st.stepMs < before, 'step time dropped from ' + before + ' to ' + st.stepMs);
  assert.equal(st.speedSetting, 9);
});

/* ---------- reliability / lifecycle regressions ---------- */

test('input: zero, diagonal, fractional and oversized direction vectors are rejected', () => {
  const { game, st } = fresh();
  for (const dir of [[0, 0], [1, 1], [0.5, 0], [2, 0], [NaN, 0]]) game.queueDirection(dir[0], dir[1]);
  assert.equal(st.dirQueue.length, 0);
});

test('pause: clears queued turns and ignores new input until resume', () => {
  const { env, game, st } = fresh();
  game.queueDirection(0, -1);
  game.setPaused(true);
  assert.equal(st.dirQueue.length, 0, 'a stale turn cannot fire on resume');
  game.queueDirection(-1, 0);
  assert.equal(st.dirQueue.length, 0, 'paused input is ignored');
  game.setPaused(false);
  env.stepOnce(game);
  assert.deepEqual(st.dir, { x: 1, y: 0 });
});

test('speed: changing speed mid-step preserves progress instead of causing a burst', () => {
  const { env, game, st } = fresh({ speed: 1 });
  const oldStep = st.stepMs;
  env.advance(oldStep / 2);
  game.configure({ speed: 10 });
  const before = JSON.stringify(st.snake);
  env.tick(1);
  assert.equal(JSON.stringify(st.snake), before, 'the remaining half-step is scaled to the new speed');
  env.advance(st.stepMs / 2);
  assert.notEqual(JSON.stringify(st.snake), before, 'movement resumes after the scaled interval');
});

test('lifecycle: idle engines do not keep requestAnimationFrame running', () => {
  const env = loadEngine();
  const game = env.createGame(env.canvas, {});
  assert.equal(env.pendingFrames(), 0, 'initial paint is synchronous, not an endless idle loop');
  assert.ok(env.canvas.calls.length > 0, 'the initial board is still painted');
  game.start();
  assert.equal(env.pendingFrames(), 1);
  game.destroy();
  assert.equal(env.pendingFrames(), 0);
  const calls = env.canvas.calls.length;
  env.advance(500);
  assert.equal(env.canvas.calls.length, calls, 'destroy stops all frame work');
});

test('lifecycle: pause stops frame work and resume creates exactly one loop', () => {
  const { env, game } = fresh();
  game.setPaused(true);
  assert.equal(env.pendingFrames(), 0);
  const requests = env.rafRequestCount();
  game.setPaused(false);
  assert.equal(env.pendingFrames(), 1);
  game.start(); // restarting a live run must not add a second loop
  assert.equal(env.rafRequestCount(), requests + 1);
});

test('timer: HUD updates are throttled by time, not display refresh rate', () => {
  const run = (fps) => {
    const env = loadEngine();
    let hudCount = 0;
    const game = env.createGame(env.canvas, { onHud: (h) => { if (h.timeLeft !== null) hudCount++; } });
    game.configure({ mode: 'timeattack' });
    game.start();
    env.tick(0);
    game._state.stepMs = 10000; // isolate timer HUD writes from movement HUD writes
    const initial = hudCount;
    env.advance(2500);
    return hudCount - initial;
  };
  const at30 = run(30), at144 = run(144);
  assert.ok(at30 <= 12 && at144 <= 12, 'HUD writes are bounded (30fps=' + at30 + ', 144fps=' + at144 + ')');
  assert.ok(Math.abs(at30 - at144) <= 2, 'refresh rate does not multiply HUD work');
});

test('obstacles: spawned food is reachable from the snake head', () => {
  const env = loadEngine();
  let seed = 966;
  env.setRandom(() => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296));
  const game = env.createGame(env.canvas, {});
  game.configure({ mode: 'obstacle', boardSize: 14 });
  game.start();
  const st = game._state;
  const key = (x, y) => x + ',' + y;
  const queue = [st.snake[0]], seen = new Set([key(st.snake[0].x, st.snake[0].y)]);
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = p.x + dx, y = p.y + dy, k = key(x, y);
      if (x < 0 || y < 0 || x >= st.grid || y >= st.grid || st.obstacles.has(k) || seen.has(k)) continue;
      seen.add(k); queue.push({ x, y });
    }
  }
  assert.ok(seen.has(key(st.food.x, st.food.y)), 'food is not sealed behind obstacles');
});

test('modes: every mode starts, moves, scores and renders without invalid state', () => {
  for (const mode of loadEngine().MODES) {
    const { env, game, st } = fresh({ mode: mode.id, boardSize: 14, fx: 'low' });
    assert.equal(st.mode.id, mode.id);
    env.stepOnce(game);
    assert.equal(st.over, false, mode.id + ' does not die on its first safe step');
    placeFood(st, mode.treasure ? 'treasure' : mode.colorRush ? 'rush' : 'apple', mode.colorRush ? st.targetColor : null);
    env.stepOnce(game);
    assert.ok(st.score > 0, mode.id + ' awards points');
    assert.equal(game.isActive(), true, mode.id + ' remains active after its first food');
    env.tick(16);
  }
});
