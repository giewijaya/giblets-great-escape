// Every tuning number and colour for Giblet's Great Escape, in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. The turkey runs right
// through three stages — Farmyard, Barn, Kitchen — chased by the farmer, and
// escapes through the forest gate at 1500 metres.

export const FIELD = { width: 1280, height: 720, groundY: 618 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How far the turkey must run to reach the forest gate and escape, in metres. */
export const ESCAPE_DISTANCE = 1500;

export const TURKEY = {
  x: 300,
  width: 64,
  height: 62,
  jumpVelocity: 860,
  gravity: 1800,
  dashTime: 0.45,
  dashCooldown: 2.0,
  dashMultiplier: 1.8,
  invulnerable: 1.6,
  stumbleSlow: 0.55,
};

export const FARMER = {
  width: 74,
  height: 96,
  startGap: 260,
  catchGap: 0,
  stumbleCost: 55,
  dodgeReward: 12,
  cornReward: 6,
  hideReset: 280,
  caughtReset: 210,
};

/** Pixels of run per metre of distance: 1500 m is about a three-minute run. */
export const PX_PER_METRE = 40;

export const STAGES = [
  { name: 'Farmyard', from: 0, to: 500, sky: ['#f7c873', '#f2a35e'], speed: 265 },
  { name: 'Barn', from: 500, to: 1000, sky: ['#e8935a', '#c96a4a'], speed: 305 },
  { name: 'Kitchen', from: 1000, to: 1500, sky: ['#d96a4f', '#8f3b34'], speed: 345 },
];

export const LIVES = 3;

export const OBSTACLE = {
  fence: { width: 46, height: 62, kind: 'fence' },
  bale: { width: 78, height: 58, kind: 'bale' },
  puddle: { width: 120, height: 14, kind: 'puddle' },
  crate: { width: 66, height: 66, kind: 'crate' },
  pitchfork: { width: 30, height: 84, kind: 'pitchfork' },
  oven: { width: 96, height: 92, kind: 'oven' },
  knife: { width: 58, height: 20, kind: 'knife' },
  pot: { width: 70, height: 48, kind: 'pot' },
};

export const CORN = { size: 26, points: 10, goldenPoints: 50 };

export const HAYSTACK = { width: 110, height: 86 };

/** Spawn pacing, in seconds, tightened as the run goes on. */
export const SPAWN = {
  obstacleBase: 1.45,
  obstacleMin: 0.9,
  cornBase: 1.5,
  cornJitter: 0.9,
  haystackEvery: 26,
};

export const PALETTE = {
  text: '#fff7e8',
  muted: '#e8d9b8',
  panel: 'rgba(46, 26, 12, 0.72)',
  panelEdge: '#ffb347',
  heart: '#ff5a5a',
  heartEmpty: '#5a3a28',
  gold: '#ffd94d',
  turkeyBody: '#8a5a2e',
  turkeyDark: '#6b4423',
  turkeyTail: ['#b4552d', '#d2691e', '#e8a33c', '#c97b2d'],
  turkeyHead: '#e8e0d0',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a541',
  farmerHat: '#7a5a2e',
  farmerShirt: '#4a7ab5',
  farmerOveralls: '#3a5a8a',
  farmerSkin: '#e8b88a',
  farmerBeard: '#d8c8a8',
  fence: '#8a6a3e',
  hay: '#e8c25a',
  hayDark: '#c9a13c',
  oven: '#4a4a52',
  ovenHot: '#ff7a3c',
  knifeBlade: '#d8dde6',
  knifeHandle: '#3a2a1a',
  corn: '#f2c94c',
  cornHusk: '#7ab54a',
  groundFarm: '#9a7a44',
  groundBarn: '#7a5a34',
  groundKitchen: '#6a4a3a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'giblet-escape.best';
