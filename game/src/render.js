// StarShell Harvest — everything the player sees. One canvas, one draw
// call per frame, no images: every sprite is drawn from arcs, lines and
// gradients, so the game loads nothing over the network. The look is a
// night beach — deep indigo sky, a pale moon, warm lantern gold against
// the dark — so the nearest threat (the eel, the falling shells) is
// always obvious at a glance.
import { CANVAS_W, CANVAS_H, GROUND_Y, KEEPER, DASH, EEL, SHELL } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './world.js';

// A fixed starfield: hashed positions, the same every night.
const STARS = [];
for (let i = 0; i < 90; i += 1) {
  const h = (i * 2654435761) % 1000 / 1000;
  const h2 = (i * 40503) % 1000 / 1000;
  STARS.push({ x: h * CANVAS_W, y: h2 * 300, r: 0.6 + h2 * 1.4, tw: h * Math.PI * 2 });
}

function text(ctx, str, x, y, size, color, align = 'center') {
  ctx.font = `800 ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 6);
  ctx.strokeStyle = 'rgba(8, 10, 30, 0.9)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function lanternIcon(ctx, x, y, size, lit) {
  ctx.save();
  ctx.globalAlpha = lit ? 1 : 0.25;
  if (lit) {
    ctx.shadowColor = '#ffb347';
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = lit ? '#ffcf6e' : '#5a5470';
  ctx.beginPath();
  ctx.roundRect(x - size / 2, y - size / 2, size, size * 1.25, size / 4);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = lit ? '#7a4a12' : '#3a3550';
  ctx.fillRect(x - size / 4, y - size / 2 - 3, size / 2, 4);
  ctx.restore();
}

function shellShape(ctx, x, y, radius, spin, kind) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin * 0.4);
  if (kind === 'sun') {
    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 26;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + spin;
      ctx.strokeStyle = 'rgba(255, 205, 60, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (radius + 2), Math.sin(a) * (radius + 2));
      ctx.lineTo(Math.cos(a) * (radius + 12), Math.sin(a) * (radius + 12));
      ctx.stroke();
    }
  } else {
    ctx.shadowColor = '#ffd9ec';
    ctx.shadowBlur = 8;
  }
  const grad = ctx.createRadialGradient(-radius / 3, -radius / 3, 1, 0, 0, radius);
  if (kind === 'sun') {
    grad.addColorStop(0, '#fff3b0');
    grad.addColorStop(0.55, '#ffc93c');
    grad.addColorStop(1, '#e8960c');
  } else {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#ffd9ec');
    grad.addColorStop(1, '#c98bb0');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = kind === 'sun' ? '#a86e00' : '#8a5a78';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 5; a += 0.35) {
    const r = (a / (Math.PI * 5)) * radius * 0.85;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (a === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

function drawSky(ctx, elapsed) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#0a0e2a');
  sky.addColorStop(0.6, '#14204a');
  sky.addColorStop(1, '#1d3a5e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, GROUND_Y);

  for (const star of STARS) {
    ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(elapsed * 0.8 + star.tw));
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The moon, high on the right, and its path on the water.
  ctx.save();
  ctx.shadowColor = '#f4f0d8';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#f7f3da';
  ctx.beginPath();
  ctx.arc(CANVAS_W - 130, 84, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#d9d2ae';
  ctx.beginPath();
  ctx.arc(CANVAS_W - 142, 76, 8, 0, Math.PI * 2);
  ctx.arc(CANVAS_W - 118, 96, 5, 0, Math.PI * 2);
  ctx.fill();

  // The sea: a shimmering band above the sand.
  const sea = ctx.createLinearGradient(0, GROUND_Y - 92, 0, GROUND_Y);
  sea.addColorStop(0, '#16324e');
  sea.addColorStop(1, '#0e2238');
  ctx.fillStyle = sea;
  ctx.fillRect(0, GROUND_Y - 92, CANVAS_W, 92);
  ctx.strokeStyle = 'rgba(180, 210, 255, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const y = GROUND_Y - 78 + i * 20;
    ctx.beginPath();
    for (let x = 0; x <= CANVAS_W; x += 16) {
      const yy = y + Math.sin(x * 0.02 + elapsed * 1.2 + i * 2) * 3;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Sand.
  const sand = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_H);
  sand.addColorStop(0, '#8a6f4d');
  sand.addColorStop(1, '#5e4a33');
  ctx.fillStyle = sand;
  ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let i = 0; i < 26; i += 1) {
    const h = (i * 7919) % 1000 / 1000;
    ctx.beginPath();
    ctx.arc(h * CANVAS_W, GROUND_Y + 12 + ((i * 37) % 56), 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFlies(ctx, flies) {
  for (const fly of flies) {
    const pulse = 0.5 + 0.5 * Math.sin(fly.phase * 2);
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.6 * pulse * fly.glow;
    ctx.shadowColor = '#c8ff7a';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#d8ffa0';
    ctx.beginPath();
    ctx.arc(fly.x, fly.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawKeeper(ctx, keeper, invulnerable, elapsed) {
  const blink = invulnerable > 0 && Math.floor(elapsed * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;

  // Wake trail while dashing: fading lantern-gold silhouettes.
  for (const ghost of keeper.trail) {
    ctx.globalAlpha = (ghost.life / 0.3) * 0.4;
    ctx.fillStyle = '#ffcf6e';
    ctx.beginPath();
    ctx.roundRect(ghost.x + 10, KEEPER.y + 8, KEEPER.width - 20, KEEPER.height - 8, 12);
    ctx.fill();
  }
  ctx.globalAlpha = blink ? 0.35 : 1;

  // Cloak.
  const body = ctx.createLinearGradient(0, KEEPER.y, 0, KEEPER.y + KEEPER.height);
  body.addColorStop(0, '#3b6ea5');
  body.addColorStop(1, '#1d3a63');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(keeper.x + 8, KEEPER.y + 14, KEEPER.width - 16, KEEPER.height - 14, 14);
  ctx.fill();
  // Hooded head.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(keeper.x + KEEPER.width / 2, KEEPER.y + 12, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b4d75';
  ctx.beginPath();
  ctx.arc(keeper.x + KEEPER.width / 2, KEEPER.y + 8, 12, Math.PI, 0);
  ctx.fill();
  // The lantern, swinging at the keeper's side, warm and bright.
  const swing = Math.sin(elapsed * 3) * 4;
  ctx.save();
  ctx.shadowColor = '#ffb347';
  ctx.shadowBlur = 22;
  lanternIcon(ctx, keeper.x + KEEPER.width - 8 + swing, KEEPER.y + 30, 13, true);
  ctx.restore();
  ctx.restore();
}

function drawEel(ctx, eel, elapsed) {
  const headX = eel.x;
  const headY = EEL.y + Math.sin(eel.phase) * EEL.wobble;
  const dir = Math.sign(eel.vx);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i += 1) {
    const t = i / 13;
    const x = headX - dir * t * EEL.length;
    const y = headY + Math.sin(eel.phase - t * 4) * EEL.wobble * 0.6;
    const w = EEL.thickness * (1 - t * 0.55);
    ctx.strokeStyle = i === 0 ? '#1a1430' : '#241b40';
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - dir * 2, y + Math.sin(eel.phase - (t + 0.02) * 4) * 2);
    ctx.stroke();
  }
  // Glowing eyes on the head, and a pale belly stripe.
  ctx.shadowColor = '#7dffd4';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#a8ffe6';
  ctx.beginPath();
  ctx.arc(headX, headY - 5, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state) {
  text(ctx, `SCORE ${state.score.toLocaleString('en-US')}`, CANVAS_W / 2, 34, 30, '#ffffff');
  text(ctx, `WAVE ${state.wave}`, CANVAS_W - 24, 34, 24, '#ffe9a8', 'right');
  for (let i = 0; i < 3; i += 1) {
    lanternIcon(ctx, 34 + i * 30, 34, 15, i < state.lanterns);
  }
  if (state.combo > 1) {
    text(ctx, `COMBO x${state.combo}`, CANVAS_W / 2, 66, 20, '#ffb347');
  }
  // Dash gauge, bottom-left: full and gold when ready, filling while cooling.
  const ready = state.keeper.dashCool <= 0;
  const frac = ready ? 1 : 1 - state.keeper.dashCool / DASH.cooldown;
  const gx = 24;
  const gy = CANVAS_H - 30;
  text(ctx, ready ? 'DASH READY' : 'DASH', gx, gy - 14, 15, ready ? '#ffd700' : '#9fb4d8', 'left');
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.roundRect(gx, gy - 6, 130, 12, 6);
  ctx.fill();
  ctx.fillStyle = ready ? '#ffd700' : '#5f8fd0';
  if (frac > 0) {
    ctx.beginPath();
    ctx.roundRect(gx, gy - 6, 130 * frac, 12, 6);
    ctx.fill();
  }
}

export function draw(ctx, state) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawSky(ctx, state.elapsed);
  drawFlies(ctx, state.flies);

  if (state.screen === SCREEN_TITLE) {
    // A few shells drift down behind the title so the first frame is alive.
    for (let i = 0; i < 5; i += 1) {
      const x = 120 + i * 170;
      const y = ((state.elapsed * 42 + i * 130) % (GROUND_Y + 60)) - 30;
      shellShape(ctx, x, y, SHELL.radius, state.elapsed + i, 'pearl');
    }
    drawKeeper(ctx, { x: CANVAS_W / 2 - KEEPER.width / 2, trail: [] }, 0, state.elapsed);
    ctx.fillStyle = 'rgba(6, 8, 24, 0.55)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    text(ctx, 'STARSHELL', CANVAS_W / 2, 190, 64, '#ffe9a8');
    text(ctx, 'HARVEST', CANVAS_W / 2, 252, 64, '#ffffff');
    text(ctx, 'Catch the falling shells. Dodge the night-eels.', CANVAS_W / 2, 316, 22, '#dfe8ff');
    text(ctx, 'Arrows / A D or mouse to move  •  SPACE to dash', CANVAS_W / 2, 352, 19, '#9fb4d8');
    const blink = Math.floor(state.elapsed * 2) % 2 === 0;
    if (blink) text(ctx, 'PRESS ENTER OR CLICK TO PLAY', CANVAS_W / 2, 420, 24, '#ffd700');
    if (state.best > 0) text(ctx, `BEST ${state.best.toLocaleString('en-US')}`, CANVAS_W / 2, 462, 18, '#9fb4d8');
    return;
  }

  for (const shell of state.shells) {
    const radius = shell.kind === 'sun' ? SHELL.sunRadius : SHELL.radius;
    shellShape(ctx, shell.x, shell.y, radius, shell.spin, shell.kind);
  }
  for (const eel of state.eels) drawEel(ctx, eel, state.elapsed);
  drawKeeper(ctx, state.keeper, state.invulnerable, state.elapsed);
  drawHud(ctx, state);

  if (state.screen === SCREEN_PLAY && state.banner > 0) {
    ctx.globalAlpha = Math.min(1, state.banner);
    text(ctx, `WAVE ${state.wave}`, CANVAS_W / 2, CANVAS_H / 2 - 40, 56, '#ffe9a8');
    text(ctx, 'Shells rain faster — watch the waterline', CANVAS_W / 2, CANVAS_H / 2 + 8, 20, '#ffffff');
    ctx.globalAlpha = 1;
  }

  if (state.screen === SCREEN_OVER) {
    ctx.fillStyle = 'rgba(6, 8, 24, 0.72)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    text(ctx, 'GAME OVER', CANVAS_W / 2, 180, 58, '#ff8a7a');
    text(ctx, `FINAL SCORE ${state.score.toLocaleString('en-US')}`, CANVAS_W / 2, 258, 32, '#ffffff');
    text(ctx, `Waves reached ${state.wave}  •  Sun-shells ${state.sunCaught}`, CANVAS_W / 2, 306, 22, '#ffe9a8');
    text(ctx, `BEST ${state.best.toLocaleString('en-US')}`, CANVAS_W / 2, 344, 20, '#9fb4d8');
    const blink = Math.floor(state.elapsed * 2) % 2 === 0;
    if (blink) text(ctx, 'PRESS R TO HARVEST AGAIN', CANVAS_W / 2, 410, 22, '#ffd700');
  }
}

export { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER };
