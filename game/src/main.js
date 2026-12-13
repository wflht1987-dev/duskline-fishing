// Boot, fixed-step loop, persistence and the status line for screen readers.
import { VIEW } from './config.js';
import { createWorld, updateWorld } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { playEvent } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
canvas.tabIndex = 0;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const world = createWorld(seed);
const shot = params.get('shot');
if (shot) stageShot(world, shot);
else restore(world);

function restore(w) {
  try {
    const saved = JSON.parse(localStorage.getItem('duskline-save') || 'null');
    if (!saved) return;
    w.coins = saved.coins ?? w.coins;
    w.earnedTotal = saved.earnedTotal ?? 0;
    w.gear = { ...w.gear, ...saved.gear };
    w.dex = saved.dex || {};
    w.day = saved.day || 1;
    w.caught = saved.caught || 0;
  } catch { /* a fresh lake is fine */ }
}

function save() {
  if (shot) return;
  try {
    localStorage.setItem('duskline-save', JSON.stringify({
      coins: world.coins, earnedTotal: world.earnedTotal, gear: world.gear,
      dex: world.dex, day: world.day, caught: world.caught,
    }));
  } catch { /* private mode: play on without saving */ }
}

attachInput(canvas, world, save);

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;
function frame() {
  const now = performance.now();
  accumulator += Math.min(0.1, (now - last) / 1000);
  last = now;
  // Screenshot scenes hold their staged frame; normal play steps the world.
  while (!shot && accumulator >= STEP) {
    updateWorld(world, STEP);
    accumulator -= STEP;
  }
  for (const event of world.events.splice(0)) playEvent(event);
  render(ctx, world);
  status.textContent = `${world.message} Creel ${world.creel.length} fish, ${world.coins} coins.`;
}
// A plain interval, not requestAnimationFrame: the game keeps its clock in
// background tabs and headless browsers where rAF is throttled or paused.
setInterval(frame, 1000 / 60);
frame();

// Exposed for automated play-testing in a headless browser.
window.__duskline = { world, updateWorld };
