/* ============================================================
   SNAKE ARCADE – Retro Edition · controls.js
   Keyboard (arrows/WASD/shortcuts), touch swipe, on-screen D-pad.
   ============================================================ */
'use strict';

const Controls = (() => {
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right'
  };
  const DIR = { up: {x:0,y:-1}, down: {x:0,y:1}, left: {x:-1,y:0}, right: {x:1,y:0} };

  function initKeyboard(handlers) {
    window.addEventListener('keydown', (ev) => {
      const code = ev.code;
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
      // Prevent page scroll/pull-to-refresh while swiping on the board
      if (tracking && e.cancelable) e.preventDefault();
    }, { passive: false });
    element.addEventListener('touchend', (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - startX, dy = t.clientY - startY;
      const absX = Math.abs(dx), absY = Math.abs(dy);
      if (Math.max(absX, absY) < 24) return; // too small — treat as tap
      if (absX > absY) onDirection(dx > 0 ? DIR.right : DIR.left);
      else onDirection(dy > 0 ? DIR.down : DIR.up);
    }, { passive: true });
  }

  function initDpad(handlers) {
    document.querySelectorAll('.dpad-btn').forEach(btn => {
      const dirName = btn.getAttribute('data-dir');
      const d = DIR[dirName];
      if (!d) return;
      const fire = (e) => { e.preventDefault(); handlers.onDirection(d.x, d.y); };
      btn.addEventListener('pointerdown', fire);
      btn.addEventListener('keydown', (e) => {
        if (e.code === 'Enter' || e.code === 'Space') fire(e);
      });
    });
  }

  function init(handlers) {
    initKeyboard(handlers);
    initSwipe(document.getElementById('boardWrap'), (d) => handlers.onDirection(d.x, d.y));
    initDpad(handlers);
  }

  return { init, DIR };
})();

if (typeof window !== 'undefined') window.Controls = Controls;
