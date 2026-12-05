// The flight HUD: ship status (fuel, hull, days, speed, data, keys), the nav target with its route cost,
// the scanner readout, warnings and the controls strip.
import { PALETTE, MISSION, SCAN } from '../config.js';
import { KINDS } from '../sector.js';
import { shipSpeed } from '../ship.js';
import { siteInReach } from '../scanner.js';
import { estimateHop } from '../navigation.js';
import { panel, gauge, keyLegend, keyDiamond, spaced, FONT, MONO } from './ui-kit.js';

function drawStatus(ctx, world) {
  const { mission, ship, seed } = world;
  const x = 16;
  const y = 16;
  const w = 300;
  panel(ctx, x, y, w, 186, `Lantern skiff · sector ${String(seed).padStart(4, '0')}`);
  const lowFuel = mission.fuel < MISSION.lowFuel;
  gauge(ctx, x + 14, y + 46, w - 28, 'Fuel', mission.fuel, MISSION.fuel, lowFuel ? PALETTE.coral : PALETTE.amber, `${Math.ceil(mission.fuel)}%`);
  gauge(ctx, x + 14, y + 82, w - 28, 'Hull', mission.hull, MISSION.hull, mission.hull < 30 ? PALETTE.coral : PALETTE.lime, `${Math.ceil(mission.hull)}%`);
  gauge(ctx, x + 14, y + 118, w - 28, 'Survey window', mission.days, MISSION.days, mission.days < 40 ? PALETTE.coral : PALETTE.sky, `${Math.ceil(mission.days)} days`);
  // Bottom row: speed, data, keys.
  ctx.textAlign = 'left';
  ctx.font = `700 10px ${FONT}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(spaced('Speed'), x + 14, y + 156);
  ctx.fillText(spaced('Data'), x + 104, y + 156);
  ctx.fillText(spaced('Keys'), x + 204, y + 156);
  ctx.font = `700 16px ${MONO}`;
  const speed = shipSpeed(ship);
  ctx.fillStyle = speed > SCAN.maxSpeed ? PALETTE.ink : PALETTE.teal;
  ctx.fillText(`${Math.round(speed)}`, x + 14, y + 176);
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText(mission.data.toLocaleString('en-US'), x + 104, y + 176);
  for (let k = 0; k < 3; k += 1) keyDiamond(ctx, x + 212 + k * 22, y + 170, 8, k < mission.keys);
}

function drawNav(ctx, world, h) {
  const { ship, target, scanner, sector } = world;
  const x = 16;
  const w = 340;
  const ph = 104;
  const y = h - ph - 16;
  panel(ctx, x, y, w, ph, 'Nav target');
  ctx.textAlign = 'left';
  if (!target) {
    ctx.font = `14px ${FONT}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText('No target. Right-click a site or the map to plot one.', x + 14, y + 52);
  } else {
    const hop = estimateHop(ship, target);
    ctx.font = `700 17px ${FONT}`;
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText(target.name, x + 14, y + 48);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(target.kind === 'gate' ? 'Rim gate' : `${KINDS[target.kind].label}${target.scanned ? ' · surveyed' : ''}`, x + 14, y + 66);
    ctx.font = `700 13px ${MONO}`;
    ctx.fillStyle = PALETTE.ink;
    const cost = `${Math.round(hop.distance).toLocaleString('en-US')} u   ~${hop.fuel}% fuel   ~${hop.days} d`;
    ctx.fillText(cost, x + 14, y + 90);
    if (hop.fuel > world.mission.fuel) {
      ctx.fillStyle = PALETTE.coral;
      ctx.textAlign = 'right';
      ctx.fillText('SHORT', x + w - 14, y + 90);
    }
  }
  // Scanner readout to the right of the nav panel.
  const sx = x + w + 12;
  const sw = 220;
  panel(ctx, sx, y, sw, ph, 'Scanner');
  ctx.textAlign = 'left';
  const inReach = siteInReach(ship, sector.sites);
  if (scanner.active) {
    ctx.font = `700 15px ${FONT}`;
    ctx.fillStyle = PALETTE.teal;
    ctx.fillText(`SCANNING ${Math.floor(scanner.progress * 100)}%`, sx + 14, y + 50);
    ctx.fillStyle = 'rgba(82, 230, 196, 0.2)';
    ctx.fillRect(sx + 14, y + 62, sw - 28, 6);
    ctx.fillStyle = PALETTE.teal;
    ctx.fillRect(sx + 14, y + 62, (sw - 28) * scanner.progress, 6);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(scanner.site.name, sx + 14, y + 88);
  } else if (inReach) {
    const slow = shipSpeed(ship) <= SCAN.maxSpeed;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillStyle = slow ? PALETTE.teal : PALETTE.amber;
    ctx.fillText(slow ? 'IN REACH' : 'IN REACH · TOO FAST', sx + 14, y + 50);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(slow ? 'Press SPACE to scan' : `Brake below ${SCAN.maxSpeed} u/s (S)`, sx + 14, y + 70);
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(inReach.name, sx + 14, y + 88);
  } else {
    ctx.font = `700 15px ${FONT}`;
    ctx.fillStyle = PALETTE.faint;
    ctx.fillText('IDLE', sx + 14, y + 50);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText('Fly into a dashed ring to scan', sx + 14, y + 70);
  }
}

function drawToasts(ctx, world, w, h) {
  ctx.textAlign = 'center';
  world.toasts.forEach((t, i) => {
    const alpha = Math.min(1, t.life * 2);
    ctx.globalAlpha = alpha;
    ctx.font = `600 15px ${FONT}`;
    const tw = ctx.measureText(t.text).width + 36;
    const y = h * 0.66 + i * 36;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(w / 2 - tw / 2, y - 4, tw, 30);
    ctx.fillStyle = t.color ?? PALETTE.ink;
    ctx.fillRect(w / 2 - tw / 2, y - 4, 3, 30);
    ctx.fillText(t.text, w / 2, y + 16);
  });
  ctx.globalAlpha = 1;
}

function drawAdrift(ctx, world, w, h) {
  const m = world.mission;
  if (m.fuel > 0) return;
  ctx.textAlign = 'center';
  ctx.font = `800 22px ${FONT}`;
  ctx.fillStyle = PALETTE.coral;
  const left = Math.max(0, (m.adriftLimit ?? 15) - m.adrift);
  ctx.fillText(`TANKS DRY · ${left.toFixed(1)} s to reach a refuel`, w / 2, h * 0.3);
}

/** Every HUD element of the flight view. */
export function drawHud(ctx, world, w, h) {
  drawStatus(ctx, world);
  drawNav(ctx, world, h);
  drawToasts(ctx, world, w, h);
  drawAdrift(ctx, world, w, h);
  keyLegend(ctx, w / 2, 30, [['W/S', 'thrust / brake'], ['A/D', 'turn'], ['SPACE', 'scan'], ['MOUSE', 'hold to fly'], ['M', 'chart'], ['P', 'pause']]);
}
