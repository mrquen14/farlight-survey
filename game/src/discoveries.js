// What a finished scan finds at each kind of site, and what it changes: data for the score, fuel,
// hull and days for the route ahead, charts that reveal sites, and the keys that wake the gate.
import { PALETTE } from './config.js';
import { createRng } from './rng.js';

const FINDS = {
  rocky: [
    { title: 'Mineral seams', text: 'Crystal lattices thread the crust.', data: 30 },
    { title: 'Ore cache', text: 'An old survey left refined alloy. Hull patched.', data: 15, hull: 18 },
    { title: 'Glass plains', text: 'Meteor-fused silica glitters for kilometres.', data: 35 },
  ],
  ice: [
    { title: 'Frozen volatiles', text: 'Cracked a methane shelf and topped up the tanks.', data: 15, fuel: 32 },
    { title: 'Subglacial sea', text: 'Sonar finds liquid water under the ice.', data: 45, fuel: 14 },
  ],
  gas: [
    { title: 'Hydrogen skim', text: 'Dipped into the upper bands and skimmed fuel.', data: 10, fuel: 45 },
    { title: 'Ancient storm', text: 'A storm older than its moons. Skimmed on the way out.', data: 40, fuel: 24 },
  ],
  lava: [
    { title: 'Magma vents', text: 'Vents erupt under the scan. Shielding scorched.', data: 50, hull: -10 },
    { title: 'Iron rain', text: 'Molten droplets fall sideways in the wind.', data: 45, hull: -6 },
  ],
  ocean: [
    { title: 'Biosignature', text: 'Something alive moves in the shallows.', data: 95 },
    { title: 'Tidal reefs', text: 'Reef cities built by tiny drifting colonies.', data: 75 },
  ],
  ringed: [
    { title: 'Ring survey', text: 'Ice and dust rings mapped grain by grain.', data: 55, fuel: 12 },
    { title: 'Shepherd moons', text: 'Two moonlets herd the rings into a braid.', data: 60, fuel: 8 },
  ],
  derelict: [
    { title: 'Star chart', text: "A dead probe's memory still holds coordinates.", data: 20, chart: 4 },
    { title: 'Flight recorder', text: 'Its last course points at sites nobody logged.', data: 25, chart: 3, fuel: 10 },
  ],
  station: [
    { title: 'Waystation dock', text: 'Automated dock: tanks filled, hull mended, supplies for 30 days.', data: 10, fuel: 100, hull: 40, days: 30 },
  ],
  nebula: [
    { title: 'Lumen bloom', text: 'Light-eating dust glows where the scanner touches.', data: 85, hull: -8 },
    { title: 'Stellar nursery', text: 'Three protostars ignite inside the veil.', data: 90, hull: -10 },
  ],
  spire: [
    { title: 'Lantern key', text: 'A humming key-stone lifts free of the spire.', data: 60, key: 1 },
  ],
};

const COLORS = {
  rocky: PALETTE.ink, ice: PALETTE.sky, gas: PALETTE.amber, lava: PALETTE.coral, ocean: PALETTE.teal,
  ringed: PALETTE.lime, derelict: PALETTE.dim, station: PALETTE.teal, nebula: PALETTE.violet, spire: PALETTE.amber,
};

/** The find a scan of `site` yields: fixed by the site's own seed, worth more the further out it lies. */
export function resolveFind(site) {
  const rng = createRng(site.seed ^ 0x5ca7);
  const base = rng.pick(FINDS[site.kind] ?? FINDS.rocky);
  const reach = 1 + site.distance / 3200;
  return {
    title: base.title,
    text: base.text,
    data: Math.round((base.data ?? 0) * reach),
    fuel: base.fuel ?? 0,
    hull: base.hull ?? 0,
    days: base.days ?? 0,
    chart: base.chart ?? 0,
    key: base.key ?? 0,
    color: COLORS[site.kind] ?? PALETTE.ink,
  };
}

/** Short tags for a find's effects, such as "+64 data" and "+30 fuel", for the card and the log. */
export function describeEffects(find) {
  const tags = [];
  if (find.data) tags.push({ text: `+${find.data} data`, color: PALETTE.teal });
  if (find.fuel) tags.push({ text: `${find.fuel > 0 ? '+' : ''}${find.fuel} fuel`, color: PALETTE.amber });
  if (find.hull) tags.push({ text: `${find.hull > 0 ? '+' : ''}${find.hull} hull`, color: find.hull > 0 ? PALETTE.lime : PALETTE.coral });
  if (find.days) tags.push({ text: `+${find.days} days`, color: PALETTE.sky });
  if (find.chart) tags.push({ text: `${find.chart} sites charted`, color: PALETTE.violet });
  if (find.key) tags.push({ text: 'LANTERN KEY', color: PALETTE.amber });
  return tags;
}
