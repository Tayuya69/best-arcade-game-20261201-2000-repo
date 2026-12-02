// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the falling pattern. ?shot=start|play|wave|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_NEAR_MISS, EVENT_OVER, EVENT_PICKUP, EVENT_WAVE } from './world.js';
import { ACTION_CONFIRM, ACTION_DASH, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();

let screen = SCREEN_TITLE;
let best = readBest();
let lastTime = 0;
let accumulator = 0;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // A best score that cannot be stored is still shown this session.
  }
}

function announce() {
  const s = world.state;
  const line =
    screen === SCREEN_TITLE
      ? `Starshell Harvest. Best ${best}. Press Enter to set sail.`
      : screen === SCREEN_OVER
        ? `Game over. Final score ${s.score}. Best ${best}. Press Enter to sail again.`
        : `Score ${s.score}, wave ${s.wave}, ${s.lives} lives, combo times ${s.combo}.`;
  status.textContent = line;
}

function handleEvents(events) {
  if (events & EVENT_PICKUP) audio.pickup(world.state.combo);
  if (events & EVENT_NEAR_MISS) audio.nearMiss();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_WAVE) audio.wave();
  if (events & EVENT_OVER) {
    audio.over();
    if (world.state.score > best) {
      best = world.state.score;
      saveBest();
    }
    screen = SCREEN_OVER;
    announce();
  }
}

function frame(now) {
  const dt = Math.min(MAX_FRAME, (now - lastTime) / 1000 || 0);
  lastTime = now;
  if (input.consume(ACTION_PAUSE) && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
    screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
    announce();
  }
  if (screen === SCREEN_TITLE) {
    world.step(dt, { dir: 0, mouseX: null }, true);
    if (input.consume(ACTION_CONFIRM)) {
      audio.unlock();
      world.reset();
      screen = SCREEN_PLAY;
      announce();
    }
  } else if (screen === SCREEN_PLAY) {
    if (input.consume(ACTION_DASH) && world.tryDash()) audio.dash();
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const events = world.step(STEP, input.steer(), false);
      handleEvents(events);
      if (screen !== SCREEN_PLAY) break;
    }
  } else if (screen === SCREEN_OVER) {
    world.step(dt, { dir: 0, mouseX: null }, true);
    if (input.consume(ACTION_CONFIRM)) {
      audio.unlock();
      world.reset();
      screen = SCREEN_PLAY;
      announce();
    }
  }
  renderer.draw(world.state, screen, best);
  requestAnimationFrame(frame);
}

if (shot) {
  // A staged screenshot: play the scene, paint it, and tell the caller.
  const staged = stageShot(shot, world);
  screen = staged.screen;
  best = Math.max(staged.best, readBest());
  if (screen === SCREEN_OVER && world.state.score > best) best = world.state.score;
  renderer.draw(world.state, screen, best);
  renderer.draw(world.state, screen, best);
  announce();
  window.__shotReady = true;
} else {
  announce();
  requestAnimationFrame((now) => {
    lastTime = now;
    requestAnimationFrame(frame);
  });
}
