// Painting the lake: sky by the clock, mountains, water, dock, angler, fish.
// Everything is drawn with canvas paths — no image files, works offline.
import { VIEW, HORIZON, ANGLER } from './config.js';
import { fightFishPos, spot } from './world.js';

const SKY_KEYS = [
  { minute: 16 * 60 + 30, top: '#3a7ca5', mid: '#f2b879', low: '#ffd9a0', sun: '#fff3c4', waterTop: '#2e7d8c', waterLow: '#17475e', hill: '#4a6b7a', hillFar: '#7d9db0' },
  { minute: 18 * 60 + 15, top: '#4a5a9e', mid: '#f28c5a', low: '#ffc46b', sun: '#ffe9a8', waterTop: '#2a6b84', waterLow: '#143a56', hill: '#3d4a6e', hillFar: '#6b6f9e' },
  { minute: 19 * 60 + 40, top: '#2c2a5e', mid: '#b5526e', low: '#ff9e5e', sun: '#ffb36b', waterTop: '#234e74', waterLow: '#10283f', hill: '#2a2c4e', hillFar: '#4c4470' },
  { minute: 21 * 60, top: '#0d1533', mid: '#27356b', low: '#4a4a7a', sun: '#f4f0ff', waterTop: '#16324f', waterLow: '#0a1c30', hill: '#141c36', hillFar: '#232c4e' },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a); const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',')})`;
}
export function skyAt(minute) {
  const keys = SKY_KEYS;
  if (minute <= keys[0].minute) return keys[0];
  for (let i = 1; i < keys.length; i += 1) {
    if (minute <= keys[i].minute) {
      const t = (minute - keys[i - 1].minute) / (keys[i].minute - keys[i - 1].minute);
      const out = { minute };
      for (const k of Object.keys(keys[i])) if (k !== 'minute') out[k] = mix(keys[i - 1][k], keys[i][k], t);
      return out;
    }
  }
  return keys[keys.length - 1];
}

export function drawScene(ctx, world) {
  const sky = skyAt(world.minute);
  drawSky(ctx, world, sky);
  drawWater(ctx, world, sky);
  drawSpotProps(ctx, world);
  drawShadows(ctx, world);
  drawDock(ctx, world);
  drawLineAndBobber(ctx, world);
  drawAngler(ctx, world);
  drawForeground(ctx, world);
}

function drawSky(ctx, world, sky) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  g.addColorStop(0, sky.top); g.addColorStop(0.55, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, HORIZON + 30);
  // Sun sinking toward the horizon as the clock runs; moon takes over late.
  const dayT = Math.min(1, Math.max(0, (world.minute - 16.5 * 60) / (4.5 * 60)));
  const sunX = 880 - dayT * 60;
  const sunY = 196 + dayT * 138;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  glow.addColorStop(0, 'rgba(255,220,150,0.85)'); glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, Math.PI * 2); ctx.fill();
  if (world.minute > 19.6 * 60) { // stars fade in
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i += 1) {
      const x = (i * 173) % VIEW.width; const y = (i * 97) % 300;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(world.t * 1.5 + i));
      ctx.globalAlpha = tw * Math.min(1, (world.minute - 19.6 * 60) / 50);
      ctx.fillRect(x, y, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
  }
  // Clouds: flat-bottomed ellipses drifting slowly.
  ctx.fillStyle = 'rgba(255,235,220,0.34)';
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 260 + world.t * 6) % 1500) - 120;
    const cy = 70 + (i % 3) * 62;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 110, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 60, cy - 14, 70, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Birds heading home.
  ctx.strokeStyle = 'rgba(30,30,50,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i += 1) {
    const bx = 240 + i * 130 + Math.sin(world.t * 0.4 + i) * 14;
    const by = 120 + (i % 3) * 34 + Math.sin(world.t * 2 + i * 2) * 4;
    const flap = Math.sin(world.t * 7 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
  // Mountain layers and the far treeline.
  ridge(ctx, sky.hillFar, HORIZON - 128, [0, 150, 330, 520, 700, 900, 1080, 1280], [70, 150, 90, 170, 100, 160, 95, 130]);
  ridge(ctx, sky.hill, HORIZON - 62, [0, 190, 380, 560, 760, 950, 1130, 1280], [40, 95, 55, 110, 60, 100, 50, 80]);
  ctx.fillStyle = sky.hill;
  ctx.fillRect(0, HORIZON - 16, VIEW.width, 18);
  for (let x = 8; x < VIEW.width; x += 26) { // pine silhouettes on the far shore
    const h = 26 + ((x * 37) % 30);
    pine(ctx, x, HORIZON - 8, h, sky.hill);
  }
}

function ridge(ctx, color, baseY, xs, hs) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, HORIZON);
  xs.forEach((x, i) => ctx.lineTo(x, baseY - hs[i] + 60));
  ctx.lineTo(VIEW.width, HORIZON); ctx.closePath(); ctx.fill();
}

function pine(ctx, x, baseY, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, baseY - h); ctx.lineTo(x - h * 0.34, baseY); ctx.lineTo(x + h * 0.34, baseY);
  ctx.closePath(); ctx.fill();
}

function drawWater(ctx, world, sky) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, VIEW.height);
  g.addColorStop(0, sky.waterTop); g.addColorStop(1, sky.waterLow);
  ctx.fillStyle = g; ctx.fillRect(0, HORIZON, VIEW.width, VIEW.height - HORIZON);
  // Sun glitter path.
  const dayT = Math.min(1, Math.max(0, (world.minute - 16.5 * 60) / (4.5 * 60)));
  const sunX = 880 - dayT * 60;
  for (let i = 0; i < 46; i += 1) {
    const y = HORIZON + 14 + i * 6.4;
    const spread = 26 + i * 4.6;
    const wob = Math.sin(world.t * 2.2 + i * 1.9) * 16;
    const w = spread * (0.35 + 0.4 * Math.abs(Math.sin(i * 3.7 + world.t)));
    ctx.fillStyle = `rgba(255,205,130,${0.22 - i * 0.0035})`;
    ctx.fillRect(sunX - w / 2 + wob, y, w, 3);
  }
  // General shimmer strokes.
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 2;
  for (let i = 0; i < 60; i += 1) {
    const x = (i * 211 + Math.sin(world.t + i) * 22) % VIEW.width;
    const y = HORIZON + 22 + ((i * 53) % 270);
    const len = 22 + (i % 5) * 12;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * r.life})`; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawSpotProps(ctx, world) {
  const id = spot(world).id;
  if (id === 'reeds') {
    for (let i = 0; i < 16; i += 1) reedCluster(ctx, 560 + i * 46 + (i % 3) * 9, 640 - (i % 4) * 26, 60 + (i % 5) * 14, world.t + i);
    lilyPad(ctx, 700, 600, 34); lilyPad(ctx, 1020, 648, 42); lilyPad(ctx, 880, 540, 26);
  } else if (id === 'pines') {
    stump(ctx, 680, 560, 54); stump(ctx, 960, 610, 72); stump(ctx, 1140, 530, 44);
    for (let i = 0; i < 7; i += 1) reedCluster(ctx, 540 + i * 110, 668, 46, world.t + i * 2);
  } else {
    rock(ctx, 660, 600, 70); rock(ctx, 1080, 640, 96); rock(ctx, 900, 520, 48);
    ctx.fillStyle = 'rgba(183,166,255,0.16)';
    ctx.beginPath(); ctx.ellipse(960, 580, 300, 90, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function reedCluster(ctx, x, baseY, h, t) {
  ctx.strokeStyle = '#2f6b4f'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i += 1) {
    const sway = Math.sin(t * 1.6 + i) * 5;
    ctx.beginPath(); ctx.moveTo(x + i * 7, baseY);
    ctx.quadraticCurveTo(x + i * 9, baseY - h * 0.6, x + i * 11 + sway, baseY - h);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath(); ctx.ellipse(x, baseY - h - 6, 4.5, 13, 0, 0, Math.PI * 2); ctx.fill();
}

function lilyPad(ctx, x, y, r) {
  ctx.fillStyle = '#2e7d5b';
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.34, 0, 0.35, Math.PI * 2 - 0.35); ctx.lineTo(x, y); ctx.fill();
  ctx.fillStyle = '#ffb7c9';
  ctx.beginPath(); ctx.arc(x + r * 0.4, y - 6, 6, 0, Math.PI * 2); ctx.fill();
}

function stump(ctx, x, y, h) {
  ctx.fillStyle = '#4a3826';
  ctx.beginPath();
  ctx.moveTo(x - 13, y); ctx.lineTo(x - 9, y - h); ctx.lineTo(x + 10, y - h - 8); ctx.lineTo(x + 14, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y + 3, 30, 8, 0, 0, Math.PI * 2); ctx.stroke();
}

function rock(ctx, x, y, w) {
  ctx.fillStyle = '#3c4a63';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w * 0.28, y - w * 0.42); ctx.lineTo(x + w * 0.16, y - w * 0.55);
  ctx.lineTo(x + w / 2, y - w * 0.18); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.28, y - w * 0.42); ctx.lineTo(x + w * 0.16, y - w * 0.55); ctx.lineTo(x + w * 0.2, y - w * 0.2);
  ctx.lineTo(x - w * 0.1, y - w * 0.16); ctx.closePath(); ctx.fill();
}

function drawShadows(ctx, world) {
  for (const s of world.shadows) {
    const y = s.y + Math.sin(world.t * 1.3 + s.wobble) * 5;
    ctx.save();
    ctx.globalAlpha = 0.34;
    drawFishShape(ctx, s.x, y, s.len, s.speed > 0 ? 0 : Math.PI, { body: '#0c2c3e', belly: '#0c2c3e', fin: '#0c2c3e', pattern: 'none' });
    ctx.restore();
  }
}

function drawDock(ctx, world) {
  // Planks running from the left edge to the angler's platform.
  ctx.fillStyle = '#5d4128';
  ctx.beginPath();
  ctx.moveTo(0, 636); ctx.lineTo(470, 566); ctx.lineTo(500, 600); ctx.lineTo(60, 720); ctx.lineTo(0, 720);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,18,8,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i += 1) {
    const t = i / 8;
    ctx.beginPath();
    ctx.moveTo(10 + t * 440, 640 - t * 68);
    ctx.lineTo(70 + t * 420, 716 - t * 110);
    ctx.stroke();
  }
  ctx.fillStyle = '#4a331e';
  for (const px of [70, 240, 430]) ctx.fillRect(px, 600 + (px === 430 ? -18 : 14), 18, 120);
  // Creel basket beside the angler, fuller as the catch count grows.
  const bx = 168; const by = 596;
  ctx.fillStyle = '#a9743f';
  ctx.beginPath();
  ctx.moveTo(bx - 42, by); ctx.lineTo(bx + 42, by); ctx.lineTo(bx + 32, by + 52); ctx.lineTo(bx - 32, by + 52);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7c5227'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.moveTo(bx - 40 + i * 3, by + 12 + i * 12); ctx.lineTo(bx + 40 - i * 3, by + 12 + i * 12); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(bx, by, 40, Math.PI, 0); ctx.stroke();
  const shown = Math.min(4, world.creel.length);
  for (let i = 0; i < shown; i += 1) {
    drawFishShape(ctx, bx - 24 + i * 16, by - 4 - (i % 2) * 7, 40, -0.5 + i * 0.22,
      { body: '#c9d6e8', belly: '#fff', fin: '#8fa8c8', pattern: 'stripe' });
  }
  // Lantern post when bought (and a faint one on the title for mood).
  if (world.gear.lantern > 0 || world.mode === 'title') {
    ctx.fillStyle = '#3a2a18'; ctx.fillRect(452, 452, 9, 118);
    const flicker = 0.85 + Math.sin(world.t * 9) * 0.08 + Math.sin(world.t * 23) * 0.05;
    const glow = ctx.createRadialGradient(456, 438, 6, 456, 438, 130 * flicker);
    glow.addColorStop(0, 'rgba(255,196,92,0.75)'); glow.addColorStop(1, 'rgba(255,196,92,0)');
    ctx.fillStyle = glow; ctx.fillRect(320, 300, 280, 280);
    ctx.fillStyle = '#2c2114';
    ctx.beginPath(); ctx.moveTo(436, 420); ctx.lineTo(456, 402); ctx.lineTo(476, 420); ctx.closePath(); ctx.fill();
    ctx.fillRect(440, 420, 32, 40);
    ctx.fillStyle = '#ffcf7a'; ctx.fillRect(446, 428, 20, 24);
    ctx.strokeStyle = '#2c2114'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(456, 428); ctx.lineTo(456, 452); ctx.stroke();
  }
}

// Rod tip position by phase — the line and the angler's arms both follow it.
export function rodTip(world) {
  const base = { x: ANGLER.rodBaseX, y: ANGLER.rodBaseY };
  switch (world.phase) {
    case 'charging': {
      const pull = world.charge;
      return { x: base.x + 120 - pull * 95, y: base.y - 168 + pull * 46, bend: pull * 0.5 };
    }
    case 'casting': return { x: base.x + 205, y: base.y - 158, bend: 0.25 };
    case 'reeling': {
      const f = world.fight;
      return { x: base.x + 196, y: base.y - 150 + f.tension * 44, bend: 0.35 + f.tension * 0.75 };
    }
    case 'waiting': case 'bite': return { x: base.x + 188, y: base.y - 162, bend: world.phase === 'bite' ? 0.55 : 0.16 };
    default: return { x: base.x + 176, y: base.y - 172 + Math.sin(world.t * 1.4) * 4, bend: 0.12 };
  }
}

function drawLineAndBobber(ctx, world) {
  const tip = rodTip(world);
  const phase = world.phase;
  if (phase === 'idle' || phase === 'charging') {
    // A resting line: hook dangling with a worm, ready to cast.
    const hx = tip.x + 6; const hy = tip.y + 92 + Math.sin(world.t * 1.8) * 5;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo(tip.x + 14, (tip.y + hy) / 2, hx, hy); ctx.stroke();
    ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(hx, hy + 7, 7, Math.PI * 0.9, Math.PI * 2.15); ctx.stroke();
    ctx.fillStyle = '#ff8fa3';
    ctx.beginPath(); ctx.ellipse(hx + 2, hy + 3, 4, 8, 0.4, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (phase === 'caught') return;
  let endX; let endY;
  if (phase === 'reeling') {
    const pos = fightFishPos(world);
    endX = pos.x; endY = pos.y;
  } else {
    endX = world.bobber.x;
    endY = world.bobber.y + bobberDip(world);
  }
  const taut = phase === 'reeling' || phase === 'bite';
  ctx.strokeStyle = 'rgba(20,30,50,0.45)'; ctx.lineWidth = 3.4;
  linePath(ctx, tip, endX + 2, endY + 2, taut);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2.2;
  linePath(ctx, tip, endX, endY, taut);
  if (phase === 'reeling') {
    const f = world.fight;
    const pos = fightFishPos(world);
    const angle = pos.leap > 0 ? -0.7 : Math.sin(world.t * 6) * 0.25;
    drawFishShape(ctx, pos.x, pos.y, 74 + f.species.rarity * 13, angle, f.species, true);
    if (pos.leap <= 0 && Math.sin(world.t * 9) > 0.55) splashDots(ctx, pos.x, pos.y + 8, world);
  } else if (phase !== 'casting') {
    drawBobber(ctx, endX, endY, world);
    if (phase === 'bite') {
      ctx.fillStyle = '#ff5252';
      ctx.beginPath(); ctx.arc(endX + 26, endY - 52, 19, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '900 30px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', endX + 26, endY - 50);
    }
  } else {
    drawBobber(ctx, endX, endY, world);
  }
}

function linePath(ctx, tip, endX, endY, taut) {
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  if (taut) ctx.lineTo(endX, endY);
  else ctx.quadraticCurveTo((tip.x + endX) / 2, Math.max(tip.y, endY) + 56, endX, endY);
  ctx.stroke();
}

export function bobberDip(world) {
  if (world.phase === 'bite') return 15 + Math.sin(world.t * 22) * 3;
  if (world.phase === 'waiting' && world.wait && world.wait.dipT > 0) return 6;
  return Math.sin(world.t * 2.4) * 2.6;
}

function drawBobber(ctx, x, y, world) {
  ctx.fillStyle = '#f4f4f4';
  ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(x, y, 11, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 2, y - 24, 4, 14);
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x, y - 26, 4.5, 0, Math.PI * 2); ctx.fill();
  if (world.phase === 'waiting' || world.phase === 'bite') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + 10, 26 + Math.sin(world.t * 3) * 5, 8, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function splashDots(ctx, x, y, world) {
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 26, y - Math.sin(a) * 20 - ((world.t * 60 + i * 7) % 12), 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAngler(ctx, world) {
  const { x, feetY } = ANGLER;
  const tip = rodTip(world);
  const lean = world.phase === 'reeling' ? -8 - world.fight.tension * 10 : world.phase === 'charging' ? -world.charge * 9 : 0;
  const bob = Math.sin(world.t * 1.6) * 2;
  const hipY = feetY - 96 + bob;
  const shoulderX = x + 14 + lean; const shoulderY = hipY - 78;
  // Legs and boots.
  ctx.strokeStyle = '#33415c'; ctx.lineWidth = 21; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 4, hipY); ctx.lineTo(x - 16, feetY - 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 10, hipY); ctx.lineTo(x + 34, feetY - 26); ctx.stroke();
  ctx.fillStyle = '#22304a';
  ctx.fillRect(x - 34, feetY - 30, 34, 30); ctx.fillRect(x + 18, feetY - 30, 36, 30);
  // Jacket torso.
  ctx.fillStyle = '#c75146';
  ctx.beginPath();
  ctx.moveTo(x - 24, hipY + 12); ctx.quadraticCurveTo(x - 30, shoulderY + 16, shoulderX - 16, shoulderY - 8);
  ctx.lineTo(shoulderX + 30, shoulderY - 4); ctx.quadraticCurveTo(x + 38, hipY - 8, x + 30, hipY + 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a83e35'; ctx.fillRect(x - 24, hipY + 2, 56, 12); // belt
  ctx.fillStyle = '#ffd166'; ctx.fillRect(x + 2, hipY + 4, 12, 9);
  // Head, hat, scarf.
  const headX = shoulderX + 10; const headY = shoulderY - 34;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(headX, headY, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c4a3e';
  ctx.beginPath(); ctx.ellipse(headX, headY - 13, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(headX, headY - 14, 20, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(headX - 20, headY - 18, 40, 6);
  ctx.fillStyle = '#2ec4b6';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 8, shoulderY - 12); ctx.lineTo(shoulderX + 30, shoulderY - 10);
  ctx.lineTo(shoulderX + 22, shoulderY + 14); ctx.lineTo(shoulderX - 2, shoulderY + 12);
  ctx.closePath(); ctx.fill();
  // Arms reaching to the rod handle.
  const handX = ANGLER.rodBaseX; const handY = ANGLER.rodBaseY + bob;
  ctx.strokeStyle = '#c75146'; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(shoulderX + 16, shoulderY + 10);
  ctx.quadraticCurveTo(shoulderX + 52, shoulderY + 44, handX + 6, handY - 4); ctx.stroke();
  ctx.strokeStyle = '#a83e35'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(shoulderX + 4, shoulderY + 18);
  ctx.quadraticCurveTo(shoulderX + 34, shoulderY + 66, handX - 22, handY + 22); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(handX + 6, handY - 4, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(handX - 22, handY + 22, 8.5, 0, Math.PI * 2); ctx.fill();
  // The rod itself, bending with the fight.
  const bend = tip.bend;
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(handX - 34, handY + 34);
  ctx.quadraticCurveTo(handX + 40, handY - 40, tip.x - bend * 26, tip.y + bend * 30);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(handX + 40, handY - 40);
  ctx.quadraticCurveTo((handX + tip.x) / 2 + 30, (handY + tip.y) / 2 - 26 + bend * 34, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#2b2d42';
  ctx.beginPath(); ctx.arc(handX - 4, handY + 16, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c0c8d8';
  ctx.beginPath(); ctx.arc(handX - 4, handY + 16, 6.5, 0, Math.PI * 2); ctx.fill();
}

function drawForeground(ctx, world) {
  for (let i = 0; i < 10; i += 1) reedCluster(ctx, 30 + i * 26, 724, 92 + (i % 4) * 22, world.t + i * 1.3);
  for (let i = 0; i < 6; i += 1) reedCluster(ctx, 1160 + i * 24, 724, 76 + (i % 3) * 20, world.t + i);
  // Fireflies as light fails.
  if (world.minute > 18.8 * 60) {
    for (let i = 0; i < 26; i += 1) {
      const x = 120 + ((i * 149 + Math.sin(world.t * 0.7 + i * 2.4) * 46) % 1060);
      const y = 470 + ((i * 67) % 210) + Math.cos(world.t * 1.1 + i) * 16;
      const a = 0.35 + 0.65 * Math.abs(Math.sin(world.t * 2 + i * 1.9));
      ctx.fillStyle = `rgba(255,240,160,${a})`;
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Splash particles.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const p of world.particles) {
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  // Gentle vignette to seat the scene.
  const v = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,10,24,0.34)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

// A fish that looks like its species: body, tail, fins, eye and markings.
// angle 0 faces right; pass Math.PI to face left.
export function drawFishShape(ctx, x, y, len, angle, species, outline = false) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  const h = len * 0.42;
  if (species.pattern === 'glow') {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.85);
    glow.addColorStop(0, 'rgba(80,255,200,0.55)'); glow.addColorStop(1, 'rgba(80,255,200,0)');
    ctx.fillStyle = glow; ctx.fillRect(-len, -len, len * 2, len * 2);
  }
  // Tail.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0); ctx.lineTo(-len * 0.72, -h * 0.62);
  ctx.quadraticCurveTo(-len * 0.58, 0, -len * 0.72, h * 0.62);
  ctx.closePath(); ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.42); ctx.quadraticCurveTo(len * 0.05, -h * 0.95, len * 0.24, -h * 0.4);
  ctx.closePath(); ctx.fill();
  // Body.
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, species.body); g.addColorStop(1, species.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-len * 0.5, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.34, -h * 0.3);
  ctx.quadraticCurveTo(len * 0.56, 0, len * 0.34, h * 0.3);
  ctx.quadraticCurveTo(-len * 0.1, h * 0.62, -len * 0.5, 0);
  ctx.fill();
  if (outline) { ctx.strokeStyle = 'rgba(16,24,40,0.55)'; ctx.lineWidth = 2.4; ctx.stroke(); }
  // Markings, clipped to the body.
  ctx.save(); ctx.clip();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(90,40,10,0.4)';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(-len * 0.3 + i * len * 0.17, -h / 2, len * 0.07, h);
  } else if (species.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(70,110,160,0.55)';
    ctx.fillRect(-len * 0.5, -h * 0.09, len, h * 0.18);
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(40,30,20,0.45)';
    for (let i = 0; i < 9; i += 1) {
      ctx.beginPath();
      ctx.arc(-len * 0.36 + (i % 5) * len * 0.17, -h * 0.22 + Math.floor(i / 5) * h * 0.4, len * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales' || species.pattern === 'plates') {
    ctx.strokeStyle = 'rgba(30,40,30,0.35)'; ctx.lineWidth = 2;
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        ctx.beginPath();
        ctx.arc(-len * 0.36 + col * len * 0.14, -h * 0.26 + row * h * 0.26, len * 0.075, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'patches') {
    ctx.fillStyle = '#e2603f';
    ctx.beginPath(); ctx.ellipse(-len * 0.08, -h * 0.16, len * 0.17, h * 0.26, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(len * 0.24, h * 0.14, len * 0.12, h * 0.2, -0.3, 0, Math.PI * 2); ctx.fill();
  } else if (species.pattern === 'glow') {
    ctx.strokeStyle = 'rgba(160,120,255,0.9)'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-len * 0.48, 0);
    ctx.quadraticCurveTo(0, -h * 0.3, len * 0.44, 0); ctx.stroke();
  }
  ctx.restore();
  // Gill, pectoral fin, eye, mouth.
  ctx.strokeStyle = 'rgba(20,30,45,0.4)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(len * 0.22, 0, h * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.02, h * 0.16); ctx.quadraticCurveTo(-len * 0.14, h * 0.62, len * 0.14, h * 0.5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.13, len * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14202e';
  ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.13, len * 0.03, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,45,0.65)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(len * 0.47, h * 0.08, len * 0.05, 0.4, 2.4); ctx.stroke();
  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = species.fin; ctx.lineWidth = 2.6;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.48, h * 0.06);
      ctx.quadraticCurveTo(len * 0.72, h * 0.06 + s * h * 0.3, len * 0.86, s * h * 0.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}
