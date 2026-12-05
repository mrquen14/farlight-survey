// Shared pieces of the cockpit interface: bevelled panels, gauges, labels and key caps.
import { PALETTE } from '../config.js';

export const FONT = '"Segoe UI", "Helvetica Neue", system-ui, sans-serif';
export const MONO = '"Cascadia Mono", "Consolas", "SF Mono", monospace';

/** A panel with clipped corners, a thin sky-blue edge and a header strip when `title` is given. */
export function panel(ctx, x, y, w, h, title) {
  const c = 10;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + c);
  ctx.closePath();
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = 'rgba(124, 198, 255, 0.08)';
    ctx.fillRect(x + 1, y + 1, w - 2, 24);
    ctx.font = `700 11px ${FONT}`;
    ctx.fillStyle = PALETTE.sky;
    ctx.textAlign = 'left';
    ctx.fillText(spaced(title), x + 14, y + 17);
  }
  ctx.restore();
}

/** Letter-spaced caps, the interface's label style. */
export function spaced(text) {
  return text.toUpperCase().split('').join(' ');
}

/** A labelled gauge: name on the left, value on the right, segmented bar beneath. */
export function gauge(ctx, x, y, w, label, value, max, color, readout) {
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(spaced(label), x, y);
  ctx.textAlign = 'right';
  ctx.font = `700 13px ${MONO}`;
  ctx.fillStyle = color;
  ctx.fillText(readout, x + w, y);
  const segs = 20;
  const gap = 2;
  const sw = (w - gap * (segs - 1)) / segs;
  const filled = Math.max(0, Math.min(1, value / max)) * segs;
  for (let i = 0; i < segs; i += 1) {
    const k = Math.max(0, Math.min(1, filled - i));
    ctx.fillStyle = 'rgba(138, 148, 179, 0.18)';
    ctx.fillRect(x + i * (sw + gap), y + 6, sw, 8);
    if (k > 0) {
      ctx.fillStyle = color;
      ctx.fillRect(x + i * (sw + gap), y + 6, sw * k, 8);
    }
  }
}

/** A small key cap, such as [SPACE], drawn inline; returns its width. */
export function keyCap(ctx, x, y, text) {
  ctx.font = `700 11px ${MONO}`;
  const w = ctx.measureText(text).width + 12;
  ctx.strokeStyle = PALETTE.dim;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y - 13, w, 18, 4);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.fillText(text, x + 6, y);
  return w;
}

/** A line of key caps and their meanings, centred on x. */
export function keyLegend(ctx, cx, y, items) {
  ctx.font = `12px ${FONT}`;
  let width = 0;
  const parts = items.map(([key, meaning]) => {
    ctx.font = `700 11px ${MONO}`;
    const kw = ctx.measureText(key).width + 12;
    ctx.font = `12px ${FONT}`;
    const mw = ctx.measureText(meaning).width;
    width += kw + 6 + mw + 18;
    return { key, meaning, kw, mw };
  });
  let x = cx - width / 2;
  for (const part of parts) {
    keyCap(ctx, x, y, part.key);
    x += part.kw + 6;
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.textAlign = 'left';
    ctx.fillText(part.meaning, x, y);
    x += part.mw + 18;
  }
}

/** Wraps text into lines no wider than `maxWidth` in the current font. */
export function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** A diamond, the mark of a Lantern Key: filled when held. */
export function keyDiamond(ctx, x, y, size, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size * 0.75, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size * 0.75, y);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = PALETTE.amber;
    ctx.shadowColor = PALETTE.amber;
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    ctx.strokeStyle = PALETTE.faint;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}
