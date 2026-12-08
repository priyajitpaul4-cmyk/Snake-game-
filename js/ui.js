/* ============================================================
   SNAKE ARCADE – Retro Edition · ui.js
   View switching, toasts, modal confirm dialog, shared renderers.
   ============================================================ */
'use strict';

const UI = (() => {
  const VIEWS = ['home', 'play', 'modes', 'howto', 'achievements', 'stats', 'leaderboard', 'settings', 'about'];

  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  /* ---------- Views ---------- */
  /* Optional hook: runs right before the app leaves the Play view, so a live
     run can be held instead of playing on unseen. */
  let beforeLeavePlay = null;
  function onLeavePlay(fn) { beforeLeavePlay = typeof fn === 'function' ? fn : null; }

  function showView(name) {
    if (VIEWS.indexOf(name) === -1) name = 'home';
    const play = document.getElementById('view-play');
    if (name !== 'play' && play && play.classList.contains('active') && beforeLeavePlay) {
      try { beforeLeavePlay(); } catch (e) { /* navigation must never be blocked */ }
    }
    VIEWS.forEach(v => {
      const el = document.getElementById('view-' + v);
      if (el) el.classList.toggle('active', v === name);
    });
    qsa('.nav-link').forEach(a => a.classList.toggle('active', a.dataset.nav === name));
    const nav = qs('#navLinks');
    if (nav) nav.classList.remove('open');
    const navToggle = qs('#navToggle');
    if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
    qsa('.nav-link').forEach(a => {
      if (a.dataset.nav === name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (name === 'play') {
      // Hand the keyboard back to the game, so Space / Enter / arrows work
      // right after arriving from a link or button.
      const canvas = document.getElementById('gameCanvas');
      if (canvas && typeof canvas.focus === 'function') {
        try { canvas.focus({ preventScroll: true }); } catch (e) { /* noop */ }
      }
    } else {
      const heading = qs('#view-' + name + ' h1, #view-' + name + ' h2');
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        try { heading.focus({ preventScroll: true }); } catch (e) { /* noop */ }
      }
    }
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  /* ---------- Toasts ---------- */
  function toast(html, ms) {
    const wrap = qs('#toastWrap');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = html;
    wrap.appendChild(el);
    while (wrap.children.length > 4) wrap.firstElementChild.remove();
    window.setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(24px)'; }, Math.max(0, (ms || 3200) - 250));
    window.setTimeout(() => el.remove(), ms || 3200);
  }

  /* ---------- Modal confirm (promise-based) ---------- */
  function confirmModal(title, message) {
    return new Promise((resolve) => {
      const overlay = qs('#modalOverlay');
      const confirmBtn = qs('#modalConfirm');
      const cancelBtn = qs('#modalCancel');
      const previousFocus = document.activeElement;
      const background = qsa('#main, .navbar, .footer');
      const previousInert = background.map(el => el.hasAttribute('inert'));
      qs('#modalTitle').textContent = title || 'Are you sure?';
      qs('#modalMsg').textContent = message || '';
      overlay.hidden = false;
      background.forEach(el => el.setAttribute('inert', ''));
      confirmBtn.focus();
      let settled = false;
      function done(result) {
        if (settled) return; // a key press can also trigger the focused button's click
        settled = true;
        overlay.hidden = true;
        background.forEach((el, i) => { if (!previousInert[i]) el.removeAttribute('inert'); });
        confirmBtn.removeEventListener('click', onConfirm);
        cancelBtn.removeEventListener('click', onCancel);
        overlay.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKey);
        if (previousFocus && previousFocus.isConnected && typeof previousFocus.focus === 'function') {
          try { previousFocus.focus({ preventScroll: true }); } catch (e) { /* noop */ }
        }
        resolve(result);
      }
      function onConfirm() { done(true); }
      function onCancel() { done(false); }
      function onBackdrop(e) { if (e.target === overlay) done(false); }
      function onKey(e) {
        if (e.code === 'Escape') { e.preventDefault(); done(false); return; }
        if (e.code === 'Tab') {
          // Only the two dialog actions are reachable while it is open.
          if (e.shiftKey && document.activeElement === confirmBtn) { e.preventDefault(); cancelBtn.focus(); }
          else if (!e.shiftKey && document.activeElement === confirmBtn) { e.preventDefault(); cancelBtn.focus(); }
          else if (!e.shiftKey && document.activeElement === cancelBtn) { e.preventDefault(); confirmBtn.focus(); }
          return;
        }
        // Enter confirms — unless Cancel has the focus.
        if (e.code === 'Enter' && document.activeElement !== cancelBtn) { e.preventDefault(); done(true); }
      }
      confirmBtn.addEventListener('click', onConfirm);
      cancelBtn.addEventListener('click', onCancel);
      overlay.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKey);
    });
  }

  /* ---------- Mode cards ---------- */
  function buildModeCards(container, onPlay) {
    if (!container) return;
    container.innerHTML = '';
    for (const m of MODES) {
      const card = document.createElement('article');
      card.className = 'card mode-card';
      card.innerHTML =
        '<span class="mode-emoji" aria-hidden="true">' + m.emoji + '</span>' +
        '<h3>' + m.name + '</h3>' +
        '<p>' + m.desc + '</p>' +
        '<div class="mode-tags">' +
          '<span class="tag hot">' + m.tag + '</span>' +
          (m.timeLimit ? '<span class="tag">' + m.timeLimit + 's</span>' : '') +
          (m.scoreMult > 1 ? '<span class="tag">×' + m.scoreMult + ' PTS</span>' : '') +
          (m.walls === 'wrap' ? '<span class="tag">WRAP</span>' : '<span class="tag">WALLS</span>') +
        '</div>' +
        '<button class="btn btn-primary" type="button">▶ Play ' + m.name + '</button>';
      card.querySelector('button').addEventListener('click', () => onPlay(m.id));
      container.appendChild(card);
    }
  }

  function fillModeSelect(select) {
    if (!select) return;
    select.innerHTML = '';
    for (const m of MODES) {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.emoji + ' ' + m.name;
      select.appendChild(opt);
    }
  }

  /* ---------- Stats / history / leaderboard / home ---------- */
  function formatTime(totalSeconds) {
    const s = Math.round(totalSeconds || 0);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
    if (h > 0) return h + 'h ' + m + 'm';
    return m + 'm ' + (s % 60) + 's';
  }

  function renderHome() {
    const s = Store.getStats();
    qs('#homeBest').textContent = s.best;
    qs('#homeGames').textContent = s.games;
    qs('#homeFood').textContent = s.food;
    const p = Achievements.progress();
    qs('#homeAch').textContent = p.unlocked + '/' + p.total;
  }

  function renderStats() {
    const s = Store.getStats();
    qs('#statGames').textContent = s.games;
    qs('#statBest').textContent = s.best;
    qs('#statTotalScore').textContent = s.totalScore;
    qs('#statFood').textContent = s.food;
    qs('#statLength').textContent = s.bestLength;
    qs('#statTime').textContent = formatTime(s.totalTime);
    qs('#statBonus').textContent = s.bonus;
    qs('#statCombo').textContent = '×' + s.bestCombo;

    const list = qs('#historyList');
    const empty = qs('#historyEmpty');
    const history = Store.get().history;
    list.innerHTML = '';
    if (!history.length) { empty.hidden = false; return; }
    empty.hidden = true;
    for (const h of history.slice(0, 10)) {
      const mode = MODES.find(m => m.id === h.mode);
      const li = document.createElement('li');
      li.innerHTML =
        '<span>' + new Date(h.date).toLocaleDateString() + ' · ' + (mode ? mode.emoji + ' ' + mode.name : h.mode) + '</span>' +
        '<span><strong>' + h.score + '</strong> pts · ' + h.food + ' food · Lv ' + h.level + '</span>';
      list.appendChild(li);
    }
  }

  function renderLeaderboard() {
    const tbody = qs('#lbBody');
    const empty = qs('#lbEmpty');
    const rows = Store.get().leaderboard;
    tbody.innerHTML = '';
    if (!rows.length) { empty.hidden = false; return; }
    empty.hidden = true;
    rows.forEach((r, i) => {
      const mode = MODES.find(m => m.id === r.mode);
      const tr = document.createElement('tr');
      tr.innerHTML =
        '<td>' + (i + 1) + '</td>' +
        '<td>' + escapeHtml(r.name) + '</td>' +
        '<td>' + r.score + '</td>' +
        '<td>' + (mode ? mode.name : escapeHtml(String(r.mode))) + '</td>' +
        '<td>' + new Date(r.date).toLocaleDateString() + '</td>';
      tbody.appendChild(tr);
    });
  }

  function renderAchievements() {
    Achievements.render(qs('#achGrid'));
    const p = Achievements.progress();
    qs('#achProgressText').textContent = p.unlocked + ' / ' + p.total + ' unlocked';
    qs('#achProgressBar').style.width = (p.total ? (p.unlocked / p.total) * 100 : 0) + '%';
    const progress = qs('#achProgress');
    if (progress) {
      progress.setAttribute('aria-valuemax', String(p.total));
      progress.setAttribute('aria-valuenow', String(p.unlocked));
    }
  }

  function renderAll() {
    renderHome();
    renderStats();
    renderLeaderboard();
    renderAchievements();
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  return { qs, qsa, showView, onLeavePlay, toast, confirmModal, buildModeCards, fillModeSelect,
           renderHome, renderStats, renderLeaderboard, renderAchievements, renderAll,
           formatTime, escapeHtml };
})();

if (typeof window !== 'undefined') window.UI = UI;
