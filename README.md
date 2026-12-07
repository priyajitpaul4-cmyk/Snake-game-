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


## ✨ Features

### 🎮 Gameplay
- **11 genuinely different game modes** — Classic, Wall-less, Speed Challenge, Time Attack (60s), Survival, Obstacle, Endless, **Classic Nokia** (retro LCD), **Color Rush** (match the target colour!), **Speed Run** (first to 150 pts wins) and **Treasure Hunt** (chest-only, 70 pts each)
- Smooth grid-based movement with a frame-rate-independent, fixed-timestep game loop (`requestAnimationFrame` + accumulator)
- Keyboard (**Arrow keys / WASD**), **mobile swipe**, and a hold-to-repeat on-screen **D-pad** with neon glow and a pause/start center button
- **Combo multiplier** (up to ×5) for chained eats, **bonus stars** with a shrinking timer ring, and **level-up speed-ups** every 5 foods (every 3 in Treasure Hunt)
- **10 unique foods** with different points & effects — Classic Apple, Golden Apple, Strawberry, Cherry, Diamond, Star, Energy Orb (refreshes combo), Rainbow Fruit, Mystery Box (10–80, jackpot ×2) and Bonus Coin
- Adjustable **speed (1–10)** and **board size** (14×14 to 28×28); countdown before every run; pause/resume; restart with confirmation on long runs; auto-pause on tab switch; 180° reversal prevention

### 🎨 Customization
- **15 snake skins** — Classic Nokia Green, Neon Green, Electric Blue, Fire Red, Golden Snake, Purple Galaxy, Rainbow, Cyan Glow, Toxic, Lava, Ice, Pink Candy, Chrome, Galaxy Gradient and Shadow — each with its own gradient body, glow, particle colour and idle animation (sheen sweep, pulsing, electric arcs, rainbow shift, galaxy gradient, chrome mirror)
- **12 board themes** — Classic Nokia LCD, Dark Arcade, Neon Cyberpunk, Forest, Ocean Blue, Sunset, Purple Galaxy, Desert, Lava, Ice World, Minimal White and Retro Pixel — each re-skins the playfield gradient, checker, grid lines, food glow, frame and atmosphere (scanlines, embers, stars, cyber glow)
- **Custom theme maker** — pick any two board colours (grid lines adapt automatically)
- **Animation intensity** — Full / Medium / Low for budget devices; **board border** styles; grid visibility; snake speed; food appearance
- **Live preview** canvas — see every change before you apply it
- **Dark Arcade and Light Arcade** UI themes

### 🔊 Sound (Web Audio API — zero audio files)
- **Distinct eating sounds** per food type (apple chirp, diamond shimmer, coin ding, mystery whistle…)
- Synthesized SFX: food, bonus star, level-up, collision, game over, countdown, button clicks, achievement unlocks, skin/theme selection, apply, whoosh, denied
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
- Cross-shaped D-pad with **touch-and-hold fast repeat**, neon press glow, thumb-sized buttons, portrait & landscape layouts, safe-area insets, swipe anywhere on the board, no horizontal scroll, `prefers-reduced-motion` support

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
