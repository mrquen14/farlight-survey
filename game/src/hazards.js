// What space does to the ship: gravity wells, hard surfaces, asteroid fields, ion storms, the home
// star's heat and the rim of charted space. Each returns the hull damage it did this tick.
import { HAZARD } from './config.js';
import { KINDS } from './sector.js';
import { SHIP } from './config.js';

/** Bends the ship's path around every massive body in reach. */
export function applyGravity(ship, sites, dt) {
  for (const site of sites) {
    if (!KINDS[site.kind].mass) continue;
    const dx = site.x - ship.x;
    const dy = site.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > site.radius * HAZARD.gravityReach || d < 1) continue;
    const pull = HAZARD.gravity * (site.radius / Math.max(d, site.radius)) ** 2;
    ship.vx += (dx / d) * pull * dt;
    ship.vy += (dy / d) * pull * dt;
  }
}

function bounce(ship, nx, ny, overlap) {
  ship.x += nx * overlap;
  ship.y += ny * overlap;
  const along = ship.vx * nx + ship.vy * ny;
  if (along >= 0) return 0;
  ship.vx -= 1.5 * along * nx;
  ship.vy -= 1.5 * along * ny;
  ship.vx *= 0.7;
  ship.vy *= 0.7;
  return -along;
}

function impactDamage(speed) {
  return speed > HAZARD.impactSafe ? (speed - HAZARD.impactSafe) * HAZARD.impactDamage + 3 : 0;
}

/** Hard surfaces: planets, spires and the star push the ship out and dent it if it came in fast. */
export function collideSurfaces(ship, sites) {
  let damage = 0;
  let hit = null;
  for (const site of sites) {
    if (!KINDS[site.kind].solid) continue;
    const dx = ship.x - site.x;
    const dy = ship.y - site.y;
    const d = Math.hypot(dx, dy) || 1;
    const reach = site.radius + SHIP.radius;
    if (d >= reach) continue;
    const speed = bounce(ship, dx / d, dy / d, reach - d);
    const dealt = impactDamage(speed) * (site.kind === 'star' ? 2 : 1);
    if (dealt > 0) {
      damage += dealt;
      hit = { x: ship.x - (dx / d) * SHIP.radius, y: ship.y - (dy / d) * SHIP.radius };
    }
  }
  return { damage, hit };
}

/** Asteroid fields: each rock is a small hard circle that also drifts a little on its spin. */
export function collideRocks(ship, fields, dt) {
  let damage = 0;
  let hit = null;
  for (const field of fields) {
    for (const rock of field.rocks) rock.angle += rock.spin * dt;
    if (Math.hypot(ship.x - field.x, ship.y - field.y) > field.radius + 60) continue;
    for (const rock of field.rocks) {
      const dx = ship.x - rock.x;
      const dy = ship.y - rock.y;
      const d = Math.hypot(dx, dy) || 1;
      const reach = rock.radius + SHIP.radius * 0.8;
      if (d >= reach) continue;
      const speed = bounce(ship, dx / d, dy / d, reach - d);
      const dealt = Math.max(impactDamage(speed), speed > 25 ? 2 : 0);
      if (dealt > 0) {
        damage += dealt;
        hit = { x: rock.x + (dx / d) * rock.radius, y: rock.y + (dy / d) * rock.radius };
      }
    }
  }
  return { damage, hit };
}

/** Lingering harm: ion storms and the home star's corona wear the hull while you stay in them. */
export function ambientHarm(ship, sector, dt) {
  let damage = 0;
  let source = null;
  for (const storm of sector.storms) {
    if (Math.hypot(ship.x - storm.x, ship.y - storm.y) < storm.radius) {
      damage += HAZARD.stormDrain * dt;
      source = 'storm';
    }
  }
  const star = sector.sites[0];
  if (Math.hypot(ship.x - star.x, ship.y - star.y) < star.radius * 1.7) {
    damage += HAZARD.starHeat * dt;
    source = 'heat';
  }
  return { damage, source };
}

/** Past the rim the sector's edge pushes back gently, so nobody drifts off the chart forever. */
export function holdInsideRim(ship, sector, dt) {
  const d = Math.hypot(ship.x, ship.y);
  const edge = sector.radius + 500;
  if (d <= edge) return false;
  const push = (d - edge) * 0.8 * dt;
  ship.vx -= (ship.x / d) * push;
  ship.vy -= (ship.y / d) * push;
  return true;
}
