# SNAKE ARCADE — Project Map

Audit baseline: commit `723c7c82da06a9384fe7897e5a7ba8b0c6d3cb8c` (the supplied Arena branch starts here).

## Runtime architecture

This is a static, dependency-free browser application. There is no build step, framework, backend, or runtime package dependency. `index.html` loads the scripts in this order:

1. **`js/storage.js` — `Store`**
   - Owns the `snakeArcade.v1` LocalStorage document.
   - Defaults and deep merge for settings, statistics, history, leaderboard, achievements, and the daily challenge.
   - Records completed runs, skin usage, daily wins, resets, and JSON export.
2. **`js/audio.js` — `AudioEngine`**
   - Lazily creates a Web Audio graph after a user gesture.
   - Separate master/SFX/music gains, synthesized SFX, and a sequenced chiptune loop.
3. **`js/achievements.js` — `Achievements`**
   - Defines 18 achievements, checks them against stored statistics after a run, and renders badge cards.
4. **`js/game.js` — `createGame`, `MODES`, `SKINS`, `BOARD_THEMES`, `FOODS`**
   - Pure-ish Canvas engine with a fixed-timestep accumulator and `requestAnimationFrame` rendering.
   - Owns snake state, input queue, collisions, spawning, scoring, combos, levels, timers, mode rules, particles, and all Canvas drawing.
   - Communicates with the app only through callbacks (`onHud`, `onEat`, `onCombo`, `onBonus`, `onLevelUp`, `onGameOver`, `getBest`).
5. **`js/controls.js` — `Controls`**
   - Keyboard shortcuts, board swipe handling, and hold-to-repeat D-pad input.
   - Calls app-provided handlers; does not own game state.
6. **`js/ui.js` — `UI`**
   - View switching, mode-card/select builders, toast/confirm-modal helpers, and statistics/history/leaderboard/achievement renderers.
   - `onLeavePlay` lets the app pause a live run before navigation.
7. **`js/app.js` — bootstrap/wiring**
   - Initializes storage/audio/engine/UI, countdown and game flow, daily challenges, sharing, fullscreen, customization previews, settings, profile, and event wiring.
   - Translates engine callbacks into HUD, audio, vibration, persistence, achievements, and overlays.

## Markup and presentation

- **`index.html`** — single-page shell with nine views: Home, Play, Modes, How to Play, Achievements, Statistics, Leaderboard, Settings, About. Also contains the Canvas arena, overlays, countdown, D-pad, galleries, tabs, modal, toasts, and loader.
- **`css/style.css`** — theme tokens, layout, components, Canvas frame, D-pad, galleries, overlays, and reduced-motion rules.
- **`css/responsive.css`** — desktop/tablet/phone/landscape breakpoints and coarse-pointer behavior.
- **`assets/images/favicon.svg`** — local favicon; no remote asset dependency.

## Content inventory to preserve

- 11 modes: Classic, Wall-less, Speed Challenge, Time Attack, Survival, Obstacle, Endless, Classic Nokia, Color Rush, Speed Run, Treasure Hunt.
- 15 snake skins.
- 12 selectable board themes plus the existing custom theme.
- 10 selectable foods, plus internal Treasure/Rush/Bonus entities.
- 18 achievements, deterministic daily challenges, local top-10 leaderboard, 20-run stored history (10 most recent displayed), persistent statistics/profile.
- Synthesized SFX/music, vibration, share/clipboard, fullscreen, keyboard/swipe/D-pad controls.

## Tests and tooling

- **`tests/helpers/engine.js`** — dependency-free engine loader, fake clock/rAF, deterministic random source, and validating Canvas context.
- **`tests/engine.test.js`** — engine behavior and render sweeps.
- **`tests/app.smoke.test.js`** — boots the real `index.html` and scripts in jsdom and drives navigation, settings, gameplay, pause/restart, persistence, accessibility, and reduced-motion flows.
- **`tests/storage.test.js`** — hostile/malformed save normalization, bounded records, resets, statistics, and achievements.
- **`tests/controls.test.js`** — keyboard shortcuts, Pointer Events swipes, D-pad repeat/ownership, and center-button behavior.
- **`tests/audio.test.js`** — deterministic scheduler, gain envelopes, cached noise, backlog protection, and lifecycle cleanup.
- **`tests/browser.test.js`** — optional Playwright/Chromium suite for real layout, touch targets, accessible names, countdown/input/pause lifecycle, swipe/D-pad, fullscreen, reload persistence, reduced motion, and corrupt LocalStorage.
- No package manifest existed at the baseline. The engine suite runs directly with Node; jsdom is needed for whole-page tests; Playwright and a Chromium executable enable the optional browser suite.

## Recorded baseline

- Initial command: `node --test tests/*.test.js` → **44 passed, 8 skipped** (jsdom absent).
- After installing jsdom as an untracked test aid: **52 passed, 0 failed, 0 skipped** (44 engine + 8 UI).
- Baseline working tree was clean; only ignored `node_modules/` was created for testing.

## Audit constraints

- Preserve the existing files and architecture; make targeted changes in place.
- Do not publish to the production GitHub Pages site.
- Keep all work on `arena/73ed4f4b-snake-game`.
- Any test that cannot be run must be reported as unverified.

## Final verification (2026-12-08)

- `node --test tests/*.test.js` → **87 passed, 0 failed, 0 skipped** (82 engine + 5 real-browser assertions).
- `node --test tests/engine.test.js` → **52/52 passed**.
- `node --test tests/controls.test.js tests/audio.test.js tests/storage.test.js` → **15/15 passed**.
- `node --test tests/app.smoke.test.js` → **15/15 passed**.
- `node --test tests/browser.test.js` → **5/5 passed** (parent plus four subtests) in headless Chromium using local, untracked test tooling.
- Real-browser viewports checked: `1366×768`, `820×1180`, `390×844`, `320×568`, and `667×375`; no horizontal overflow, undersized visible buttons, unnamed visible buttons, or console/page errors. Earlier supplemental screenshots also covered `1440×1000` and `844×390`.
- `git diff --check` → clean.
- The optional browser suite is skipped when Playwright is unavailable. It needs a normal Playwright Chromium install, `CHROMIUM_PATH`, or local `playwright-core` plus `@sparticuz/chromium` on Linux. No runtime dependency or manifest was added.
- Remaining verification limits: audible sound quality and physical-device haptics require human/device checks; Chromium automation cannot prove Safari/WebKit behavior or every screen-reader/browser combination.
