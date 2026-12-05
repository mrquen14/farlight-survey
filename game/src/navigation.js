// Route planning: what a hop to a site should cost in fuel and days, and which site a click points at.
import { ROUTE, MISSION } from './config.js';

/** A rough cost of flying from `from` to `to`: burn up to cruise, coast, burn to stop. */
export function estimateHop(from, to) {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  return {
    distance,
    fuel: Math.round(ROUTE.fuelPerHop + distance * ROUTE.fuelPerUnit),
    days: Math.round((distance / ROUTE.cruise + 3) * MISSION.daysPerSecond),
  };
}

/** The revealed site nearest a world point, if one lies within `slack` of its edge. */
export function siteNear(sites, x, y, slack) {
  let best = null;
  let bestGap = slack;
  for (const site of sites) {
    if (!site.revealed || site.kind === 'star') continue;
    const gap = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (gap < bestGap) {
      best = site;
      bestGap = gap;
    }
  }
  return best;
}
