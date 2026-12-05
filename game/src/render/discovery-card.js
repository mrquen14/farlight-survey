// The card that lands when a scan completes: a portrait of the site, what was found, what it means for
// the route, and what it revealed on the chart.
import { PALETTE } from '../config.js';
import { KINDS } from '../sector.js';
import { describeEffects } from '../discoveries.js';
import { bodyArt } from './body-art.js';
import { drawStation, drawDerelict, drawSpire } from './structures.js';
import { panel, wrapText, FONT, keyDiamond } from './ui-kit.js';

function portrait(ctx, site, x, y, size, time) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();
  ctx.fillStyle = '#050812';
  ctx.fillRect(x, y, size, size);
  const art = bodyArt(site);
  if (art) {
    const span = site.kind === 'ringed' ? site.radius * 3.4 : site.kind === 'nebula' ? site.radius * 2.2 : site.radius * 2.5;
    const k = size / span;
    ctx.drawImage(art, x + size / 2 - (art.width * k) / 2, y + size / 2 - (art.height * k) / 2, art.width * k, art.height * k);
  } else {
    ctx.translate(x + size / 2, y + size / 2 + (site.kind === 'spire' ? 12 : 0));
    ctx.scale(1.5, 1.5);
    const local = { ...site, x: 0, y: 0, scanned: false };
    if (site.kind === 'station') drawStation(ctx, local, time);
    else if (site.kind === 'derelict') drawDerelict(ctx, local, time);
    else if (site.kind === 'spire') drawSpire(ctx, local, time);
  }
  ctx.restore();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
}

/** Draws the current discovery card, sliding in and fading out with its age. */
export function drawDiscoveryCard(ctx, world, w, h, time) {
  const card = world.card;
  if (!card) return;
  const { site, find, revealed, age } = card;
  const enter = Math.min(1, age * 4);
  const ease = 1 - (1 - enter) ** 3;
  const alpha = Math.min(1, (4.2 - age) * 2);
  const cw = 500;
  const ch = 150;
  const x = w / 2 - cw / 2;
  // Drops in under the controls strip, clear of the ship at the centre of the screen.
  const y = 54 - (1 - ease) * 40;
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  // A flash of the find's colour as it lands.
  if (age < 0.5) {
    ctx.fillStyle = find.color;
    ctx.globalAlpha = (0.5 - age) * 0.25;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = Math.max(0, alpha);
  }
  panel(ctx, x, y, cw, ch, find.key ? `Lantern key ${world.mission.keys} of 3` : `Discovery · day ${world.mission.log[0]?.day ?? 1}`);
  ctx.fillStyle = find.color;
  ctx.fillRect(x, y + 25, 3, ch - 25);
  portrait(ctx, site, x + 14, y + 36, 102, time);
  const tx = x + 132;
  ctx.textAlign = 'left';
  ctx.font = `800 22px ${FONT}`;
  ctx.fillStyle = find.color;
  ctx.fillText(find.title, tx, y + 58);
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`${site.name} · ${KINDS[site.kind].label}`, tx, y + 78);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = PALETTE.dim;
  const lines = wrapText(ctx, find.text, cw - 150);
  lines.slice(0, 2).forEach((line, i) => ctx.fillText(line, tx, y + 98 + i * 17));
  let gx = tx;
  ctx.font = `700 13px ${FONT}`;
  const tags = describeEffects(find);
  if (find.key) {
    for (let k = 0; k < 3; k += 1) keyDiamond(ctx, gx + 8 + k * 22, y + 132, 8, k < world.mission.keys);
    gx += 76;
  }
  for (const tag of tags) {
    if (tag.text === 'LANTERN KEY') continue;
    const tw = ctx.measureText(tag.text).width;
    ctx.fillStyle = tag.color;
    ctx.fillText(tag.text, gx, y + 137);
    gx += tw + 14;
  }
  if (revealed.length) {
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = PALETTE.violet;
    const note = find.key && world.mission.gateAwake ? 'The Farlight Gate is awake' : `Charted: ${revealed.map((s) => s.name).join(', ')}`;
    ctx.fillText(note.length > 60 ? `${note.slice(0, 58)}…` : note, gx, y + 137);
  } else if (find.key && world.mission.gateAwake) {
    ctx.font = `700 12px ${FONT}`;
    ctx.fillStyle = PALETTE.teal;
    ctx.fillText('THE FARLIGHT GATE IS AWAKE', gx, y + 137);
  }
  ctx.restore();
}
