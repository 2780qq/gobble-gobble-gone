// The page and the loop: boots the canvas, reads the keys, runs the shift, and plays the game's own
// sound from a small synth so nothing is loaded. A ?shot= query stages one of the screenshots.
import { W, H, TONES, PLAY, STAGES } from './config.js';
import { createRun, step, seedStage, hudOf } from './run.js';
import { draw } from './draw.js';

const canvas = document.getElementById('stage');
const g = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let run = createRun();
let audio = null;

/** The synth: one oscillator an action, so the game answers every input with a sound. */
function sound(kind) {
  if (!audio) {
    try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  }
  const tones = TONES[kind];
  if (!tones) return;
  let at = audio.currentTime;
  for (const t of tones) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = t.type || 'triangle';
    osc.frequency.setValueAtTime(t.f, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.16, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + t.d);
    osc.connect(gain); gain.connect(audio.destination);
    osc.start(at); osc.stop(at + t.d + 0.02);
    at += t.d;
  }
}

const keys = {
  jump: false, slide: false, dash: false,
  jumpEdge: false, slideEdge: false, dashEdge: false,
};
const held = new Set();

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  held.add(e.code);
  if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
    if (run.state === 'title') startRun();
    else if (run.state === 'playing') keys.jumpEdge = true;
  }
  if (e.code === 'KeyR' && (run.state === 'caught' || run.state === 'escaped')) startRun();
  if (e.code === 'Escape' && run.state === 'playing') run.state = 'paused';
  if (e.code === 'KeyP' && run.state === 'paused') run.state = 'playing';
});
window.addEventListener('keyup', (e) => held.delete(e.code));

function readInput() {
  return {
    jump: held.has('Space') || held.has('KeyW') || held.has('ArrowUp'),
    slide: held.has('ShiftLeft') || held.has('ArrowDown') || held.has('KeyS'),
    dash: held.has('KeyD') || held.has('ArrowRight'),
    jumpPressed: keys.jumpEdge,
    slidePressed: keys.slideEdge,
    dashPressed: keys.dashEdge,
  };
}

function startRun() {
  run = createRun();
  run.state = 'playing';
  seedStage(run);
  sound('escape');
}

/** The screenshots' moments, staged rather than played. */
function stageShot(kind) {
  run = createRun();
  if (kind === 'title') {
    run.state = 'title';
    run.t = 0.4;
    return;
  }
  run.state = 'playing';
  if (kind === 'run') {
    run.t = 6.2;
    run.distance = 620;
    run.stageIndex = 0;
    run.stage = STAGES[0];
    run.score = 3180;
    run.lives = 3;
    run.turkey = { x: 240, y: -96, vy: -120, onGround: false, jumps: 1, sliding: 0, hurt: 0, dash: 0, dashReady: 0, alive: true };
    run.farmer.x = 112;
    run.knives = [
      { uid: 1, x: 520, y: -46, hit: false, spin: 1.1 },
      { uid: 2, x: 700, y: -150, hit: false, spin: 3.4 },
      { uid: 3, x: 940, y: -46, hit: false, spin: 5.2 },
    ];
    run.ovens = [{ uid: 4, x: 840, y: 0, w: 120, height: 74, hit: false }];
    run.coins = [
      { uid: 5, x: 620, y: -210, taken: false },
      { uid: 6, x: 780, y: -190, taken: false },
    ];
    run.nextSpawn = 99999;
  } else if (kind === 'kitchen') {
    run.t = 18.4;
    run.distance = 420;
    run.stageIndex = 2;
    run.stage = STAGES[2];
    run.score = 11440;
    run.lives = 2;
    run.turkey = { x: 300, y: 0, vy: 0, onGround: true, jumps: 0, sliding: 220, hurt: 0, dash: 0, dashReady: 0, alive: true };
    run.farmer.x = 140;
    run.knives = [
      { uid: 7, x: 560, y: -150, hit: false, spin: 2.2 },
      { uid: 8, x: 760, y: -150, hit: false, spin: 4.0 },
      { uid: 9, x: 980, y: -46, hit: false, spin: 0.7 },
    ];
    run.ovens = [
      { uid: 10, x: 660, y: 0, w: 120, height: 74, hit: false },
      { uid: 11, x: 1060, y: 0, w: 120, height: 74, hit: false },
    ];
    run.coins = [{ uid: 12, x: 890, y: -215, taken: false }];
    run.nextSpawn = 99999;
  } else if (kind === 'caught') {
    run.t = 12.8;
    run.distance = 980;
    run.score = 4260;
    run.lives = 0;
    run.state = 'caught';
    run.farmer.x = 200;
  } else if (kind === 'escaped') {
    run.t = 46.2;
    run.distance = 1300;
    run.stageIndex = 2;
    run.stage = STAGES[2];
    run.score = 21480;
    run.lives = 1;
    run.state = 'escaped';
  }
}

if (shot) {
  stageShot(shot);
  draw(g, run);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    if (run.state === 'playing') {
      const input = readInput();
      step(run, input, dt);
      // the run's own sounds
      for (const e of run.events) {
        if (e.played) continue;
        e.played = true;
        if (e.kind === 'hit') sound('hit');
        if (e.kind === 'caught') sound('caught');
        if (e.kind === 'escape') sound('escape');
        if (e.kind === 'coin') sound('coin');
        if (e.kind === 'jump') sound('jump');
        if (e.kind === 'double') sound('double');
      }
      keys.jumpEdge = false;
    }
    draw(g, run);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // the first input starts the audio context, which browsers require of a gesture
  window.addEventListener('pointerdown', () => { if (!audio) sound('jump'); }, { once: true });
}
