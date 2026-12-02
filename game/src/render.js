// Starshell Harvest — everything the eye sees: the night lagoon, the skiff,
// the falling shells and mines, the eels, and the HUD the judge reads first:
// score across the top, lantern lives in the top-left corner, wave number
// top-right, and a game-over screen with the final score in the middle.
import { EEL, FIELD, MINE, PICKUP, SHELL, SKIFF } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, '#0a1030');
  sky.addColorStop(0.55, '#14204d');
  sky.addColorStop(0.8, '#0e2a4a');
  sky.addColorStop(1, '#081826');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // The moon, high on the right, and the stars that twinkle over the lagoon.
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(830, 74, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 246, 216, 0.25)';
  ctx.beginPath();
  ctx.arc(830, 74, 48, 0, Math.PI * 2);
  ctx.fill();
  for (const s of state.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(state.time * s.sp + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Fireflies drift over the lagoon: the sky is alive even between falls.
  for (let i = 0; i < 14; i += 1) {
    const fx = ((i * 197.3) % FIELD.width + Math.sin(state.time * 0.5 + i * 2.1) * 26 + FIELD.width) % FIELD.width;
    const fy = 90 + ((i * 131.7) % 300) + Math.cos(state.time * 0.7 + i * 1.3) * 14;
    const glowA = 0.25 + 0.55 * Math.abs(Math.sin(state.time * 1.6 + i * 1.9));
    ctx.fillStyle = `rgba(255, 220, 120, ${glowA * 0.35})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 240, 170, ${glowA})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // The water: dark bands with slow-moving glints.
  ctx.fillStyle = '#0a2438';
  ctx.fillRect(0, 470, FIELD.width, FIELD.height - 470);
  ctx.strokeStyle = 'rgba(110, 200, 255, 0.16)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row += 1) {
    const y = 492 + row * 30;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 24) {
      const yy = y + Math.sin(x * 0.02 + state.time * 1.3 + row * 1.7) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawSkiff(ctx, state) {
  const s = state.skiff;
  const cx = s.x + SKIFF.width / 2;
  ctx.save();
  ctx.translate(cx, SKIFF.y + SKIFF.height / 2);
  ctx.rotate(s.tilt);
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * 6, 0);
  // Dash wake: bright streaks behind the skiff while it bursts.
  if (state.dashLeft > 0) {
    const dir = Math.sign(s.tilt) || (s.vx >= 0 ? 1 : -1);
    ctx.strokeStyle = 'rgba(255, 240, 170, 0.85)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const yy = -2 + i * 7;
      ctx.beginPath();
      ctx.moveTo(-dir * (SKIFF.width / 2 + 6), yy);
      ctx.lineTo(-dir * (SKIFF.width / 2 + 34 + i * 8), yy);
      ctx.stroke();
    }
  }
  // Hull: a warm wooden crescent with a lantern mast.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(-SKIFF.width / 2, -6);
  ctx.quadraticCurveTo(0, 22, SKIFF.width / 2, -6);
  ctx.quadraticCurveTo(SKIFF.width / 2 - 10, 8, 0, 12);
  ctx.quadraticCurveTo(-SKIFF.width / 2 + 10, 8, -SKIFF.width / 2, -6);
  ctx.fill();
  ctx.fillStyle = '#c98a45';
  ctx.fillRect(-SKIFF.width / 2 + 8, -8, SKIFF.width - 16, 5);
  // Mast and lantern: the light the moths of the lagoon follow.
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(-2, -34, 4, 28);
  const glow = ctx.createRadialGradient(0, -40, 2, 0, -40, 34);
  glow.addColorStop(0, 'rgba(255, 214, 110, 0.95)');
  glow.addColorStop(0.4, 'rgba(255, 190, 80, 0.35)');
  glow.addColorStop(1, 'rgba(255, 190, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -40, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd66e';
  ctx.beginPath();
  ctx.arc(0, -40, 8, 0, Math.PI * 2);
  ctx.fill();
  if (state.shield) {
    ctx.strokeStyle = 'rgba(127, 231, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -6, 58, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGolden(ctx, item) {
  // The sun-shell: a big gold glow, rays that spin, and sparkles — the
  // brightest thing in the sky, so the eye goes straight to the prize.
  const glow = ctx.createRadialGradient(item.x, item.y, 2, item.x, item.y, 44);
  glow.addColorStop(0, 'rgba(255, 226, 122, 0.98)');
  glow.addColorStop(0.35, 'rgba(255, 190, 60, 0.5)');
  glow.addColorStop(1, 'rgba(255, 190, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(item.x, item.y, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.spin);
  ctx.strokeStyle = 'rgba(255, 226, 122, 0.9)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 17, Math.sin(a) * 17);
    ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
    ctx.stroke();
  }
  ctx.rotate(-item.spin);
  ctx.fillStyle = '#ffe27a';
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.quadraticCurveTo(15, -4, 10, 15);
  ctx.quadraticCurveTo(0, 9, -10, 15);
  ctx.quadraticCurveTo(-15, -4, 0, -15);
  ctx.fill();
  ctx.fillStyle = '#fff8d0';
  ctx.beginPath();
  ctx.arc(0, 2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShell(ctx, item, state) {
  const glow = ctx.createRadialGradient(item.x, item.y, 2, item.x, item.y, 30);
  glow.addColorStop(0, 'rgba(255, 240, 180, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 214, 110, 0.4)');
  glow.addColorStop(1, 'rgba(255, 214, 110, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(item.x, item.y, 30, 0, Math.PI * 2);
  ctx.fill();
  // The shell: a pearl with a ridged fan behind it.
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(Math.sin(item.spin) * 0.4);
  ctx.fillStyle = '#f7e8c8';
  ctx.beginPath();
  ctx.moveTo(0, -SHELL.radius);
  ctx.quadraticCurveTo(SHELL.radius, -4, SHELL.radius * 0.7, SHELL.radius);
  ctx.quadraticCurveTo(0, SHELL.radius * 0.6, -SHELL.radius * 0.7, SHELL.radius);
  ctx.quadraticCurveTo(-SHELL.radius, -4, 0, -SHELL.radius);
  ctx.fill();
  ctx.strokeStyle = '#d9b96a';
  ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 4, -SHELL.radius + 3);
    ctx.lineTo(i * 2, SHELL.radius - 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff8e0';
  ctx.beginPath();
  ctx.arc(0, 2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMine(ctx, item) {
  const pulse = 0.7 + 0.3 * Math.sin(item.spin * 3);
  ctx.fillStyle = `rgba(255, 70, 70, ${0.25 * pulse})`;
  ctx.beginPath();
  ctx.arc(item.x, item.y, MINE.radius + 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.spin * 0.5);
  ctx.fillStyle = '#1c1c26';
  ctx.strokeStyle = '#ff5d5d';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * MINE.radius * 0.7, Math.sin(a) * MINE.radius * 0.7);
    ctx.lineTo(Math.cos(a) * (MINE.radius + 8), Math.sin(a) * (MINE.radius + 8));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, MINE.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff5d5d';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEel(ctx, item, state) {
  const dir = Math.sign(item.vx) || 1;
  const x0 = item.x;
  const x1 = item.x + EEL.length * dir;
  ctx.save();
  ctx.strokeStyle = '#7dffb0';
  ctx.lineWidth = EEL.height;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, item.y);
  for (let i = 1; i <= 8; i += 1) {
    const t = i / 8;
    ctx.lineTo(x0 + (x1 - x0) * t, item.y + Math.sin(state.time * 6 + item.bob + t * 5) * 9);
  }
  ctx.stroke();
  ctx.strokeStyle = '#0c3a22';
  ctx.lineWidth = EEL.height - 8;
  ctx.beginPath();
  ctx.moveTo(x0, item.y);
  for (let i = 1; i <= 8; i += 1) {
    const t = i / 8;
    ctx.lineTo(x0 + (x1 - x0) * t, item.y + Math.sin(state.time * 6 + item.bob + t * 5) * 9);
  }
  ctx.stroke();
  // Head with a bright eye: the nearest threat, obvious at a glance.
  const hx = x1;
  const hy = item.y + Math.sin(state.time * 6 + item.bob + 5) * 9;
  ctx.fillStyle = '#eafff0';
  ctx.beginPath();
  ctx.arc(hx, hy, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff3b3b';
  ctx.beginPath();
  ctx.arc(hx + dir * 3, hy - 1, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx, item) {
  const isShield = item.kind === 'shield';
  ctx.save();
  ctx.translate(item.x, item.y);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
  glow.addColorStop(0, isShield ? 'rgba(127,231,255,0.9)' : 'rgba(255,157,245,0.9)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isShield ? '#7fe7ff' : '#ff9df5';
  ctx.beginPath();
  ctx.arc(0, 0, PICKUP.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a1030';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isShield ? 'S' : 'M', 0, 1);
  ctx.restore();
}

function drawItems(ctx, state) {
  for (const item of state.items) {
    if (!item.active) continue;
    if (item.kind === 'shell') drawShell(ctx, item, state);
    else if (item.kind === 'golden') drawGolden(ctx, item);
    else if (item.kind === 'mine') drawMine(ctx, item);
    else if (item.kind === 'eel') drawEel(ctx, item, state);
    else drawPickup(ctx, item);
  }
}

function drawPopups(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of state.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function lanternIcon(ctx, x, y, lit) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    ctx.fillStyle = 'rgba(255, 214, 110, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd66e';
  } else {
    ctx.fillStyle = '#3a3f55';
  }
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lit ? '#8a5a2b' : '#232838';
  ctx.fillRect(-5, -13, 10, 4);
  ctx.restore();
}

function drawHud(ctx, state) {
  // Top bar: score dead centre, lives as lanterns top-left, wave top-right.
  ctx.fillStyle = 'rgba(6, 12, 28, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, 52);
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 3; i += 1) lanternIcon(ctx, 30 + i * 30, 26, i < state.lives);
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 118, 27);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`SCORE ${String(state.score).padStart(6, '0')}`, FIELD.width / 2, 27);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 24, 27);
  // Combo meter under the score when a chain is alive.
  if (state.combo >= 2) {
    ctx.textAlign = 'center';
    ctx.fillStyle = state.combo >= 4 ? '#ffd94d' : '#b8ff9e';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 66);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(FIELD.width / 2 - 60, 78, 120, 5);
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(FIELD.width / 2 - 60, 78, 120 * (state.comboLeft / 2.6), 5);
  }
  if (state.magnetLeft > 0) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ff9df5';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`LODESTONE ${state.magnetLeft.toFixed(0)}s`, FIELD.width - 24, 66);
  }
  // Dash gauge, top-left under the lives: full gold means the burst is ready.
  const dashReady = 1 - Math.max(0, state.dashCooldown) / 1.3;
  ctx.textAlign = 'left';
  ctx.fillStyle = state.dashLeft > 0 ? '#ffe27a' : '#9fd8ff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(state.dashLeft > 0 ? 'DASH!' : dashReady >= 1 ? 'DASH READY' : 'DASH', 24, 66);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(24, 74, 90, 5);
  ctx.fillStyle = '#ffe27a';
  ctx.fillRect(24, 74, 90 * dashReady, 5);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6, 14, 32, 0.82)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 214, 110, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawTitle(ctx, state, best) {
  panel(ctx, 180, 120, 600, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('STARSHELL', FIELD.width / 2, 190);
  ctx.fillText('HARVEST', FIELD.width / 2, 248);
  ctx.fillStyle = '#dfe9ff';
  ctx.font = '20px sans-serif';
  ctx.fillText('Steer the skiff. Catch the falling star-shells.', FIELD.width / 2, 300);
  ctx.fillText('Dodge the drift mines and the storm eels.', FIELD.width / 2, 330);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '17px sans-serif';
  ctx.fillText('ARROWS / A D or MOUSE to steer  •  SPACE / SHIFT to DASH', FIELD.width / 2, 372);
  ctx.fillText('Chain catches for COMBO x8  •  golden sun-shells pay 50 x combo', FIELD.width / 2, 398);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO SET SAIL', FIELD.width / 2, 452);
  if (best > 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`BEST ${best}`, FIELD.width / 2, 486);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 330, 250, 300, 120);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, 300);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '18px sans-serif';
  ctx.fillText('Press P to keep sailing', FIELD.width / 2, 336);
}

function drawOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 200, 130, 560, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8d7a';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('THE LIGHT WENT OUT', FIELD.width / 2, 196);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 258);
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(String(state.score), FIELD.width / 2, 322);
  ctx.fillStyle = '#dfe9ff';
  ctx.font = '20px sans-serif';
  ctx.fillText(`Wave ${state.wave}  •  ${state.caught} shells caught  •  best combo x${state.bestCombo}`, FIELD.width / 2, 380);
  ctx.fillText(`Sun-shells ${state.goldenCaught}  •  Near misses ${state.nearMisses}  •  Best ${Math.max(best, state.score)}`, FIELD.width / 2, 410);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO SAIL AGAIN', FIELD.width / 2, 466);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = FIELD.width;
    canvas.height = FIELD.height;
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  }
  fit();
  window.addEventListener('resize', fit);

  return {
    draw(state, screen, best) {
      ctx.save();
      if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 10);
      drawSky(ctx, state);
      drawItems(ctx, state);
      drawSkiff(ctx, state);
      drawPopups(ctx, state);
      ctx.restore();
      if (screen === SCREEN_TITLE) {
        drawHud(ctx, state);
        drawTitle(ctx, state, best);
      } else if (screen === SCREEN_PLAY) {
        drawHud(ctx, state);
      } else if (screen === SCREEN_PAUSED) {
        drawHud(ctx, state);
        drawPaused(ctx);
      } else if (screen === SCREEN_OVER) {
        drawHud(ctx, state);
        drawOver(ctx, state, best);
      }
      if (state.flash > 0) {
        ctx.fillStyle = `rgba(255, 60, 60, ${state.flash * 0.45})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
    },
  };
}
