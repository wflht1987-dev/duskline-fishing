// Keyboard and mouse: hold to charge/reel, release to cast, click panels.
import { VIEW } from './config.js';
import { press, release, setSpot, nextDay } from './world.js';
import { buyGear, sellCreel } from './shop.js';
import { getButtons } from './panels.js';
import { toggleMute } from './audio.js';

export function attachInput(canvas, world, onAction) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * VIEW.width,
      y: (event.clientY - rect.top) / rect.height * VIEW.height,
    };
  };

  function handleButton(id) {
    if (id.startsWith('spot:')) setSpot(world, Number(id.slice(5)));
    else if (id.startsWith('buy:')) {
      const result = buyGear(world, id.slice(4));
      world.toast = result.message; world.toastT = 3;
      if (result.ok) world.events.push('buy');
    } else if (id === 'sell') {
      const result = sellCreel(world);
      if (result.ok) {
        for (const entry of world.log) if (!entry.sold && !world.creel.includes(entry)) entry.sold = true;
        world.events.push('coin');
      }
      world.toast = result.message; world.toastT = 3;
    } else if (id === 'nextday') nextDay(world);
    onAction();
  }

  function pressDown(point) {
    if (point) {
      const button = getButtons(world).find((b) =>
        point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
      if (button) { handleButton(button.id); return; }
    }
    if (world.mode !== 'play' && world.mode !== 'title') return;
    world.held = true;
    press(world);
    onAction();
  }

  function pressUp() {
    world.held = false;
    release(world);
    onAction();
  }

  canvas.addEventListener('pointerdown', (event) => { canvas.focus(); pressDown(toGame(event)); });
  window.addEventListener('pointerup', pressUp);
  canvas.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') { event.preventDefault(); if (world.mode === 'dayend') { nextDay(world); onAction(); } else pressDown(null); return; }
    if (key === '1' || key === '2' || key === '3') { setSpot(world, Number(key) - 1); onAction(); return; }
    if (key === 'l' || key === 'b') {
      world.mode = world.mode === 'journal' ? 'play' : 'journal'; onAction(); return;
    }
    if (key === 'g') { world.mode = world.mode === 'dex' ? 'play' : 'dex'; onAction(); return; }
    if (key === 'h') { world.mode = world.mode === 'help' ? 'play' : 'help'; onAction(); return; }
    if (key === 'm') { world.toast = toggleMute() ? 'Sound off' : 'Sound on'; world.toastT = 2; onAction(); return; }
    if (key === 's' && world.mode === 'journal') { handleButton('sell'); return; }
    if (key === 'escape') {
      if (world.mode !== 'play' && world.mode !== 'title' && world.mode !== 'dayend') world.mode = 'play';
      onAction();
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === ' ' || event.key === 'Enter') pressUp();
  });
}
