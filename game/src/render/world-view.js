// Draws the sector around the camera: sky, storms, nebulae, worlds, structures, rocks, the drift trail,
// sparks, the scan beam, the skiff, site labels and pointers to off-screen goals.
import { PALETTE, SCAN } from '../config.js';
import { KINDS } from '../sector.js';
import { drawSky } from './starfield.js';
import { bodyArt } from './body-art.js';
import { drawSkiff } from './ship-art.js';
import { drawStation, drawDerelict, drawSpire, drawGate } from './structures.js';
import { worldToScreen } from '../camera.js';

function onScreen(camera, x, y, r, w, h) {
  const p = worldToScreen(camera, x, y, w, h);
  const rr = r * camera.zoom;
  return p.x > -rr && p.y > -rr && p.x < w + rr && p.y < h + rr;
}

function drawStorm(ctx, storm, time) {
  const g = ctx.createRadialGradient(storm.x, storm.y, 0, storm.x, storm.y, storm.radius);
  g.addColorStop(0, 'rgba(169, 139, 255, 0.22)');
  g.addColorStop(0.7, 'rgba(120, 90, 230, 0.12)');
  g.addColorStop(1, 'rgba(120, 90, 230, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(storm.x, storm.y, storm.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200, 180, 255, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const r = storm.radius * (0.25 + i * 0.15);
    const a = time * (0.6 - i * 0.08) + storm.phase + i;
    ctx.beginPath();
    ctx.arc(storm.x, storm.y, r, a, a + 1.4);
    ctx.stroke();
  }
  // Lightning flickers.
  if (Math.sin(time * 7 + storm.phase) > 0.93) {
    ctx.strokeStyle = 'rgba(235, 225, 255, 0.85)';
    ctx.beginPath();
    let x = storm.x + Math.cos(storm.phase + time) * storm.radius * 0.5;
    let y = storm.y + Math.sin(storm.phase + time) * storm.radius * 0.5;
    ctx.moveTo(x, y);
    for (let k = 0; k < 5; k += 1) {
      x += Math.cos(time * 13 + k * 2) * 30;
      y += Math.sin(time * 11 + k * 3) * 30;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawRocks(ctx, field) {
  for (const rock of field.rocks) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.angle);
    ctx.fillStyle = '#6b6372';
    ctx.strokeStyle = '#2a2433';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    rock.shape.forEach((k, i) => {
      const a = (i / rock.shape.length) * Math.PI * 2;
      const x = Math.cos(a) * rock.radius * k;
      const y = Math.sin(a) * rock.radius * k;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 220, 190, 0.18)';
    ctx.beginPath();
    ctx.arc(-rock.radius * 0.25, -rock.radius * 0.25, rock.radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSite(ctx, site, world, time) {
  const art = bodyArt(site);
  if (art) {
    if (site.kind === 'nebula') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(art, site.x - art.width / 2, site.y - art.height / 2);
      ctx.globalCompositeOperation = 'source-over';
    } else {
      ctx.drawImage(art, site.x - art.width / 2, site.y - art.height / 2);
    }
    return;
  }
  if (site.kind === 'station') drawStation(ctx, site, time);
  else if (site.kind === 'derelict') drawDerelict(ctx, site, time);
  else if (site.kind === 'spire') drawSpire(ctx, site, time);
  else if (site.kind === 'gate') drawGate(ctx, site, time, world.mission.gateAwake);
}

function drawScanZone(ctx, site, ship, time) {
  const reach = site.radius + SCAN.reach;
  const d = Math.hypot(ship.x - site.x, ship.y - site.y);
  if (site.scanned || !KINDS[site.kind].scannable || d > reach + 420) return;
  ctx.save();
  ctx.setLineDash([10, 12]);
  ctx.lineDashOffset = -time * 20;
  ctx.strokeStyle = d < reach ? 'rgba(82, 230, 196, 0.55)' : 'rgba(82, 230, 196, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(site.x, site.y, reach, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawScanBeam(ctx, world, time) {
  const { scanner, ship } = world;
  if (!scanner.active || !scanner.site) return;
  const site = scanner.site;
  const r = site.radius + 14;
  // The beam: a fan from the skiff to the site.
  const a = Math.atan2(site.y - ship.y, site.x - ship.x);
  const spread = Math.asin(Math.min(1, r / Math.max(r + 1, Math.hypot(site.x - ship.x, site.y - ship.y))));
  const beam = ctx.createRadialGradient(ship.x, ship.y, 0, ship.x, ship.y, Math.hypot(site.x - ship.x, site.y - ship.y) + r);
  beam.addColorStop(0, 'rgba(82, 230, 196, 0.5)');
  beam.addColorStop(1, 'rgba(82, 230, 196, 0.06)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.arc(ship.x, ship.y, Math.hypot(site.x - ship.x, site.y - ship.y) + r * 0.2, a - spread, a + spread);
  ctx.closePath();
  ctx.fill();
  // A sweeping line across the body and the progress ring around it.
  const sweep = Math.sin(scanner.sweep * 5) * r * 0.9;
  ctx.save();
  ctx.beginPath();
  ctx.arc(site.x, site.y, r - 10, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(160, 255, 230, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(site.x - r, site.y + sweep);
  ctx.lineTo(site.x + r, site.y + sweep);
  ctx.stroke();
  ctx.fillStyle = 'rgba(82, 230, 196, 0.12)';
  ctx.fillRect(site.x - r, site.y + sweep, r * 2, r);
  ctx.restore();
  ctx.strokeStyle = 'rgba(82, 230, 196, 0.25)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(site.x, site.y, r + 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.teal;
  ctx.shadowColor = PALETTE.teal;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(site.x, site.y, r + 8, -Math.PI / 2, -Math.PI / 2 + scanner.progress * Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Pings rolling out from the ship.
  for (let i = 0; i < 3; i += 1) {
    const k = ((time * 1.4 + i / 3) % 1);
    ctx.strokeStyle = `rgba(82, 230, 196, ${0.5 * (1 - k)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 20 + k * 90, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawTrail(ctx, ship) {
  const trail = ship.trail;
  for (let i = 1; i < trail.length; i += 1) {
    ctx.strokeStyle = `rgba(255, 181, 74, ${(i / trail.length) * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
    ctx.lineTo(trail[i].x, trail[i].y);
    ctx.stroke();
  }
  if (trail.length) {
    ctx.strokeStyle = 'rgba(255, 181, 74, 0.35)';
    ctx.beginPath();
    ctx.moveTo(trail[trail.length - 1].x, trail[trail.length - 1].y);
    ctx.lineTo(ship.x, ship.y);
    ctx.stroke();
  }
}

function drawParticles(ctx, particles) {
  ctx.globalCompositeOperation = 'lighter';
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * (p.life / p.max)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

function drawTargetBrackets(ctx, site, time, zoom) {
  const r = site.radius + 22 + Math.sin(time * 4) * 3;
  const k = r * 0.35;
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 2.5 / zoom;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    ctx.beginPath();
    ctx.moveTo(site.x + sx * r, site.y + sy * (r - k));
    ctx.lineTo(site.x + sx * r, site.y + sy * r);
    ctx.lineTo(site.x + sx * (r - k), site.y + sy * r);
    ctx.stroke();
  }
}

function drawLabels(ctx, world, camera, w, h) {
  const { sector, ship } = world;
  ctx.textAlign = 'center';
  for (const site of sector.sites) {
    if (!site.revealed || site.kind === 'star') continue;
    if (!onScreen(camera, site.x, site.y, site.radius + 60, w, h)) continue;
    const p = worldToScreen(camera, site.x, site.y + site.radius + (site.kind === 'ringed' ? 34 : 20), w, h);
    const near = Math.hypot(ship.x - site.x, ship.y - site.y) < 900;
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = site.scanned ? PALETTE.teal : near ? PALETTE.ink : PALETTE.dim;
    ctx.fillText(site.name.toUpperCase(), p.x, p.y + 6);
    ctx.font = '11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.dim;
    const status = site.kind === 'gate' ? (world.mission.gateAwake ? 'AWAKE: FLY IN' : `DARK: ${world.mission.keys}/3 KEYS`) : site.scanned ? `SURVEYED: ${site.find.title}` : KINDS[site.kind].label;
    ctx.fillText(status, p.x, p.y + 21);
  }
}

function drawEdgePointer(ctx, camera, site, w, h, color, label) {
  const p = worldToScreen(camera, site.x, site.y, w, h);
  if (p.x > 0 && p.y > 0 && p.x < w && p.y < h) return;
  const cx = w / 2;
  const cy = h / 2;
  const a = Math.atan2(p.y - cy, p.x - cx);
  const margin = 46;
  const sx = Math.abs(Math.cos(a)) > 1e-6 ? (cx - margin) / Math.abs(Math.cos(a)) : Infinity;
  const sy = Math.abs(Math.sin(a)) > 1e-6 ? (cy - margin) / Math.abs(Math.sin(a)) : Infinity;
  const k = Math.min(sx, sy);
  let x = cx + Math.cos(a) * k;
  // Keep clear of the controls strip along the top edge and the panels in the top corners.
  let y = Math.max(86, cy + Math.sin(a) * k);
  if (y < 230 && (x < 330 || x > w - 330)) {
    if (x < 60 || x > w - 60) y = 240;
    else x = x < w / 2 ? 340 : w - 340;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-6, -9);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-6, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.fillText(label, x - Math.cos(a) * 30, y - Math.sin(a) * 26 + 4);
}

/** Draws the whole flight view for this frame. */
export function drawWorld(ctx, world, camera, w, h, time) {
  const { sector, ship } = world;
  const shakeX = world.shake ? Math.sin(time * 90) * world.shake * 0.5 : 0;
  const shakeY = world.shake ? Math.cos(time * 77) * world.shake * 0.5 : 0;
  drawSky(ctx, sector.seed, camera.x, camera.y, w, h, time);
  ctx.save();
  ctx.translate(w / 2 + shakeX, h / 2 + shakeY);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  ctx.strokeStyle = 'rgba(124, 198, 255, 0.12)';
  ctx.setLineDash([24, 18]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, sector.radius + 500, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const storm of sector.storms) if (onScreen(camera, storm.x, storm.y, storm.radius, w, h)) drawStorm(ctx, storm, time);
  const order = [...sector.sites].sort((a, b) => (a.kind === 'nebula' ? -1 : 0) - (b.kind === 'nebula' ? -1 : 0));
  for (const site of order) {
    if (!onScreen(camera, site.x, site.y, site.radius * 2.6, w, h)) continue;
    drawSite(ctx, site, world, time);
    drawScanZone(ctx, site, ship, time);
  }
  for (const field of sector.fields) if (onScreen(camera, field.x, field.y, field.radius + 30, w, h)) drawRocks(ctx, field);
  drawTrail(ctx, ship);
  drawScanBeam(ctx, world, time);
  drawParticles(ctx, world.particles);
  if (world.target) drawTargetBrackets(ctx, world.target, time, camera.zoom);
  if (!world.mission.result || world.mission.result.won === false) {
    drawSkiff(ctx, ship.x, ship.y, ship.angle, 1.6, { thrusting: ship.thrusting, braking: ship.braking, time });
  }
  ctx.restore();

  drawLabels(ctx, world, camera, w, h);
  const gate = sector.sites[1];
  if (world.target && world.target !== gate) {
    const d = Math.hypot(world.target.x - ship.x, world.target.y - ship.y);
    drawEdgePointer(ctx, camera, world.target, w, h, PALETTE.amber, `${Math.round(d)} u`);
  }
  const gd = Math.hypot(gate.x - ship.x, gate.y - ship.y);
  drawEdgePointer(ctx, camera, gate, w, h, world.mission.gateAwake ? PALETTE.teal : PALETTE.dim, `GATE ${Math.round(gd)} u`);
}
