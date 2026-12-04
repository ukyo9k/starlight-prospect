// Steering help: where to point, when to burn, and the autopilot that flies a whole
// survey loop on its own — scan the nearest unknown body, dig it, sell at home,
// repeat. The same pilot flies the deterministic screenshot scenes.
import { MISSION, SHIP } from './config.js';
import { currentYield, KIND_STATION, KIND_ANOMALY, KIND_DERELICT } from './planets.js';
import { shipSpeed } from './ship.js';
import { beginJob, PHASE_FLY } from './world.js';

function angleTo(fromX, fromY, toX, toY) {
  return Math.atan2(toY - fromY, toX - fromX);
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Steer toward a point: turn to face it, burn while roughly aligned, and kill speed
// on approach so the ship arrives instead of sailing past.
export function steerTo(ship, tx, ty, arriveRadius = 60) {
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  const want = angleTo(ship.x, ship.y, tx, ty);
  const diff = wrapAngle(want - ship.angle);
  const speed = shipSpeed(ship);
  let turn = 0;
  if (diff > 0.12) turn = 1;
  else if (diff < -0.12) turn = -1;
  // Brake when close and fast: flip around and burn against the drift.
  let thrust = false;
  if (dist < arriveRadius * 2.2 && speed > 90) {
    const velAngle = Math.atan2(ship.vy, ship.vx);
    const brakeDiff = wrapAngle(velAngle + Math.PI - ship.angle);
    if (Math.abs(brakeDiff) < 0.5) thrust = true;
    else turn = brakeDiff > 0 ? 1 : -1;
  } else if (Math.abs(diff) < 0.6 && dist > arriveRadius) {
    thrust = true;
  }
  return { thrust, turn, arrived: dist < arriveRadius };
}

// Pick the next thing worth flying to: the nearest unscanned body, else the nearest
// body still worth digging, else home to sell.
export function chooseTarget(state) {
  const ship = state.ship;
  if (state.ore >= MISSION.oreHold - 2) return stationOf(state);
  let best = null;
  let bestScore = Infinity;
  for (const body of state.bodies) {
    if (body.kind === KIND_STATION) continue;
    const dist = Math.hypot(body.x - ship.x, body.y - ship.y);
    if (!body.scanned) {
      if (dist < bestScore) {
        bestScore = dist;
        best = body;
      }
    }
  }
  if (best) return best;
  for (const body of state.bodies) {
    if (body.kind === KIND_STATION || body.kind === KIND_ANOMALY) continue;
    if (body.kind === KIND_DERELICT && body.mined > 0) continue;
    if (body.mined >= 2) continue; // Worked out: the vein gives nothing more.
    if (body.kind !== KIND_DERELICT && currentYield(body) <= 0) continue;
    if (body.kind !== KIND_DERELICT && state.ore + currentYield(body) > MISSION.oreHold) continue;
    const dist = Math.hypot(body.x - ship.x, body.y - ship.y);
    if (dist < bestScore) {
      bestScore = dist;
      best = body;
    }
  }
  if (best) return best;
  if (state.ore > 0 || state.ship.fuel < 60) return stationOf(state);
  return null;
}

function stationOf(state) {
  return state.bodies.find((b) => b.kind === KIND_STATION);
}

// One autopilot tick: returns the input the ship should use this step, and starts
// scan/mine/dock jobs when the ship is in place. Call every step while autopilot is on.
export function autopilotStep(state) {
  if (state.phase !== PHASE_FLY) return { thrust: false, turn: 0 };
  const ship = state.ship;
  if (!state.target || targetDone(state, state.target)) {
    state.target = chooseTarget(state);
    if (!state.target) return { thrust: false, turn: 0 };
  }
  const target = state.target;
  const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
  const home = stationOf(state);

  // At home: dock to sell and refuel.
  if (target.kind === KIND_STATION) {
    if (dist < MISSION.stationRange) {
      beginJob(state, 'dock', target);
      return { thrust: false, turn: 0 };
    }
    return steerTo(ship, target.x, target.y, MISSION.stationRange * 0.7);
  }
  // In scan range and unknown: scan first.
  if (!target.scanned && dist < MISSION.scanRange) {
    if (beginJob(state, 'scan', target)) return { thrust: false, turn: 0 };
  }
  // Close enough to dig or salvage: do it.
  if (dist < target.radius + MISSION.landRange) {
    if (target.kind === KIND_DERELICT || target.kind === KIND_ANOMALY) {
      if (target.mined === 0 && beginJob(state, 'mine', target)) return { thrust: false, turn: 0 };
      state.target = null;
      return { thrust: false, turn: 0 };
    }
    if (state.ore < MISSION.oreHold && beginJob(state, 'mine', target)) return { thrust: false, turn: 0 };
    state.target = null;
    return { thrust: false, turn: 0 };
  }
  // Fly there, but never strand the ship: if fuel is low, detour home first.
  if (ship.fuel < 30 && home && target !== home) {
    state.target = home;
    return steerTo(ship, home.x, home.y, MISSION.stationRange * 0.7);
  }
  return steerTo(ship, target.x, target.y, target.radius + MISSION.landRange * 0.6);
}

function targetDone(state, target) {
  if (target.kind === KIND_STATION) return state.ore === 0 && state.ship.fuel >= SHIP.fuelMax - 1;
  if (target.kind === KIND_ANOMALY) return target.mined > 0;
  if (target.kind === KIND_DERELICT) return target.mined > 0;
  if (!target.scanned) return false;
  if (currentYield(target) <= 0) return true;
  return false;
}
