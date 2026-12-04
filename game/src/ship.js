// The prospector ship: position, drift and thrust. Turning is free; thrust burns
// fuel and pushes the nose forward; space itself drags only a little, so a pilot
// who plans ahead glides further than one who burns all the way.
import { SHIP, WORLD } from './config.js';

export function createShip(x, y, angle) {
  return {
    x, y, angle,
    vx: 0, vy: 0,
    fuel: SHIP.fuelMax,
    thrusting: false,
    distance: 0,
  };
}

export function stepShip(ship, input, dt) {
  ship.thrusting = false;
  if (input.turn !== 0) {
    ship.angle += input.turn * SHIP.turnRate * dt;
  }
  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.accel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.thrustBurn * dt);
    ship.thrusting = true;
  }
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  const nx = ship.x + ship.vx * dt;
  const ny = ship.y + ship.vy * dt;
  ship.distance += Math.hypot(nx - ship.x, ny - ship.y);
  // The Reach has an edge: bounce softly off it instead of leaving the chart.
  if (nx < 40 || nx > WORLD.width - 40) ship.vx *= -0.5;
  if (ny < 40 || ny > WORLD.height - 40) ship.vy *= -0.5;
  ship.x = Math.min(WORLD.width - 40, Math.max(40, nx));
  ship.y = Math.min(WORLD.height - 40, Math.max(40, ny));
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
