// Paints each planet, nebula and star once into its own small canvas, lit from the home star, and keeps
// it: craters, bands, continents, ice cracks, lava seams and rings all come from the site's seed.
import { createRng } from '../rng.js';

const cache = new Map();

function makeCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v + amount * (amount > 0 ? 255 - v : v))));
  return `rgb(${ch((n >> 16) & 255)}, ${ch((n >> 8) & 255)}, ${ch(n & 255)})`;
}

function withAlpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

function paintCraters(ctx, r, rng, base) {
  for (let i = 0; i < 16; i += 1) {
    const a = rng.range(0, Math.PI * 2);
    const d = Math.sqrt(rng.next()) * r * 0.85;
    const cr = rng.range(r * 0.05, r * 0.17);
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d;
    ctx.fillStyle = shade(base, -0.28);
    ctx.beginPath();
    ctx.arc(x, y, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(base, 0.12);
    ctx.beginPath();
    ctx.arc(x - cr * 0.18, y - cr * 0.18, cr * 0.72, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintBands(ctx, r, rng, light, dark) {
  const bands = rng.int(7, 11);
  for (let i = 0; i < bands; i += 1) {
    const y0 = -r + (i / bands) * r * 2;
    const h = (r * 2) / bands;
    ctx.fillStyle = i % 2 ? withAlpha(dark, rng.range(0.25, 0.6)) : withAlpha(light, rng.range(0.2, 0.5));
    ctx.beginPath();
    ctx.moveTo(-r, y0);
    for (let x = -r; x <= r; x += r / 8) ctx.lineTo(x, y0 + Math.sin(x / r * 5 + i) * h * 0.25);
    for (let x = r; x >= -r; x -= r / 8) ctx.lineTo(x, y0 + h + Math.sin(x / r * 4 + i * 2) * h * 0.25);
    ctx.closePath();
    ctx.fill();
  }
  // A great storm eye.
  const sx = rng.range(-r * 0.4, r * 0.4);
  const sy = rng.range(-r * 0.45, r * 0.45);
  ctx.fillStyle = withAlpha(dark, 0.75);
  ctx.beginPath();
  ctx.ellipse(sx, sy, r * 0.2, r * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = withAlpha(light, 0.7);
  ctx.beginPath();
  ctx.ellipse(sx, sy, r * 0.11, r * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();
}

function paintContinents(ctx, r, rng, land) {
  for (let c = 0; c < 5; c += 1) {
    const cx = rng.range(-r * 0.7, r * 0.7);
    const cy = rng.range(-r * 0.7, r * 0.7);
    ctx.fillStyle = land;
    for (let k = 0; k < 7; k += 1) {
      ctx.beginPath();
      ctx.arc(cx + rng.range(-r * 0.22, r * 0.22), cy + rng.range(-r * 0.16, r * 0.16), rng.range(r * 0.07, r * 0.2), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineCap = 'round';
  for (let w = 0; w < 9; w += 1) {
    ctx.lineWidth = rng.range(r * 0.03, r * 0.07);
    const y = rng.range(-r * 0.85, r * 0.85);
    const x = rng.range(-r, r * 0.4);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + r * 0.3, y - r * 0.08, x + rng.range(r * 0.4, r * 0.8), y + rng.range(-r * 0.05, r * 0.05));
    ctx.stroke();
  }
}

function paintCracks(ctx, r, rng, color, width, glow) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = r * 0.15;
  }
  for (let i = 0; i < 9; i += 1) {
    let x = rng.range(-r, r);
    let y = rng.range(-r, r);
    let a = rng.range(0, Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s += 1) {
      a += rng.range(-0.8, 0.8);
      x += Math.cos(a) * r * 0.18;
      y += Math.sin(a) * r * 0.18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
}

function paintRing(ctx, r, colors, front, tilt) {
  ctx.save();
  ctx.rotate(tilt);
  for (let i = 0; i < 5; i += 1) {
    ctx.strokeStyle = withAlpha(i % 2 ? colors[1] : colors[0], 0.55 - i * 0.06);
    ctx.lineWidth = r * 0.09;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * (1.45 + i * 0.13), r * (0.36 + i * 0.035), 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** The lit sphere of a planet: its surface, then night side and atmosphere, all clipped to the disc. */
function paintPlanet(site) {
  const r = site.radius;
  const ringed = site.kind === 'ringed';
  const size = Math.ceil(r * (ringed ? 4.4 : 2.8));
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const rng = createRng(site.seed);
  const [c0, c1] = site.colors;
  const light = Math.atan2(-site.y, -site.x);
  ctx.translate(size / 2, size / 2);

  // Atmosphere halo.
  const haloColor = site.kind === 'lava' ? c1 : c0;
  const halo = ctx.createRadialGradient(0, 0, r * 0.9, 0, 0, r * 1.35);
  halo.addColorStop(0, withAlpha(haloColor.startsWith('#') ? haloColor : '#ffffff', 0.35));
  halo.addColorStop(1, withAlpha(haloColor, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
  ctx.fill();

  if (ringed) paintRing(ctx, r, site.colors, false, site.tilt);

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  const base = ctx.createRadialGradient(Math.cos(light) * r * 0.4, Math.sin(light) * r * 0.4, r * 0.1, 0, 0, r);
  base.addColorStop(0, shade(c0, 0.15));
  base.addColorStop(1, site.kind === 'lava' ? c0 : shade(c0, -0.2));
  ctx.fillStyle = base;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.save();
  ctx.rotate(site.tilt * 0.6);
  switch (site.kind) {
    case 'rocky': paintCraters(ctx, r, rng, c0); break;
    case 'ice':
      paintCracks(ctx, r, rng, withAlpha(c1, 0.7), r * 0.035, false);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.92, r * 0.6, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'gas': case 'ringed': paintBands(ctx, r, rng, shade(c0, 0.25), c1); break;
    case 'lava':
      paintCracks(ctx, r, rng, c1, r * 0.07, true);
      paintCraters(ctx, r * 0.9, rng, c0);
      break;
    case 'ocean': paintContinents(ctx, r, rng, c1); break;
    default: break;
  }
  ctx.restore();
  // Night side: a soft terminator facing away from the home star.
  const night = ctx.createLinearGradient(Math.cos(light) * r, Math.sin(light) * r, -Math.cos(light) * r, -Math.sin(light) * r);
  night.addColorStop(0, 'rgba(4, 6, 16, 0)');
  night.addColorStop(0.45, 'rgba(4, 6, 16, 0.12)');
  night.addColorStop(0.75, 'rgba(4, 6, 16, 0.7)');
  night.addColorStop(1, 'rgba(4, 6, 16, 0.92)');
  ctx.fillStyle = night;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();

  // Lit rim on the day side.
  ctx.strokeStyle = withAlpha(site.kind === 'lava' ? c1 : '#ffffff', 0.45);
  ctx.lineWidth = Math.max(1.5, r * 0.035);
  ctx.beginPath();
  ctx.arc(0, 0, r - 0.5, light - 1.2, light + 1.2);
  ctx.stroke();

  if (ringed) paintRing(ctx, r, site.colors, true, site.tilt);
  return canvas;
}

function paintNebula(site) {
  const r = site.radius;
  const size = Math.ceil(r * 2.6);
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const rng = createRng(site.seed);
  ctx.translate(size / 2, size / 2);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i += 1) {
    const a = rng.range(0, Math.PI * 2);
    const d = Math.sqrt(rng.next()) * r * 0.75;
    const br = rng.range(r * 0.25, r * 0.6);
    const color = i % 3 === 0 ? site.colors[1] : site.colors[0];
    const g = ctx.createRadialGradient(Math.cos(a) * d, Math.sin(a) * d, 0, Math.cos(a) * d, Math.sin(a) * d, br);
    g.addColorStop(0, withAlpha(color, 0.16));
    g.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-size / 2, -size / 2, size, size);
  }
  for (let i = 0; i < 40; i += 1) {
    ctx.fillStyle = `rgba(255, 255, 255, ${rng.range(0.3, 0.9)})`;
    const a = rng.range(0, Math.PI * 2);
    const d = Math.sqrt(rng.next()) * r * 0.9;
    ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1.6, 1.6);
  }
  return canvas;
}

function paintStar(site) {
  const r = site.radius;
  const size = Math.ceil(r * 5);
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  ctx.translate(size / 2, size / 2);
  const corona = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 2.5);
  corona.addColorStop(0, 'rgba(255, 186, 90, 0.55)');
  corona.addColorStop(0.4, 'rgba(255, 140, 60, 0.18)');
  corona.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = corona;
  ctx.fillRect(-size / 2, -size / 2, size, size);
  const body = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
  body.addColorStop(0, '#fffbea');
  body.addColorStop(0.6, '#ffe08a');
  body.addColorStop(1, '#ff9a3c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  const rng = createRng(site.seed);
  ctx.fillStyle = 'rgba(255, 170, 60, 0.35)';
  for (let i = 0; i < 30; i += 1) {
    const a = rng.range(0, Math.PI * 2);
    const d = Math.sqrt(rng.next()) * r * 0.85;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, rng.range(3, 10), 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

/** The cached picture of a site, or null for sites drawn live (stations, derelicts, spires, the gate). */
export function bodyArt(site) {
  if (cache.has(site.id + ':' + site.seed)) return cache.get(site.id + ':' + site.seed);
  let art = null;
  if (site.kind === 'nebula') art = paintNebula(site);
  else if (site.kind === 'star') art = paintStar(site);
  else if (['rocky', 'ice', 'gas', 'lava', 'ocean', 'ringed'].includes(site.kind)) art = paintPlanet(site);
  cache.set(site.id + ':' + site.seed, art);
  return art;
}

export function clearArtCache() {
  cache.clear();
}

export { withAlpha };
