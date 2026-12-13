// HUD and panels: catch counter, tension bar, catch card, journal + shop,
// fish guide, title and day summary. Buttons are declared here so input.js
// hit-tests exactly what is drawn.
import { VIEW, SPOTS, PALETTE, DAY, clockLabel } from './config.js';
import { SPECIES, speciesById, RARITY_NAMES, rarityStars } from './species.js';
import { GEAR, gearTier, nextTier, creelValue, creelWeight, safeTensionMax } from './shop.js';
import { spot, phase, goalMet } from './world.js';
import { drawFishShape } from './scene.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';
export const font = (size, weight = 700) => `${weight} ${size}px ${FONT}`;

export function panel(ctx, x, y, w, h, r = 18) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}

export function chip(ctx, x, y, text, accent = PALETTE.cream) {
  ctx.font = font(19, 800);
  const w = ctx.measureText(text).width + 30;
  ctx.fillStyle = 'rgba(14,20,34,0.82)';
  ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, 38, 19); ctx.fill(); ctx.stroke();
  ctx.fillStyle = accent; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 15, y + 20);
  return w;
}

export function drawHud(ctx, world) {
  let x = 18;
  x += chip(ctx, x, 16, `☀ Day ${world.day} · ${clockLabel(world.minute)} ${phase(world).name}`) + 10;
  x += chip(ctx, x, 16, `🪙 ${world.coins} coins`, PALETTE.gold) + 10;
  x += chip(ctx, x, 16, `🐟 Creel ${world.creel.length} · ${creelValue(world)}c`, '#a8ecff') + 10;
  chip(ctx, x, 16, goalMet(world) ? '🏆 Goal met!' : `🎯 ${world.earnedTotal}/${DAY.goalCoins}c by day ${DAY.goalDays}`, '#c3f7c0');
  // Spot tabs, bottom right (play only; panels and title stay clean).
  if (world.mode === 'play') SPOTS.forEach((s, i) => {
    const bx = VIEW.width - 18 - (SPOTS.length - i) * 196;
    const by = VIEW.height - 58;
    const active = i === world.spotIndex;
    ctx.fillStyle = active ? 'rgba(255,200,87,0.95)' : 'rgba(14,20,34,0.82)';
    ctx.strokeStyle = 'rgba(255,214,150,0.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(bx, by, 186, 42, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = active ? '#2a1c08' : PALETTE.cream;
    ctx.font = font(16.5, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${s.key} · ${s.name}`, bx + 93, by + 22);
  });
  // Message line.
  if (world.mode === 'play') {
    ctx.font = font(20, 800);
    const w = Math.min(860, ctx.measureText(world.message).width + 44);
    ctx.fillStyle = 'rgba(14,20,34,0.78)';
    ctx.beginPath(); ctx.roundRect(18, VIEW.height - 58, w, 42, 12); ctx.fill();
    ctx.fillStyle = PALETTE.paper; ctx.textAlign = 'left';
    ctx.fillText(world.message, 40, VIEW.height - 36);
  }
  if (world.toastT > 0) {
    ctx.font = font(21, 900);
    const w = ctx.measureText(world.toast).width + 52;
    ctx.fillStyle = 'rgba(120,32,32,0.92)';
    ctx.beginPath(); ctx.roundRect((VIEW.width - w) / 2, 70, w, 46, 14); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(world.toast, VIEW.width / 2, 94);
  }
  // Keys hint, top right.
  if (world.mode !== 'play') return;
  ctx.font = font(15, 700); ctx.fillStyle = 'rgba(255,246,227,0.85)'; ctx.textAlign = 'right';
  ctx.fillText('L journal+shop · G fish guide · H help · M mute', VIEW.width - 18, 78);
}

export function drawChargeBar(ctx, world) {
  if (world.phase !== 'charging' || world.mode !== 'play') return;
  const x = 390; const y = 596; const w = 560; const h = 30;
  panel(ctx, x - 18, y - 44, w + 36, 96, 16);
  ctx.fillStyle = PALETTE.paper; ctx.font = font(18, 900); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('CAST POWER — release to throw', x, y - 22);
  const zones = [[0, 0.38, '#57d977', 'NEAR'], [0.38, 0.75, '#ffc857', 'OPEN'], [0.75, 1, '#b7a6ff', 'DEEP ★']];
  for (const [a, b, color, label] of zones) {
    ctx.fillStyle = color; ctx.globalAlpha = 0.4;
    ctx.fillRect(x + a * w, y, (b - a) * w, h);
    ctx.globalAlpha = 1; ctx.fillStyle = '#17202e'; ctx.font = font(14, 900); ctx.textAlign = 'center';
    ctx.fillText(label, x + (a + b) / 2 * w, y + h / 2 + 1);
  }
  ctx.fillStyle = '#fff';
  const px = x + world.charge * w;
  ctx.beginPath(); ctx.moveTo(px, y - 8); ctx.lineTo(px - 9, y - 22); ctx.lineTo(px + 9, y - 22); ctx.closePath(); ctx.fill();
  ctx.fillRect(px - 2.5, y - 6, 5, h + 12);
}

export function drawTensionBar(ctx, world) {
  if (world.phase !== 'reeling' || world.mode !== 'play') return;
  const f = world.fight;
  const x = 340; const y = 560; const w = 640; const h = 34;
  panel(ctx, x - 20, y - 58, w + 40, 138, 16);
  const safe = safeTensionMax(world);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = f.surging ? PALETTE.bad : f.telegraph ? PALETTE.warn : PALETTE.paper;
  ctx.font = font(23, 900);
  const label = f.surging ? '⚠ IT’S RUNNING — RELEASE!' : f.telegraph ? 'It turns sideways… get ready…' : 'HOLD to reel — keep tension in the green';
  ctx.fillText(label, x, y - 34);
  // Tension track: green safe, amber strain, red snap.
  const bands = [[0, safe, '#57d977'], [safe, 0.93, '#ffb340'], [0.93, 1, '#ff5252']];
  for (const [a, b, color] of bands) { ctx.fillStyle = color; ctx.fillRect(x + a * w, y, (b - a) * w, h); }
  ctx.strokeStyle = 'rgba(10,14,24,0.7)'; ctx.lineWidth = 2.4; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#17202e'; ctx.font = font(14, 900); ctx.textAlign = 'center';
  ctx.fillText('SAFE — REEL HERE', x + safe * w / 2 - 76, y + h / 2 + 1);
  ctx.fillText('SNAP!', x + 0.965 * w, y + h / 2 + 1);
  const nx = x + Math.min(1, f.tension) * w;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#17202e'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(nx, y - 4); ctx.lineTo(nx - 11, y - 20); ctx.lineTo(nx + 11, y - 20); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillRect(nx - 3, y - 2, 6, h + 6);
  // Distance progress: fish icon swimming toward the dock flag.
  const py = y + 58;
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x, py, w, 12);
  ctx.fillStyle = PALETTE.teal; ctx.fillRect(x, py, w * (1 - Math.max(0, f.distance)), 12);
  drawFishShape(ctx, x + w * (1 - Math.max(0, f.distance)), py + 6, 44, Math.PI, f.species, true);
  ctx.fillStyle = PALETTE.paper; ctx.font = font(15, 800); ctx.textAlign = 'left';
  ctx.fillText('🎣 dock', x - 4, py + 34);
  ctx.textAlign = 'right';
  ctx.fillText(`${f.species.name} · stamina ${Math.round(f.stamina * 100)}%`, x + w + 4, py + 34);
}

export function drawCatchCard(ctx, world) {
  if (world.phase !== 'caught' || !world.lastCatch) return;
  const c = world.lastCatch;
  const s = speciesById(c.speciesId);
  const x = 660; const y = 120; const w = 520; const h = 400;
  panel(ctx, x, y, w, h, 22);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = c.trophy ? PALETTE.gold : PALETTE.teal;
  ctx.font = font(24, 900);
  ctx.fillText(c.trophy ? '🏆 TROPHY CATCH!' : c.isNew ? '✨ NEW SPECIES!' : '🎣 LANDED!', x + w / 2, y + 42);
  // Water disc behind the fish.
  const g = ctx.createRadialGradient(x + w / 2, y + 168, 20, x + w / 2, y + 168, 190);
  g.addColorStop(0, '#2a7d96'); g.addColorStop(1, '#143a56');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + 168, 218, 104, 0, 0, Math.PI * 2); ctx.fill();
  drawFishShape(ctx, x + w / 2, y + 168, 330, -0.06, s, true);
  ctx.fillStyle = PALETTE.paper; ctx.font = font(40, 900);
  ctx.fillText(s.name, x + w / 2, y + 306);
  ctx.fillStyle = PALETTE.gold; ctx.font = font(24, 900);
  ctx.fillText(`${rarityStars(s.rarity)} ${RARITY_NAMES[s.rarity]}`, x + w / 2, y + 342);
  ctx.fillStyle = PALETTE.cream; ctx.font = font(23, 800);
  ctx.fillText(`${c.kg.toFixed(2)} kg · ${c.lengthCm} cm · worth ${c.value} coins`, x + w / 2, y + 376);
  if (c.isRecord && !c.isNew) {
    ctx.fillStyle = PALETTE.gold; ctx.font = font(18, 900);
    ctx.fillText('★ personal best for this species', x + w / 2, y + 402 - 28);
  }
  // Creel strip under the card: the counted catch so far today.
  const sy = y + h + 14;
  panel(ctx, x, sy, w, 74, 16);
  ctx.fillStyle = PALETTE.paper; ctx.font = font(19, 900); ctx.textAlign = 'left';
  ctx.fillText(`Creel: ${world.creel.length} fish · ${creelValue(world)} coins`, x + 22, sy + 26);
  world.creel.slice(-8).forEach((f, i) => {
    drawFishShape(ctx, x + 52 + i * 58, sy + 54, 48, 0, speciesById(f.speciesId), true);
  });
}

export function drawTitle(ctx, world) {
  if (world.mode !== 'title') return;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(10,10,30,0.65)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#fff6e3'; ctx.font = font(118, 900);
  ctx.fillText('DUSKLINE', 56, 168);
  ctx.shadowBlur = 10;
  ctx.fillStyle = PALETTE.gold; ctx.font = font(31, 900);
  ctx.fillText('One lake. Three evenings. 1,800 coins.', 62, 238);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  // Instructions as a bottom strip so the angler and the leaping fish stay visible.
  panel(ctx, 210, 606, 860, 92, 18);
  ctx.fillStyle = PALETTE.paper; ctx.font = font(19, 800); ctx.textAlign = 'left';
  const lines = [
    'Hold SPACE · release to cast far',
    'Nibbles dip small — strike on the plunge!',
    'Hold to reel · RELEASE when the fish surges',
    'Sell the creel · upgrade · chase rare fish',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, 242 + (i % 2) * 432, 634 + Math.floor(i / 2) * 38);
  });
  const pulse = 0.75 + Math.sin(world.t * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold; ctx.font = font(30, 900); ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(10,10,30,0.8)'; ctx.shadowBlur = 12;
  ctx.fillText('Press SPACE or click to fish', 640, 572);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}

// Journal (today's log) + tackle shop side by side — the day's worth, in coin.
export function drawLedger(ctx, world) {
  if (world.mode !== 'journal') return;
  const x = 90; const y = 74; const w = 1100; const h = 572;
  panel(ctx, x, y, w, h, 22);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.paper; ctx.font = font(34, 900); ctx.textAlign = 'left';
  ctx.fillText(`📒 Day ${world.day} journal — what the day was worth`, x + 36, y + 46);
  ctx.fillStyle = PALETTE.gold; ctx.font = font(26, 900); ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${world.coins}`, x + w - 36, y + 46);
  // Left: the log.
  const lx = x + 36; const lw = 500;
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.beginPath(); ctx.roundRect(lx, y + 82, lw, 330, 14); ctx.fill();
  const rows = world.log.slice(-8);
  if (rows.length === 0) {
    ctx.fillStyle = PALETTE.cream; ctx.font = font(20, 700); ctx.textAlign = 'center';
    ctx.fillText('Nothing caught yet today — the lake is waiting.', lx + lw / 2, y + 260);
  }
  rows.forEach((entry, i) => {
    const ry = y + 108 + i * 38;
    const s = speciesById(entry.speciesId);
    drawFishShape(ctx, lx + 48, ry, 62, 0, s, true);
    ctx.fillStyle = PALETTE.paper; ctx.font = font(20, 800); ctx.textAlign = 'left';
    ctx.fillText(`${clockLabel(entry.minute)}  ${s.name}`, lx + 96, ry);
    ctx.fillStyle = PALETTE.cream; ctx.font = font(19, 700); ctx.textAlign = 'right';
    ctx.fillText(`${entry.kg.toFixed(2)} kg`, lx + lw - 104, ry);
    ctx.fillStyle = entry.sold ? '#9fb4c8' : PALETTE.gold; ctx.font = font(20, 900);
    ctx.fillText(entry.sold ? `${entry.value}c ✓` : `${entry.value}c`, lx + lw - 24, ry);
  });
  const totalWorth = world.log.reduce((s, e) => s + e.value, 0);
  ctx.fillStyle = PALETTE.gold; ctx.font = font(27, 900); ctx.textAlign = 'left';
  ctx.fillText(`Today's catch: ${world.log.length} fish · ${totalWorth} coins`, lx, y + 442);
  ctx.fillStyle = PALETTE.cream; ctx.font = font(19, 700);
  ctx.fillText(`In creel now: ${world.creel.length} fish · ${creelWeight(world)} kg · ${creelValue(world)} coins`, lx, y + 474);
  // Right: the shop.
  const sx = x + 580; const sw = 484;
  ctx.fillStyle = PALETTE.paper; ctx.font = font(25, 900); ctx.textAlign = 'left';
  ctx.fillText('🛒 Tackle shop', sx, y + 104);
  GEAR.forEach((gear, i) => {
    const gy = y + 132 + i * 92;
    const current = gearTier(world, gear.id);
    const next = nextTier(world, gear.id);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.roundRect(sx, gy, sw, 82, 14); ctx.fill();
    ctx.fillStyle = PALETTE.paper; ctx.font = font(21, 900);
    ctx.fillText(`${gear.icon} ${current.name}`, sx + 18, gy + 26);
    ctx.fillStyle = PALETTE.cream; ctx.font = font(17, 700);
    ctx.fillText(next ? `Next: ${next.name} — ${next.note}` : current.note, sx + 18, gy + 56);
    if (next) {
      const afford = world.coins >= next.price;
      ctx.fillStyle = afford ? PALETTE.gold : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.roundRect(sx + sw - 128, gy + 16, 110, 50, 12); ctx.fill();
      ctx.fillStyle = afford ? '#2a1c08' : '#c8d2e0'; ctx.font = font(20, 900); ctx.textAlign = 'center';
      ctx.fillText(`Buy ${next.price}c`, sx + sw - 73, gy + 42);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = PALETTE.teal; ctx.font = font(19, 900); ctx.textAlign = 'right';
      ctx.fillText('MAX ★', sx + sw - 18, gy + 42); ctx.textAlign = 'left';
    }
  });
  ctx.fillStyle = 'rgba(255,246,227,0.75)'; ctx.font = font(17, 700);
  ctx.fillText('L / B / Esc to close · S sells the creel', x + 36, y + h - 24);
}

export function drawDex(ctx, world) {
  if (world.mode !== 'dex') return;
  const x = 110; const y = 64; const w = 1060; const h = 592;
  panel(ctx, x, y, w, h, 22);
  const found = SPECIES.filter((s) => world.dex[s.id]).length;
  ctx.fillStyle = PALETTE.paper; ctx.font = font(34, 900); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`🐠 Fish guide — ${found}/10 species found`, x + 36, y + 46);
  SPECIES.forEach((s, i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    const cx = x + 36 + col * 512; const cy = y + 84 + row * 98;
    const record = world.dex[s.id];
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.roundRect(cx, cy, 492, 88, 14); ctx.fill();
    if (record) drawFishShape(ctx, cx + 92, cy + 44, 140, 0, s, true);
    else drawFishShape(ctx, cx + 92, cy + 44, 140, 0, { body: '#26324a', belly: '#26324a', fin: '#1c2740', pattern: 'none' });
    ctx.fillStyle = record ? PALETTE.paper : '#8fa0b8'; ctx.font = font(22, 900);
    ctx.fillText(record ? s.name : '???', cx + 182, cy + 28);
    ctx.fillStyle = PALETTE.gold; ctx.font = font(17, 900);
    ctx.fillText(rarityStars(s.rarity), cx + 182, cy + 54);
    ctx.fillStyle = PALETTE.cream; ctx.font = font(16.5, 700);
    ctx.fillText(record ? `caught ${record.count} · best ${record.bestKg.toFixed(2)} kg` : s.note, cx + 252, cy + 54);
  });
}

export function drawHelp(ctx, world) {
  if (world.mode !== 'help') return;
  const x = 300; const y = 92; const w = 680; const h = 536;
  panel(ctx, x, y, w, h, 22);
  ctx.fillStyle = PALETTE.paper; ctx.font = font(34, 900); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('🎣 How to fish Duskline', x + 40, y + 50);
  ctx.font = font(20.5, 700); ctx.fillStyle = PALETTE.cream;
  const lines = [
    'Hold SPACE / mouse — charge the cast (bar sweeps back)',
    'Release — throw. Farther = deeper water = rarer fish',
    '1 / 2 / 3 — change spot: reeds, sunken pines, deep',
    'Bobber dips small = nibble. Plunge + splash = STRIKE!',
    'Hold to reel in the green. Fish surges: RELEASE or snap',
    'Slack line for 3s and it spits the hook — keep pressure',
    'L — journal + shop (S sells) · G — fish guide · M — mute',
    '',
    'Each cast moves the clock 18 minutes toward night.',
    'Rare fish rise at dusk and after dark; a lantern helps.',
    `Goal: earn ${DAY.goalCoins} coins by the end of day ${DAY.goalDays},`,
    'then keep fishing as long as the lake lets you.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 40, y + 108 + i * 37));
}

export function drawDayEnd(ctx, world) {
  if (world.mode !== 'dayend') return;
  const x = 330; const y = 108; const w = 620; const h = 504;
  panel(ctx, x, y, w, h, 24);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold; ctx.font = font(42, 900);
  ctx.fillText(`🌙 Day ${world.day} done`, x + w / 2, y + 58);
  const totalWorth = world.log.reduce((s, e) => s + e.value, 0);
  const best = world.log.reduce((a, e) => (e.value > (a?.value || 0) ? e : a), null);
  ctx.fillStyle = PALETTE.paper; ctx.font = font(24, 800);
  const lines = [
    `Caught ${world.log.length} fish worth ${totalWorth} coins`,
    best ? `Best: ${speciesById(best.speciesId).name} · ${best.kg.toFixed(2)} kg · ${best.value}c` : 'The fish won today. Tomorrow, then.',
    `Creel sells overnight: +${creelValue(world)} coins`,
    `Earned so far: ${world.earnedTotal + creelValue(world)} / ${DAY.goalCoins} coins`,
    goalMet(world) || world.earnedTotal + creelValue(world) >= DAY.goalCoins
      ? '🏆 The coin goal is met — legend of the dock!'
      : world.day >= DAY.goalDays ? 'The festival goal slipped by — fish on for pride.' : `${DAY.goalDays - world.day} evening(s) left to hit the goal.`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + 140 + i * 48));
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.roundRect(x + w / 2 - 170, y + h - 96, 340, 60, 16); ctx.fill();
  ctx.fillStyle = '#2a1c08'; ctx.font = font(25, 900);
  ctx.fillText(`Start day ${world.day + 1} →`, x + w / 2, y + h - 65);
}

// Clickable regions, mirroring the drawings above.
export function getButtons(world) {
  const buttons = [];
  if (world.mode === 'play' || world.mode === 'title') {
    SPOTS.forEach((s, i) => buttons.push({
      id: `spot:${i}`, x: VIEW.width - 18 - (SPOTS.length - i) * 196, y: VIEW.height - 58, w: 186, h: 42,
    }));
  }
  if (world.mode === 'journal') {
    const x = 90; const y = 74;
    buttons.push({ id: 'sell', x: x + 36, y: y + 492, w: 500, h: 44 });
    GEAR.forEach((gear, i) => {
      if (nextTier(world, gear.id)) {
        buttons.push({ id: `buy:${gear.id}`, x: x + 580 + 484 - 128, y: y + 132 + i * 92 + 16, w: 110, h: 50 });
      }
    });
  }
  if (world.mode === 'dayend') {
    buttons.push({ id: 'nextday', x: 330 + 310 - 170, y: 108 + 504 - 96, w: 340, h: 60 });
  }
  return buttons;
}

export function drawSellButton(ctx, world) {
  if (world.mode !== 'journal') return;
  const b = getButtons(world).find((btn) => btn.id === 'sell');
  const value = creelValue(world);
  ctx.fillStyle = value > 0 ? PALETTE.teal : 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 12); ctx.fill();
  ctx.fillStyle = value > 0 ? '#0b2e2a' : '#c8d2e0';
  ctx.font = font(20, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(value > 0 ? `Sell creel (${world.creel.length} fish) for ${value} coins` : 'Creel empty — nothing to sell', b.x + b.w / 2, b.y + b.h / 2 + 1);
}
