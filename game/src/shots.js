// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays
// the real rules forward from a fresh world for a fixed stretch, steered by
// a small autopilot that chases the lowest shell and sidesteps the eels —
// so a screenshot is what a short game really looks like, and the same
// seed always gives the same frame. The end scene's pilot is careless: it
// never watches the waterline, so the eels catch it, as they would a
// hurried player.
import { STEP, EVENT_WAVE, EVENT_OVER } from './world.js';
import { CANVAS_W, KEEPER, EEL } from './config.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
const WAVE_LIMIT_SECONDS = 180;
const SAMPLE = STEP;

function idle() {
  return { left: false, right: false, dash: false, start: false, restart: false, mouseX: null, usingMouse: false };
}

function lowestShell(state) {
  let found = null;
  for (const shell of state.shells) {
    if (found === null || shell.y > found.y) found = shell;
  }
  return found;
}

function eelThreat(state) {
  const centre = state.keeper.x + KEEPER.width / 2;
  let band = null;
  for (const eel of state.eels) {
    const headX = eel.x;
    const tailX = eel.x - EEL.length * Math.sign(eel.vx);
    // The band reaches ahead of the head in the eel's direction of travel:
    // the keeper needs its warning while the eel is still a third of a
    // second away, not when the head is already on top of it.
    const ahead = 110;
    const left = Math.min(headX, tailX) - (eel.vx < 0 ? ahead : 46);
    const right = Math.max(headX, tailX) + (eel.vx > 0 ? ahead : 46);
    if (centre > left && centre < right) {
      if (band === null || right - left > band.right - band.left) {
        band = { left, right, middle: (headX + tailX) / 2 };
      }
    }
  }
  return band;
}

// Chase the lowest shell; step aside when an eel's body covers the keeper.
// `watchEels` false makes the pilot blind to eels — that is the end shot.
export function autopilot(state, watchEels) {
  const centre = state.keeper.x + KEEPER.width / 2;
  const controls = idle();
  if (watchEels) {
    const threat = eelThreat(state);
    if (threat !== null) {
      // Slip out through the nearer end of the eel's whole span — but an
      // end past the wall is no exit at all: a keeper pinned against the
      // wall on the eel's approach side must run the other way, through
      // the eel's tail side, or it stands still while the eel slides
      // over it.
      const minCentre = KEEPER.width / 2;
      const maxCentre = CANVAS_W - KEEPER.width / 2;
      const leftExit = threat.left > minCentre;
      const rightExit = threat.right < maxCentre;
      if (!leftExit) controls.right = true;
      else if (!rightExit) controls.left = true;
      else if (centre - threat.left < threat.right - centre) controls.left = true;
      else controls.right = true;
      return controls;
    }
  }
  const shell = lowestShell(state);
  if (shell === null) return controls;
  // While an eel is in the water, never hug the walls: a keeper pinned
  // against the wall when the eel arrives has nowhere to run. Chase only
  // shells in the middle of the beach, and drift back to the centre.
  if (state.eels.length > 0) {
    const safeLeft = 170;
    const safeRight = CANVAS_W - 170;
    if (shell.x < safeLeft || shell.x > safeRight) {
      if (centre < CANVAS_W / 2 - 20) controls.right = true;
      else if (centre > CANVAS_W / 2 + 20) controls.left = true;
      return controls;
    }
  }
  if (shell.x > centre + 10) controls.right = true;
  else if (shell.x < centre - 10) controls.left = true;
  // Dash for far shells only when no eel is in the water: a blind burst
  // through an eel's path is how careless keepers lose lanterns.
  if (Math.abs(shell.x - centre) > 220 && state.eels.length === 0 && state.keeper.dashCool <= 0) controls.dash = true;
  return controls;
}

function startGame(world) {
  world.step(SAMPLE, { ...idle(), start: true });
}

/**
 * Set `world` to the named scene and return the screen to draw and the
 * best score to show. Unknown names stage the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play' || name === 'wave' || name === 'end') {
    startGame(world);
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / SAMPLE; i += 1) {
      const events = world.step(SAMPLE, autopilot(world.state, true));
      if (events & EVENT_OVER) break;
    }
    return { screen: world.state.screen, best: world.state.score };
  }
  if (name === 'wave') {
    for (let i = 0; i < WAVE_LIMIT_SECONDS / SAMPLE; i += 1) {
      const events = world.step(SAMPLE, autopilot(world.state, true));
      if (events & EVENT_WAVE) break;
      if (events & EVENT_OVER) break;
    }
    return { screen: world.state.screen, best: world.state.score };
  }
  if (name === 'end') {
    for (let i = 0; i < END_LIMIT_SECONDS / SAMPLE; i += 1) {
      const events = world.step(SAMPLE, autopilot(world.state, false));
      if (events & EVENT_OVER) break;
    }
    // Snap the clock to a whole second so the restart prompt's blink
    // phase is on in the captured frame.
    world.state.elapsed = Math.floor(world.state.elapsed);
    return { screen: world.state.screen, best: world.state.score };
  }
  for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) {
    world.step(SAMPLE, idle());
  }
  world.state.elapsed = Math.floor(world.state.elapsed);
  return { screen: world.state.screen, best: 0 };
}
