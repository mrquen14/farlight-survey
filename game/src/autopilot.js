// A plain pilot for the screenshot scenes: picks the next site the way a careful player would
// (refuel when low, spires first, gate once awake), flies there with the same controls a player has,
// brakes in time and scans on arrival. It never touches the world except through controls.
import { SCAN, ROUTE } from './config.js';
import { KINDS } from './sector.js';
import { siteInReach } from './scanner.js';
import { shipSpeed, wrapAngle } from './ship.js';

const REFUEL_KINDS = new Set(['ice', 'gas', 'station']);

/** The site the pilot wants next, or the gate once the keys are in hand. */
export function chooseGoal(world) {
  const { ship, mission, sector } = world;
  const gate = sector.sites[1];
  if (mission.gateAwake) return gate;
  const open = sector.sites.filter((s) => s.revealed && !s.scanned && KINDS[s.kind].scannable);
  const cost = (s) => {
    let d = Math.hypot(s.x - ship.x, s.y - ship.y);
    if (s.kind === 'spire') d *= 0.55;
    if (s.kind === 'nebula' && mission.hull < 50) d *= 3;
    if (mission.fuel < 40 && REFUEL_KINDS.has(s.kind)) d *= 0.3;
    return d;
  };
  open.sort((a, b) => cost(a) - cost(b));
  return open[0] ?? gate;
}

function avoidance(world, goal) {
  const { ship, sector } = world;
  let ax = 0;
  let ay = 0;
  const push = (x, y, radius, margin) => {
    const dx = ship.x - x;
    const dy = ship.y - y;
    const d = Math.hypot(dx, dy) || 1;
    const reach = radius + margin;
    if (d > reach) return;
    const k = (1 - d / reach) * 380;
    ax += (dx / d) * k;
    ay += (dy / d) * k;
  };
  for (const site of sector.sites) {
    if (site === goal || !KINDS[site.kind].solid) continue;
    push(site.x, site.y, site.radius, 170);
  }
  for (const field of sector.fields) push(field.x, field.y, field.radius, 120);
  for (const storm of sector.storms) push(storm.x, storm.y, storm.radius, 80);
  return { ax, ay };
}

/** The controls for this tick: steer toward a velocity that arrives at the goal and stops there. */
export function pilotControls(world, goal) {
  const { ship, scanner, sector } = world;
  const controls = { turn: 0, thrust: false, retro: false, aim: null, scan: false };
  const isGate = goal.kind === 'gate';
  const dx = goal.x - ship.x;
  const dy = goal.y - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  const stand = isGate ? 0 : goal.radius + SCAN.reach * 0.45;
  const gap = Math.max(0, dist - stand);
  const want = Math.min(ROUTE.cruise, Math.sqrt(2 * 95 * gap) * 0.9 + (isGate ? 60 : 0));
  const { ax, ay } = avoidance(world, goal);
  const wx = (dx / dist) * want + ax;
  const wy = (dy / dist) * want + ay;
  const dvx = wx - ship.vx;
  const dvy = wy - ship.vy;
  const dv = Math.hypot(dvx, dvy);
  const speed = shipSpeed(ship);

  const inReach = siteInReach(ship, sector.sites);
  if (!scanner.active && scanner.cooldown <= 0 && inReach && speed < SCAN.maxSpeed * 0.8) controls.scan = true;
  if (scanner.active) {
    // Hold still while the sweep runs.
    controls.retro = speed > 20;
    return controls;
  }
  if (dv < 10) return controls;
  if (speed > 30 && (dvx * ship.vx + dvy * ship.vy) < -0.75 * dv * speed) {
    controls.retro = true;
    return controls;
  }
  controls.aim = Math.atan2(dvy, dvx);
  controls.thrust = Math.abs(wrapAngle(controls.aim - ship.angle)) < 0.35 && dv > 18;
  return controls;
}
