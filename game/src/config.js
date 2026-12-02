// StarShell Harvest — tuning numbers, all in one place so the rest of the
// game never hard-codes a magic number. Every value here is mine, chosen
// while play-testing the night-beach feel: shells should rain often enough
// that the eye always has something to chase, and the eel should feel
// unfair only when the player stops watching the waterline.
export const CANVAS_W = 960;
export const CANVAS_H = 640;
export const GROUND_Y = 568;

export const KEEPER = {
  width: 76,
  height: 54,
  speed: 360,
  startX: CANVAS_W / 2 - 38,
  y: GROUND_Y - 54,
};

export const DASH = {
  multiplier: 2.3,
  seconds: 0.22,
  cooldown: 1.3,
};

export const SHELL = {
  radius: 15,
  sunRadius: 20,
  spawnGap: 0.7,
  minGap: 0.26,
  gapShrinkPerWave: 0.045,
  fallMin: 118,
  fallMax: 168,
  sunChance: 0.04,
  sunSpeed: 1.5,
  sway: 26,
};

export const SHOWER = {
  fromWave: 2,
  burst: 4,
  everyMin: 8,
  everyMax: 12,
};

export const EEL = {
  length: 150,
  thickness: 20,
  speedMin: 130,
  speedMax: 175,
  speedPerWave: 12,
  y: GROUND_Y - 70,
  wobble: 34,
};

export const FLIES = 14;
export const LANTERNS = 3;
export const COMBO_CAP = 12;
export const CATCH_PER_WAVE = 14;
export const POINTS_PEARL = 10;
export const POINTS_SUN = 50;
export const INVULNERABLE_SECONDS = 1.6;
export const STEP = 1 / 60;
