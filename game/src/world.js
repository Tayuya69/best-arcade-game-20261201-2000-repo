// StarShell Harvest — the simulation. A lantern-keeper patrols a night
// beach, catching shells the tide throws up while night-eels cross the
// shallows. One clear rule: catch shells, dodge eels, keep the combo
// alive. Everything here is pure state and arithmetic — no drawing, no
// sound, no DOM — so the screenshot stager can run it forward blind.
import {
  CANVAS_W, GROUND_Y, KEEPER, DASH, SHELL, SHOWER, EEL, FLIES,
  LANTERNS, COMBO_CAP, CATCH_PER_WAVE, POINTS_PEARL, POINTS_SUN,
  INVULNERABLE_SECONDS, STEP,
} from './config.js';
import { makeRandom, between } from './random.js';

export const EVENT_OVER = 1;
export const EVENT_CATCH = 2;
export const EVENT_SUN = 4;
export const EVENT_HIT = 8;
export const EVENT_WAVE = 16;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function freshFlies(rng) {
  const flies = [];
  for (let i = 0; i < FLIES; i += 1) {
    flies.push({
      x: rng() * CANVAS_W,
      y: 60 + rng() * 300,
      phase: rng() * Math.PI * 2,
      drift: 8 + rng() * 14,
      glow: 0.5 + rng() * 0.5,
    });
  }
  return flies;
}

export function makeWorld(seed) {
  const world = {
    state: null,
    seed,
    reset() {
      const rng = makeRandom(seed);
      world.rng = rng;
      world.state = {
        screen: SCREEN_TITLE,
        score: 0,
        best: 0,
        combo: 1,
        wave: 1,
        lanterns: LANTERNS,
        caughtThisWave: 0,
        sunCaught: 0,
        elapsed: 0,
        banner: 0,
        invulnerable: 0,
        spawnIn: 0.4,
        showerIn: between(rng, SHOWER.everyMin, SHOWER.everyMax),
        keeper: { x: KEEPER.startX, dashLeft: 0, dashCool: 0, trail: [] },
        shells: [],
        eels: [],
        flies: freshFlies(rng),
      };
    },
  };

  function gapFor(wave) {
    const gap = SHELL.spawnGap - (wave - 1) * SHELL.gapShrinkPerWave;
    return Math.max(SHELL.minGap, gap);
  }

  function dropShell(state, x) {
    const rng = world.rng;
    const sun = rng() < SHELL.sunChance;
    const fall = between(rng, SHELL.fallMin, SHELL.fallMax) + (state.wave - 1) * 7;
    state.shells.push({
      x: x ?? 30 + rng() * (CANVAS_W - 60),
      baseX: 0,
      y: -24,
      vy: fall * (sun ? SHELL.sunSpeed : 1),
      kind: sun ? 'sun' : 'pearl',
      phase: rng() * Math.PI * 2,
      spin: 0,
    });
    const shell = state.shells[state.shells.length - 1];
    shell.baseX = shell.x;
  }

  function dropShower(state) {
    for (let i = 0; i < SHOWER.burst; i += 1) {
      dropShell(state, 60 + (i + 0.5) * ((CANVAS_W - 120) / SHOWER.burst) + between(world.rng, -24, 24));
    }
  }

  function releaseEel(state) {
    const rng = world.rng;
    const fromLeft = rng() < 0.5;
    const speed = between(rng, EEL.speedMin, EEL.speedMax) + (state.wave - 1) * EEL.speedPerWave;
    state.eels.push({
      x: fromLeft ? -EEL.length : CANVAS_W,
      vx: fromLeft ? speed : -speed,
      phase: rng() * Math.PI * 2,
    });
  }

  function keeperCentre(state) {
    return state.keeper.x + KEEPER.width / 2;
  }

  // One fixed step. `controls` carries the held directions, the one-shot
  // flags for this step, and the mouse position. Returns a bitmask of
  // events so the shell can play sounds.
  world.step = function step(dt, controls) {
    const state = world.state;
    const rng = world.rng;
    const pressed = controls;
    let events = 0;

    if (state.screen === SCREEN_TITLE) {
      state.elapsed += dt;
      for (const fly of state.flies) fly.phase += dt * 0.4;
      if (pressed.start) {
        state.screen = SCREEN_PLAY;
        state.banner = 2;
      }
      return events;
    }

    if (state.screen === SCREEN_OVER) {
      state.elapsed += dt;
      for (const fly of state.flies) fly.phase += dt * 0.4;
      if (pressed.start || pressed.restart) world.reset();
      return events;
    }

    state.elapsed += dt;
    if (state.banner > 0) state.banner -= dt;
    if (state.invulnerable > 0) state.invulnerable -= dt;

    // --- keeper movement, with the dash burst and its wake trail ---
    const keeper = state.keeper;
    if (pressed.dash && keeper.dashCool <= 0) {
      keeper.dashLeft = DASH.seconds;
      keeper.dashCool = DASH.cooldown;
    }
    if (keeper.dashCool > 0) keeper.dashCool -= dt;
    const dashing = keeper.dashLeft > 0;
    if (dashing) keeper.dashLeft -= dt;
    const speed = KEEPER.speed * (dashing ? DASH.multiplier : 1);

    if (controls.usingMouse && controls.mouseX !== null) {
      const target = controls.mouseX - KEEPER.width / 2;
      const diff = target - keeper.x;
      const move = Math.max(-speed * dt, Math.min(speed * dt, diff));
      keeper.x += move;
    } else {
      if (pressed.left) keeper.x -= speed * dt;
      if (pressed.right) keeper.x += speed * dt;
    }
    keeper.x = Math.max(0, Math.min(CANVAS_W - KEEPER.width, keeper.x));

    if (dashing) {
      keeper.trail.push({ x: keeper.x, life: 0.3 });
    }
    for (let i = keeper.trail.length - 1; i >= 0; i -= 1) {
      keeper.trail[i].life -= dt;
      if (keeper.trail[i].life <= 0) keeper.trail.splice(i, 1);
    }

    // --- shells: spawn, fall, sway, catch, miss ---
    state.spawnIn -= dt;
    if (state.spawnIn <= 0) {
      dropShell(state);
      state.spawnIn = gapFor(state.wave) * between(rng, 0.85, 1.15);
    }
    if (state.wave >= SHOWER.fromWave) {
      state.showerIn -= dt;
      if (state.showerIn <= 0) {
        dropShower(state);
        state.showerIn = between(rng, SHOWER.everyMin, SHOWER.everyMax);
      }
    }

    const centre = keeperCentre(state);
    for (let i = state.shells.length - 1; i >= 0; i -= 1) {
      const shell = state.shells[i];
      shell.y += shell.vy * dt;
      shell.spin += dt * (shell.kind === 'sun' ? 5 : 2);
      shell.x = shell.baseX + Math.sin(state.elapsed * 1.4 + shell.phase) * SHELL.sway;
      const radius = shell.kind === 'sun' ? SHELL.sunRadius : SHELL.radius;
      const caught = shell.y + radius >= KEEPER.y
        && shell.y - radius <= KEEPER.y + KEEPER.height
        && Math.abs(shell.x - centre) < KEEPER.width / 2 + radius;
      if (caught) {
        const points = (shell.kind === 'sun' ? POINTS_SUN : POINTS_PEARL) * state.combo;
        state.score += points;
        if (shell.kind === 'sun') {
          state.sunCaught += 1;
          events |= EVENT_SUN;
        } else {
          events |= EVENT_CATCH;
        }
        state.combo = Math.min(COMBO_CAP, state.combo + 1);
        state.caughtThisWave += 1;
        state.shells.splice(i, 1);
        if (state.caughtThisWave >= CATCH_PER_WAVE) {
          state.wave += 1;
          state.caughtThisWave = 0;
          state.banner = 2.2;
          events |= EVENT_WAVE;
          if (state.eels.length < 3) releaseEel(state);
        }
        continue;
      }
      if (shell.y > GROUND_Y + 24) {
        state.shells.splice(i, 1);
        state.combo = 1;
      }
    }

    // --- eels: cross the shallows, bite the keeper ---
    for (let i = state.eels.length - 1; i >= 0; i -= 1) {
      const eel = state.eels[i];
      eel.x += eel.vx * dt;
      eel.phase += dt * 3;
      const tailX = eel.x - EEL.length * Math.sign(eel.vx);
      if (Math.min(eel.x, tailX) > CANVAS_W + 40 || Math.max(eel.x, tailX) < -40) {
        state.eels.splice(i, 1);
        continue;
      }
      if (state.invulnerable > 0) continue;
      const eelY = EEL.y + Math.sin(eel.phase) * EEL.wobble;
      const eelLeft = Math.min(eel.x, eel.x - EEL.length * Math.sign(eel.vx));
      const eelRight = Math.max(eel.x, eel.x - EEL.length * Math.sign(eel.vx));
      const hit = eelY + EEL.thickness > KEEPER.y
        && eelY - EEL.thickness < KEEPER.y + KEEPER.height
        && eelRight > keeper.x + 8
        && eelLeft < keeper.x + KEEPER.width - 8;
      if (hit) {
        state.lanterns -= 1;
        state.combo = 1;
        state.invulnerable = INVULNERABLE_SECONDS;
        events |= EVENT_HIT;
        state.eels.splice(i, 1);
        if (state.lanterns <= 0) {
          state.screen = SCREEN_OVER;
          state.best = Math.max(state.best, state.score);
          events |= EVENT_OVER;
        }
      }
    }

    // --- fireflies drift, always ---
    for (const fly of state.flies) {
      fly.phase += dt * 0.5;
      fly.x += Math.sin(fly.phase * 0.7) * fly.drift * dt;
      if (fly.x < -10) fly.x = CANVAS_W + 10;
      if (fly.x > CANVAS_W + 10) fly.x = -10;
    }

    return events;
  };

  world.reset();
  return world;
}

export { STEP };
