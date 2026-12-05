// Draws one whole frame for whichever screen the app is on.
import { drawWorld } from './world-view.js';
import { drawHud } from './hud.js';
import { drawLogPanel } from './log-panel.js';
import { drawMinimap, drawChart } from './sector-map.js';
import { drawDiscoveryCard } from './discovery-card.js';
import { drawTitle, drawPause, drawEnd } from './screens.js';

export function renderFrame(ctx, app, w, h) {
  const time = app.time;
  if (app.screen === 'title') {
    drawTitle(ctx, w, h, time, { seed: app.seed, best: app.best });
    return;
  }
  const world = app.world;
  drawWorld(ctx, world, app.camera, w, h, world.time);
  if (app.screen === 'end') {
    drawEnd(ctx, world, w, h, time, app.endInfo);
    return;
  }
  if (app.chartOpen) {
    drawChart(ctx, world, w, h, app.hover);
  } else {
    drawHud(ctx, world, w, h);
    drawLogPanel(ctx, world, w, h < 640 ? 4 : 6);
    drawMinimap(ctx, world, w, h);
    drawDiscoveryCard(ctx, world, w, h, world.time);
  }
  if (app.screen === 'pause') drawPause(ctx, w, h);
}
