/* ============================================================
   SNAKE ARCADE — Web Audio scheduler regression tests.
   Uses a small deterministic AudioContext stand-in; no sound device.
   ============================================================ */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SOURCE = fs.readFileSync(path.join(__dirname, '..', 'js', 'audio.js'), 'utf8');

function boot() {
  const timers = new Map();
  let timerId = 0;
  const starts = [];
  const disconnected = [];
  const gains = [];
  const context = {
    state: 'running', currentTime: 0, sampleRate: 44100, destination: {},
    resume() { this.state = 'running'; return Promise.resolve(); },
    createGain() {
      const param = {
        value: 0,
        setValueAtTime(v) { this.value = v; },
        linearRampToValueAtTime(v) { this.value = v; },
        exponentialRampToValueAtTime(v) { this.value = v; }
      };
      const node = { gain: param, connect() {}, disconnect() { disconnected.push('gain'); } };
      gains.push(param); return node;
    },
    createOscillator() {
      return {
        type: 'sine', frequency: { value: 0, setValueAtTime(v) { this.value = v; }, exponentialRampToValueAtTime(v) { this.value = v; } },
        connect() {}, disconnect() { disconnected.push('oscillator'); },
        start(t) { starts.push(t); }, stop() {}
      };
    },
    createBuffer(_channels, length) { return { getChannelData: () => new Float32Array(length) }; },
    createBufferSource() {
      return { buffer: null, connect() {}, disconnect() { disconnected.push('source'); }, start(t) { starts.push(t); }, stop() {} };
    },
    createBiquadFilter() {
      return { type: 'lowpass', frequency: { value: 0, setValueAtTime(v) { this.value = v; } }, connect() {}, disconnect() { disconnected.push('filter'); } };
    }
  };
  const window = {
    AudioContext: function () { return context; },
    setInterval(fn) { const id = ++timerId; timers.set(id, fn); return id; },
    clearInterval(id) { timers.delete(id); },
    addEventListener() {}
  };
  const AudioEngine = new Function('window', 'console', SOURCE + '\n;return AudioEngine;')(window, console);
  return {
    AudioEngine, context, starts, disconnected, gains,
    timers, runTimers() { for (const fn of [...timers.values()]) fn(); }
  };
}

test('audio: music needs a gesture and repeated unlocks do not duplicate the scheduler', () => {
  const t = boot();
  t.AudioEngine.configure({ music: true, sound: true });
  assert.equal(t.timers.size, 0);
  t.AudioEngine.unlock();
  assert.equal(t.timers.size, 1);
  t.AudioEngine.unlock();
  t.AudioEngine.startMusic();
  assert.equal(t.timers.size, 1);
  t.AudioEngine.stopMusic();
  assert.equal(t.timers.size, 0);
});

test('audio: a hidden-tab backlog cannot schedule hundreds of notes in the past', () => {
  const t = boot();
  t.AudioEngine.configure({ music: true, sound: false });
  t.AudioEngine.unlock();
  t.context.currentTime = 0.2;
  t.runTimers();
  t.starts.length = 0;
  t.context.currentTime = 120; // simulate a throttled/hidden tab waking up
  t.runTimers();
  assert.ok(t.starts.length <= 12, 'only the near future is scheduled, got ' + t.starts.length + ' starts');
  assert.ok(t.starts.every((time) => time >= 119.75), 'no stale note starts in the past');
});

test('audio: disabling music clears its timer and mute controls the master gain', () => {
  const t = boot();
  t.AudioEngine.configure({ music: true, sound: true, muted: true });
  t.AudioEngine.unlock();
  assert.equal(t.timers.size, 1);
  assert.equal(t.gains[0].value, 0, 'master is muted');
  t.AudioEngine.configure({ music: false });
  assert.equal(t.timers.size, 0);
});

test('audio: disabled SFX do not create oscillators', () => {
  const t = boot();
  t.AudioEngine.configure({ music: false, sound: false });
  t.AudioEngine.play('click');
  assert.equal(t.starts.length, 0);
});
