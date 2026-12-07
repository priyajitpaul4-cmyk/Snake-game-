/* ============================================================
   SNAKE ARCADE – Retro Edition · controls.js
   Keyboard (arrows/WASD/shortcuts), swipe, and a professional
   hold-to-repeat D-pad. Prevents reversal into the neck.
   ============================================================ */
'use strict';

const Controls = (() => {
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right'
  };
  const DIR = { up: {x:0,y:-1}, down: {x:0,y:1}, left: {x:-1,y:0}, right: {x:1,y:0} };

  /* True while the user is typing in / adjusting a form control, or
     while a dialog owns the keyboard — game shortcuts must not fire then. */
  function isTyping(target) {
    if (!target || !target.tagName) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable === true;
  }

  function dialogOpen() {
    const overlay = document.getElementById('modalOverlay');
    return !!overlay && !overlay.hidden;
  }

  /* Game shortcuts only apply while the arena (Play view) is on screen. */
  function arenaActive() {
    const view = document.getElementById('view-play');
    return !!view && view.classList.contains('active');
  }

  function initKeyboard(handlers) {
    window.addEventListener('keydown', (ev) => {
      if (isTyping(ev.target) || dialogOpen()) return;
      // D-pad buttons handle their own Enter / Space
      if (ev.target && ev.target.closest && ev.target.closest('.dpad')) return;

      const code = ev.code;
      if (!arenaActive()) {
        // Elsewhere only Escape (close menu) and M (mute) do anything
        if (code === 'Escape') handlers.onEscape();
        else if (code === 'KeyM') handlers.onMute();
        return;
      }
      // Links and buttons keep their native Enter / Space behaviour
      if ((code === 'Enter' || code === 'Space') && ev.target && ev.target.closest &&
          ev.target.closest('a[href], button, summary, [role="button"]')) return;

      if (KEYMAP[code]) {
        ev.preventDefault();
        const d = DIR[KEYMAP[code]];
        handlers.onDirection(d.x, d.y);
        return;
      }
      switch (code) {
        case 'Space': case 'KeyP':
          ev.preventDefault(); handlers.onPause(); break;
        case 'Enter':
          ev.preventDefault(); handlers.onStart(); break;
        case 'KeyM':
          handlers.onMute(); break;
        case 'KeyF':
          ev.preventDefault(); handlers.onFullscreen(); break;
        case 'Escape':
          handlers.onEscape(); break;
      }
    }, { passive: false });
  }

  function initSwipe(element, onDirection) {
    if (!element) return;
    let startX = 0, startY = 0, tracking = false;
    element.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      startX = t.clientX; startY = t.clientY; tracking = true;
    }, { passive: true });
    element.addEventListener('touchmove', (e) => {
      if (tracking && e.cancelable) e.preventDefault();
    }, { passive: false });
    element.addEventListener('touchend', (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - startX, dy = t.clientY - startY;
      const absX = Math.abs(dx), absY = Math.abs(dy);
      if (Math.max(absX, absY) < 22) return;
      if (absX > absY) onDirection(dx > 0 ? DIR.right : DIR.left);
      else onDirection(dy > 0 ? DIR.down : DIR.up);
    }, { passive: true });
  }

  /* Hold-to-repeat D-pad: fire immediately, then repeat at a steady
     cadence while the pointer is held. One active pointer per button. */
  function initDpad(handlers) {
    const buttons = document.querySelectorAll('.dpad-btn[data-dir]');
    buttons.forEach(btn => {
      const dirName = btn.getAttribute('data-dir');
      const d = DIR[dirName];
      if (!d) return;

      let repeatTimer = null;
      let activePointer = null;
      let lastFire = 0;

      const fire = () => {
        const now = performance.now();
        if (now - lastFire < 55) return; // hard floor against double-fire
        lastFire = now;
        handlers.onDirection(d.x, d.y);
        if (navigator.vibrate && handlers.vibration && handlers.vibration()) {
          try { navigator.vibrate(12); } catch (e) { /* unsupported */ }
        }
      };
      const stopRepeat = () => {
        if (repeatTimer) { window.clearInterval(repeatTimer); repeatTimer = null; }
        activePointer = null;
        btn.classList.remove('is-held');
      };
      const startRepeat = (ev) => {
        if (ev) ev.preventDefault();
        if (activePointer !== null) return; // already tracking a pointer
        activePointer = ev && ev.pointerId !== undefined ? ev.pointerId : 'mouse';
        btn.classList.add('is-held');
        fire();
        window.clearInterval(repeatTimer);
        repeatTimer = window.setInterval(fire, 115);
        try { btn.setPointerCapture && ev.pointerId !== undefined && btn.setPointerCapture(ev.pointerId); } catch (e) { /* noop */ }
      };

      btn.addEventListener('pointerdown', startRepeat);
      ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave'].forEach(evt => {
        btn.addEventListener(evt, stopRepeat);
      });
      btn.addEventListener('contextmenu', e => e.preventDefault());
      btn.addEventListener('keydown', (e) => {
        if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); fire(); }
      });
    });

    const center = document.getElementById('dpadCenter');
    if (center) {
      const fireCenter = (e) => { e.preventDefault(); if (handlers.onCenter) handlers.onCenter(); };
      center.addEventListener('pointerdown', fireCenter);
      center.addEventListener('keydown', (e) => { if (e.code === 'Enter' || e.code === 'Space') fireCenter(e); });
    }
  }

  function init(handlers) {
    handlers = handlers || {};
    if (!handlers.onDirection) handlers.onDirection = () => {};
    initKeyboard(handlers);
    initSwipe(document.getElementById('boardWrap'), (d) => handlers.onDirection(d.x, d.y));
    initDpad(handlers);
  }

  return { init, DIR };
})();

if (typeof window !== 'undefined') window.Controls = Controls;
