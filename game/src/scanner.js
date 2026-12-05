// The survey scanner: lock onto the nearest uncharted site in reach, hold steady while the sweep runs,
// and hand back the site when the scan completes.
import { SCAN } from './config.js';
import { KINDS } from './sector.js';
import { shipSpeed } from './ship.js';

export function createScanner() {
  return { active: false, site: null, progress: 0, sweep: 0, cooldown: 0 };
}

/** Distance from the ship to the edge of a site's scan reach (negative when inside it). */
export function scanGap(ship, site) {
  return Math.hypot(ship.x - site.x, ship.y - site.y) - site.radius - SCAN.reach;
}

/** The nearest site that can still be scanned and is close enough to scan now, or null. */
export function siteInReach(ship, sites) {
  let best = null;
  let bestGap = 0;
  for (const site of sites) {
    if (site.scanned || !KINDS[site.kind].scannable) continue;
    const gap = scanGap(ship, site);
    if (gap <= 0 && (best === null || gap < bestGap)) {
      best = site;
      bestGap = gap;
    }
  }
  return best;
}

/**
 * Advances the scanner one tick. `begin` is true on the tick the scan key goes down. Returns an event:
 * { type: 'start' | 'complete' | 'lost' | 'fast' | 'none' | 'charted', site }.
 */
export function updateScanner(scanner, ship, sites, begin, dt) {
  scanner.sweep += dt;
  scanner.cooldown = Math.max(0, scanner.cooldown - dt);
  if (begin && !scanner.active) {
    const site = siteInReach(ship, sites);
    if (site === null) {
      const nearScanned = sites.some((s) => s.scanned && scanGap(ship, s) <= 0);
      return { type: nearScanned ? 'charted' : 'none', site: null };
    }
    if (shipSpeed(ship) > SCAN.maxSpeed) return { type: 'fast', site };
    scanner.active = true;
    scanner.site = site;
    scanner.progress = 0;
    scanner.sweep = 0;
    return { type: 'start', site };
  }
  if (!scanner.active) return null;
  const site = scanner.site;
  if (scanGap(ship, site) > 0 || shipSpeed(ship) > SCAN.maxSpeed * 1.25) {
    scanner.active = false;
    scanner.site = null;
    scanner.progress = 0;
    return { type: 'lost', site };
  }
  scanner.progress += dt / SCAN.seconds;
  if (scanner.progress >= 1) {
    scanner.active = false;
    scanner.site = null;
    scanner.progress = 0;
    scanner.cooldown = 0.4;
    return { type: 'complete', site };
  }
  return null;
}
