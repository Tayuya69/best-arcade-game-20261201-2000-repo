// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (stay clear of mines and eels, chase the lowest
// shell when it is safe), so the frame is what a real game looks like and
// the same seed always gives the same frame.
import { FIELD, SKIFF, STEP } from './config.js';
import { EVENT_OVER, KIND_EEL, KIND_MINE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 52;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks each way it could move:
 * the play and wave scenes look well ahead and keep their lives; the end
 * scene looks only a moment ahead, so it is caught out once the lagoon
 * speeds up, as a hurried player is.
 */
const HORIZON_PLAY = 0.8;
const HORIZON_END = 0.25;
const SAMPLE = 1 / 30;

/** Seconds until moving in `direction` runs the skiff into a mine or eel. */
function timeToHit(state, direction, horizon) {
  const skiff = state.skiff;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - SKIFF.width, Math.max(0, skiff.x + direction * SKIFF.speed * t));
    const left = x + 4;
    const right = x + SKIFF.width - 4;
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_MINE) {
        const y = item.y + item.speed * t;
        if (y + item.radius > SKIFF.y && y - item.radius < SKIFF.y + SKIFF.height && item.x + item.radius > left - 8 && item.x - item.radius < right + 8) return t;
      } else if (item.kind === KIND_EEL) {
        const ex = item.x + item.vx * t;
        const ex0 = Math.min(ex, ex + 110 * Math.sign(item.vx));
        const ex1 = Math.max(ex, ex + 110 * Math.sign(item.vx));
        if (ex1 > left && ex0 < right && item.y + 18 > SKIFF.y && item.y < SKIFF.y + SKIFF.height) return t;
      }
    }
  }
  return Infinity;
}

/** Of the safe ways to move, the one toward the lowest shell (or the centre). */
function autopilot(world, horizon) {
  const state = world.state;
  const skiff = state.skiff;
  let shell = null;
  for (const item of state.items) {
    if (item.active && (item.kind === 'shell' || item.kind === 'golden') && (shell === null || item.y > shell.y)) shell = item;
  }
  const target = shell === null ? FIELD.width / 2 : shell.x;
  const centre = skiff.x + SKIFF.width / 2;
  const wanted = target > centre + 10 ? 1 : target < centre - 10 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (const dir of [0, -1, 1]) {
    if (bestTime === Infinity) break;
    const time = timeToHit(state, dir, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = dir;
    }
  }
  // Dash out of a threat that is about to land, or lunge for a far shell.
  if ((bestTime < 0.45 && bestTime !== Infinity) || Math.abs(target - centre) > 260) {
    world.tryDash();
  }
  return { dir: best, mouseX: null };
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { dir: 0, mouseX: null }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'wave' ? WAVE_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  let over = false;
  for (let i = 0; i < limit / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world, horizon), false);
    if (events & EVENT_OVER) {
      over = true;
      break;
    }
    if (name === 'wave' && world.state.wave >= 3 && world.state.time > 50) break;
  }
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
