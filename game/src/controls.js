// Turns held keys and the mouse into flight controls for one tick: keyboard turn and burn, or hold the
// left button to swing the nose toward the cursor and fire the main engine.
import { isHeld } from './input.js';
import { worldToScreen } from './camera.js';
import { minimapFrame } from './render/sector-map.js';

function overMinimap(mouse, w, h) {
  const f = minimapFrame(w, h);
  return mouse.x >= f.x && mouse.y >= f.y && mouse.x <= f.x + f.size && mouse.y <= f.y + f.size;
}

export function readFlightControls(input, ship, camera, w, h, scanPressed) {
  const left = isHeld(input, 'KeyA', 'ArrowLeft');
  const right = isHeld(input, 'KeyD', 'ArrowRight');
  const controls = {
    turn: (right ? 1 : 0) - (left ? 1 : 0),
    thrust: isHeld(input, 'KeyW', 'ArrowUp'),
    retro: isHeld(input, 'KeyS', 'ArrowDown'),
    aim: null,
    scan: scanPressed,
  };
  if (input.mouse.left && !overMinimap(input.mouse, w, h)) {
    const p = worldToScreen(camera, ship.x, ship.y, w, h);
    const dx = input.mouse.x - p.x;
    const dy = input.mouse.y - p.y;
    if (Math.hypot(dx, dy) > 24) {
      controls.aim = Math.atan2(dy, dx);
      // Burn only once the nose is roughly on the cursor, so a click never shoves you sideways.
      let off = controls.aim - ship.angle;
      off = Math.atan2(Math.sin(off), Math.cos(off));
      controls.thrust = Math.abs(off) < 0.6;
    }
  }
  return controls;
}
