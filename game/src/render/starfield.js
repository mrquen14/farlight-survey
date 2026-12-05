// The sky behind the sector: a deep gradient, a faint galactic band and three layers of stars that
// slide at different speeds as the camera moves, so drift reads even in empty space.
import { PALETTE } from '../config.js';
import { createRng } from '../rng.js';

const TILE = 1024;
const LAYERS = [
  { parallax: 0.08, count: 220, size: [0.6, 1.2], alpha: [0.25, 0.6] },
  { parallax: 0.22, count: 120, size: [0.9, 1.6], alpha: [0.4, 0.8] },
  { parallax: 0.5, count: 45, size: [1.3, 2.3], alpha: [0.6, 1] },
];
const TINTS = ['#ffffff', '#ffffff', '#dfe8ff', '#ffe9c7', '#c9d8ff'];

let built = null;

function buildLayers(seed) {
  const rng = createRng(seed ^ 0x51a5);
  return LAYERS.map((layer) => {
    const stars = [];
    for (let i = 0; i < layer.count; i += 1) {
      stars.push({ x: rng.range(0, TILE), y: rng.range(0, TILE), s: rng.range(layer.size[0], layer.size[1]), a: rng.range(layer.alpha[0], layer.alpha[1]), tint: rng.pick(TINTS), tw: rng.range(0, 6.28) });
    }
    return { ...layer, stars };
  });
}

/** Paints the sky for a camera at (camX, camY), in screen space. */
export function drawSky(ctx, seed, camX, camY, width, height, time) {
  if (!built || built.seed !== seed) built = { seed, layers: buildLayers(seed) };
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, PALETTE.deep);
  bg.addColorStop(0.55, PALETTE.void);
  bg.addColorStop(1, '#0a0b1c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // A faint band of the galaxy, sliding very slowly.
  ctx.save();
  ctx.translate(width / 2 - camX * 0.03, height / 2 - camY * 0.03);
  ctx.rotate(-0.42);
  const band = ctx.createLinearGradient(0, -260, 0, 260);
  band.addColorStop(0, 'rgba(120, 100, 200, 0)');
  band.addColorStop(0.5, 'rgba(120, 110, 210, 0.09)');
  band.addColorStop(1, 'rgba(120, 100, 200, 0)');
  ctx.fillStyle = band;
  ctx.fillRect(-width * 2, -260, width * 4, 520);
  ctx.restore();

  for (const layer of built.layers) {
    const ox = ((-camX * layer.parallax) % TILE + TILE) % TILE;
    const oy = ((-camY * layer.parallax) % TILE + TILE) % TILE;
    for (let tx = ox - TILE; tx < width; tx += TILE) {
      for (let ty = oy - TILE; ty < height; ty += TILE) {
        for (const star of layer.stars) {
          const x = tx + star.x;
          const y = ty + star.y;
          if (x < -3 || y < -3 || x > width + 3 || y > height + 3) continue;
          ctx.globalAlpha = star.a * (0.8 + 0.2 * Math.sin(time * 1.3 + star.tw));
          ctx.fillStyle = star.tint;
          ctx.fillRect(x, y, star.s, star.s);
        }
      }
    }
  }
  ctx.globalAlpha = 1;
}
