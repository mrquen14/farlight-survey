// Farlight Survey: boots the canvas, runs the screens (title, flight, pause, end) on a fixed-step loop,
// routes keyboard and mouse to them, and freezes a screenshot scene when the URL asks for one.
import { STEP, MISSION } from './config.js';
import { randomSeed } from './rng.js';
import { createWorld, stepWorld, toast } from './simulation.js';
import { createCamera, followShip, screenToWorld } from './camera.js';
import { createInput, wasPressed, endFrame } from './input.js';
import { readFlightControls } from './controls.js';
import { siteNear, estimateHop } from './navigation.js';
import { scoreMission } from './mission.js';
import { loadBest, saveBest } from './storage.js';
import { unlockAudio, playEvents, updateEngineSound } from './audio.js';
import { mapPointToWorld } from './render/sector-map.js';
import { renderFrame } from './render/frame.js';
import { buildShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const urlSeed = Number.parseInt(params.get('seed') ?? '', 10);

let width = 0;
let height = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function announce(text) {
  if (status) status.textContent = text;
}

const app = {
  screen: 'title',
  seed: Number.isFinite(urlSeed) && urlSeed > 0 ? urlSeed : randomSeed(),
  best: loadBest(),
  world: null,
  camera: createCamera(),
  chartOpen: false,
  hover: null,
  endInfo: null,
  time: 0,
};

function startRun(seed) {
  app.seed = seed;
  app.world = createWorld(seed);
  app.camera = createCamera();
  followShip(app.camera, app.world.ship, STEP, true);
  app.chartOpen = false;
  app.hover = null;
  app.screen = 'play';
  if (app.input) app.input.mouse.left = false;
  toast(app.world, 'Find the Lantern Keys. The gate waits at the rim.', '#ffb54a');
  announce(`Sector ${seed}: survey launched. Fuel ${MISSION.fuel}, ${MISSION.days} days.`);
}

function finishRun() {
  const score = scoreMission(app.world.mission);
  const newBest = saveBest(score.total);
  app.best = loadBest();
  app.endInfo = { score, best: app.best, newBest };
  app.screen = 'end';
  app.chartOpen = false;
  announce(`${app.world.mission.result.title}. Score ${score.total}.`);
}

function plotCourse(site) {
  if (!site) return;
  app.world.target = site;
  const hop = estimateHop(app.world.ship, site);
  toast(app.world, `Course plotted: ${site.name} (~${hop.fuel}% fuel)`, '#ffb54a');
  playEvents([{ type: 'ui' }]);
}

function handleTitle(input) {
  if (wasPressed(input, 'KeyN')) {
    app.seed = randomSeed();
    playEvents([{ type: 'ui' }]);
  }
  if (wasPressed(input, 'Enter', 'Space') || input.clicks.length) startRun(app.seed);
}

function handlePlayClicks(input) {
  const world = app.world;
  for (const click of input.clicks) {
    const mapped = mapPointToWorld(world, width, height, click.x, click.y, app.chartOpen);
    if (mapped) {
      plotCourse(siteNear(world.sector.sites, mapped.x, mapped.y, app.chartOpen ? 260 : 400));
      input.mouse.left = false;
    } else if (click.button === 2 && !app.chartOpen) {
      const p = screenToWorld(app.camera, click.x, click.y, width, height);
      plotCourse(siteNear(world.sector.sites, p.x, p.y, 120 / app.camera.zoom));
    }
  }
}

function handlePlay(input, dt) {
  const world = app.world;
  if (wasPressed(input, 'KeyP', 'Escape')) {
    app.screen = 'pause';
    announce('Paused');
    return;
  }
  if (wasPressed(input, 'KeyM', 'Tab')) app.chartOpen = !app.chartOpen;
  handlePlayClicks(input);
  if (input.wheel) app.camera.targetZoom = Math.max(0.5, Math.min(1.5, app.camera.targetZoom - input.wheel * 0.1));
  if (app.chartOpen) {
    const p = mapPointToWorld(world, width, height, input.mouse.x, input.mouse.y, true);
    app.hover = p ? siteNear(world.sector.sites, p.x, p.y, 260) : null;
  }
  const scanPressed = wasPressed(input, 'Space', 'KeyE');
  const flying = app.chartOpen ? { ...input, mouse: { ...input.mouse, left: false } } : input;
  const controls = readFlightControls(flying, world.ship, app.camera, width, height, scanPressed);
  const result = stepWorld(world, controls, dt);
  followShip(app.camera, world.ship, dt);
  playEvents(world.events);
  for (const e of world.events) {
    if (e.type === 'find' || e.type === 'key') announce(`${e.find.title} at ${e.site.name}.`);
  }
  world.events.length = 0;
  if (result) finishRun();
}

function handlePause(input) {
  if (wasPressed(input, 'KeyP', 'Escape') || input.clicks.length) app.screen = 'play';
  else if (wasPressed(input, 'KeyR')) startRun(app.seed);
  else if (wasPressed(input, 'KeyQ')) app.screen = 'title';
}

function handleEnd(input, dt) {
  if (app.world) {
    // The sector keeps turning behind the report.
    app.world.time += dt;
    followShip(app.camera, app.world.ship, dt);
  }
  if (wasPressed(input, 'KeyR', 'Enter') || input.clicks.length) startRun(app.seed);
  else if (wasPressed(input, 'KeyN')) startRun(randomSeed());
  else if (wasPressed(input, 'KeyQ')) app.screen = 'title';
}

function runLoop() {
  const input = createInput(canvas);
  app.input = input;
  const unlock = () => unlockAudio();
  window.addEventListener('keydown', unlock);
  window.addEventListener('mousedown', unlock);
  let last = performance.now();
  let carry = 0;
  const frame = (now) => {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    app.time += elapsed;
    carry += elapsed;
    let ticks = 0;
    while (carry >= STEP && ticks < 6) {
      carry -= STEP;
      ticks += 1;
      if (app.screen === 'title') handleTitle(input);
      else if (app.screen === 'play') handlePlay(input, STEP);
      else if (app.screen === 'pause') handlePause(input);
      else if (app.screen === 'end') handleEnd(input, STEP);
      endFrame(input);
    }
    if (ticks === 6) carry = 0;
    if (app.world) updateEngineSound(app.world.ship, app.world.scanner, app.screen === 'play');
    renderFrame(ctx, app, width, height);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function showShot(name) {
  const shot = buildShot(name, app.seed);
  Object.assign(app, shot, { best: shot.endInfo?.best ?? 2140 });
  renderFrame(ctx, app, width, height);
  document.body.dataset.shotReady = 'true';
}

resize();
window.addEventListener('resize', () => {
  resize();
  if (params.get('shot')) renderFrame(ctx, app, width, height);
});
if (params.get('shot')) showShot(params.get('shot'));
else {
  announce('Farlight Survey. Press Enter or click to launch.');
  runLoop();
}
