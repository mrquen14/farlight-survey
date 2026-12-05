// Farlight Survey: every tuning number and colour in one place, so the rules read as a table.

export const TITLE = 'FARLIGHT SURVEY';
export const STEP = 1 / 60;

/** One palette for the whole game: deep indigo void, lantern amber for the ship and keys, survey teal for scans. */
export const PALETTE = {
  void: '#060914',
  deep: '#0b1124',
  ink: '#e9edf7',
  dim: '#8a94b3',
  faint: '#4a5578',
  amber: '#ffb54a',
  amberDeep: '#d9781f',
  teal: '#52e6c4',
  sky: '#7cc6ff',
  coral: '#ff6e66',
  violet: '#a98bff',
  lime: '#b8f06a',
  panel: 'rgba(9, 14, 30, 0.84)',
  panelEdge: 'rgba(124, 198, 255, 0.32)',
  panelGlow: 'rgba(82, 230, 196, 0.18)',
};

export const SECTOR = {
  radius: 5000,
  siteCount: 26,
  minSpacing: 620,
  homeClear: 760,
  keyCount: 3,
  gateDistance: 4650,
  fieldCount: 5,
  stormCount: 3,
};

export const SHIP = {
  radius: 13,
  thrust: 150,
  retro: 120,
  turnRate: 3.4,
  maxSpeed: 430,
  thrustFuel: 3.4,
  retroFuel: 2.4,
};

export const MISSION = {
  fuel: 100,
  hull: 100,
  days: 240,
  daysPerSecond: 1,
  lowFuel: 25,
  sensorRange: 1350,
  keyBonus: 250,
  winBonus: 600,
};

export const SCAN = {
  reach: 150,
  seconds: 1.7,
  maxSpeed: 110,
};

export const HAZARD = {
  gravity: 46,
  gravityReach: 5,
  stormDrain: 5,
  starHeat: 9,
  impactSafe: 70,
  impactDamage: 0.09,
};

/** Rough cost of a hop, used for the route estimate on the HUD and chart. */
export const ROUTE = {
  fuelPerUnit: 0.0052,
  fuelPerHop: 6,
  cruise: 300,
};
