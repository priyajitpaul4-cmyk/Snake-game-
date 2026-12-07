/* ============================================================
   SNAKE ARCADE – Retro Edition · achievements.js
   Badge system. Checks run after every finished game.
   ============================================================ */
'use strict';

const Achievements = (() => {
  const LIST = [
    { id: 'first_bite',     icon: '🍎', name: 'First Bite',      desc: 'Eat your very first food.',              check: s => s.food >= 1 },
    { id: 'gourmet',        icon: '🍕', name: 'Gourmet Snake',   desc: 'Eat 50 foods in total.',                check: s => s.food >= 50 },
    { id: 'hundred',        icon: '💯', name: '100 Points Club', desc: 'Score 100+ in a single game.',          check: s => s.best >= 100 },
    { id: 'score_hunter',   icon: '🎯', name: 'Score Hunter',    desc: 'Score 250+ in a single game.',          check: s => s.best >= 250 },
    { id: 'speed_demon',    icon: '⚡', name: 'Speed Demon',     desc: 'Reach level 6 in a single game.',       check: s => s.bestLevel >= 6 },
    { id: 'survival_master',icon: '🛡️', name: 'Survival Master', desc: 'Score 150+ in Survival mode.',          check: s => s.bestSurvival >= 150 },
    { id: 'time_lord',      icon: '⏱️', name: 'Time Lord',       desc: 'Score 150+ in a Time Attack run.',      check: s => s.bestTimeAttack >= 150 },
    { id: 'perfect_run',    icon: '✨', name: 'Perfect Run',     desc: 'Reach a ×5 combo multiplier.',          check: s => s.bestCombo >= 5 },
    { id: 'star_collector', icon: '⭐', name: 'Star Collector',  desc: 'Collect 5 bonus stars in total.',       check: s => s.bonus >= 5 },
    { id: 'explorer',       icon: '🧭', name: 'Mode Explorer',   desc: 'Play 7 different game modes.',          check: s => (s.modesPlayed || []).length >= 7 },
    { id: 'marathoner',     icon: '🕹️', name: 'Arcade Regular',  desc: 'Play 25 games in total.',               check: s => s.games >= 25 },
    { id: 'long_boi',       icon: '📏', name: 'Long Boi',        desc: 'Grow a snake of length 25+.',           check: s => s.bestLength >= 25 },
    { id: 'daily_champion', icon: '📅', name: 'Daily Champion',  desc: 'Complete a Daily Challenge.',           check: s => s.dailyWins >= 1 },
    { id: 'speed_runner',   icon: '🏁', name: 'Speed Runner',    desc: 'Win a Speed Run (150+ points).',        check: s => (s.speedrunWins || 0) >= 1 },
    { id: 'color_master',   icon: '🎨', name: 'Color Master',    desc: 'Score 120+ in Color Rush.',             check: s => (s.colorRushBest || 0) >= 120 },
    { id: 'treasure_king',  icon: '👑', name: 'Treasure King',   desc: 'Score 300+ in a Treasure Hunt.',        check: s => (s.treasureBest || 0) >= 300 },
    { id: 'grand_explorer', icon: '🧭', name: 'Grand Explorer',  desc: 'Play all 11 game modes.',               check: s => (s.modesPlayed || []).length >= 11 },
    { id: 'fashionista',    icon: '🎩', name: 'Fashionista',     desc: 'Play with 5 different snake skins.',    check: s => (s.skinsUsed || []).length >= 5 }
  ];

  function unlockedCount() {
    return Object.keys(Store.get().achievements).length;
  }

  function isUnlocked(id) {
    return !!Store.get().achievements[id];
  }

  /* Check everything, persist new unlocks, return the newly unlocked list. */
  function checkAll() {
    const data = Store.get();
    const stats = data.stats;
    const newly = [];
    for (const a of LIST) {
      if (!data.achievements[a.id]) {
        let passed = false;
        try { passed = !!a.check(stats); } catch (e) { passed = false; }
        if (passed) {
          data.achievements[a.id] = Date.now();
          newly.push(a);
        }
      }
    }
    if (newly.length) Store.save();
    return newly;
  }

  function render(container) {
    if (!container) return;
    const data = Store.get();
    container.innerHTML = '';
    for (const a of LIST) {
      const unlocked = !!data.achievements[a.id];
      const card = document.createElement('div');
      card.className = 'card ach-card' + (unlocked ? ' unlocked' : '');
      card.innerHTML =
        '<div class="ach-icon" aria-hidden="true">' + (unlocked ? a.icon : '🔒') + '</div>' +
        '<div><h3>' + esc(a.name) + '</h3><p>' + esc(a.desc) + '</p>' +
        '<span class="ach-state">' + (unlocked ? 'Unlocked ' + new Date(data.achievements[a.id]).toLocaleDateString() : 'Locked') + '</span></div>';
      container.appendChild(card);
    }
  }

  function progress() {
    return { unlocked: unlockedCount(), total: LIST.length };
  }

  function esc(str) {
    return String(str).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  return { LIST, checkAll, render, progress, unlockedCount };
})();

if (typeof window !== 'undefined') window.Achievements = Achievements;
