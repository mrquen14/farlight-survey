// Map views of the whole sector: the corner minimap and the full chart (M). Both show only what the
// survey knows: revealed sites, which are surveyed, the keys, the gate, storms and the plotted route.
import { PALETTE, MISSION } from '../config.js';
import { KINDS } from '../sector.js';
import { estimateHop } from '../navigation.js';
import { panel, keyDiamond, spaced, FONT, MONO, keyLegend } from './ui-kit.js';

const KIND_COLORS = {
  rocky: '#c9a986', ice: PALETTE.sky, gas: '#efbd7f', lava: PALETTE.coral, ocean: '#3fa0e8', ringed: PALETTE.lime,
  derelict: PALETTE.dim, station: PALETTE.teal, nebula: PALETTE.violet, spire: PALETTE.amber, gate: PALETTE.amber, star: '#fff1c9',
};

function mapMark(ctx, site, x, y, scale, detailed, awake) {
  const color = KIND_COLORS[site.kind];
  if (site.kind === 'spire') {
    keyDiamond(ctx, x, y, detailed ? 9 : 5, !site.scanned);
    if (site.scanned) {
      ctx.strokeStyle = PALETTE.faint;
      ctx.stroke();
    }
    return;
  }
  if (site.kind === 'gate') {
    ctx.strokeStyle = awake ? PALETTE.teal : PALETTE.amber;
    ctx.lineWidth = detailed ? 3 : 2;
    ctx.beginPath();
    ctx.arc(x, y, detailed ? 11 : 6, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  if (site.kind === 'nebula') {
    ctx.fillStyle = 'rgba(169, 139, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(4, site.radius * scale), 0, Math.PI * 2);
    ctx.fill();
  }
  const r = detailed ? Math.max(4, Math.min(12, site.radius * scale * 1.6)) : site.kind === 'star' ? 4 : 2.6;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (site.scanned) {
    ctx.strokeStyle = PALETTE.teal;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r + (detailed ? 4 : 2.5), 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Draws the known sector centred on (cx, cy) with `scale` pixels per unit. */
export function drawSectorMap(ctx, world, cx, cy, scale, detailed) {
  const { sector, ship, mission, target } = world;
  const P = (x, y) => ({ x: cx + x * scale, y: cy + y * scale });
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, (sector.radius + 500) * scale, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(6, 9, 20, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(124, 198, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.clip();
  // Range rings every 1,000 units.
  ctx.strokeStyle = 'rgba(124, 198, 255, 0.08)';
  for (let r = 1000; r <= sector.radius; r += 1000) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const storm of sector.storms) {
    const p = P(storm.x, storm.y);
    ctx.fillStyle = 'rgba(169, 139, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, storm.radius * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  if (detailed) {
    ctx.fillStyle = 'rgba(160, 150, 170, 0.5)';
    for (const field of sector.fields) {
      for (let i = 0; i < field.rocks.length; i += 3) {
        const rp = P(field.rocks[i].x, field.rocks[i].y);
        ctx.fillRect(rp.x - 1, rp.y - 1, 2, 2);
      }
    }
  }
  // The sensor bubble.
  const sp = P(ship.x, ship.y);
  ctx.fillStyle = 'rgba(82, 230, 196, 0.06)';
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, MISSION.sensorRange * scale, 0, Math.PI * 2);
  ctx.fill();
  // The trail flown so far.
  if (world.flightPath && world.flightPath.length > 1) {
    ctx.strokeStyle = 'rgba(255, 181, 74, 0.45)';
    ctx.lineWidth = detailed ? 1.5 : 1;
    ctx.setLineDash(detailed ? [4, 4] : []);
    ctx.beginPath();
    world.flightPath.forEach((pt, i) => {
      const p = P(pt.x, pt.y);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.lineTo(sp.x, sp.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const site of sector.sites) {
    if (!site.revealed) continue;
    const p = P(site.x, site.y);
    mapMark(ctx, site, p.x, p.y, scale, detailed, mission.gateAwake);
  }
  if (target) {
    const tp = P(target.x, target.y);
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = detailed ? 2 : 1.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y);
    ctx.lineTo(tp.x, tp.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.rotate(ship.angle);
  ctx.fillStyle = PALETTE.amber;
  const s = detailed ? 9 : 6;
  ctx.beginPath();
  ctx.moveTo(s, 0);
  ctx.lineTo(-s * 0.7, -s * 0.6);
  ctx.lineTo(-s * 0.4, 0);
  ctx.lineTo(-s * 0.7, s * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** Corner placement of the minimap for a w by h screen. */
export function minimapFrame(w, h) {
  const size = 216;
  return { x: w - size - 16, y: h - size - 16, size };
}

export function drawMinimap(ctx, world, w, h) {
  const f = minimapFrame(w, h);
  panel(ctx, f.x, f.y, f.size, f.size, null);
  const scale = (f.size / 2 - 10) / (world.sector.radius + 500);
  drawSectorMap(ctx, world, f.x + f.size / 2, f.y + f.size / 2, scale, false);
  ctx.font = `700 10px ${FONT}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.textAlign = 'left';
  ctx.fillText(spaced('Sector'), f.x + 10, f.y + 16);
  ctx.textAlign = 'right';
  ctx.fillText(spaced('M: chart'), f.x + f.size - 10, f.y + f.size - 8);
}

/** Where a chart sits on a w by h screen: its centre and scale. */
export function chartFrame(world, w, h) {
  const radius = Math.min(w * 0.36, h * 0.45);
  return { cx: w * 0.4, cy: h / 2 + 10, scale: radius / (world.sector.radius + 500), radius };
}

/** Turns a screen point on the minimap or chart into a world point, or null when it misses. */
export function mapPointToWorld(world, w, h, x, y, chartOpen) {
  if (chartOpen) {
    const f = chartFrame(world, w, h);
    if (Math.hypot(x - f.cx, y - f.cy) > f.radius) return null;
    return { x: (x - f.cx) / f.scale, y: (y - f.cy) / f.scale };
  }
  const f = minimapFrame(w, h);
  if (x < f.x || y < f.y || x > f.x + f.size || y > f.y + f.size) return null;
  const scale = (f.size / 2 - 10) / (world.sector.radius + 500);
  return { x: (x - f.x - f.size / 2) / scale, y: (y - f.y - f.size / 2) / scale };
}

/** The full sector chart: the map with names, a legend, and the route cost to the target or hovered site. */
export function drawChart(ctx, world, w, h, hover) {
  ctx.fillStyle = 'rgba(4, 6, 14, 0.93)';
  ctx.fillRect(0, 0, w, h);
  const f = chartFrame(world, w, h);
  drawSectorMap(ctx, world, f.cx, f.cy, f.scale, true);
  // Names: below the mark, else above it, else left out where the chart is crowded. Goals go first.
  ctx.textAlign = 'center';
  const placed = [];
  const clashes = (r) => placed.some((p) => r.x < p.x + p.w && p.x < r.x + r.w && r.y < p.y + p.h && p.y < r.y + r.h);
  const rank = (s) => (s === world.target || s === hover ? 0 : s.kind === 'gate' || s.kind === 'spire' ? 1 : s.scanned ? 3 : 2);
  const named = world.sector.sites.filter((s) => s.revealed && s.kind !== 'star').sort((a, b) => rank(a) - rank(b));
  for (const site of named) {
    ctx.font = `${rank(site) === 0 ? 700 : 500} 12px ${FONT}`;
    const mx = f.cx + site.x * f.scale;
    const my = f.cy + site.y * f.scale;
    const tw = ctx.measureText(site.name).width;
    const spot = [my + 24, my - 16].map((y) => ({ x: mx - tw / 2 - 3, y: y - 11, w: tw + 6, h: 15 })).find((r) => !clashes(r));
    if (!spot) continue;
    placed.push(spot);
    ctx.fillStyle = site.scanned ? PALETTE.teal : site.kind === 'spire' || site.kind === 'gate' ? PALETTE.amber : PALETTE.ink;
    ctx.fillText(site.name, mx, spot.y + 11);
  }
  ctx.textAlign = 'left';
  ctx.font = `800 24px ${FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(spaced(`Sector ${String(world.seed).padStart(4, '0')} chart`), 28, 44);

  // Side panel: legend and route.
  const px = w * 0.4 + f.radius + 40;
  const pw = w - px - 24;
  panel(ctx, px, 70, pw, 300, 'Legend');
  const legend = [
    ['ocean', 'Ocean world: rich data'], ['ice', 'Ice world: refuel'], ['gas', 'Gas giant: refuel'], ['station', 'Waystation: refit'],
    ['derelict', 'Derelict: star charts'], ['lava', 'Molten world: data, burns'], ['nebula', 'Nebula: data, erodes hull'], ['spire', 'Spire: Lantern Key'], ['gate', 'Farlight Gate'],
  ];
  legend.forEach(([kind, text], i) => {
    const ly = 112 + i * 28;
    mapMark(ctx, { kind, radius: 60, scanned: false }, px + 26, ly - 4, 0.1, true, world.mission.gateAwake);
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'left';
    ctx.fillText(text, px + 48, ly);
  });
  const focus = hover ?? world.target;
  panel(ctx, px, 386, pw, 128, hover ? 'Plot course?' : 'Plotted route');
  if (focus) {
    const hop = estimateHop(world.ship, focus);
    ctx.font = `700 16px ${FONT}`;
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText(focus.name, px + 14, 432);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(focus.kind === 'gate' ? (world.mission.gateAwake ? 'Gate awake: fly in to win' : `Dark: ${world.mission.keys}/3 keys`) : `${KINDS[focus.kind].label}${focus.scanned ? ' · surveyed' : ' · unsurveyed'}`, px + 14, 452);
    ctx.font = `700 14px ${MONO}`;
    ctx.fillStyle = hop.fuel > world.mission.fuel ? PALETTE.coral : PALETTE.ink;
    ctx.fillText(`${Math.round(hop.distance).toLocaleString('en-US')} u  ~${hop.fuel}% fuel  ~${hop.days} d`, px + 14, 482);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(`Tank ${Math.ceil(world.mission.fuel)}%  ·  window ${Math.ceil(world.mission.days)} d`, px + 14, 502);
  }
  keyLegend(ctx, w / 2, h - 18, [['CLICK', 'plot course'], ['M', 'close chart'], ['P', 'pause']]);
}
