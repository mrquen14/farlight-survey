// Builds a sector from a seed: the home star, planets and stranger sites, three key spires, the rim gate,
// asteroid fields and ion storms. Pure data; nothing here draws or moves.
import { SECTOR, MISSION } from './config.js';
import { createRng, mixSeed } from './rng.js';
import { nameSite } from './names.js';

/** What each kind of site is: its size, whether it has a surface and pulls, and its colour pairs. */
export const KINDS = {
  rocky: { label: 'Rocky world', radius: [38, 62], solid: true, mass: true, scannable: true, colors: [['#b8916d', '#5a4232'], ['#a3a8b8', '#4a4e5f'], ['#c9a777', '#6d4c31']] },
  ice: { label: 'Ice world', radius: [44, 70], solid: true, mass: true, scannable: true, colors: [['#dcf3ff', '#76a9d3'], ['#c9ecf2', '#5f92b5']] },
  gas: { label: 'Gas giant', radius: [105, 145], solid: true, mass: true, scannable: true, colors: [['#efbd7f', '#9b5a38'], ['#a6c8ec', '#3e5d99'], ['#d9a0dc', '#673d7c']] },
  lava: { label: 'Molten world', radius: [38, 58], solid: true, mass: true, scannable: true, colors: [['#3b2421', '#ff6d2e'], ['#2e2230', '#ff9f3a']] },
  ocean: { label: 'Ocean world', radius: [52, 78], solid: true, mass: true, scannable: true, colors: [['#2c7fc7', '#5cc48d'], ['#22679e', '#dcc78c']] },
  ringed: { label: 'Ringed giant', radius: [78, 105], solid: true, mass: true, scannable: true, colors: [['#ecd8a8', '#a7824f'], ['#c1d8cc', '#577b72']] },
  derelict: { label: 'Derelict', radius: [22, 22], solid: false, mass: false, scannable: true, colors: [['#9aa3b5', '#ffb54a']] },
  station: { label: 'Waystation', radius: [28, 28], solid: false, mass: false, scannable: true, colors: [['#dfe6f5', '#52e6c4']] },
  nebula: { label: 'Nebula', radius: [230, 300], solid: false, mass: false, scannable: true, colors: [['#a98bff', '#ff7fb6'], ['#52e6c4', '#7cc6ff']] },
  spire: { label: 'Ancient spire', radius: [30, 30], solid: true, mass: false, scannable: true, colors: [['#2b2f45', '#ffb54a']] },
  gate: { label: 'Rim gate', radius: [100, 100], solid: false, mass: false, scannable: false, colors: [['#ffb54a', '#52e6c4']] },
  star: { label: 'Star', radius: [150, 150], solid: true, mass: true, scannable: false, colors: [['#fff1c9', '#ff9a3c']] },
};

const KIND_BAG = ['rocky', 'rocky', 'rocky', 'rocky', 'ice', 'ice', 'ice', 'gas', 'gas', 'gas', 'lava', 'lava', 'lava', 'ocean', 'ocean', 'ocean', 'ringed', 'ringed', 'ringed', 'derelict', 'derelict', 'derelict', 'station', 'station', 'nebula', 'nebula'];

function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function makeSite(id, kind, x, y, seed, rng) {
  const spec = KINDS[kind];
  return {
    id,
    kind,
    name: nameSite(kind, rng),
    x,
    y,
    radius: Math.round(rng.range(spec.radius[0], spec.radius[1])),
    colors: rng.pick(spec.colors),
    seed: mixSeed(seed, id + 1),
    spin: rng.range(-0.15, 0.15),
    tilt: rng.range(-0.5, 0.5),
    revealed: false,
    charted: false,
    scanned: false,
  };
}

function farFromAll(points, x, y, spacing) {
  return points.every((p) => Math.hypot(p.x - x, p.y - y) >= spacing);
}

/** Every site, field and storm of the sector named by `seed`. */
export function generateSector(seed) {
  const rng = createRng(seed);
  const sites = [];
  const home = makeSite(0, 'star', 0, 0, seed, rng);
  sites.push(home);

  // The gate sits on the rim; the three key spires sit a third of a turn apart at rising distances.
  const gateAngle = rng.range(0, Math.PI * 2);
  sites.push(makeSite(1, 'gate', Math.cos(gateAngle) * SECTOR.gateDistance, Math.sin(gateAngle) * SECTOR.gateDistance, seed, rng));
  const spireAngle = gateAngle + Math.PI + rng.range(-0.6, 0.6);
  const spireDistances = shuffle([1900, 2900, 3900], rng);
  for (let k = 0; k < SECTOR.keyCount; k += 1) {
    const a = spireAngle + (k * Math.PI * 2) / SECTOR.keyCount + rng.range(-0.25, 0.25);
    const d = spireDistances[k] + rng.range(-150, 150);
    sites.push(makeSite(sites.length, 'spire', Math.cos(a) * d, Math.sin(a) * d, seed, rng));
  }

  // The rest are scattered over the disc, never crowding one another or the home star.
  const spots = [];
  let tries = 0;
  while (spots.length < SECTOR.siteCount && tries < 6000) {
    tries += 1;
    const a = rng.range(0, Math.PI * 2);
    const d = SECTOR.homeClear + Math.sqrt(rng.next()) * (SECTOR.radius - SECTOR.homeClear - 250);
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d;
    if (farFromAll(sites, x, y, SECTOR.minSpacing) && farFromAll(spots, x, y, SECTOR.minSpacing)) spots.push({ x, y, d });
  }
  spots.sort((p, q) => p.d - q.d);
  const kinds = shuffle([...KIND_BAG], rng).slice(0, spots.length);
  // The first hops are kind: the nearest site is ringed, the next can refuel you, the third holds a chart.
  const settle = (index, kind) => {
    const at = kinds.indexOf(kind, index);
    if (at > index) [kinds[index], kinds[at]] = [kinds[at], kinds[index]];
    else if (at === -1) kinds[index] = kind;
  };
  settle(0, 'ringed');
  settle(1, 'ice');
  settle(2, 'derelict');
  spots.forEach((spot, i) => sites.push(makeSite(sites.length, kinds[i], spot.x, spot.y, seed, rng)));

  for (const site of sites) {
    const d = Math.hypot(site.x, site.y);
    if (d < MISSION.sensorRange || site.kind === 'gate') site.revealed = true;
    site.distance = d;
  }

  const fields = [];
  for (let f = 0; f < SECTOR.fieldCount; f += 1) {
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const a = rng.range(0, Math.PI * 2);
      const d = rng.range(1300, SECTOR.radius - 300);
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      if (!sites.every((s) => Math.hypot(s.x - x, s.y - y) > s.radius + 420)) continue;
      const rocks = [];
      const count = rng.int(14, 22);
      for (let r = 0; r < count; r += 1) {
        const ra = rng.range(0, Math.PI * 2);
        const rd = Math.sqrt(rng.next()) * 230;
        const size = rng.range(7, 19);
        const shape = [];
        const corners = rng.int(6, 9);
        for (let c = 0; c < corners; c += 1) shape.push(rng.range(0.7, 1.15));
        rocks.push({ x: x + Math.cos(ra) * rd, y: y + Math.sin(ra) * rd, radius: size, shape, spin: rng.range(-1, 1), angle: rng.range(0, 6.28) });
      }
      fields.push({ x, y, radius: 260, rocks });
      break;
    }
  }

  const storms = [];
  for (let s = 0; s < SECTOR.stormCount; s += 1) {
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const a = rng.range(0, Math.PI * 2);
      const d = rng.range(1700, SECTOR.radius - 400);
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      const radius = rng.range(260, 380);
      if (!sites.every((site) => Math.hypot(site.x - x, site.y - y) > site.radius + radius + 120)) continue;
      storms.push({ x, y, radius, phase: rng.range(0, 6.28) });
      break;
    }
  }

  return { seed, sites, fields, storms, radius: SECTOR.radius };
}
