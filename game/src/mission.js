// The survey's books: fuel, hull and days left, data gathered, keys held, the discovery log, how a
// find changes the map, and how the run ends and scores.
import { MISSION, SECTOR } from './config.js';
import { shipSpeed } from './ship.js';

export function createMission() {
  return {
    fuel: MISSION.fuel,
    hull: MISSION.hull,
    days: MISSION.days,
    data: 0,
    keys: 0,
    finds: 0,
    log: [],
    elapsed: 0,
    adrift: 0,
    adriftLimit: 15,
    gateAwake: false,
    result: null,
  };
}

/** The day of the survey, counted up from launch, for log stamps. */
export function missionDay(mission) {
  return Math.floor(mission.elapsed * MISSION.daysPerSecond) + 1;
}

export function addLog(mission, entry) {
  mission.log.unshift({ day: missionDay(mission), ...entry });
  if (mission.log.length > 40) mission.log.pop();
}

function nearestHidden(sites, from, filter) {
  let best = null;
  let bestD = Infinity;
  for (const site of sites) {
    if (site.revealed || !filter(site)) continue;
    const d = Math.hypot(site.x - from.x, site.y - from.y);
    if (d < bestD) {
      best = site;
      bestD = d;
    }
  }
  return best;
}

function chartSite(site) {
  site.revealed = true;
  site.charted = true;
}

/** Books a completed scan: resources, the log, and whatever the find reveals on the map. Returns what was revealed. */
export function applyFind(mission, sites, site, find) {
  site.scanned = true;
  site.find = find;
  mission.finds += 1;
  mission.data += find.data;
  mission.fuel = Math.min(MISSION.fuel, mission.fuel + find.fuel);
  mission.hull = Math.max(0, Math.min(MISSION.hull, mission.hull + find.hull));
  mission.days += find.days;
  mission.keys += find.key;
  const revealed = [];
  if (find.chart) {
    // A chart always names the nearest hidden spire first, then the nearest hidden sites around the find.
    const spire = nearestHidden(sites, site, (s) => s.kind === 'spire');
    if (spire) {
      chartSite(spire);
      revealed.push(spire);
    }
    while (revealed.length < find.chart) {
      const next = nearestHidden(sites, site, () => true);
      if (!next) break;
      chartSite(next);
      revealed.push(next);
    }
  }
  if (find.key) {
    if (mission.keys >= SECTOR.keyCount) mission.gateAwake = true;
    else {
      const spire = nearestHidden(sites, site, (s) => s.kind === 'spire');
      if (spire) {
        chartSite(spire);
        revealed.push(spire);
      }
    }
  }
  addLog(mission, { site: site.name, kind: site.kind, title: find.title, find, revealed: revealed.map((s) => s.name) });
  return revealed;
}

/** Passes time and spends fuel; the clock runs whether the ship moves or not. */
export function tickMission(mission, fuelSpent, damage, dt) {
  mission.elapsed += dt;
  mission.days = Math.max(0, mission.days - MISSION.daysPerSecond * dt);
  mission.fuel = Math.max(0, mission.fuel - fuelSpent);
  mission.hull = Math.max(0, mission.hull - damage);
}

/** Decides whether the run is over this tick: returns a result or null. */
export function judgeOutcome(mission, ship, gate, scanning, dt) {
  if (mission.gateAwake && Math.hypot(ship.x - gate.x, ship.y - gate.y) < gate.radius * 0.55) {
    return { won: true, title: 'GATE CROSSED', reason: 'The three Lantern Keys lit the Farlight Gate. Your survey goes home through it.' };
  }
  if (mission.hull <= 0) return { won: false, title: 'HULL BREACHED', reason: 'The skiff came apart. The survey log drifts on as a beacon.' };
  if (mission.days <= 0) return { won: false, title: 'WINDOW CLOSED', reason: 'The survey window shut before the gate woke. The data still flies home.' };
  if (mission.fuel <= 0 && !scanning) {
    // Coasting on a dry tank buys a little time to reach a refuel; sitting still buys none.
    mission.adrift += dt;
    mission.adriftLimit = shipSpeed(ship) < 12 ? Math.min(mission.adriftLimit ?? 15, mission.adrift + 3) : 15;
    if (mission.adrift > mission.adriftLimit) return { won: false, title: 'ADRIFT', reason: 'Tanks dry, engines cold. A rescue tug will find you in a year or so.' };
  } else {
    mission.adrift = 0;
    mission.adriftLimit = 15;
  }
  return null;
}

/** Points for the run: every datum, every key, and on a win a bonus for the days and fuel you brought home. */
export function scoreMission(mission) {
  const keys = mission.keys * MISSION.keyBonus;
  const win = mission.result?.won ? MISSION.winBonus + Math.round(mission.days) * 2 + Math.round(mission.fuel) * 3 : 0;
  return { data: mission.data, keys, win, total: mission.data + keys + win };
}
