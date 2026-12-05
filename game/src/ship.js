// The survey skiff: heading, thrust and drift. Space has no drag, so what you burn you keep.
import { SHIP } from './config.js';

export function createShip() {
  // Launch well clear of the home star's corona and the worst of its pull.
  return { x: 0, y: 560, vx: 0, vy: 0, angle: Math.PI / 2, thrusting: false, braking: false, turning: 0, trail: [], trailClock: 0 };
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Turns and burns for one tick. `controls` holds turn (-1..1), thrust, retro and an optional aim angle
 * (mouse flight). Returns the fuel spent; with an empty tank the engines stay cold.
 */
export function steerShip(ship, controls, fuel, dt) {
  let spent = 0;
  if (controls.aim !== null && controls.aim !== undefined) {
    const diff = wrapAngle(controls.aim - ship.angle);
    const turn = Math.max(-1, Math.min(1, diff * 4));
    ship.angle = wrapAngle(ship.angle + turn * SHIP.turnRate * dt);
    ship.turning = turn;
  } else {
    ship.angle = wrapAngle(ship.angle + controls.turn * SHIP.turnRate * dt);
    ship.turning = controls.turn;
  }
  ship.thrusting = Boolean(controls.thrust) && fuel > 0;
  ship.braking = Boolean(controls.retro) && fuel > 0 && shipSpeed(ship) > 2;
  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
    spent += SHIP.thrustFuel * dt;
  }
  if (ship.braking) {
    // Retro jets fire against the drift, whatever the nose points at.
    const speed = shipSpeed(ship);
    const cut = Math.min(speed, SHIP.retro * dt);
    ship.vx -= (ship.vx / speed) * cut;
    ship.vy -= (ship.vy / speed) * cut;
    spent += SHIP.retroFuel * dt;
  }
  return spent;
}

/** Moves the ship by its velocity, caps its speed and records the drift trail. */
export function driftShip(ship, dt) {
  const speed = shipSpeed(ship);
  if (speed > SHIP.maxSpeed) {
    ship.vx *= SHIP.maxSpeed / speed;
    ship.vy *= SHIP.maxSpeed / speed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.trailClock += dt;
  if (ship.trailClock >= 0.08) {
    ship.trailClock = 0;
    ship.trail.push({ x: ship.x, y: ship.y });
    if (ship.trail.length > 90) ship.trail.shift();
  }
}

export { wrapAngle };
