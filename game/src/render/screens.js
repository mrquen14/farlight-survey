// Full screens around the flight: the title, the pause overlay and the end-of-survey report.
import { PALETTE, TITLE } from '../config.js';
import { drawSky } from './starfield.js';
import { bodyArt } from './body-art.js';
import { drawSkiff } from './ship-art.js';
import { drawSectorMap } from './sector-map.js';
import { panel, keyLegend, spaced, FONT, MONO, keyDiamond } from './ui-kit.js';
import { describeEffects } from '../discoveries.js';

const HERO = { id: 9001, kind: 'ringed', radius: 170, x: -1, y: -0.4, seed: 77123, tilt: -0.35, colors: ['#ecd8a8', '#a7824f'] };
const MOON = { id: 9002, kind: 'ocean', radius: 46, x: -1, y: -1, seed: 4411, tilt: 0.2, colors: ['#2c7fc7', '#5cc48d'] };

function bigTitle(ctx, text, x, y, size, color) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.shadowColor = 'rgba(255, 181, 74, 0.45)';
  ctx.shadowBlur = 24;
  ctx.fillText(spaced(text), x, y);
  ctx.shadowBlur = 0;
}

/** The title screen: a ringed world, the skiff on its way out, the brief and the controls. */
export function drawTitle(ctx, w, h, time, info) {
  drawSky(ctx, info.seed, time * 40, time * 12, w, h, time);
  const hero = bodyArt(HERO);
  ctx.drawImage(hero, w * 0.78 - hero.width / 2, h * 0.36 - hero.height / 2);
  const moon = bodyArt(MOON);
  ctx.drawImage(moon, w * 0.6 - moon.width / 2, h * 0.16 - moon.height / 2);
  const sx = w * 0.62 + Math.sin(time * 0.5) * 20;
  const sy = h * 0.5 + Math.cos(time * 0.4) * 10;
  ctx.strokeStyle = 'rgba(255, 181, 74, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx - 150, sy + 110);
  ctx.quadraticCurveTo(sx - 90, sy + 60, sx - 40, sy + 24);
  ctx.stroke();
  drawSkiff(ctx, sx, sy, -0.55, 2.6, { thrusting: true, time });

  const cx = w * 0.32;
  bigTitle(ctx, TITLE, cx, h * 0.24, 54, PALETTE.ink);
  ctx.font = `600 17px ${FONT}`;
  ctx.fillStyle = PALETTE.amber;
  ctx.textAlign = 'center';
  ctx.fillText('A seeded sector. Three Lantern Keys. One gate at the rim.', cx, h * 0.24 + 42);

  const px = cx - 270;
  const py = h * 0.24 + 70;
  panel(ctx, px, py, 540, 200, 'Your survey');
  const brief = [
    ['Fly', 'Thrust and drift: what you burn you keep. Brake before you arrive.'],
    ['Scan', 'Slow down inside a dashed ring and press SPACE. Finds go in the log.'],
    ['Route', 'Fuel, hull and days run out. Ice, gas giants and waystations refuel.'],
    ['Wake', 'Derelicts chart new sites. Spires hold the keys. Three keys light the gate.'],
  ];
  brief.forEach(([head, text], i) => {
    const ly = py + 52 + i * 38;
    ctx.textAlign = 'left';
    ctx.font = `800 13px ${FONT}`;
    ctx.fillStyle = PALETTE.teal;
    ctx.fillText(spaced(head), px + 16, ly);
    ctx.font = `14px ${FONT}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(text, px + 80, ly);
  });

  const by = py + 230;
  ctx.textAlign = 'center';
  ctx.font = `800 20px ${FONT}`;
  ctx.fillStyle = Math.sin(time * 3) > -0.3 ? PALETTE.amber : PALETTE.amberDeep;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', cx, by);
  ctx.font = `700 14px ${MONO}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`SECTOR ${String(info.seed).padStart(4, '0')}   ·   BEST ${info.best.toLocaleString('en-US')}`, cx, by + 30);
  keyLegend(ctx, cx, by + 62, [['N', 'new sector'], ['W/A/S/D', 'fly'], ['SPACE', 'scan'], ['M', 'chart'], ['P', 'pause']]);
}

export function drawPause(ctx, w, h) {
  ctx.fillStyle = 'rgba(4, 6, 14, 0.72)';
  ctx.fillRect(0, 0, w, h);
  bigTitle(ctx, 'Paused', w / 2, h * 0.3, 48, PALETTE.ink);
  const pw = 520;
  const px = w / 2 - pw / 2;
  const py = h * 0.36;
  panel(ctx, px, py, pw, 250, 'Controls');
  const rows = [
    ['W / ↑', 'Main engine'], ['S / ↓', 'Retro jets: brake against your drift'], ['A D / ← →', 'Turn'],
    ['SPACE / E', 'Scan the site in reach'], ['Hold left mouse', 'Fly toward the cursor'], ['Right-click', 'Plot a course to a site'],
    ['M', 'Sector chart (click to plot)'], ['Wheel', 'Zoom'],
  ];
  rows.forEach(([key, text], i) => {
    const ly = py + 50 + i * 25;
    ctx.textAlign = 'left';
    ctx.font = `700 13px ${MONO}`;
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText(key, px + 18, ly);
    ctx.font = `14px ${FONT}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(text, px + 180, ly);
  });
  keyLegend(ctx, w / 2, py + 284, [['P / ESC', 'resume'], ['R', 'restart sector'], ['Q', 'title']]);
}

/** The survey report: how it ended, the score, the route flown and the best finds. */
export function drawEnd(ctx, world, w, h, time, info) {
  ctx.fillStyle = 'rgba(4, 6, 14, 0.8)';
  ctx.fillRect(0, 0, w, h);
  const { mission } = world;
  const won = mission.result.won;
  bigTitle(ctx, mission.result.title, w / 2, 86, 50, won ? PALETTE.amber : PALETTE.coral);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.fillText(mission.result.reason, w / 2, 122);

  // Left: the route flown on the sector chart.
  const mapR = Math.min(220, h * 0.32);
  const mx = w / 2 - 300;
  const my = 150 + mapR + 20;
  panel(ctx, mx - mapR - 14, 150, mapR * 2 + 28, mapR * 2 + 54, `Route · sector ${String(world.seed).padStart(4, '0')}`);
  drawSectorMap(ctx, world, mx, my + 10, mapR / (world.sector.radius + 500), false);

  // Right: score and finds.
  const rx = w / 2 - 40;
  const rw = 400;
  panel(ctx, rx, 150, rw, 176, 'Survey score');
  const s = info.score;
  const rows = [['Data gathered', s.data], [`Lantern keys (${mission.keys})`, s.keys], ['Gate bonus (days + fuel)', s.win]];
  rows.forEach(([label, value], i) => {
    const ly = 196 + i * 26;
    ctx.textAlign = 'left';
    ctx.font = `14px ${FONT}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(label, rx + 16, ly);
    ctx.textAlign = 'right';
    ctx.font = `700 15px ${MONO}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(value.toLocaleString('en-US'), rx + rw - 16, ly);
  });
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.beginPath();
  ctx.moveTo(rx + 16, 270);
  ctx.lineTo(rx + rw - 16, 270);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = `800 16px ${FONT}`;
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(info.newBest ? 'TOTAL · NEW BEST' : 'TOTAL', rx + 16, 300);
  ctx.textAlign = 'right';
  ctx.font = `800 26px ${MONO}`;
  ctx.fillText(s.total.toLocaleString('en-US'), rx + rw - 16, 302);
  ctx.textAlign = 'left';
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`Best ${info.best.toLocaleString('en-US')}  ·  ${mission.finds} sites surveyed  ·  day ${Math.ceil(mission.elapsed)}`, rx + 16, 318);
  for (let k = 0; k < 3; k += 1) keyDiamond(ctx, rx + rw - 90 + k * 22, 172, 7, k < mission.keys);

  const finds = mission.log.filter((e) => e.find?.title).slice(0, 5);
  panel(ctx, rx, 340, rw, 34 + finds.length * 34, 'Latest finds');
  finds.forEach((entry, i) => {
    const ly = 380 + i * 34;
    ctx.textAlign = 'left';
    ctx.fillStyle = entry.find.color;
    ctx.fillRect(rx + 14, ly - 13, 3, 26);
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(entry.title, rx + 26, ly);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(entry.site, rx + 26, ly + 15);
    const tag = describeEffects(entry.find)[0];
    if (tag) {
      ctx.textAlign = 'right';
      ctx.font = `700 12px ${FONT}`;
      ctx.fillStyle = tag.color;
      ctx.fillText(tag.text, rx + rw - 16, ly);
    }
  });
  keyLegend(ctx, w / 2, h - 30, [['R / CLICK', 'fly this sector again'], ['N', 'new sector'], ['Q', 'title']]);
}
