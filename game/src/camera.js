// The camera follows the ship with a little lead in the direction of drift, and maps world to screen.

export function createCamera() {
  return { x: 0, y: 0, zoom: 1, targetZoom: 1 };
}

/** Eases toward the ship, looking ahead along its velocity. `snap` jumps straight there. */
export function followShip(camera, ship, dt, snap = false) {
  const lead = 0.35;
  const tx = ship.x + ship.vx * lead;
  const ty = ship.y + ship.vy * lead;
  const k = snap ? 1 : Math.min(1, dt * 3.5);
  camera.x += (tx - camera.x) * k;
  camera.y += (ty - camera.y) * k;
  camera.zoom += (camera.targetZoom - camera.zoom) * (snap ? 1 : Math.min(1, dt * 6));
}

export function worldToScreen(camera, x, y, width, height) {
  return { x: (x - camera.x) * camera.zoom + width / 2, y: (y - camera.y) * camera.zoom + height / 2 };
}

export function screenToWorld(camera, x, y, width, height) {
  return { x: (x - width / 2) / camera.zoom + camera.x, y: (y - height / 2) / camera.zoom + camera.y };
}
