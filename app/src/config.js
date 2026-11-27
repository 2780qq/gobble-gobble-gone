// The numbers: the screen, the autumn palette, the three stages, and the tuning that keeps a chase
// fair. Nothing here draws or moves; it only says what the world is made of.
export const W = 1280;
export const H = 720;

// An autumn palette: straw, rust, deep barn red, a cold evening sky. The turkey is the one bright
// thing on the screen, so the eye never loses it.
export const C = {
  skyDusk: '#2e2a44',
  skyWarm: '#8a5a4a',
  skyLow: '#d9a35c',
  ground: '#6b7a3f',
  groundDark: '#4d5a2c',
  groundLight: '#8a9a55',
  wheat: '#c8a24a',
  wheatDark: '#9c7a2e',
  barn: '#8a3a2e',
  barnDark: '#5e2620',
  barnLight: '#a85040',
  wood: '#6b4a32',
  woodDark: '#4a3221',
  woodLight: '#8a6544',
  fence: '#b09a70',
  turkeyBody: '#7a4a2a',
  turkeyWing: '#8f5a33',
  turkeyTail: '#a8623a',
  turkeyWattle: '#c8392f',
  turkeyBeak: '#e8b44a',
  farmerBody: '#3f4a6a',
  farmerHat: '#d9c9a0',
  farmerSkin: '#d9a882',
  apron: '#e8e2d0',
  knife: '#c8ccd0',
  oven: '#2a2018',
  ovenGlow: '#e06a2e',
  ink: '#1a1410',
  paper: '#efe6d2',
  hud: '#f0e0b8',
  hudDim: '#a89870',
  good: '#9ec46a',
  bad: '#e05a3a',
  warn: '#e8a24a',
};

/**
 * The stages, in order. Each raises the farmer's speed, the number of dangers, and the pace of the
 * oven, so the run gets harder without a new rule each time.
 */
export const STAGES = [
  { id: 'yard', name: 'The Farmyard', distance: 900, farmerSpeed: 1.55, knives: 2, ovens: 1, gapMin: 900, gapMax: 1700 },
  { id: 'field', name: 'The Wheat Field', distance: 1100, farmerSpeed: 1.85, knives: 3, ovens: 2, gapMin: 760, gapMax: 1450 },
  { id: 'kitchen', name: 'The Kitchen Door', distance: 1300, farmerSpeed: 2.2, knives: 4, ovens: 2, gapMin: 640, gapMax: 1200 },
];

// The run's own tuning. The turkey accelerates at once and slides a little, so a dodge feels earned.
export const PLAY = {
  gravity: 2400,
  jumpSpeed: 880,
  doubleJumpSpeed: 720,
  startSpeed: 330,
  speedGain: 0.06,      // pixels a second the world speeds up per metre travelled
  maxSpeed: 760,
  slideMs: 420,
  hurtInvulnMs: 1400,
  lives: 3,
  dashMs: 180,
  dashSpeed: 1180,
  dashCooldownMs: 900,
};

// Sound is drawn, not loaded: a small synth plays the jump, the hit and the escape, so the game
// carries no audio file and still answers every action.
export const TONES = {
  jump: [{ f: 520, d: 0.07 }, { f: 760, d: 0.06 }],
  double: [{ f: 700, d: 0.06 }, { f: 980, d: 0.07 }],
  hit: [{ f: 220, d: 0.12, type: 'square' }, { f: 140, d: 0.16, type: 'square' }],
  caught: [{ f: 200, d: 0.2, type: 'sawtooth' }, { f: 120, d: 0.34, type: 'sawtooth' }],
  escape: [{ f: 520, d: 0.1 }, { f: 660, d: 0.1 }, { f: 880, d: 0.18 }],
  coin: [{ f: 880, d: 0.05 }, { f: 1180, d: 0.07 }],
};
