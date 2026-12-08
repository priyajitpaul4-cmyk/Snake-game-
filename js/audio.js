/* ============================================================
   SNAKE ARCADE – Retro Edition · audio.js
   Web Audio API: all SFX + chiptune music are synthesized.
   Audio starts only after a user gesture (ensureCtx).
   Phase 2: distinct eat sounds per food, UI selection sounds.
   ============================================================ */
'use strict';

const AudioEngine = (() => {
  let ctx = null;
  let master = null, sfxBus = null, musicBus = null;
  let sfxVol = 0.7, musicVol = 0.5;
  let soundOn = true, musicOn = true, muted = false;

  let musicTimer = null, musicStep = 0, nextStepTime = 0;
  const noiseBuffers = new Map();
  let hatBuffer = null;
  const BPM = 138;
  const STEP_DUR = 60 / BPM / 2; // eighth notes

  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  // A minor chiptune loop, 32 eighth-steps (Am – F – C – G)
  const LEAD = [69, 0, 72, 76, 81, 0, 79, 76, 74, 0, 72, 0, 67, 0, 64, 0,
                65, 0, 69, 72, 77, 0, 76, 72, 71, 0, 74, 72, 71, 0, 67, 0];
  const BASS = [45, 0, 0, 0, 41, 0, 0, 0, 48, 0, 0, 0, 43, 0, 43, 0]; // A2 F2 C3 G2

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); }
      catch (e) { return null; }
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.gain.value = sfxVol; sfxBus.connect(master);
      musicBus = ctx.createGain(); musicBus.gain.value = musicVol * 0.55; musicBus.connect(master);
    }
    if (ctx.state === 'suspended') {
      try { const resumed = ctx.resume(); if (resumed && resumed.catch) resumed.catch(() => {}); } catch (e) { /* gesture required */ }
    }
    return ctx;
  }

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  function configure(opts) {
    opts = opts || {};
    if (opts.sfxVol !== undefined) sfxVol = clamp01(opts.sfxVol);
    if (opts.musicVol !== undefined) musicVol = clamp01(opts.musicVol);
    if (opts.sound !== undefined) soundOn = !!opts.sound;
    if (opts.music !== undefined) musicOn = !!opts.music;
    if (opts.muted !== undefined) muted = !!opts.muted;
    if (ctx) {
      sfxBus.gain.setValueAtTime(sfxVol, ctx.currentTime);
      musicBus.gain.setValueAtTime(musicVol * 0.55, ctx.currentTime);
      master.gain.setValueAtTime(muted ? 0 : 0.9, ctx.currentTime);
    }
    // Music only ever starts once a user gesture has unlocked audio
    // (see unlock() below); never create the context before that.
    if (!musicOn) stopMusic();
    else if (ctx && !musicTimer) startMusic(false);
  }

  function tone(opts) {
    if (!soundOn) return;
    const c = ensureCtx(); if (!c) return;
    const t0 = c.currentTime + (opts.delay || 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = opts.type || 'square';
    o.frequency.setValueAtTime(opts.freq || 440, t0);
    if (opts.slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, opts.slideTo), t0 + (opts.dur || 0.15));
    const peak = opts.vol || 0.5;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (opts.dur || 0.15));
    o.connect(g); g.connect(sfxBus);
    o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (e) { /* already disconnected */ } };
    o.start(t0); o.stop(t0 + (opts.dur || 0.15) + 0.02);
  }

  function noiseBuffer(dur) {
    const key = Math.round(dur * 1000);
    if (noiseBuffers.has(key)) return noiseBuffers.get(key);
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const dataBuf = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) dataBuf[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    noiseBuffers.set(key, buffer);
    return buffer;
  }

  function noise(opts) {
    if (!soundOn) return;
    opts = opts || {};
    const c = ensureCtx(); if (!c) return;
    const t0 = c.currentTime + (opts.delay || 0);
    const dur = opts.dur || 0.3;
    const src = c.createBufferSource(); src.buffer = noiseBuffer(dur);
    const filter = c.createBiquadFilter(); filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.freq || 900, t0);
    const g = c.createGain();
    g.gain.setValueAtTime(opts.vol || 0.5, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(g); g.connect(sfxBus);
    src.onended = () => { try { src.disconnect(); filter.disconnect(); g.disconnect(); } catch (e) { /* already disconnected */ } };
    src.start(t0);
  }

  function musicNote(freq, t0, dur, type, vol) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(musicBus);
    o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (e) { /* already disconnected */ } };
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function hat(t0, vol) {
    if (!hatBuffer) {
      const bufferSize = Math.floor(ctx.sampleRate * 0.03);
      hatBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const d = hatBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = ctx.createBufferSource(); src.buffer = hatBuffer;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(hp); hp.connect(g); g.connect(musicBus);
    src.onended = () => { try { src.disconnect(); hp.disconnect(); g.disconnect(); } catch (e) { /* already disconnected */ } };
    src.start(t0);
  }

  function scheduleStep(stepIdx, t0) {
    const leadNote = LEAD[stepIdx % 32];
    if (leadNote) musicNote(midi(leadNote), t0, STEP_DUR * 1.8, 'square', 0.16);
    const bassIdx = Math.floor((stepIdx % 32) / 2) % 16;
    const bassNote = BASS[bassIdx];
    if (bassNote && stepIdx % 2 === 0 && (stepIdx % 4) < 2) musicNote(midi(bassNote), t0, STEP_DUR * 3.6, 'triangle', 0.5);
    if (stepIdx % 2 === 0) hat(t0, stepIdx % 4 === 0 ? 0.25 : 0.12);
  }

  function startMusic(reset) {
    if (!musicOn) return;
    const c = ensureCtx(); if (!c) return;
    if (musicTimer) return;
    if (reset !== false) musicStep = 0;
    nextStepTime = c.currentTime + 0.08;
    musicTimer = window.setInterval(() => {
      if (!ctx || !musicOn) return;
      const now = ctx.currentTime;
      // Browsers heavily throttle background timers. Never try to catch
      // up by scheduling minutes of stale notes in a single callback.
      if (nextStepTime < now - 0.25) nextStepTime = now + 0.05;
      let guard = 0;
      while (nextStepTime < now + 0.6 && guard++ < 16) {
        scheduleStep(musicStep, nextStepTime);
        nextStepTime += STEP_DUR;
        musicStep = (musicStep + 1) % 32;
      }
    }, 120);
  }

  function stopMusic() {
    if (musicTimer) { window.clearInterval(musicTimer); musicTimer = null; }
  }

  /* ---------- Public SFX ---------- */
  const sfx = {
    start()   { tone({ freq: 523, dur: .12, type:'square', vol:.4 }); tone({ freq: 659, dur: .12, delay:.1, type:'square', vol:.4 }); tone({ freq: 880, dur: .2, delay:.2, type:'square', vol:.45 }); },
    over()    { [880, 659, 523, 330, 220].forEach((f,i) => tone({ freq:f, dur:.22, delay:i*.14, type:'square', vol:.35 })); },
    level()   { [523, 659, 784, 1047].forEach((f,i) => tone({ freq:f, dur:.15, delay:i*.08, type:'triangle', vol:.5 })); },
    hit()     { noise({ dur:.35, vol:.5, freq:600 }); tone({ freq:110, slideTo:55, dur:.35, type:'sawtooth', vol:.5 }); },
    click()   { tone({ freq: 1800, dur: .03, type:'square', vol:.18 }); },
    count()   { tone({ freq: 660, dur: .09, type:'square', vol:.35 }); },
    go()      { tone({ freq: 1320, dur: .3, type:'square', vol:.45 }); },
    unlock()  { [1047, 1319, 1568, 2093].forEach((f,i) => tone({ freq:f, dur:.18, delay:i*.07, type:'sine', vol:.4 })); },
    gameWin() { [523, 659, 784, 1047, 1319].forEach((f,i) => tone({ freq:f, dur:.2, delay:i*.09, type:'triangle', vol:.45 })); },

    /* Phase 2 additions */
    eatApple()     { tone({ freq: 740, slideTo: 1180, dur: .09, type:'square', vol:.4 }); tone({ freq: 1568, dur: .08, delay:.05, type:'sine', vol:.3 }); },
    eatGolden()    { [1319, 1760, 2093].forEach((f,i) => tone({ freq:f, dur:.12, delay:i*.05, type:'sine', vol:.4 })); },
    eatStrawberry(){ tone({ freq: 880, slideTo: 1320, dur: .08, type:'triangle', vol:.4 }); },
    eatCherry()    { tone({ freq: 987, dur: .06, type:'square', vol:.35 }); tone({ freq: 987, dur: .06, delay:.09, type:'square', vol:.3 }); },
    eatDiamond()   { [2093, 2637, 3136].forEach((f,i) => tone({ freq:f, dur:.16, delay:i*.06, type:'sine', vol:.35 })); noise({ dur:.08, vol:.15, freq:6000, delay:.05 }); },
    eatStar()      { tone({ freq: 1568, slideTo: 2349, dur: .12, type:'sine', vol:.4 }); },
    eatOrb()       { tone({ freq: 392, slideTo: 784, dur: .16, type:'sine', vol:.45 }); tone({ freq: 784, dur: .1, delay:.12, type:'sine', vol:.3 }); },
    eatRainbow()   { [659, 784, 987, 1319].forEach((f,i) => tone({ freq:f, dur:.1, delay:i*.045, type:'triangle', vol:.38 })); },
    eatMystery()   { tone({ freq: 500, slideTo: 1500, dur: .14, type:'square', vol:.3 }); tone({ freq: 1500, slideTo: 700, dur: .14, delay:.12, type:'square', vol:.3 }); },
    eatCoin()      { tone({ freq: 988, dur: .06, type:'square', vol:.4 }); tone({ freq: 1319, dur: .22, delay:.06, type:'square', vol:.4 }); },
    eatBonus()     { [1319, 1568, 2093, 2637].forEach((f,i) => tone({ freq:f, dur:.12, delay:i*.06, type:'sine', vol:.4 })); },
    eatTreasure()  { [523, 784, 1047, 1568, 2093].forEach((f,i) => tone({ freq:f, dur:.14, delay:i*.07, type:'triangle', vol:.4 })); noise({ dur:.1, vol:.12, freq:8000, delay:.2 }); },
    eatRush()      { tone({ freq: 880, slideTo: 1760, dur: .1, type:'square', vol:.35 }); },
    eatWrong()     { tone({ freq: 220, slideTo: 130, dur: .22, type:'sawtooth', vol:.4 }); },
    combo()        { tone({ freq: 1175, dur: .07, type:'triangle', vol:.35 }); tone({ freq: 1568, dur: .1, delay:.06, type:'triangle', vol:.35 }); },
    bonusAppear()  { [1568, 2093].forEach((f,i) => tone({ freq:f, dur:.09, delay:i*.07, type:'sine', vol:.3 })); },
    skinSelect()   { tone({ freq: 1047, dur: .07, type:'sine', vol:.35 }); tone({ freq: 1568, dur: .12, delay:.06, type:'sine', vol:.35 }); },
    themeSelect()  { tone({ freq: 659, dur: .08, type:'triangle', vol:.35 }); tone({ freq: 988, dur: .1, delay:.07, type:'triangle', vol:.35 }); tone({ freq: 1319, dur: .12, delay:.14, type:'triangle', vol:.35 }); },
    apply()        { tone({ freq: 880, dur: .1, type:'triangle', vol:.4 }); tone({ freq: 1175, dur: .15, delay:.08, type:'triangle', vol:.4 }); },
    whoosh()       { noise({ dur: .18, vol: .25, freq: 1800 }); },
    denied()       { tone({ freq: 196, dur: .18, type:'square', vol:.3 }); }
  };

  /* Route eat feedback to the right synthesized chirp. */
  const EAT_SOUND = {
    apple: 'eatApple', golden: 'eatGolden', strawberry: 'eatStrawberry', cherry: 'eatCherry',
    diamond: 'eatDiamond', star: 'eatStar', orb: 'eatOrb', rainbow: 'eatRainbow',
    mystery: 'eatMystery', coin: 'eatCoin', bonus: 'eatBonus', treasure: 'eatTreasure', rush: 'eatRush'
  };

  function play(name) { if (sfx[name]) sfx[name](); }
  function playEat(type, isWrong) {
    if (isWrong) { sfx.eatWrong(); return; }
    const key = EAT_SOUND[type] || 'eatApple';
    if (sfx[key]) sfx[key]();
  }

  function toggleMute() {
    muted = !muted;
    if (ctx) master.gain.setValueAtTime(muted ? 0 : 0.9, ctx.currentTime);
    return muted;
  }

  /* Browsers only allow audio after a user gesture: the first tap or
     key press creates the context and starts the music. */
  function unlock() {
    const c = ensureCtx();
    if (c && musicOn && !musicTimer) startMusic(false);
  }

  if (typeof window !== 'undefined' && window.addEventListener) {
    ['pointerdown', 'keydown', 'touchend'].forEach(evt => {
      window.addEventListener(evt, unlock, { passive: true });
    });
    window.addEventListener('pagehide', stopMusic);
    window.addEventListener('pageshow', () => { if (ctx && musicOn) startMusic(false); });
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopMusic();
      else if (ctx && musicOn) startMusic(false);
    });
  }

  return { configure, play, playEat, startMusic, stopMusic, toggleMute,
           ensureCtx, unlock, isMusicOn: () => musicOn, isMuted: () => muted };
})();

if (typeof window !== 'undefined') window.AudioEngine = AudioEngine;
