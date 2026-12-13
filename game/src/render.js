// Frame composition: scene first, then HUD, bars, cards and panels.
import { drawScene } from './scene.js';
import {
  drawHud, drawChargeBar, drawTensionBar, drawCatchCard, drawTitle,
  drawLedger, drawDex, drawHelp, drawDayEnd, drawSellButton,
} from './panels.js';

export function render(ctx, world) {
  drawScene(ctx, world);
  if (world.mode !== 'title') drawHud(ctx, world);
  else drawHud(ctx, world);
  drawChargeBar(ctx, world);
  drawTensionBar(ctx, world);
  drawCatchCard(ctx, world);
  drawTitle(ctx, world);
  drawLedger(ctx, world);
  drawSellButton(ctx, world);
  drawDex(ctx, world);
  drawHelp(ctx, world);
  drawDayEnd(ctx, world);
}
