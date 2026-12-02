// Starshell Harvest — the lagoon itself: what falls, what swims, what the
// skiff catches, and what it costs when it doesn't. No drawing here, only
// numbers; render.js paints whatever this state holds.
import {
  COMBO_CAP,
  COMBO_WINDOW,
  DASH,
  EEL,
  FIELD,
  GOLDEN,
  LIVES,
  MINE,
  MINE_CHANCE,
  NEAR_MISS_RADIUS,
  NEAR_MISS_SCORE,
  PICKUP,
  PICKUP_CHANCE,
  SHELL,
  SHOWER,
  SKIFF,
  SPAWN,
  STEP,
  WAVE_SECONDS,
  EEL_EVERY_WAVE,
} from './config.js';

export const EVENT_PICKUP = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;
export const EVENT_NEAR_MISS = 16;

export const KIND_SHELL = 'shell';
export const KIND_GOLDEN = 'golden';
export const KIND_MINE = 'mine';
export const KIND_EEL = 'eel';
export const KIND_SHIELD = 'shield';
export const KIND_MAGNET = 'magnet';

export function createWorld(rng) {
  const state = freshState();

  function freshState() {
    return {
      time: 0,
      score: 0,
      lives: LIVES,
      wave: 1,
      waveTime: 0,
      combo: 0,
      comboLeft: 0,
      bestCombo: 0,
      caught: 0,
      goldenCaught: 0,
      nearMisses: 0,
      shield: false,
      magnetLeft: 0,
      dashLeft: 0,
      dashCooldown: 0,
      skiff: { x: FIELD.width / 2 - SKIFF.width / 2, vx: 0, tilt: 0 },
      items: [],
      popups: [],
      stars: seedStars(),
      ripple: 0,
      flash: 0,
      shake: 0,
    };
  }

  function seedStars() {
    const stars = [];
    for (let i = 0; i < 90; i += 1) {
      stars.push({
        x: rng.range(0, FIELD.width),
        y: rng.range(0, FIELD.height * 0.55),
        r: rng.range(0.6, 2.2),
        tw: rng.range(0, Math.PI * 2),
        sp: rng.range(0.4, 1.6),
      });
    }
    return stars;
  }

  function spawnGap() {
    return Math.max(SPAWN.minGap, SPAWN.startGap - (state.wave - 1) * SPAWN.gapStep);
  }

  function mineChance() {
    return Math.min(MINE_CHANCE.max, MINE_CHANCE.start + (state.wave - 1) * MINE_CHANCE.step);
  }

  function spawnFall() {
    const roll = rng.next();
    let kind = KIND_SHELL;
    if (roll < GOLDEN.chance) kind = KIND_GOLDEN;
    else if (roll < GOLDEN.chance + mineChance()) kind = KIND_MINE;
    else if (roll < GOLDEN.chance + mineChance() + PICKUP_CHANCE) kind = rng.chance(0.5) ? KIND_SHIELD : KIND_MAGNET;
    const x = rng.range(24, FIELD.width - 24);
    const fall = rng.range(SHELL.fallMin, SHELL.fallMax) * (1 + (state.wave - 1) * 0.07);
    const base = { kind, x, y: -24, active: true, scored: false, spin: rng.range(0, Math.PI * 2) };
    if (kind === KIND_SHELL) return { ...base, radius: SHELL.radius, speed: fall, bob: rng.range(0, 6.28) };
    if (kind === KIND_GOLDEN) return { ...base, radius: GOLDEN.radius, speed: fall * GOLDEN.fallMult, bob: rng.range(0, 6.28) };
    if (kind === KIND_MINE) return { ...base, radius: MINE.radius, speed: rng.range(MINE.fallMin, MINE.fallMax) * (1 + (state.wave - 1) * 0.06), bob: 0 };
    return { ...base, radius: PICKUP.radius, speed: fall * 0.8, bob: rng.range(0, 6.28) };
  }

  // A shell shower: a burst of shells at once, so the sky is never empty
  // and the player sometimes has to choose which one to chase.
  function spawnShower() {
    const centre = rng.range(120, FIELD.width - 120);
    for (let i = 0; i < SHOWER.count; i += 1) {
      const fall = rng.range(SHELL.fallMin, SHELL.fallMax) * (1 + (state.wave - 1) * 0.07);
      state.items.push({
        kind: KIND_SHELL,
        x: Math.max(24, Math.min(FIELD.width - 24, centre + (i - (SHOWER.count - 1) / 2) * 70 + rng.range(-14, 14))),
        y: -24 - i * 26,
        active: true,
        scored: false,
        spin: rng.range(0, Math.PI * 2),
        radius: SHELL.radius,
        speed: fall,
        bob: rng.range(0, 6.28),
      });
    }
  }

  function spawnEel() {
    const fromLeft = rng.chance(0.5);
    const speed = rng.range(EEL.speedMin, EEL.speedMax) * (1 + (state.wave - 1) * 0.08);
    state.items.push({
      kind: KIND_EEL,
      x: fromLeft ? -EEL.length : FIELD.width,
      y: rng.range(180, 420),
      vx: fromLeft ? speed : -speed,
      active: true,
      scored: false,
      spin: 0,
      radius: EEL.height / 2,
      speed: 0,
      bob: rng.range(0, 6.28),
    });
  }

  function addPopup(x, y, text, color) {
    state.popups.push({ x, y, text, color, life: 1.1 });
  }

  function skiffBox() {
    return {
      left: state.skiff.x + 4,
      right: state.skiff.x + SKIFF.width - 4,
      top: SKIFF.y,
      bottom: SKIFF.y + SKIFF.height,
    };
  }

  function hitSkiff(item) {
    const box = skiffBox();
    if (item.kind === KIND_EEL) {
      const ex0 = Math.min(item.x, item.x + EEL.length * Math.sign(item.vx));
      const ex1 = Math.max(item.x, item.x + EEL.length * Math.sign(item.vx));
      return ex1 > box.left && ex0 < box.right && item.y + EEL.height > box.top && item.y < box.bottom;
    }
    const cx = Math.max(box.left, Math.min(item.x, box.right));
    const cy = Math.max(box.top, Math.min(item.y, box.bottom));
    const dx = item.x - cx;
    const dy = item.y - cy;
    return dx * dx + dy * dy < item.radius * item.radius;
  }

  function takeHit(item) {
    item.active = false;
    state.combo = 0;
    state.comboLeft = 0;
    if (state.shield) {
      state.shield = false;
      addPopup(state.skiff.x + SKIFF.width / 2, SKIFF.y - 24, 'SHIELD HELD!', '#7fe7ff');
      return EVENT_HIT;
    }
    state.lives -= 1;
    state.flash = 0.5;
    state.shake = 0.45;
    addPopup(state.skiff.x + SKIFF.width / 2, SKIFF.y - 24, 'HIT!', '#ff5d5d');
    if (state.lives <= 0) return EVENT_HIT | EVENT_OVER;
    return EVENT_HIT;
  }

  function catchShell(item) {
    item.active = false;
    state.caught += 1;
    state.combo = Math.min(state.combo + 1, COMBO_CAP);
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.comboLeft = COMBO_WINDOW;
    const isGolden = item.kind === KIND_GOLDEN;
    if (isGolden) state.goldenCaught += 1;
    const gained = (isGolden ? GOLDEN.baseScore : SHELL.baseScore) * state.combo;
    state.score += gained;
    addPopup(item.x, item.y, isGolden ? `SUN-SHELL +${gained}` : `+${gained}`, isGolden ? '#ffe27a' : state.combo >= 4 ? '#ffd94d' : '#b8ff9e');
    return EVENT_PICKUP;
  }

  function catchPickup(item) {
    item.active = false;
    if (item.kind === KIND_SHIELD) {
      state.shield = true;
      addPopup(item.x, item.y, 'LANTERN SHIELD', '#7fe7ff');
    } else {
      state.magnetLeft = PICKUP.magnetSeconds;
      addPopup(item.x, item.y, 'LODESTONE!', '#ff9df5');
    }
    state.score += 15;
    return EVENT_PICKUP;
  }

  function step(dt, steer, autopilot) {
    let events = 0;
    state.time += dt;
    state.waveTime += dt;
    state.ripple += dt;
    if (state.flash > 0) state.flash -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.comboLeft > 0) {
      state.comboLeft -= dt;
      if (state.comboLeft <= 0) state.combo = 0;
    }
    if (state.magnetLeft > 0) state.magnetLeft -= dt;
    if (state.dashLeft > 0) state.dashLeft -= dt;
    if (state.dashCooldown > 0) state.dashCooldown -= dt;

    // Wave rollover: the lagoon darkens and the falls quicken.
    if (state.waveTime >= WAVE_SECONDS) {
      state.waveTime -= WAVE_SECONDS;
      state.wave += 1;
      events |= EVENT_WAVE;
      addPopup(FIELD.width / 2, 150, `WAVE ${state.wave}`, '#ffd94d');
    }

    // Steer the skiff: keys slide it, the mouse pulls it toward the pointer.
    // A dash multiplies the speed while it lasts.
    const skiff = state.skiff;
    const speed = state.dashLeft > 0 ? SKIFF.speed * DASH.mult : SKIFF.speed;
    const targetVx = steer.dir * speed;
    if (steer.mouseX !== null && steer.mouseX !== undefined) {
      const centre = skiff.x + SKIFF.width / 2;
      const diff = steer.mouseX - centre;
      skiff.vx = Math.max(-speed, Math.min(speed, diff * 9));
    } else {
      const diff = targetVx - skiff.vx;
      const stepV = SKIFF.accel * dt;
      skiff.vx += Math.max(-stepV, Math.min(stepV, diff));
    }
    skiff.x += skiff.vx * dt;
    if (skiff.x < 0) { skiff.x = 0; skiff.vx = 0; }
    if (skiff.x > FIELD.width - SKIFF.width) { skiff.x = FIELD.width - SKIFF.width; skiff.vx = 0; }
    skiff.tilt = Math.max(-0.22, Math.min(0.22, skiff.vx / SKIFF.speed * 0.22));

    // Spawn the next fall on the wave's rhythm; eels join from wave 2.
    state.spawnIn = (state.spawnIn ?? 0.4) - dt;
    if (state.spawnIn <= 0) {
      state.items.push(spawnFall());
      state.spawnIn = spawnGap() * rng.range(0.75, 1.25);
    }
    // Shell showers from wave 2: a burst of shells, so the sky stays busy.
    state.showerIn = (state.showerIn ?? 6) - dt;
    if (state.showerIn <= 0 && state.wave >= SHOWER.fromWave) {
      spawnShower();
      state.showerIn = rng.range(SHOWER.everyMin, SHOWER.everyMax);
    }
    state.eelIn = (state.eelIn ?? 9) - dt;
    if (state.eelIn <= 0 && state.wave >= EEL_EVERY_WAVE) {
      spawnEel();
      state.eelIn = rng.range(7, 12) - state.wave * 0.4;
    }

    const box = skiffBox();
    for (const item of state.items) {
      if (!item.active) continue;
      item.spin += dt * 2;
      if (item.kind === KIND_EEL) {
        item.x += item.vx * dt;
        item.y += Math.sin(state.time * 2.4 + item.bob) * 22 * dt;
        if (item.x < -EEL.length - 20 || item.x > FIELD.width + 20) item.active = false;
      } else {
        item.y += item.speed * dt;
        item.x += Math.sin(state.time * 1.8 + item.bob) * 14 * dt;
        if (state.magnetLeft > 0 && (item.kind === KIND_SHELL || item.kind === KIND_GOLDEN)) {
          const dx = skiff.x + SKIFF.width / 2 - item.x;
          item.x += Math.max(-260 * dt, Math.min(260 * dt, dx * 3 * dt));
        }
        if (item.y > FIELD.height + 30) {
          item.active = false;
          // A mine that slips past the skiff's reach pays a near-miss bonus.
          if (item.kind === KIND_MINE && !item.scored && Math.abs(item.x - (skiff.x + SKIFF.width / 2)) < SKIFF.width / 2 + NEAR_MISS_RADIUS) {
            state.score += NEAR_MISS_SCORE;
            state.nearMisses += 1;
            addPopup(item.x, FIELD.height - 90, `CLOSE! +${NEAR_MISS_SCORE}`, '#ff9df5');
            events |= EVENT_NEAR_MISS;
          }
          continue;
        }
      }
      if (hitSkiff(item)) {
        if (item.kind === KIND_SHELL || item.kind === KIND_GOLDEN) events |= catchShell(item);
        else if (item.kind === KIND_SHIELD || item.kind === KIND_MAGNET) events |= catchPickup(item);
        else events |= takeHit(item);
        if (events & EVENT_OVER) break;
      }
    }
    state.items = state.items.filter((i) => i.active);

    for (const p of state.popups) {
      p.y -= 34 * dt;
      p.life -= dt;
    }
    state.popups = state.popups.filter((p) => p.life > 0);
    return events;
  }

  return {
    state,
    reset() {
      const keep = state.stars;
      Object.assign(state, freshState());
      state.stars = keep;
    },
    // Start a dash if the cooldown has cleared; returns whether it fired.
    tryDash() {
      if (state.dashCooldown > 0) return false;
      state.dashLeft = DASH.seconds;
      state.dashCooldown = DASH.cooldown;
      return true;
    },
    step,
  };
}
