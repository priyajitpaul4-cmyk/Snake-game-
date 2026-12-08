# SNAKE ARCADE — Functional and Reliability Audit

Audit date: **2026-12-08**

Baseline: `723c7c82da06a9384fe7897e5a7ba8b0c6d3cb8c` on `main`

Working branch: `arena/73ed4f4b-snake-game`

## Outcome

The existing static game was audited and upgraded in place. It was not rebuilt: the HTML/CSS/vanilla-JavaScript architecture, storage format, public module APIs, and all existing game content remain intact. No runtime frameworks, dependencies, remote assets, or backend services were introduced.

The completed suite reports **87 passed, 0 failed, 0 skipped** in the audited environment. Real Chromium checks cover desktop, tablet, phone, small-phone, and phone-landscape layouts, plus gameplay, fullscreen, reload persistence, reduced motion, and corrupt-save recovery.

## What was inspected and fixed

### Gameplay and engine (`js/game.js`)

- Reproduced and fixed obstacle-mode food spawning in enclosed regions. Food and bonus stars now select from cells reachable from the snake head. The deterministic reproducer used mode `obstacle`, board `14`, seed `966`, and golden food at `{x:12,y:0}`.
- Rejects zero, diagonal, fractional, and oversized direction vectors instead of allowing invalid movement state.
- Preserves fractional step progress when speed changes mid-run, preventing catch-up bursts.
- Clamps the accumulator after stalled/background frames and avoids simulation catch-up spikes.
- Throttles HUD callbacks by elapsed time rather than display refresh rate.
- Uses demand-driven animation: idle and paused engines do not keep `requestAnimationFrame` running; start/resume schedules exactly one loop; destroy cancels it.
- Caches two static board layers for theme/grid combinations and releases them on destroy.
- Clears an overscan region during screen shake so displaced pixels do not leave trails.
- Preserves classic versus smooth movement, wrap rendering, forced Nokia theme, glow/food feedback, and all mode rules.

### App flow (`js/app.js`)

- Countdown tokens and timer cleanup prevent canceled countdowns from starting a run in the background.
- Leaving the arena or hiding the tab cancels a pending countdown or pauses a live run. Returning leaves the run paused for an explicit resume.
- Adds an idempotent bootstrap guard so repeated readiness events cannot create duplicate engines, listeners, galleries, or timers.
- Daily selection is canceled when the player chooses a different mode; completed-run handling checks both mode and target.
- Daily rotation uses a UTC-stable day index while retaining the local displayed date.
- A canceled countdown does not count as using a skin.
- Reconciles already-earned achievements after loading saved statistics.
- Applies reduced-motion preferences for both new and returning players and responds to later OS preference changes.
- Keeps score feedback, pause controls, center-button labels, and fullscreen/WebKit fullscreen state synchronized.

### Input (`js/controls.js`)

- Replaces touch-only swipe handling with standard Pointer Events, including mouse drag testing and pointer capture.
- Tracks one pointer per gesture/button and cleans up on release, cancellation, lost capture, pointer leave, blur, and hidden-tab transitions.
- Allows one intentional direction per swipe; pointer lift cannot duplicate the turn.
- Ignores interactive overlay controls inside the board frame, preventing pointer capture from stealing their clicks.
- Initializes D-pad repeat timing correctly and prevents repeated center-button activation from a held pointer.
- Keeps keyboard shortcuts inert while typing, while a dialog is open, or outside the arena; native button/link Space and Enter behavior is preserved.
- Exact diagonal swipe ties consistently choose the horizontal direction.

### Persistence (`js/storage.js`)

- Treats saved JSON as untrusted: malformed JSON falls back safely; hostile shapes, invalid values, and prototype-pollution keys are discarded or normalized.
- Validates board size against the actual supported range and normalizes all settings, statistics, achievements, daily data, history, and leaderboard entries.
- Bounds history to 20 runs and leaderboard to the top 10; validates cumulative statistics before saving.
- Reset-progress preserves settings and the current daily record structure while clearing earned progress. Reset-settings restores all visual/gameplay defaults without deleting progress.
- Keeps the existing `Store` API and `snakeArcade.v1` key, so existing saves remain compatible.

### Audio (`js/audio.js`)

- Lazily creates/resumes the AudioContext only after user interaction and handles rejected resume promises.
- Caches generated noise buffers and disconnects finished source nodes.
- Limits music scheduling backlog after stalls instead of queueing a burst of stale notes.
- Suspends/resumes context resources with app lifecycle and cleans up music nodes.

### UI and accessibility (`index.html`, `css/*.css`, `js/ui.js`)

- Adds accessible names to icon-only controls, typed form buttons, described Canvas controls, progress semantics, countdown live announcements, and updated pause/play button state.
- Adds visible keyboard focus, disabled styling, 44px minimum visible button targets, and tabular number alignment.
- Confirmation dialogs trap focus, make background regions inert, close with Escape/backdrop, and restore focus to the opener.
- Bounds toast counts, supports reduced-motion scrolling/animation, and animates score/result feedback without blocking gameplay.
- Contains horizontal overflow and makes overlays scroll internally on short screens.
- Keeps the board and D-pad together on short portrait phones; compacts the HUD and action buttons in landscape.
- Hides the profile text on narrow screens but keeps a 44px profile button; below 360px the profile button is hidden because the same profile controls remain available in Settings.

### Rendering and performance

- Static board layers are cached; particles, audio buffers, frame loops, HUD writes, and toast nodes are bounded or demand-driven.
- Screen shake clearing, canvas sizing, and responsive frame rules were verified in Chromium rather than inferred from jsdom.
- Reduced motion lowers effects and disables sub-cell sliding by default.

## Content preservation

Verified inventory after changes:

| Content | Count |
| --- | ---: |
| Game modes | 11 |
| Snake skins | 15 |
| Selectable board themes | 12 |
| Custom theme maker | 1 |
| Foods | 10 |
| Achievements | 18 |
| Avatars | 8 |
| Stored history | 20 runs |
| Local leaderboard | Top 10 |

Navigation, settings, audio/music controls, vibration, sharing/clipboard fallback, fullscreen, daily challenges, statistics, history, leaderboard, achievements, profile, previews, and all customization controls remain present.

## Baseline and final tests

### Baseline before production edits

- Without jsdom: `node --test tests/*.test.js` → **44 passed, 0 failed, 8 skipped**.
- With local untracked jsdom: **52 passed, 0 failed, 0 skipped**.

### Final results

| Command | Result |
| --- | --- |
| `node --test tests/*.test.js` | **87 passed, 0 failed, 0 skipped** |
| `node --test tests/engine.test.js` | **52/52 passed** |
| `node --test tests/controls.test.js tests/audio.test.js tests/storage.test.js` | **15/15 passed** |
| `node --test tests/app.smoke.test.js` | **15/15 passed** |
| `node --test tests/browser.test.js` | **5/5 passed** (parent + four subtests) |
| `git diff --check` | Clean |
| `node --check` on all modified production JavaScript | Clean |

The full suite uses Node 22.22.3, jsdom 26.1.0, Playwright Core 1.65.2, and `@sparticuz/chromium` 158.0.1. These are local ignored test tools, not project/runtime dependencies.

## Real-browser verification

Headless Chromium exercised:

- `1366×768` desktop/laptop
- `820×1180` tablet
- `390×844` phone
- `320×568` small phone
- `667×375` phone landscape

For every view, the suite navigated all nine views and checked horizontal overflow, visible button size, and accessible button names. It reported no console/page errors. Supplemental screenshots also covered `1440×1000` and `844×390`.

Gameplay checks confirmed:

- No engine frame loop during idle/countdown; exactly one during play; none while paused.
- Keyboard steering, real pointer-drag swiping, and D-pad direction changes.
- Pause freezes state; resume restarts a single loop.
- Fullscreen enters/exits and updates `aria-pressed`.
- Game over writes one run to statistics, history, and leaderboard; reload preserves it.
- Reduced-motion preferences apply.
- Corrupt LocalStorage recovers to a playable default state without boot errors.

## Modified and new files

### Production

- `index.html`
- `css/style.css`
- `css/responsive.css`
- `js/storage.js`
- `js/ui.js`
- `js/app.js`
- `js/audio.js`
- `js/controls.js`
- `js/game.js`

### Documentation and test support

- `README.md` — updated test commands, coverage, structure, and final results.
- `.gitignore` — ignores local browser audit artifacts in `.cache/`.
- `docs/PROJECT_MAP.md` — architecture, baseline, constraints, and final verification.
- `docs/AUDIT_REPORT.md` — this report.
- `tests/helpers/engine.js` — rAF request tracking helpers.
- `tests/engine.test.js` — expanded engine, rendering, timing, lifecycle, spawning, and mode tests.
- `tests/app.smoke.test.js` — expanded whole-page and accessibility flows.
- `tests/storage.test.js` — new persistence regressions.
- `tests/controls.test.js` — new input regressions.
- `tests/audio.test.js` — new audio lifecycle/scheduler regressions.
- `tests/browser.test.js` — new optional real-Chromium suite.

`js/achievements.js`, `LICENSE`, `.nojekyll`, and `assets/images/favicon.svg` were not rewritten. No existing file was deleted, renamed, or replaced.

## Remaining limitations

- Audible sound quality, speaker output, and physical haptics cannot be validated by automated headless tests; they need human/device checks.
- Chromium automation does not prove Safari/WebKit behavior. WebKit fullscreen and pointer/audio differences remain a cross-browser manual check.
- Screen-reader announcements, focus appearance, and touch ergonomics were structurally tested but should still receive a manual assistive-technology and physical-device pass.
- The provided live GitHub Pages URL could not be fetched from this sandbox because the request failed at the TLS/OpenSSL layer. That does **not** establish whether the deployed site was down; deployment state was not verified.
- There is no backend; leaderboards and profiles are intentionally local to the browser.
- The optional browser suite skips without Playwright/Chromium. CI or contributors must install the documented development-only tools to run it.

## Deployment readiness

The project remains a static site with `index.html` at repository root, relative asset paths, `.nojekyll`, and no build/runtime dependencies. It is compatible with GitHub Pages branch deployment from the repository root. The documented Node/Python/PHP static-server commands remain valid.

**No production deployment, push, commit, or pull request was performed without approval.** The work remains on `arena/73ed4f4b-snake-game` for review and a PR against `main` when requested.
