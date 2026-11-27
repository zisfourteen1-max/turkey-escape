// Gobble Dash — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 628 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Distance, in metres, from the farmyard gate to the forest freedom gate. */
export const ESCAPE_DISTANCE = 1500;

/** The three legs of the escape: farmyard, barn, kitchen. */
export const STAGES = [
  { name: 'FARMYARD', start: 0, sky: ['#f7c873', '#f2a65a'], far: '#c97e3f', ground: '#8a6b3a', grass: '#7d9b4a' },
  { name: 'BARN', start: 500, sky: ['#e8935a', '#d96f3f'], far: '#8a4a2a', ground: '#6e4a2e', grass: '#6d7f3e' },
  { name: 'KITCHEN', start: 1000, sky: ['#e8b25a', '#d98a3f'], far: '#7a3f2a', ground: '#5e3a26', grass: '#8a5a2e' },
];

export const TURKEY = {
  x: 300,
  minX: 130,
  maxX: 560,
  width: 78,
  height: 62,
  runSpeed: 300,
  accel: 1500,
  jumpVelocity: -820,
  gravity: 1500,
  slideTime: 0.55,
  dashTime: 0.45,
  dashSpeed: 720,
  dashCooldown: 2.2,
  maxStamina: 100,
  staminaDrain: 55,
  staminaRegen: 26,
};

export const FARMER = {
  /** Pursuit 0..100: 0 means the farmer is far behind, 100 means caught. */
  start: 30,
  creepPerSecond: 1.4,
  creepPerMetre: 0.0009,
  hitPenalty: 14,
  stumblePenalty: 8,
  cornRelief: 5,
  featherRelief: 10,
  hideRelief: 26,
  dashReliefPerSecond: 9,
};

export const LIVES = 3;

export const OBSTACLE = {
  /** Seconds between spawns at the start; tightens as the run goes on. */
  interval: 1.15,
  intervalScale: 0.985,
  minInterval: 0.55,
  /** Scroll speed of the world, px/s at the start; grows with distance. */
  scroll: 300,
  scrollPerMetre: 0.09,
  maxScroll: 480,
};

export const KNIFE = {
  /** Seconds between thrown knives; the farmer throws more often as he closes in. */
  interval: 3.4,
  minInterval: 1.7,
  speed: 620,
  size: 46,
};

export const PICKUP = {
  cornInterval: 1.6,
  cornPoints: 10,
  featherPoints: 50,
  heartChance: 0.06,
  featherChance: 0.1,
};

export const SCORE = {
  perMetre: 1,
  corn: 10,
  feather: 50,
  escapeBonus: 500,
};

/** The turkey is briefly untouchable after a hit, so one knife cannot end a run. */
export const INVULNERABLE_SECONDS = 1.6;

export const PALETTE = {
  panel: 'rgba(43, 24, 12, 0.82)',
  panelEdge: '#ffb347',
  text: '#fff3d6',
  muted: '#e8c98f',
  danger: '#ff5347',
  good: '#7ddb5a',
  hudBar: '#2b180c',
  farmer: '#5b3a1e',
  farmerShirt: '#c94f3d',
  farmerHat: '#8a6b2f',
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  turkeyHead: '#d9a066',
  wattle: '#e5534b',
  tail: ['#b5541e', '#d2691e', '#e8a33c', '#8a4a1e', '#c96a2a'],
  knifeBlade: '#dfe6ee',
  knifeHandle: '#3a2a18',
  oven: '#4a4a52',
  ovenFire: ['#ff9d2e', '#ff6a1e', '#ffd23e'],
  corn: '#f2c94c',
  feather: '#ffd94d',
  heart: '#ff5a6e',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
