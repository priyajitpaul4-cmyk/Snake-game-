# 🐍 SNAKE ARCADE – Retro Edition

<p align="center">
  <strong>The pocket-sized classic, rebuilt for the modern web.</strong><br>
  A fully playable, retro-inspired Snake game — 7 modes, synthesized chiptune audio, achievements, daily challenges and local leaderboards.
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

## 📸 Screenshots

| Home | Game Arena | Achievements |
| ---- | ---------- | ------------ |
| ![Home screen](assets/images/screenshot-home.png) | ![Game arena](assets/images/screenshot-game.png) | ![Achievements](assets/images/screenshot-achievements.png) |

> _Screenshots are placeholders — drop your own captures into `assets/images/` (suggested names above) when publishing._

---

## ✨ Features

### 🎮 Gameplay
- **7 genuinely different game modes** — Classic, Wall-less, Speed Challenge, Time Attack (60s), Survival, Obstacle and Endless
- Smooth grid-based movement with a frame-rate-independent, fixed-timestep game loop (`requestAnimationFrame` + accumulator)
- Keyboard (**Arrow keys / WASD**), **mobile swipe**, and on-screen **D-pad**
- Snake grows when it eats; random food placement; wall / self / obstacle collision
- **Combo multiplier** (up to ×5) for chained eats, **bonus stars** with a shrinking timer ring, and **level-up speed-ups** every 5 foods
- Adjustable **speed (1–10)** and **board size** (14×14 to 28×28)
- Countdown before every run, pause/resume, restart, auto-pause on tab switch
- **Prevents 180° reversals** straight into your own neck — queued directions are validated

### 🔊 Sound (Web Audio API — zero audio files)
- Synthesized SFX: food, bonus star, level-up, collision, game over, countdown, button clicks, achievement unlocks
- **Procedural chiptune background music** (Am–F–C–G loop) with bass, lead and hi-hat channels
- Separate **music and SFX volume controls**, global mute, and a test-sound button

### 🏆 Progression & Meta
- **13 achievements** (First Bite, Score Hunter, Speed Demon, Survival Master, 100 Points Club, Perfect Run, Mode Explorer…)
- **Daily Challenge** — a fresh deterministic challenge every day of the year
- **Local leaderboard** — top 10 scores on your device (no backend, nothing leaves your browser)
- Persistent statistics: games played, best score, total score, food eaten, longest snake, play time, bonus stars, best combo
- **Game history** of your last 20 runs
- **Personal profile** with editable nickname
- **Share score** via Web Share API with clipboard fallback
- Achievement unlock notifications

### 🎨 Design & UX
- **Dark Arcade** and **Light Arcade** themes, toggleable any time
- Deep navy (`#0B1220`) + Nokia-inspired neon green (`#A3E635`) + electric cyan (`#22D3EE`) palette
- Fully responsive: phones, tablets, laptops, desktop monitors, and **mobile landscape**
- Safe-area insets, touch-friendly targets, no horizontal scroll, `prefers-reduced-motion` support
- Semantic HTML, visible focus states, skip-to-content link, screen-reader-friendly controls, live-region toasts

### 🔒 Privacy
Everything is stored in your browser's `localStorage`. There is no backend, no analytics and no tracking.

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
| On-screen D-pad | Change direction |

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
│   ├── controls.js         # Keyboard, swipe and D-pad input
│   ├── ui.js               # Views, toasts, modal, shared renderers
│   └── app.js              # Bootstrap & wiring
├── assets/images/          # favicon.svg (+ your screenshots)
├── README.md
├── LICENSE                 # MIT
└── .gitignore
```

---

## 🛠️ Technology Stack

- **HTML5** — semantic markup, ARIA roles and live regions
- **CSS3** — custom properties (theming), Grid & Flexbox, `color-mix()`, `env(safe-area-inset-*)`
- **Vanilla JavaScript (ES6)** — no frameworks, no build step, no dependencies
- **HTML Canvas API** — rendering with `requestAnimationFrame` and a fixed-timestep accumulator
- **Web Audio API** — oscillator-based SFX and a 32-step sequenced chiptune loop
- **LocalStorage** — settings, statistics, history, leaderboard and achievements
- **Web Share API** — with clipboard fallback

---

## 📜 License

Released under the **MIT License** — see [LICENSE](LICENSE). Play it, fork it, remix it.

## 🙏 Credits

**Designed & Developed by [Priyajit Paul](https://github.com/priyajitpaul4-cmyk)**

- GitHub: <https://github.com/priyajitpaul4-cmyk>
- LinkedIn: <https://linkedin.com/in/priyajit-paul-217129417>

Inspired by the classic pocket arcade era. Snake Arcade is an original retro-inspired identity — not affiliated with Nokia.
