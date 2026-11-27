// All the painting: the farm scrolling past, the turkey, the farmer behind, the knives and ovens, the
// HUD, the title and the two end screens. Everything is drawn from primitives, so the game ships no
// image files and every frame is its own render.
import { W, H, C, STAGES, PLAY } from './config.js';
import { hudOf } from './run.js';

function text(g, str, x, y, size = 16, color = C.paper, align = 'left', weight = '600') {
  g.font = `${weight} ${size}px ui-serif, Georgia, "Times New Roman", serif`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  g.fillText(str, x, y);
}

function mono(g, str, x, y, size = 14, color = C.hud, align = 'left', weight = '700') {
  g.font = `${weight} ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  g.fillText(str, x, y);
}

const GROUND_Y = 545;

/** One frame. */
export function draw(g, r) {
  const shake = r.shake > 0 ? (Math.random() - 0.5) * 10 : 0;
  g.save();
  g.translate(shake, shake * 0.4);

  drawSky(g, r);
  if (r.stageIndex >= 2) drawKitchenScenery(g, r);
  else drawScenery(g, r);
  drawGround(g, r);
  if (r.state !== 'title') {
    drawCoins(g, r);
    drawHazards(g, r);
    drawFarmer(g, r);
    drawTurkey(g, r);
  }

  g.restore();

  if (r.state === 'title') drawTitle(g, r);
  else {
    drawHud(g, r);
    if (r.stageBanner > 0) drawBanner(g, r);
    if (r.state === 'caught') drawCaught(g, r);
    if (r.state === 'escaped') drawEscaped(g, r);
  }
}

/** The evening sky, warm at the horizon, and the sun going down behind the barn. */
function drawSky(g, r) {
  const grad = g.createLinearGradient(0, 0, 0, GROUND_Y + 40);
  grad.addColorStop(0, C.skyDusk);
  grad.addColorStop(0.55, C.skyWarm);
  grad.addColorStop(1, C.skyLow);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, GROUND_Y + 40);

  // a low sun, hazed, sitting on the field
  const sunX = W * 0.74 - (r.distance * 0.02) % (W * 2);
  const sunY = GROUND_Y - 90;
  const glow = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, 220);
  glow.addColorStop(0, 'rgba(255,224,160,.55)');
  glow.addColorStop(1, 'rgba(255,224,160,0)');
  g.fillStyle = glow;
  g.beginPath(); g.arc(sunX, sunY, 220, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffe9b8';
  g.beginPath(); g.arc(sunX, sunY, 54, 0, Math.PI * 2); g.fill();
}

/** The kitchen door: tiled wall, a steel counter, and pans on a rail, so the last stage reads at once. */
function drawKitchenScenery(g, r) {
  const d = r.distance;
  // the tiled wall behind
  g.fillStyle = '#8a8072';
  g.fillRect(0, 0, W, GROUND_Y);
  const tile = 72;
  for (let y = 0; y < GROUND_Y; y += tile) {
    for (let x = -((d * 0.14) % tile); x < W + tile; x += tile) {
      g.fillStyle = ((x / tile + y / tile) | 0) % 2 ? '#948a7c' : '#8a8072';
      g.fillRect(x + 2, y + 2, tile - 4, tile - 4);
    }
  }
  // the steel counter along the ground
  g.fillStyle = '#b8bcc0';
  g.fillRect(0, GROUND_Y - 26, W, 26);
  g.fillStyle = '#9aa0a6';
  g.fillRect(0, GROUND_Y - 8, W, 8);
  // the pot rail, drifting slowly
  const railY = 150;
  g.fillStyle = '#5f676b';
  g.fillRect(0, railY, W, 9);
  const spacing = 240;
  for (let x = -((d * 0.2) % spacing); x < W + spacing; x += spacing) {
    // a hanging pan
    g.strokeStyle = '#5f676b'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x, railY + 9); g.lineTo(x, railY + 40); g.stroke();
    g.fillStyle = '#c87a3c';
    g.beginPath(); g.ellipse(x, railY + 58, 34, 20, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#8f5225';
    g.beginPath(); g.ellipse(x, railY + 58, 26, 13, 0, 0, Math.PI * 2); g.fill();
  }
}

/** Hills, a barn and a fence line, all parallaxed at their own rates so the run has depth. */
function drawScenery(g, r) {
  const d = r.distance;

  // far hills
  g.fillStyle = '#4a4550';
  g.beginPath();
  g.moveTo(0, GROUND_Y - 40);
  for (let x = 0; x <= W; x += 40) {
    const off = (x + d * 0.06) * 0.004;
    g.lineTo(x, GROUND_Y - 60 - Math.sin(off) * 34 - Math.sin(off * 2.3) * 18);
  }
  g.lineTo(W, GROUND_Y); g.lineTo(0, GROUND_Y); g.closePath(); g.fill();

  // the barn, drifting slowly
  const bx = ((W * 0.6 - d * 0.12) % (W * 1.8) + W * 1.8) % (W * 1.8) - 200;
  drawBarn(g, bx, GROUND_Y - 30);

  // fence posts along the near field
  const spacing = 150;
  const offset = (-d * 0.5) % spacing;
  for (let x = offset - spacing; x < W + spacing; x += spacing) {
    drawFencePost(g, x, GROUND_Y - 6, 78);
  }
  // the rails
  g.fillStyle = C.fence;
  g.fillRect(0, GROUND_Y - 52, W, 7);
  g.fillRect(0, GROUND_Y - 28, W, 7);
}

function drawBarn(g, x, y) {
  if (x < -260 || x > W + 40) return;
  g.fillStyle = C.barn;
  g.fillRect(x, y - 150, 190, 150);
  g.fillStyle = C.barnDark;
  g.beginPath(); g.moveTo(x - 14, y - 150); g.lineTo(x + 95, y - 212); g.lineTo(x + 204, y - 150); g.closePath(); g.fill();
  g.fillStyle = C.barnLight;
  g.fillRect(x + 62, y - 92, 66, 92);
  g.strokeStyle = C.barnDark; g.lineWidth = 3;
  g.beginPath(); g.moveTo(x + 62, y - 92); g.lineTo(x + 128, y); g.moveTo(x + 128, y - 92); g.lineTo(x + 62, y); g.stroke();
  g.fillStyle = C.woodDark;
  g.fillRect(x + 18, y - 118, 30, 26);
}

function drawFencePost(g, x, y, h) {
  g.fillStyle = C.fence;
  g.fillRect(x, y - h, 9, h);
  g.fillStyle = C.woodDark;
  g.fillRect(x, y - h, 9, 5);
}

/** The ground the turkey runs on, with a scroll of stubble so the speed reads. */
function drawGround(g, r) {
  if (r.stageIndex >= 2) {
    // the kitchen floor: dark tiles, no stubble
    g.fillStyle = '#3a332c';
    g.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    const t = 96;
    for (let y = GROUND_Y; y < H; y += t) {
      for (let x = -((r.distance * 0.9) % t); x < W + t; x += t) {
        g.fillStyle = ((x / t + y / t) | 0) % 2 ? '#443c33' : '#3a332c';
        g.fillRect(x + 2, y + 2, t - 4, t - 4);
      }
    }
    g.fillStyle = '#5f676b';
    g.fillRect(0, GROUND_Y, W, 5);
    return;
  }
  g.fillStyle = C.ground;
  g.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  g.fillStyle = C.groundDark;
  g.fillRect(0, GROUND_Y, W, 8);

  const d = r.distance;
  g.fillStyle = C.groundLight;
  for (let i = 0; i < 46; i++) {
    const x = ((i * 97 - d * 0.9) % (W + 120) + W + 120) % (W + 120) - 60;
    const y = GROUND_Y + 24 + ((i * 37) % 130);
    g.fillRect(x, y, 3 + (i % 3), 7 + (i % 4) * 3);
  }
  // a wheat band behind the running line
  g.fillStyle = C.wheatDark;
  g.fillRect(0, GROUND_Y + 6, W, 14);
  g.fillStyle = C.wheat;
  for (let i = 0; i < 60; i++) {
    const x = ((i * 61 - d * 0.7) % (W + 80) + W + 80) % (W + 80) - 40;
    g.fillRect(x, GROUND_Y + 6, 3, 14);
  }
}

/** A spinning carving knife, high (duck or slide) or low (jump). */
function drawKnife(g, k) {
  g.save();
  g.translate(k.x, GROUND_Y + k.y);
  g.rotate(Math.sin(k.spin + k.x * 0.01) * 0.5);
  // the blade
  g.fillStyle = C.knife;
  g.beginPath();
  g.moveTo(-26, -6); g.lineTo(22, -10); g.lineTo(30, 0); g.lineTo(20, 9); g.lineTo(-26, 6);
  g.closePath(); g.fill();
  g.fillStyle = '#eef1f3';
  g.beginPath(); g.moveTo(-20, -3); g.lineTo(18, -6); g.lineTo(22, -1); g.lineTo(-20, 1); g.closePath(); g.fill();
  // the handle
  g.fillStyle = C.woodDark;
  g.fillRect(-46, -6, 22, 12);
  g.fillStyle = C.wood;
  g.fillRect(-44, -4, 18, 8);
  g.restore();
}

/** An oven: a squat block with a glowing door the turkey has to clear. */
function drawOven(g, o) {
  const y = GROUND_Y;
  g.fillStyle = C.oven;
  g.fillRect(o.x - o.w / 2, y - o.height, o.w, o.height);
  g.fillStyle = '#3a2c20';
  g.fillRect(o.x - o.w / 2, y - o.height, o.w, 8);
  // the door, glowing
  const glow = g.createRadialGradient(o.x, y - o.height * 0.5, 4, o.x, y - o.height * 0.5, 62);
  glow.addColorStop(0, 'rgba(224,106,46,.95)');
  glow.addColorStop(1, 'rgba(224,106,46,.15)');
  g.fillStyle = glow;
  g.fillRect(o.x - o.w / 2 + 14, y - o.height + 18, o.w - 28, o.height - 30);
  g.fillStyle = C.ovenGlow;
  g.fillRect(o.x - o.w / 2 + 14, y - o.height + 18, o.w - 28, 6);
  mono(g, 'OVEN', o.x, y - o.height + 14, 9, C.hudDim, 'center');
}

function drawHazards(g, r) {
  for (const o of r.ovens) drawOven(g, o);
  for (const k of r.knives) drawKnife(g, k);
}

/** A coin for the risky line: a wishbone, the turkey's own lucky charm. */
function drawCoins(g, r) {
  for (const c of r.coins) {
    g.save();
    g.translate(c.x, GROUND_Y + c.y);
    g.rotate(r.t * 2 + c.uid);
    g.strokeStyle = C.hud;
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, 13, 0.5, Math.PI - 0.5); g.stroke();
    g.beginPath(); g.moveTo(-11, 8); g.lineTo(-4, 20); g.moveTo(11, 8); g.lineTo(4, 20); g.stroke();
    g.restore();
  }
}

/** The farmer behind: a broad silhouette with a hat, raising a cleaver, closer as the alert rises. */
function drawFarmer(g, r) {
  const f = r.farmer;
  const x = f.x;
  if (x < -80) return;
  const y = GROUND_Y;
  const lean = 0.16 + f.alert * 0.2;
  g.save();
  g.translate(x, y);
  g.rotate(lean * 0.35);

  // the legs, mid-stride
  const stride = Math.sin(r.t * 11) * 16;
  g.strokeStyle = C.woodDark; g.lineWidth = 12; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, -70); g.lineTo(stride, 0); g.stroke();
  g.beginPath(); g.moveTo(0, -70); g.lineTo(-stride, 0); g.stroke();

  // the body and the apron
  g.fillStyle = C.farmerBody;
  g.beginPath(); g.moveTo(-26, -70); g.lineTo(26, -70); g.lineTo(22, -150); g.lineTo(-22, -150); g.closePath(); g.fill();
  g.fillStyle = C.apron;
  g.beginPath(); g.moveTo(-18, -76); g.lineTo(18, -76); g.lineTo(14, -142); g.lineTo(-14, -142); g.closePath(); g.fill();

  // the raised arm with the cleaver
  g.strokeStyle = C.farmerBody; g.lineWidth = 13;
  g.beginPath(); g.moveTo(-18, -138); g.lineTo(-52, -186); g.stroke();
  g.fillStyle = C.knife;
  g.save();
  g.translate(-58, -196); g.rotate(-0.5);
  g.fillRect(-4, -30, 30, 26);
  g.fillStyle = C.wood;
  g.fillRect(-16, -6, 16, 10);
  g.restore();

  // the head and the hat
  g.fillStyle = C.farmerSkin;
  g.beginPath(); g.arc(0, -172, 22, 0, Math.PI * 2); g.fill();
  g.fillStyle = C.farmerHat;
  g.beginPath(); g.ellipse(0, -188, 32, 8, 0, 0, Math.PI * 2); g.fill();
  g.fillRect(-15, -206, 30, 20);
  g.fillStyle = C.farmerSkin;
  g.fillRect(-16, -196, 32, 5);

  g.restore();

  // the alert, a red flare above the farmer when close
  if (f.alert > 0.55) {
    g.globalAlpha = Math.min(1, (f.alert - 0.55) * 1.8);
    g.fillStyle = C.bad;
    g.beginPath();
    g.moveTo(x, y - 236); g.lineTo(x - 13, y - 212); g.lineTo(x + 13, y - 212);
    g.closePath(); g.fill();
    mono(g, '!', x, y - 216, 15, C.ink, 'center');
    g.globalAlpha = 1;
  }
}

/** The turkey: body, fan tail, wattle, one eye, and a hop or slide the pose shows. */
function drawTurkey(g, r) {
  const T = r.turkey;
  const x = T.x;
  const y = GROUND_Y + T.y;
  const sliding = T.sliding > 0;
  const dashing = T.dash > 0;

  g.save();
  g.translate(x, y);
  if (sliding) g.rotate(-0.42);
  const squash = T.onGround ? 1 : 0.94;
  g.scale(dashing ? 1.1 : 1, squash);

  // the fan tail, opened when the turkey runs clean
  g.fillStyle = C.turkeyTail;
  for (let i = -3; i <= 3; i++) {
    g.save();
    g.translate(-16, -44);
    g.rotate(i * 0.22);
    g.beginPath();
    g.ellipse(0, -26, 9, 30, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  g.fillStyle = '#8a4a28';
  for (let i = -3; i <= 3; i++) {
    g.save();
    g.translate(-16, -44);
    g.rotate(i * 0.22);
    g.beginPath();
    g.ellipse(0, -30, 4, 10, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // the body
  g.fillStyle = C.turkeyBody;
  g.beginPath();
  g.ellipse(0, -46, 42, 34, 0, 0, Math.PI * 2);
  g.fill();
  // a wing, beating on the run
  g.fillStyle = C.turkeyWing;
  const wing = Math.sin(r.t * 16) * 0.22;
  g.save();
  g.translate(-6, -50); g.rotate(wing);
  g.beginPath(); g.ellipse(0, 0, 26, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();

  // the neck and head, thrust forward
  g.strokeStyle = C.turkeyBody;
  g.lineWidth = 15; g.lineCap = 'round';
  g.beginPath(); g.moveTo(24, -66); g.lineTo(44, -92); g.stroke();
  g.fillStyle = C.turkeyBody;
  g.beginPath(); g.arc(48, -96, 16, 0, Math.PI * 2); g.fill();

  // the wattle and the beak
  g.fillStyle = C.turkeyWattle;
  g.beginPath(); g.ellipse(50, -80, 6, 12, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = C.turkeyBeak;
  g.beginPath(); g.moveTo(62, -100); g.lineTo(78, -95); g.lineTo(62, -90); g.closePath(); g.fill();

  // the eye: wide when hurt, calm otherwise
  g.fillStyle = C.ink;
  g.beginPath(); g.arc(54, -101, T.hurt > 0 ? 4 : 3, 0, Math.PI * 2); g.fill();

  // the legs, alternating with the run
  const legPhase = Math.sin(r.t * 16) * 12;
  g.strokeStyle = C.turkeyBeak; g.lineWidth = 5;
  g.beginPath(); g.moveTo(-8, -18); g.lineTo(-8 + legPhase, 0); g.stroke();
  g.beginPath(); g.moveTo(10, -18); g.lineTo(10 - legPhase, 0); g.stroke();

  g.restore();

  // the hurt flare, a ring around the turkey while it is invulnerable
  if (T.hurt > 0) {
    g.globalAlpha = Math.min(0.75, T.hurt / PLAY.hurtInvulnMs);
    g.strokeStyle = C.bad; g.lineWidth = 3;
    g.beginPath(); g.arc(x, y - 46, 56, 0, Math.PI * 2); g.stroke();
    g.globalAlpha = 1;
  }
}

/** The HUD: score, the stage's name and progress, lives, and the distance run. */
function drawHud(g, r) {
  const h = hudOf(r);

  // the top bar
  g.fillStyle = 'rgba(26,20,16,.82)';
  g.fillRect(0, 0, W, 64);
  g.fillStyle = C.barn;
  g.fillRect(0, 62, W, 2);

  mono(g, String(h.score).padStart(6, '0'), 40, 42, 26, C.hud);
  mono(g, 'SCORE', 40, 58, 9, C.hudDim);

  text(g, h.stageName, W / 2, 32, 20, C.paper, 'center', '700');
  mono(g, `STAGE ${h.stageNumber} OF ${h.stageCount}`, W / 2, 52, 11, C.hudDim, 'center');

  // the stage progress bar
  const bw = 260, bx = W / 2 - bw / 2, by = 56;
  g.fillStyle = 'rgba(240,224,184,.22)';
  g.fillRect(bx, by, bw, 4);
  g.fillStyle = C.hud;
  g.fillRect(bx, by, bw * h.progress, 4);

  // the lives, as three little turkeys
  for (let i = 0; i < PLAY.lives; i++) {
    const on = i < h.lives;
    const lx = W - 60 - i * 40;
    g.globalAlpha = on ? 1 : 0.22;
    g.fillStyle = on ? C.turkeyWattle : C.hudDim;
    g.beginPath(); g.arc(lx, 34, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = on ? C.turkeyBody : C.hudDim;
    g.beginPath(); g.arc(lx, 46, 6, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
  }
  mono(g, `${h.metres} m`, W - 40, 58, 10, C.hudDim, 'right');

  // the dash's readiness, a thin bar under the score
  const T = r.turkey;
  const ready = 1 - T.dashReady / PLAY.dashCooldownMs;
  g.fillStyle = 'rgba(240,224,184,.18)';
  g.fillRect(40, 64, 120, 3);
  g.fillStyle = ready >= 1 ? C.good : C.warn;
  g.fillRect(40, 64, 120 * Math.min(1, ready), 3);
}

function drawBanner(g, r) {
  const a = Math.min(1, r.stageBanner / 600);
  g.globalAlpha = a;
  g.fillStyle = 'rgba(26,20,16,.86)';
  g.fillRect(W / 2 - 260, H / 2 - 70, 520, 120);
  g.fillStyle = C.barn;
  g.fillRect(W / 2 - 260, H / 2 - 70, 520, 4);
  text(g, r.stage.name, W / 2, H / 2 - 10, 34, C.paper, 'center', '700');
  mono(g, 'RUN HARDER', W / 2, H / 2 + 26, 13, C.warn, 'center');
  g.globalAlpha = 1;
}

/** The title screen: the name, the promise, and how to play. */
function drawTitle(g, r) {
  g.fillStyle = 'rgba(20,16,12,.72)';
  g.fillRect(0, 0, W, H);

  const cx = W / 2;
  text(g, 'GOBBLE, GOBBLE, GONE', cx, 200, 62, C.paper, 'center', '700');
  mono(g, 'A THANKSGIVING ESCAPE', cx, 238, 15, C.warn, 'center');

  // the turkey on the title, larger and proud
  g.save();
  // the turkey is drawn at the origin and the caller places it, so the title gets its own scale
  g.save();
  g.translate(cx + 250, 540);
  g.scale(1.35, 1.35);
  // drawTurkey places itself at (x, GROUND_Y + y), so a negative y cancels the ground line
  drawTurkey(g, {
    t: 0.4,
    distance: 0,
    turkey: { x: 0, y: -GROUND_Y, hurt: 0, sliding: 0, dash: 0, onGround: true, vy: 0, jumps: 0, dashReady: 0 },
  });
  g.restore();

  const lines = [
    ['SPACE / W / ↑', 'jump  ·  again in the air'],
    ['SHIFT / ↓', 'slide under a low knife'],
    ['D / →', 'dash, once the bar refills'],
  ];
  let y = 510;
  for (const [k, v] of lines) {
    mono(g, k, cx - 150, y, 15, C.hud, 'right');
    text(g, v, cx - 120, y, 16, C.paper, 'left', '400');
    y += 30;
  }

  const blink = 0.55 + Math.sin(r.t * 3) * 0.45;
  g.globalAlpha = blink;
  text(g, 'Press SPACE to run', cx, 646, 24, C.warn, 'center', '700');
  g.globalAlpha = 1;
}

/** Caught: the farmer has the turkey. */
function drawCaught(g, r) {
  g.fillStyle = 'rgba(60,16,12,.78)';
  g.fillRect(0, 0, W, H);
  text(g, 'CAUGHT', W / 2, 300, 72, C.bad, 'center', '700');
  mono(g, 'the farmer got there first', W / 2, 340, 15, C.hudDim, 'center');
  mono(g, `SCORE ${Math.round(r.score)}`, W / 2, 410, 30, C.hud, 'center');
  mono(g, `${hudOf(r).metres} m RUN`, W / 2, 442, 14, C.hudDim, 'center');
  text(g, 'Press R to run again', W / 2, 540, 24, C.warn, 'center', '700');
}

/** Escaped: the kitchen door is behind and the turkey is out. */
function drawEscaped(g, r) {
  g.fillStyle = 'rgba(20,44,26,.8)';
  g.fillRect(0, 0, W, H);
  text(g, 'ESCAPED!', W / 2, 300, 72, C.good, 'center', '700');
  mono(g, 'no one is having turkey tonight', W / 2, 340, 15, C.hudDim, 'center');
  mono(g, `SCORE ${Math.round(r.score)}`, W / 2, 410, 30, C.hud, 'center');
  text(g, 'Press R to run again', W / 2, 540, 24, C.warn, 'center', '700');
  // a little confetti of feathers
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + r.t;
    const rad = 120 + ((i * 37) % 240);
    g.fillStyle = i % 2 ? C.turkeyTail : C.wheat;
    g.beginPath();
    g.ellipse(W / 2 + Math.cos(a) * rad, 260 + Math.sin(a) * rad * 0.5, 5, 12, a, 0, Math.PI * 2);
    g.fill();
  }
}
