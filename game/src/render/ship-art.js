// The Lantern skiff, drawn in code: a needle hull, two outrigger pods, a teal canopy and the amber
// lantern core the game is named for. Flame and retro jets show what the pilot is doing.
import { PALETTE } from '../config.js';

/** Draws the skiff at (x, y) pointing along `angle`. `state` carries thrusting, braking, turning and time. */
export function drawSkiff(ctx, x, y, angle, scale, state) {
  const t = state.time ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  if (state.thrusting) {
    const len = 26 + Math.sin(t * 60) * 5 + Math.sin(t * 37) * 3;
    const flame = ctx.createLinearGradient(-14, 0, -14 - len, 0);
    flame.addColorStop(0, '#fff6dc');
    flame.addColorStop(0.3, PALETTE.amber);
    flame.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-13, -4.5);
    ctx.quadraticCurveTo(-14 - len * 0.6, -3, -14 - len, 0);
    ctx.quadraticCurveTo(-14 - len * 0.6, 3, -13, 4.5);
    ctx.closePath();
    ctx.fill();
    // Pod burners.
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-13, side * 14 - 2);
      ctx.lineTo(-13 - len * 0.45, side * 14);
      ctx.lineTo(-13, side * 14 + 2);
      ctx.fill();
    }
  }
  if (state.braking) {
    ctx.fillStyle = 'rgba(124, 198, 255, 0.8)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(12, side * 4);
      ctx.lineTo(19 + Math.sin(t * 50) * 2, side * 10);
      ctx.lineTo(10, side * 6);
      ctx.fill();
    }
  }

  // Outrigger arms and pods.
  ctx.strokeStyle = '#8f98b4';
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, side * 4);
    ctx.lineTo(-6, side * 13);
    ctx.stroke();
    ctx.fillStyle = '#c4cbdc';
    ctx.strokeStyle = PALETTE.void;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-14, side * 14 - 3, 17, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.amber;
    ctx.fillRect(0, side * 14 - 1, 3, 2);
    ctx.strokeStyle = '#8f98b4';
    ctx.lineWidth = 2;
  }

  // Hull.
  const hull = ctx.createLinearGradient(0, -7, 0, 7);
  hull.addColorStop(0, '#f1f4fb');
  hull.addColorStop(0.55, '#b7bfd3');
  hull.addColorStop(1, '#6c7590');
  ctx.fillStyle = hull;
  ctx.strokeStyle = PALETTE.void;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(8, -5.5);
  ctx.lineTo(-9, -7);
  ctx.lineTo(-14, -4);
  ctx.lineTo(-14, 4);
  ctx.lineTo(-9, 7);
  ctx.lineTo(8, 5.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Canopy and lantern core.
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(9, -2.4);
  ctx.lineTo(6, 0);
  ctx.lineTo(9, 2.4);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = PALETTE.amber;
  ctx.shadowBlur = 12;
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(-4, 0, 3.4 + Math.sin(t * 4) * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.arc(-4, 0, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
