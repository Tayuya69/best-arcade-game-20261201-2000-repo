// Starshell Harvest — tuning: every number that shapes how the lagoon plays.
// One place to retune the game; nothing here knows about drawing or input.
export const FIELD = { width: 960, height: 640 };
export const STEP = 1 / 60;
export const BEST_KEY = 'starshell-harvest-best';

// The skiff the player steers along the bottom of the lagoon.
export const SKIFF = {
  width: 96,
  height: 30,
  y: 576,
  speed: 460,
  accel: 2600,
};

// Falling things: shells are the catch, mines and eels are the danger.
// A rare golden sun-shell falls fast and pays big: the chase target.
export const SHELL = { radius: 13, baseScore: 10, fallMin: 130, fallMax: 210 };
export const GOLDEN = { radius: 15, baseScore: 50, chance: 0.04, fallMult: 1.5 };
export const MINE = { radius: 16, fallMin: 120, fallMax: 190 };
export const EEL = { height: 18, speedMin: 150, speedMax: 260, length: 110 };

// The dash: a short burst of speed on Space or Shift, then a breather.
// It is the one active verb besides steering — the escape from an eel's
// path and the lunge for a shell that is almost out of reach.
export const DASH = { mult: 2.3, seconds: 0.22, cooldown: 1.3 };

// Waves: each wave lasts this long, then the lagoon gets meaner.
export const WAVE_SECONDS = 22;
export const SPAWN = { startGap: 0.7, minGap: 0.26, gapStep: 0.05 };
export const SHOWER = { everyMin: 8, everyMax: 12, count: 4, fromWave: 2 };
export const MINE_CHANCE = { start: 0.16, step: 0.035, max: 0.42 };
export const EEL_EVERY_WAVE = 2; // an eel joins from wave 2, more often after

// Scoring: catching shells in a row builds a combo; a mine that nearly
// grazes the skiff pays a near-miss bonus instead of taking a life.
export const COMBO_WINDOW = 2.6; // seconds to keep the chain alive
export const COMBO_CAP = 8; // combo multiplier tops out at x8
export const NEAR_MISS_RADIUS = 30;
export const NEAR_MISS_SCORE = 25;

// Pickups: a lantern shield blocks one hit, a lodestone pulls shells in.
export const PICKUP = { radius: 14, shieldSeconds: 0, magnetSeconds: 7 };
export const PICKUP_CHANCE = 0.07;

export const LIVES = 3;
export const SCREENS = { TITLE: 'title', PLAY: 'play', PAUSED: 'paused', OVER: 'over' };
