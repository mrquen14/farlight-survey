// Sites drawn live because they move or change: the spinning waystation, the tumbling derelict, the
// key spires (lit until their key is taken) and the Farlight Gate, dark until all three keys wake it.
import { PALETTE } from '../config.js';

export function drawStation(ctx, site, time) {
  const r = site.radius;
  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.rotate(time * 0.4);
  ctx.strokeStyle = '#cfd7ea';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 7, Math.sin(a) * 7);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8edf7';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    ctx.fillStyle = (Math.floor(time * 2) + i) % 4 === 0 ? PALETTE.teal : '#5a6585';
    ctx.fillRect(Math.cos(a) * r - 2, Math.sin(a) * r - 2, 4, 4);
  }
  ctx.restore();
}

export function drawDerelict(ctx, site, time) {
  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.rotate(site.tilt + time * site.spin);
  ctx.fillStyle = '#6f7891';
  ctx.strokeStyle = '#1a2038';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(26, -3);
  ctx.lineTo(10, -9);
  ctx.lineTo(-6, -8);
  ctx.lineTo(-10, -14);
  ctx.lineTo(-16, -12);
  ctx.lineTo(-13, -4);
  ctx.lineTo(-22, 2);
  ctx.lineTo(-12, 9);
  ctx.lineTo(4, 8);
  ctx.lineTo(9, 3);
  ctx.lineTo(18, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#3b4360';
  ctx.beginPath();
  ctx.moveTo(-8, -2);
  ctx.lineTo(12, -2);
  ctx.moveTo(-2, 4);
  ctx.lineTo(6, -6);
  ctx.stroke();
  if (Math.sin(time * 5) > 0.3 && !site.scanned) {
    ctx.fillStyle = PALETTE.amber;
    ctx.shadowColor = PALETTE.amber;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(-14, -11, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

export function drawSpire(ctx, site, time) {
  const lit = !site.scanned;
  ctx.save();
  ctx.translate(site.x, site.y);
  if (lit) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 110);
    glow.addColorStop(0, `rgba(255, 181, 74, ${0.35 + Math.sin(time * 2) * 0.08})`);
    glow.addColorStop(1, 'rgba(255, 181, 74, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 110, 0, Math.PI * 2);
    ctx.fill();
  }
  // A floating rock base and a six-sided obelisk.
  ctx.fillStyle = '#2c2f45';
  ctx.strokeStyle = '#11142a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-26, 10);
  ctx.lineTo(-14, 26);
  ctx.lineTo(12, 28);
  ctx.lineTo(27, 12);
  ctx.lineTo(18, 4);
  ctx.lineTo(-18, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3a3f5e';
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.lineTo(10, -26);
  ctx.lineTo(9, 8);
  ctx.lineTo(-9, 8);
  ctx.lineTo(-10, -26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = lit ? PALETTE.amber : '#59607f';
  ctx.lineWidth = 1.6;
  if (lit) {
    ctx.shadowColor = PALETTE.amber;
    ctx.shadowBlur = 8;
  }
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.lineTo(0, 2);
  ctx.moveTo(-5, -20);
  ctx.lineTo(5, -14);
  ctx.moveTo(-5, -8);
  ctx.lineTo(5, -2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  const lift = site.scannedAt === undefined ? Infinity : time - site.scannedAt;
  if (!lit && lift < 3) {
    // Just surveyed: the key-stone rises out of the spire in a column of light and fades.
    const k = lift / 3;
    const rise = -50 - lift * 60;
    const column = ctx.createLinearGradient(0, rise, 0, -30);
    column.addColorStop(0, 'rgba(255, 181, 74, 0)');
    column.addColorStop(1, `rgba(255, 181, 74, ${0.5 * (1 - k)})`);
    ctx.fillStyle = column;
    ctx.fillRect(-10, rise, 20, -30 - rise);
    ctx.globalAlpha = 1 - k;
    ctx.fillStyle = '#ffe3a8';
    ctx.shadowColor = PALETTE.amber;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.moveTo(0, rise - 12);
    ctx.lineTo(9, rise);
    ctx.lineTo(0, rise + 12);
    ctx.lineTo(-9, rise);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
  if (lit) {
    // The key-stone, hovering above the tip.
    const bob = Math.sin(time * 2.4) * 3;
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.moveTo(0, -58 + bob);
    ctx.lineTo(6, -50 + bob);
    ctx.lineTo(0, -42 + bob);
    ctx.lineTo(-6, -50 + bob);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawGate(ctx, site, time, awake) {
  const r = site.radius;
  ctx.save();
  ctx.translate(site.x, site.y);
  if (awake) {
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.95);
    core.addColorStop(0, 'rgba(255, 245, 220, 0.95)');
    core.addColorStop(0.35, 'rgba(82, 230, 196, 0.55)');
    core.addColorStop(1, 'rgba(82, 230, 196, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 181, 74, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.3 + 0.2 * i) + Math.sin(time * 3 + i) * 4, time * (1 + i * 0.3), time * (1 + i * 0.3) + 4);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(20, 24, 48, 0.7)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
  }
  // Twelve segments of the ring; three sockets hold the keys.
  const segments = 12;
  for (let i = 0; i < segments; i += 1) {
    const a0 = (i / segments) * Math.PI * 2 + time * 0.05;
    const a1 = a0 + (Math.PI * 2) / segments - 0.08;
    ctx.strokeStyle = awake ? (i % 2 ? PALETTE.amber : PALETTE.teal) : i % 4 === 0 ? '#59607f' : '#3a3f5e';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, r, a0, a1);
    ctx.stroke();
  }
  ctx.restore();
}
