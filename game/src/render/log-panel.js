// The discovery log: every completed scan, newest first, stamped with the survey day and its effects.
import { PALETTE } from '../config.js';
import { describeEffects } from '../discoveries.js';
import { panel, FONT, MONO } from './ui-kit.js';

const ROW = 52;

/** Draws the log panel at the top right; `rows` limits how many entries fit. */
export function drawLogPanel(ctx, world, w, rows = 6) {
  const log = world.mission.log;
  const pw = 300;
  const x = w - pw - 16;
  const y = 16;
  const shown = log.slice(0, rows);
  const ph = 34 + Math.max(1, shown.length) * ROW + 6;
  panel(ctx, x, y, pw, ph, `Discovery log · ${world.mission.finds} found`);
  ctx.textAlign = 'left';
  if (shown.length === 0) {
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText('Nothing logged yet. Scan a world.', x + 14, y + 58);
    return;
  }
  shown.forEach((entry, i) => {
    const ry = y + 34 + i * ROW;
    const color = entry.find?.color ?? PALETTE.ink;
    const fresh = i === 0 && world.card ? 0.12 : 0;
    if (fresh) {
      ctx.fillStyle = `rgba(82, 230, 196, ${fresh})`;
      ctx.fillRect(x + 2, ry - 2, pw - 4, ROW - 2);
    }
    ctx.fillStyle = color;
    ctx.fillRect(x + 12, ry + 4, 3, ROW - 12);
    ctx.font = `700 11px ${MONO}`;
    ctx.fillStyle = PALETTE.faint;
    ctx.fillText(`D${String(entry.day).padStart(3, '0')}`, x + 22, ry + 15);
    ctx.font = `700 14px ${FONT}`;
    ctx.fillStyle = color;
    ctx.fillText(entry.title, x + 62, ry + 15);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(entry.site, x + 22, ry + 31);
    let tx = x + 22;
    ctx.font = `600 11px ${FONT}`;
    const tags = entry.find?.title ? describeEffects(entry.find) : [];
    if (entry.revealed?.length && !entry.find?.chart) tags.push({ text: `${entry.revealed[0]} found`, color: PALETTE.violet });
    for (const tag of tags) {
      const tw = ctx.measureText(tag.text).width;
      if (tx + tw > x + pw - 10) break;
      ctx.fillStyle = tag.color;
      ctx.fillText(tag.text, tx, ry + 45);
      tx += tw + 12;
    }
  });
}
