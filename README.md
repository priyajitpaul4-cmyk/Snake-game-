# 🐍 SNAKE ARCADE – Retro Edition

<p align="center">
  <strong>The pocket-sized classic, rebuilt for the modern web.</strong><br>
  A fully playable, retro-inspired Snake game — 11 modes, 15 skins, 12 board themes, ten unique foods, synthesized chiptune audio, achievements, daily challenges and local leaderboards.
</p>

<p align="center">
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white">
  <img alt="CSS3" src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=flat-square&logo=javascript&logoColor=black">
  <img alt="License MIT" src="https://img.shields.io/badge/License-MIT-A3E635?style=flat-square">
  <img alt="No backend" src="https://img.shields.io/badge/Backend-None-22D3EE?style=flat-square">
</p>

> SNAKE ARCADE is an original, retro-inspired creation. It is **not affiliated with or endorsed by Nokia** and uses no Nokia logos or proprietary assets.

---
<p align="center">
  <a href="https://priyajitpaul4-cmyk.github.io/Snake-game-/">
    <img src="https://img.shields.io/badge/▶_PLAY_NOW-SNAKE_ARCADE-16A34A?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Play Snake Arcade">
  </a>
  <a href="https://github.com/priyajitpaul4-cmyk/Snake-game-">
    <img src="https://img.shields.io/badge/⭐_VIEW_SOURCE_CODE-GITHUB-24292F?style=for-the-badge&logo=github&logoColor=white" alt="View Source Code">
  </a>
</p>

## ✨ Features

### 🎮 Gameplay
- **11 genuinely different game modes** — Classic, Wall-less, Speed Challenge, Time Attack (60s), Survival, Obstacle, Endless, **Classic Nokia** (retro LCD), **Color Rush** (match the target colour!), **Speed Run** (first to 150 pts wins) and **Treasure Hunt** (chest-only, 70 pts each)
- Smooth grid-based movement with a frame-rate-independent, fixed-timestep game loop (`requestAnimationFrame` + accumulator)
- **Sub-cell sliding animation**, bite rings, eat bursts, score pop-ups, a glowing tail trail, food pop-in and twinkles, and a cross-fade when the board look changes — all pausable, and switchable off in Settings → Gameplay
- Keyboard (**Arrow keys / WASD**), **mobile swipe**, and a hold-to-repeat on-screen **D-pad** with neon glow and a pause/start center button
- **Combo multiplier** (up to ×5) for chained eats, **bonus stars** with a shrinking timer ring, and **level-up speed-ups** every 5 foods (every 3 in Treasure Hunt)
- **10 unique foods** with different points & effects — Classic Apple, Golden Apple, Strawberry, Cherry, Diamond, Star, Energy Orb (refreshes combo), Rainbow Fruit, Mystery Box (10–80, jackpot ×2) and Bonus Coin
- Adjustable **speed (1–10)** — changes take effect mid-run — and **board size** (14×14 to 28×28); countdown before every run; pause/resume; restart with confirmation on long runs; auto-pause on tab switch **and whenever you leave the arena**; 180° reversal prevention

### 🎨 Customization
- **15 snake skins** — Classic Nokia Green, Neon Green, Electric Blue, Fire Red, Golden Snake, Purple Galaxy, Rainbow, Cyan Glow, Toxic, Lava, Ice, Pink Candy, Chrome, Galaxy Gradient and Shadow — each with its own gradient body, glow, particle colour and idle animation (sheen sweep, pulsing, electric arcs, rainbow shift, galaxy gradient, chrome mirror)
- **12 board themes** — Classic Nokia LCD, Dark Arcade, Neon Cyberpunk, Forest, Ocean Blue, Sunset, Purple Galaxy, Desert, Lava, Ice World, Minimal White and Retro Pixel — each re-skins the playfield gradient, checker, grid lines, food glow, frame and atmosphere (scanlines, embers, stars, cyber glow)
- **Custom theme maker** — pick any two board colours (grid lines adapt automatically)
- **Animation intensity** — Full / Medium / Low for budget devices; **board border** styles; grid visibility; snake speed; food appearance
- **Live preview** canvas — see every change before you apply it, including your favourite food and a **Surprise Me** button for a random skin + board
- **Dark Arcade and Light Arcade** UI themes

### 🔊 Sound (Web Audio API — zero audio files)
- **Distinct eating sounds** per food type (apple chirp, diamond shimmer, coin ding, mystery whistle…)
- Synthesized SFX: food, bonus star appears, combo up, level-up, collision, game over, countdown, button clicks, achievement unlocks, skin/theme selection, apply, whoosh, denied
- **Procedural chiptune background music** (Am–F–C–G loop) with bass, lead and hi-hat channels
- Separate **music and SFX volume controls**, mute button, test-sound button, and **vibration feedback** on mobile

### 🏆 Progression & Meta
- **18 achievements** across modes, combos, collection and mastery
- **Daily Challenge** — a fresh deterministic challenge every day (now spanning all 11 modes)
- **Local leaderboard** — top 10 on your device (no backend, nothing leaves your browser)
- Persistent statistics: games, best score, total score, food eaten, longest snake, play time, bonus stars, best combo, **wins**, and per-mode bests (Survival / Time Attack / Color Rush / Treasure Hunt)
- **Game history** of your last 20 runs
- **Personal profile** — editable nickname and 8-avatar picker; skins used tracked for badges
- **Share score** via Web Share API with clipboard fallback

### 📱 Mobile-First
- Cross-shaped D-pad with **touch-and-hold fast repeat**, neon press glow, thumb-sized buttons and a pause/start center button; it sits right under the board in portrait and beside it in landscape, and can be shown, hidden or resized in Settings → Controls
- A compact **score strip** above the board keeps score, best, level, combo and time in view next to the D-pad; safe-area insets, swipe anywhere on the board, no horizontal scroll, `prefers-reduced-motion` support (effects start on Low and sliding starts off when you ask for reduced motion)

### 🔒 Privacy
Everything is stored in your browser's `localStorage`. No backend, no analytics, no tracking.

> Note: because there is no backend, the leaderboard is **local to your device** — not a global online ranking.

---

## 🚀 Getting Started

### Play locally (no build step required)

The game is a static site — HTML, CSS and vanilla JS only.

**Option 1 — just open it**
```bash
# clone, then open index.html in your browser
git clone https://github.com/priyajitpaul4-cmyk/Snake-game-.git
cd Snake-game-
# double-click index.html, or:
```

**Option 2 — serve with any static server**
```bash
# Python 3
python3 -m http.server 8080

# or Node
npx serve .

# or PHP
php -S localhost:8080
```
Then visit <http://localhost:8080>.

**Option 3 — VS Code Live Server**
Right-click `index.html` → *Open with Live Server*.

### Fork & deploy your own copy

1. Fork this repository on GitHub.
2. Clone your fork and push any changes.
3. Deploy to GitHub Pages (see below).

---

## 📦 Deploying to GitHub Pages

### Method A — Deploy from branch (recommended, zero config)

1. **Settings → Pages → Source: Deploy from a branch**.
2. Choose branch `main`, folder `/ (root)`.
3. Save. Pages serves `index.html` from the repository root in a minute or two.
4. Your site will be live at `https://<username>.github.io/<repo-name>/`.

### Method B — GitHub Actions (optional)

A ready-to-use workflow is included in the project ZIP at `.github/workflows/deploy.yml`
(it is not committed to the repo because pushing workflow files requires a GitHub App/token with the `workflows` permission — one-time browser upload avoids that). To enable it:

1. Copy `.github/workflows/deploy.yml` into your repository (drag-and-drop via the GitHub web UI works).
2. On GitHub: **Settings → Pages → Source: GitHub Actions**.
3. Every push to `main` then deploys automatically.

No Jekyll processing is needed (`index.html` at root works as-is). A `.nojekyll` file is included for good measure.

---

## 🐙 GitHub Upload Instructions

```bash
# 1. Create the repository on GitHub (via web UI or CLI)
gh repo create Snake-game- --public --source=. --remote=origin

# 2. Commit your files
git add .
git commit -m "🐍 SNAKE ARCADE – Retro Edition: complete game"

# 3. Push
git branch -M main
git push -u origin main
```

Then enable Pages as described above. That's it — your Snake game is live!

---

## ⌨️ Controls

| Input | Action |
| --- | --- |
| `↑` `↓` `←` `→` or `W` `A` `S` `D` | Move snake |
| `Space` or `P` | Pause / resume |
| `Enter` | Start / restart |
| `M` | Mute / unmute |
| `F` | Toggle fullscreen |
| `Esc` | Close menu / dialog |
| Swipe (mobile) | Change direction |
| On-screen D-pad (hold to repeat) | Change direction · center button = pause/start |

Game keys only act while the arena is on screen, and never while you are typing in a field or a dialog is open. `M` and `Esc` work everywhere. Leaving the arena (or switching tabs) mid-run pauses the game.

---

## 🧱 Project Structure

```
snake-arcade/
├── index.html              # Single-page app shell (all views)
├── css/
│   ├── style.css           # Theme system, layout, components
│   └── responsive.css      # Breakpoints: desktop → tablet → phone → landscape
├── js/
│   ├── storage.js          # localStorage persistence layer (settings/stats/history/leaderboard)
│   ├── audio.js            # Web Audio API — synthesized SFX + chiptune music
│   ├── achievements.js     # Achievement definitions, checking, rendering
│   ├── game.js             # Canvas engine — fixed timestep, modes, combos, bonus stars
│   ├── controls.js         # Keyboard, swipe and hold-to-repeat D-pad input
│   ├── ui.js               # Views, toasts, modal, shared renderers
│   └── app.js              # Bootstrap & wiring
├── tests/                  # Node test suite (engine + whole-page smoke tests)
│   ├── helpers/engine.js   # Dependency-free loader with a validating fake canvas
│   ├── engine.test.js      # Game logic, scoring, modes, rendering and lifecycle
│   ├── app.smoke.test.js   # Boots index.html in jsdom and drives the real UI
│   ├── storage.test.js     # Save normalization, bounded records and resets
│   ├── controls.test.js    # Keyboard, Pointer Events swipes and D-pad behavior
│   ├── audio.test.js       # Scheduler, envelopes, buffers and audio lifecycle
│   └── browser.test.js     # Optional real-Chromium responsive/gameplay checks
├── docs/PROJECT_MAP.md     # Architecture, baseline and final audit results
├── assets/images/          # favicon.svg (+ your screenshots)
├── README.md
├── LICENSE                 # MIT
└── .gitignore
```

---

## 🧪 Tests

No build step and no dependencies are needed to play. The test suite runs on Node 18+:

```bash
node --test tests/*.test.js
```

- **`tests/engine.test.js`** — 52 tests of movement, direction validation, collisions, reachable food spawning, scoring, combos, levels, every mode's rules, render sweeps over every skin × board theme and food × effect, smooth movement, speed continuity, and animation-loop lifecycle.
- **`tests/app.smoke.test.js`** — 15 whole-page flows covering navigation, settings, countdown cancellation, a full run, pause/restart, daily-mode guards, achievement reconciliation, focus trapping, and reduced motion.
- **`tests/storage.test.js`**, **`tests/controls.test.js`**, and **`tests/audio.test.js`** — 15 focused persistence, Pointer Events, input ownership, audio scheduling, and cleanup regressions.
- **`tests/browser.test.js`** — optional real-Chromium checks for responsive overflow, 44px touch targets, accessible button names, countdown/input/pause behavior, swipe/D-pad, fullscreen, reload persistence, reduced motion, and corrupt LocalStorage recovery.

Whole-page tests need `jsdom` and are skipped when it is absent. The browser suite is skipped when Playwright is absent; use a normal Playwright Chromium install, set `CHROMIUM_PATH`, or install both local browser packages on Linux:

```bash
npm i --no-save jsdom
node --test tests/*.test.js

npm i --no-save playwright-core @sparticuz/chromium
node --test tests/browser.test.js
```

Latest full run on Node 22 / Chromium: **87 passed, 0 failed, 0 skipped**. See [`docs/PROJECT_MAP.md`](docs/PROJECT_MAP.md) for viewport details and verification limits.

---

## 🛠️ Technology Stack

- **HTML5** — semantic markup, ARIA roles and live regions
- **CSS3** — custom properties (theming), Grid & Flexbox, `color-mix()`, `env(safe-area-inset-*)`
- **Vanilla JavaScript (ES6)** — no frameworks, no build step, no dependencies
- **HTML Canvas API** — rendering with `requestAnimationFrame` and a fixed-timestep accumulator
- **Web Audio API** — oscillator-based SFX and a 32-step sequenced chiptune loop
- **LocalStorage** — settings, statistics, history, leaderboard and achievements
- **Web Share API** — with clipboard fallback
- **node:test** — engine, UI, storage, controls, audio, and optional real-browser tests; jsdom and Playwright/Chromium are untracked development-only tools

---

## 📜 License

Released under the **MIT License** — see [LICENSE](LICENSE). Play it, fork it, remix it.

## 🙏 Credits

**Designed & Developed by [Priyajit Paul](https://github.com/priyajitpaul4-cmyk)**

- GitHub: <https://github.com/priyajitpaul4-cmyk>
- LinkedIn: <https://linkedin.com/in/priyajit-paul-217129417>

Inspired by the classic pocket arcade era. Snake Arcade is an original retro-inspired identity — not affiliated with Nokia.
