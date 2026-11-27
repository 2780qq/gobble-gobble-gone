// The run's state and every rule over it: the turkey, the farmer behind, the knives and ovens ahead,
// the distance still to run, the lives, and the stage. Pure data and arithmetic, so the renderer only
// reads and a screenshot can stage any moment.
import { PLAY, STAGES, W } from './config.js';

let uid = 0;

/** A fresh run, on its first stage, with the farmer a screen behind. */
export function createRun() {
  return {
    t: 0, stageIndex: 0, stage: STAGES[0],
    distance: 0, speed: PLAY.startSpeed,
    turkey: {
      x: 220, y: 0, vy: 0, onGround: true, jumps: 0,
      sliding: 0, hurt: 0, dash: 0, dashReady: 0, alive: true,
    },
    farmer: { x: -260, y: 0, searchTimer: 0, mode: 'chase', alert: 0 },
    knives: [], ovens: [], coins: [], nextSpawn: 900,
    lives: PLAY.lives, score: 0, state: 'title',   // title | playing | caught | escaped
    best: 0, stageBanner: 0, shake: 0, events: [],
  };
}

/** Advances the run by dt seconds with the input the player holds. */
export function step(r, input, dt) {
  if (r.state !== 'playing') return r;
  r.t += dt;
  const T = r.turkey;

  // the speed rises with the ground covered, then holds
  r.speed = Math.min(PLAY.maxSpeed, PLAY.startSpeed + r.distance * PLAY.speedGain);
  r.distance += (r.speed * dt);

  // jump: one on the ground, one more in the air, and a slide that ducks a knife
  if (input.jump) {
    if (T.onGround) {
      T.vy = -PLAY.jumpSpeed; T.onGround = false; T.jumps = 1; emit(r, 'jump');
    } else if (T.jumps < 2) {
      T.vy = -PLAY.doubleJumpSpeed; T.jumps = 2; emit(r, 'double');
    }
  }
  if (input.slide && T.onGround) T.sliding = PLAY.slideMs;
  if (input.dash && T.dashReady <= 0) {
    T.dash = PLAY.dashMs; T.dashReady = PLAY.dashCooldownMs; emit(r, 'dash');
  }

  T.vy += PLAY.gravity * dt;
  T.y += T.vy * dt;
  if (T.y >= 0) { T.y = 0; T.vy = 0; T.onGround = true; T.jumps = 0; }
  if (T.sliding > 0) T.sliding = Math.max(0, T.sliding - dt * 1000);
  if (T.hurt > 0) T.hurt = Math.max(0, T.hurt - dt * 1000);
  if (T.dash > 0) T.dash = Math.max(0, T.dash - dt * 1000);
  if (T.dashReady > 0) T.dashReady = Math.max(0, T.dashReady - dt * 1000);

  // the hazards scroll toward the turkey
  const scroll = r.speed * dt * (T.dash > 0 ? 2.4 : 1);
  moveHazards(r, scroll, dt);
  moveCoins(r, scroll, dt);

  // the farmer closes in when the turkey slows, falls back when it runs clean
  updateFarmer(r, dt);

  // spawn the next hazard
  r.nextSpawn -= scroll;
  if (r.nextSpawn <= 0) {
    spawnHazard(r);
    const s = r.stage;
    r.nextSpawn = s.gapMin + Math.random() * (s.gapMax - s.gapMin);
  }

  // the stage's end, and the run's end
  const stageLimit = r.stage.distance;
  if (r.distance >= stageLimit && r.stageIndex < STAGES.length - 1) {
    r.stageIndex++;
    r.stage = STAGES[r.stageIndex];
    r.stageBanner = 2600;
    r.distance = 0;
    r.knives = []; r.ovens = []; r.coins = [];
    r.nextSpawn = 700;
    emit(r, 'stage');
  } else if (r.distance >= stageLimit && r.stageIndex === STAGES.length - 1) {
    r.state = 'escaped';
    r.score += 5000;
    emit(r, 'escape');
  }

  if (r.stageBanner > 0) r.stageBanner = Math.max(0, r.stageBanner - dt * 1000);
  if (r.shake > 0) r.shake = Math.max(0, r.shake - dt * 1000);
  r.events = r.events.filter((e) => r.t - e.at < 0.9);
  return r;
}

function emit(r, kind) {
  r.events.push({ kind, at: r.t });
}

function moveHazards(r, scroll, dt) {
  const T = r.turkey;
  for (const k of r.knives) {
    k.x -= scroll;
    // a spinning knife: the turkey must jump it, or dash under it
    if (!k.hit && !r.turkey.dash && hitTest(r, k)) {
      k.hit = true;
      damage(r);
    }
  }
  for (const o of r.ovens) {
    o.x -= scroll;
    // an oven: a wide, low block the turkey must jump over
    if (!o.hit && T.y > -o.height + 6) {
      if (Math.abs((T.x) - o.x) < o.w * 0.5 + 26) { o.hit = true; damage(r); }
    }
  }
  r.knives = r.knives.filter((k) => k.x > -120);
  r.ovens = r.ovens.filter((o) => o.x > -200);
}

function hitTest(r, k) {
  const T = r.turkey;
  // a slide ducks under a high knife; a jump clears a low one
  const top = T.y + (T.sliding > 0 ? -42 : -68);
  const bottom = T.y;
  return Math.abs(T.x - k.x) < 30 && bottom > k.y - 24 && top < k.y + 24;
}

function moveCoins(r, scroll, dt) {
  for (const c of r.coins) {
    c.x -= scroll;
    if (!c.taken && Math.abs(r.turkey.x - c.x) < 40 && Math.abs(r.turkey.y - c.y) < 70) {
      c.taken = true;
      r.score += 120;
      emit(r, 'coin');
    }
  }
  r.coins = r.coins.filter((c) => c.x > -60 && !c.taken);
}

function damage(r) {
  const T = r.turkey;
  if (T.hurt > 0) return;
  T.hurt = PLAY.hurtInvulnMs;
  r.lives--;
  r.shake = 320;
  r.score = Math.max(0, r.score - 150);
  emit(r, 'hit');
  if (r.lives <= 0) {
    r.state = 'caught';
    emit(r, 'caught');
  }
}

function updateFarmer(r, dt) {
  const F = r.farmer;
  const T = r.turkey;
  // the farmer runs faster than the turkey's cruise but slower than a clean run
  const gapSpeed = r.stage.farmerSpeed * 40;
  F.x += gapSpeed * dt;
  // a clean stretch of running pushes the farmer back a little
  if (T.hurt <= 0 && T.dash <= 0) F.x -= 12 * dt;
  // a hit lets the farmer close in hard
  if (T.hurt > PLAY.hurtInvulnMs - 300) F.x += 60 * dt;
  F.x = Math.max(-300, Math.min(T.x - 40, F.x));
  F.alert = Math.max(0, Math.min(1, (F.x + 300) / 460));
  if (F.x > T.x - 46) {
    r.state = 'caught';
    emit(r, 'caught');
  }
}

function spawnHazard(r) {
  const s = r.stage;
  const roll = Math.random();
  const fromOvens = r.ovens.length < s.ovens;
  const fromKnives = r.knives.length < s.knives;
  if (fromOvens && (roll < 0.34 || !fromKnives)) {
    r.ovens.push({ uid: ++uid, x: W + 90, y: 0, w: 120, height: 74, hit: false });
  } else {
    const high = Math.random() < 0.45;
    r.knives.push({ uid: ++uid, x: W + 70, y: high ? -150 : -46, hit: false, spin: Math.random() * 6.28 });
  }
  // a coin above a hazard, so the risky line pays
  if (Math.random() < 0.55) {
    r.coins.push({ uid: ++uid, x: W + 150 + Math.random() * 200, y: -150 - Math.random() * 70, taken: false });
  }
}

/** The first stage's own opening order, so a fresh run is never a wall at once. */
export function seedStage(r) {
  r.nextSpawn = 900;
}

/** The HUD's numbers, computed once so the page and the screenshots agree. */
export function hudOf(r) {
  const total = STAGES.reduce((a, s) => a + s.distance, 0);
  const done = STAGES.slice(0, r.stageIndex).reduce((a, s) => a + s.distance, 0) + r.distance;
  return {
    score: Math.round(r.score),
    stageName: r.stage.name,
    stageNumber: r.stageIndex + 1,
    stageCount: STAGES.length,
    progress: Math.min(1, done / total),
    lives: r.lives,
    metres: Math.round(done),
  };
}
