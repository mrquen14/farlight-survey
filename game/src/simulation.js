// One fixed tick of the survey: steer and burn, fall and bounce, sense and scan, book the finds and
// decide the ending. Everything the screen and the speakers react to is left in world.events.
import { MISSION, STEP } from './config.js';
import { createRng } from './rng.js';
import { generateSector } from './sector.js';
import { createShip, steerShip, driftShip, shipSpeed } from './ship.js';
import { applyGravity, collideSurfaces, collideRocks, ambientHarm, holdInsideRim } from './hazards.js';
import { createScanner, updateScanner } from './scanner.js';
import { resolveFind } from './discoveries.js';
import { createMission, applyFind, tickMission, judgeOutcome, addLog } from './mission.js';
import { createParticles, emitExhaust, emitRetro, emitSparks, emitFindBurst, updateParticles } from './particles.js';

export function createWorld(seed) {
  const sector = generateSector(seed);
  const ship = createShip();
  return {
    seed,
    sector,
    ship,
    scanner: createScanner(),
    mission: createMission(),
    particles: createParticles(),
    fxRng: createRng(seed ^ 0xf00d),
    time: 0,
    target: sector.sites[1],
    card: null,
    toasts: [],
    events: [],
    shake: 0,
    lowFuelWarned: false,
    flightPath: [{ x: ship.x, y: ship.y }],
    pathClock: 0,
  };
}

/** A centred message on the screen for a few seconds. */
export function toast(world, text, color) {
  world.toasts.push({ text, color, life: 3 });
  if (world.toasts.length > 3) world.toasts.shift();
}

function senseSurroundings(world) {
  const { ship, sector } = world;
  for (const site of sector.sites) {
    if (site.revealed) continue;
    if (Math.hypot(site.x - ship.x, site.y - ship.y) < MISSION.sensorRange) {
      site.revealed = true;
      world.events.push({ type: 'contact', site });
    }
  }
}

function handleScan(world, event) {
  if (!event) return;
  const { mission, sector } = world;
  switch (event.type) {
    case 'start':
      world.events.push({ type: 'scanStart', site: event.site });
      break;
    case 'fast':
      toast(world, 'Too fast to scan: brake with S', '#ff6e66');
      world.events.push({ type: 'deny' });
      break;
    case 'none':
      toast(world, 'Nothing in scan reach', '#8a94b3');
      world.events.push({ type: 'deny' });
      break;
    case 'charted':
      toast(world, 'Already surveyed', '#8a94b3');
      world.events.push({ type: 'deny' });
      break;
    case 'lost':
      toast(world, 'Scan lost: hold steady in reach', '#ff6e66');
      world.events.push({ type: 'scanLost' });
      break;
    case 'complete': {
      const site = event.site;
      const find = resolveFind(site);
      const revealed = applyFind(mission, sector.sites, site, find);
      site.scannedAt = world.time;
      world.card = { site, find, revealed, age: 0 };
      emitFindBurst(world.particles, world.fxRng, site, find.color);
      world.events.push({ type: find.key ? 'key' : 'find', site, find });
      if (mission.gateAwake && find.key) {
        world.target = sector.sites[1];
        world.events.push({ type: 'gateAwake' });
        addLog(mission, { site: 'The Farlight Gate', kind: 'gate', title: 'Gate awake', find: { color: '#ffb54a', data: 0 }, revealed: [] });
      } else if (world.target === site) {
        world.target = revealed.find((s) => s.kind === 'spire') ?? null;
      }
      if (find.fuel > 0) world.lowFuelWarned = false;
      break;
    }
    default:
      break;
  }
}

/**
 * Advances the world by one tick. `controls`: { turn, thrust, retro, aim, scan } where scan is true
 * only on the tick the scan key goes down.
 */
export function stepWorld(world, controls, dt = STEP) {
  const { ship, mission, sector } = world;
  world.time += dt;
  const spent = steerShip(ship, controls, mission.fuel, dt);
  if (ship.thrusting) emitExhaust(world.particles, world.fxRng, ship);
  if (ship.braking && world.fxRng.chance(0.5)) emitRetro(world.particles, world.fxRng, ship);
  applyGravity(ship, sector.sites, dt);
  holdInsideRim(ship, sector, dt);
  driftShip(ship, dt);
  world.pathClock += dt;
  if (world.pathClock >= 0.5) {
    world.pathClock = 0;
    world.flightPath.push({ x: ship.x, y: ship.y });
  }

  const surface = collideSurfaces(ship, sector.sites);
  const rocks = collideRocks(ship, sector.fields, dt);
  const ambient = ambientHarm(ship, sector, dt);
  const impact = surface.damage + rocks.damage;
  if (impact > 0) {
    const at = surface.hit ?? rocks.hit;
    emitSparks(world.particles, world.fxRng, at.x, at.y, 14);
    world.shake = Math.min(14, world.shake + impact * 1.5);
    world.events.push({ type: 'hit', amount: impact });
  }
  if (ambient.damage > 0 && world.fxRng.chance(0.15)) {
    emitSparks(world.particles, world.fxRng, ship.x, ship.y, 1, ambient.source === 'storm' ? '#a98bff' : '#ffb54a');
  }
  if (ambient.source && world.ambientSource !== ambient.source) {
    toast(world, ambient.source === 'storm' ? 'Ion storm: hull eroding' : 'Corona heat: hull eroding', '#ff6e66');
  }
  world.ambientSource = ambient.source;

  tickMission(mission, spent, impact + ambient.damage, dt);
  if (!world.lowFuelWarned && mission.fuel < MISSION.lowFuel) {
    world.lowFuelWarned = true;
    toast(world, 'Fuel low: ice worlds, gas giants and waystations refuel', '#ffb54a');
    world.events.push({ type: 'warn' });
  }

  senseSurroundings(world);
  handleScan(world, updateScanner(world.scanner, ship, sector.sites, Boolean(controls.scan), dt));
  if (!mission.gateAwake && Math.hypot(ship.x - sector.sites[1].x, ship.y - sector.sites[1].y) < sector.sites[1].radius && !world.gateHinted) {
    world.gateHinted = true;
    toast(world, `The gate is dark: ${3 - mission.keys} Lantern Keys missing`, '#ffb54a');
  }

  updateParticles(world.particles, dt);
  for (const t of world.toasts) t.life -= dt;
  world.toasts = world.toasts.filter((t) => t.life > 0);
  if (world.card) {
    world.card.age += dt;
    if (world.card.age > 4.2) world.card = null;
  }
  world.shake = Math.max(0, world.shake - dt * 30);

  const result = judgeOutcome(mission, ship, sector.sites[1], world.scanner.active, dt);
  if (result) {
    mission.result = result;
    world.events.push({ type: result.won ? 'win' : 'lose' });
  }
  return result;
}

export { shipSpeed };
