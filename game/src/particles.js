// Short-lived sparks: engine exhaust, retro puffs, impact sparks and the burst when a find lands.
import { PALETTE } from './config.js';

export function createParticles() {
  return [];
}

function emit(list, rng, x, y, vx, vy, life, size, color) {
  if (list.length > 600) list.shift();
  list.push({ x, y, vx, vy, life, max: life, size, color, seed: rng.next() });
}

/** Flame from the main engine, thrown backwards from the nozzle on top of the ship's own drift. */
export function emitExhaust(list, rng, ship) {
  const back = ship.angle + Math.PI;
  for (let i = 0; i < 2; i += 1) {
    const spread = rng.range(-0.28, 0.28);
    const speed = rng.range(120, 220);
    const nx = ship.x + Math.cos(back) * 15;
    const ny = ship.y + Math.sin(back) * 15;
    emit(list, rng, nx, ny, ship.vx + Math.cos(back + spread) * speed, ship.vy + Math.sin(back + spread) * speed, rng.range(0.25, 0.5), rng.range(2, 4.5), i === 0 ? PALETTE.amber : '#ffe2a8');
  }
}

/** Cold-gas puffs out of the nose when the retro jets brake. */
export function emitRetro(list, rng, ship) {
  const speed = Math.hypot(ship.vx, ship.vy) || 1;
  const fx = ship.vx / speed;
  const fy = ship.vy / speed;
  for (const side of [-1, 1]) {
    const a = Math.atan2(fy, fx) + side * 0.5;
    emit(list, rng, ship.x + fx * 10, ship.y + fy * 10, ship.vx + Math.cos(a) * 90, ship.vy + Math.sin(a) * 90, rng.range(0.2, 0.35), rng.range(1.5, 3), PALETTE.sky);
  }
}

export function emitSparks(list, rng, x, y, count, color = PALETTE.coral) {
  for (let i = 0; i < count; i += 1) {
    const a = rng.range(0, Math.PI * 2);
    const s = rng.range(40, 190);
    emit(list, rng, x, y, Math.cos(a) * s, Math.sin(a) * s, rng.range(0.3, 0.8), rng.range(1.5, 3.5), color);
  }
}

/** The ring of light thrown off a site when a scan completes. */
export function emitFindBurst(list, rng, site, color) {
  const count = 46;
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + rng.range(-0.05, 0.05);
    const s = rng.range(90, 170);
    const r = site.radius + 6;
    emit(list, rng, site.x + Math.cos(a) * r, site.y + Math.sin(a) * r, Math.cos(a) * s, Math.sin(a) * s, rng.range(0.7, 1.3), rng.range(2, 4), color);
  }
}

export function updateParticles(list, dt) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 1.6 * dt;
    p.vy *= 1 - 1.6 * dt;
  }
}
