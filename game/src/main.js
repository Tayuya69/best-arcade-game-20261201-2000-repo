// StarShell Harvest — bootstrap and frame loop. It wires the canvas, the
// input, the world and the renderer together, and nothing else: the rules
// live in world.js, the pictures in render.js. With ?shot=name&seed=N in
// the URL it stages one deterministic screenshot scene instead of starting
// the live game, and reports what it staged in window.__starshell so a
// headless check can read the score, wave and screen back out.
import { CANVAS_W, CANVAS_H, STEP } from './config.js';
import { makeWorld, EVENT_CATCH, EVENT_SUN, EVENT_HIT, EVENT_WAVE, EVENT_OVER } from './world.js';
import { makeInput } from './input.js';
import { draw } from './render.js';
import { makeAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const debugLine = document.getElementById('debug');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isFinite(seedParam) && seedParam > 0
  ? seedParam
  : (Date.now() % 2147483647) + 1;

const world = makeWorld(seed);
const input = makeInput(canvas);
const audio = makeAudio();

window.__starshell = { screen: world.state.screen, score: 0, wave: 1, sunCaught: 0, error: null };
window.addEventListener('error', (event) => {
  window.__starshell.error = String(event.message || event.error || 'unknown error');
});

function report() {
  const state = world.state;
  window.__starshell.screen = state.screen;
  window.__starshell.score = state.score;
  window.__starshell.wave = state.wave;
  window.__starshell.sunCaught = state.sunCaught;
  const line = `screen=${state.screen} score=${state.score} wave=${state.wave} sun=${state.sunCaught} lanterns=${state.lanterns} combo=${state.combo}`;
  if (statusLine) statusLine.textContent = line;
  if (debugLine) debugLine.textContent = line;
}

function playEvents(events) {
  if (events & EVENT_SUN) audio.sun();
  else if (events & EVENT_CATCH) audio.catch();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_WAVE) audio.wave();
  if (events & EVENT_OVER) audio.over();
}

if (shotName !== null) {
  // Screenshot mode: stage the scene, draw it once, and stop. No loop,
  // no input — the frame is exactly what the staged world looks like.
  const staged = stageShot(shotName, world);
  world.state.best = staged.best;
  draw(ctx, world.state);
  report();
} else {
  let last = performance.now();
  let leftover = 0;
  canvas.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    leftover += dt;
    while (leftover >= STEP) {
      const pressed = input.eat();
      const controls = {
        left: input.left,
        right: input.right,
        dash: pressed.dash,
        start: pressed.start,
        restart: pressed.restart,
        mouseX: input.mouseX,
        usingMouse: input.usingMouse,
      };
      const events = world.step(STEP, controls);
      playEvents(events);
      leftover -= STEP;
    }
    draw(ctx, world.state);
    report();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
