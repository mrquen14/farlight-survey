// Screenshot scenes behind ?shot=title|explore|discovery|chart|end&seed=N. Each plays the real rules
// forward from a fresh sector with the autopilot at the controls, then freezes on a telling frame, so
// the same seed always gives the same picture.
import { STEP } from './config.js';
import { createWorld, stepWorld } from './simulation.js';
import { createCamera, followShip } from './camera.js';
import { chooseGoal, pilotControls } from './autopilot.js';
import { scoreMission } from './mission.js';

const LIMIT = 60 * 600;
/** The cover scans a giant: a ringed world or a gas giant fills the frame best. */
const GIANTS = new Set(['ringed', 'gas']);
const CARD_SETTLE_TICKS = 16;

/** Flies the autopilot one tick; returns the events of that tick. */
function fly(world, camera) {
  const goal = chooseGoal(world);
  world.target = goal;
  const result = stepWorld(world, pilotControls(world, goal), STEP);
  followShip(camera, world.ship, STEP);
  const events = world.events.slice();
  world.events.length = 0;
  return { result, events };
}

/** Flies until `done(world, events)` holds or the run ends; returns whether it held. */
function flyUntil(world, camera, done) {
  for (let i = 0; i < LIMIT; i += 1) {
    const { result, events } = fly(world, camera);
    if (done(world, events)) return true;
    if (result) return false;
  }
  return false;
}

export function buildShot(name, seed) {
  const world = createWorld(seed);
  const camera = createCamera();
  followShip(camera, world.ship, STEP, true);
  const app = { screen: 'play', world, camera, chartOpen: false, hover: null, endInfo: null, time: 2.2 };
  switch (name) {
    case 'title':
      app.screen = 'title';
      return app;
    case 'explore':
      // Mid-scan of a big world, a few finds already in the log.
      camera.zoom = camera.targetZoom = 1.12;
      flyUntil(world, camera, (w) => w.mission.finds >= 2);
      flyUntil(world, camera, (w) => w.scanner.active && w.scanner.progress > 0.62 && !w.card && GIANTS.has(w.scanner.site.kind));
      break;
    case 'discovery': {
      // The moment a Lantern Key lands.
      camera.zoom = camera.targetZoom = 1.12;
      const keyed = flyUntil(world, camera, (w, events) => events.some((e) => e.type === 'key'));
      if (!keyed) break;
      // A quarter second on: the card has landed and the skiff is still beside the spire.
      for (let tick = 0; tick < CARD_SETTLE_TICKS; tick += 1) fly(world, camera);
      break;
    }
    case 'chart':
      flyUntil(world, camera, (w) => w.mission.keys >= 2 && !w.scanner.active);
      for (let i = 0; i < 90; i += 1) fly(world, camera);
      app.chartOpen = true;
      app.hover = world.target;
      break;
    case 'end': {
      flyUntil(world, camera, () => false);
      const score = scoreMission(world.mission);
      app.screen = 'end';
      app.endInfo = { score, best: score.total, newBest: true };
      break;
    }
    default:
      break;
  }
  app.time = world.time;
  return app;
}
