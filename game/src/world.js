// The world: one survey run. It owns the clock, the credits, the ore hold, the
// scan/mine/dock jobs, and the win/lose conditions — everything the screens read.
import { MISSION, SHIP, STEP } from './config.js';
import { createRandom } from './random.js';
import { buildBodies, currentYield, nearestBody, oreInfo, KIND_STATION, KIND_DERELICT, KIND_ANOMALY } from './planets.js';
import { createShip, stepShip, shipSpeed } from './ship.js';
import { createLog } from './log.js';

export const PHASE_TITLE = 'title';
export const PHASE_FLY = 'fly';
export const PHASE_SCAN = 'scan';
export const PHASE_MINE = 'mine';
export const PHASE_DOCK = 'dock';
export const PHASE_DONE = 'done';
export const PHASE_FAILED = 'failed';

export const EVENT_NONE = 0;
export const EVENT_DISCOVERED = 1;
export const EVENT_SOLD = 2;
export const EVENT_COMPLETE = 4;
export const EVENT_FAILED = 8;

export function createWorld(seed) {
  const rng = createRandom(seed);
  const bodies = buildBodies(rng);
  const stars = [];
  for (let i = 0; i < 420; i += 1) {
    stars.push({
      x: rng.range(0, 2600), y: rng.range(0, 1800),
      r: rng.range(0.6, 2.2), tw: rng.range(0, Math.PI * 2),
      depth: rng.range(0.3, 1),
    });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({
      x: rng.range(200, 2400), y: rng.range(200, 1600),
      r: rng.range(220, 480),
      color: rng.pick(['88, 60, 160', '30, 90, 140', '140, 50, 90', '20, 110, 110']),
    });
  }
  const state = {
    seed,
    bodies,
    stars,
    nebulae,
    ship: createShip(300, 820, -Math.PI / 2),
    log: createLog(),
    phase: PHASE_TITLE,
    timeLeft: MISSION.timeLimit,
    elapsed: 0,
    credits: 0,
    ore: 0,
    oreKind: null,
    oreValue: 0,
    discoveries: 0,
    minedTotal: 0,
    selected: null,
    target: null,
    job: null, // { kind: 'scan'|'mine'|'dock', body, progress, seconds }
    failReason: '',
    endStats: null,
    lowFuelWarned: false,
    autopilot: false,
  };
  state.log.add('Survey window open: 5:00 on the clock, 600 credits to make.', 'info');
  state.log.add('Hearthgate is home. Scan a body, dig it, sell the ore.', 'info');
  return state;
}

export function startRun(state) {
  state.phase = PHASE_FLY;
  state.log.add('Engines warm. The Reach is yours, prospector.', 'info');
}

function finishRun(state, won, reason) {
  state.phase = won ? PHASE_DONE : PHASE_FAILED;
  state.failReason = reason;
  state.endStats = {
    credits: state.credits,
    discoveries: state.discoveries,
    mined: state.minedTotal,
    distance: Math.round(state.ship.distance),
    timeUsed: Math.round(state.elapsed),
  };
  return won ? EVENT_COMPLETE : EVENT_FAILED;
}

// Begin a scan / mine / dock job on a body, if the rules allow it.
export function beginJob(state, kind, body) {
  if (state.phase !== PHASE_FLY) return false;
  const ship = state.ship;
  const dist = Math.hypot(body.x - ship.x, body.y - ship.y);
  if (kind === 'scan') {
    if (dist > MISSION.scanRange) return false;
    if (body.scanned && body.kind !== KIND_ANOMALY) return false;
    state.phase = PHASE_SCAN;
    state.job = { kind, body, progress: 0, seconds: SHIP.scanSeconds };
    return true;
  }
  if (kind === 'mine') {
    if (dist > body.radius + MISSION.landRange) return false;
    if (body.kind === KIND_STATION) return false;
    if (body.kind === KIND_ANOMALY || body.kind === KIND_DERELICT) {
      if (body.mined > 0) return false;
    } else if (state.ore >= MISSION.oreHold) {
      state.log.add('Ore hold is full — sell at Hearthgate first.', 'warn');
      return false;
    }
    state.phase = PHASE_MINE;
    state.job = { kind, body, progress: 0, seconds: SHIP.mineSeconds };
    return true;
  }
  if (kind === 'dock') {
    if (body.kind !== KIND_STATION) return false;
    if (dist > MISSION.stationRange) return false;
    state.phase = PHASE_DOCK;
    state.job = { kind, body, progress: 0, seconds: SHIP.dockSeconds };
    return true;
  }
  return false;
}

// What pressing E (or clicking a body) should do from where the ship is.
export function contextAction(state) {
  const { body, dist } = nearestBody(state.bodies, state.ship.x, state.ship.y);
  if (!body) return null;
  if (body.kind === KIND_STATION && dist < MISSION.stationRange) return { kind: 'dock', body };
  if (dist < body.radius + MISSION.landRange) return { kind: 'mine', body };
  if (dist < MISSION.scanRange && !body.scanned) return { kind: 'scan', body };
  return null;
}

function completeJob(state) {
  const job = state.job;
  if (!job) return EVENT_NONE;
  const body = job.body;
  let event = EVENT_NONE;
  if (job.kind === 'scan') {
    body.scanned = true;
    if (!body.discovered) {
      body.discovered = true;
      state.discoveries += 1;
      state.credits += MISSION.scanBonus;
      state.log.add(`Surveyed ${body.name}: ${body.discovery}`, 'find');
      event |= EVENT_DISCOVERED;
    } else {
      state.log.add(`Re-scanned ${body.name}. Nothing new under its sun.`, 'info');
    }
    if (body.kind === KIND_ANOMALY && body.mined === 0) {
      body.mined = 1;
      state.credits += body.salvage;
      state.log.add(`The Whisper paid ${body.salvage} credits for its data.`, 'find');
      event |= EVENT_DISCOVERED;
    }
  } else if (job.kind === 'mine') {
    if (body.kind === KIND_DERELICT) {
      body.mined = 1;
      state.credits += body.salvage;
      state.log.add(`Salvaged ${body.salvage} credits from The Hollow.`, 'find');
      event |= EVENT_DISCOVERED;
    } else {
      const amount = Math.min(currentYield(body), MISSION.oreHold - state.ore);
      const info = oreInfo(body.ore);
      body.mined += 1;
      state.ore += amount;
      state.oreKind = body.ore;
      state.oreValue += amount * info.price;
      state.minedTotal += amount;
      if (body.fuelBonus > 0) {
        state.ship.fuel = Math.min(SHIP.fuelMax, state.ship.fuel + body.fuelBonus);
        state.log.add(`Scooped ${amount} ${info.name} on ${body.name} (+${body.fuelBonus} fuel).`, 'find');
      } else {
        state.log.add(`Mined ${amount} ${info.name} on ${body.name}. Hold ${state.ore}/${MISSION.oreHold}.`, 'find');
      }
      event |= EVENT_DISCOVERED;
    }
  } else if (job.kind === 'dock') {
    const sold = state.oreValue;
    const fuelBefore = Math.round(state.ship.fuel);
    state.ship.fuel = SHIP.fuelMax;
    if (state.ore > 0) {
      state.credits += sold;
      state.log.add(`Sold ${state.ore} ore at Hearthgate for ${sold} credits. Tanks full.`, 'sell');
      state.ore = 0;
      state.oreKind = null;
      state.oreValue = 0;
      event |= EVENT_SOLD;
    } else {
      state.log.add(`Docked at Hearthgate. Tanks refuelled ${fuelBefore} → 100.`, 'info');
    }
  }
  state.job = null;
  state.phase = PHASE_FLY;
  if (state.credits >= MISSION.creditTarget) {
    state.log.add(`Target reached: ${state.credits} credits. Survey complete!`, 'find');
    return event | finishRun(state, true, '');
  }
  return event;
}

// Advance the world one fixed step. `input` is { thrust, turn, autopilot } plus the
// autopilot's own steering, merged by the caller. Returns an event bitmask.
export function stepWorld(state, input, dt = STEP) {
  if (state.phase === PHASE_TITLE || state.phase === PHASE_DONE || state.phase === PHASE_FAILED) return EVENT_NONE;
  let event = EVENT_NONE;
  state.elapsed += dt;
  state.timeLeft = Math.max(0, MISSION.timeLimit - state.elapsed);
  if (state.phase === PHASE_FLY) {
    stepShip(state.ship, input, dt);
  } else if (state.job) {
    // A job holds the ship still; the pilot watches the progress bar.
    state.ship.vx *= Math.max(0, 1 - 2 * dt);
    state.ship.vy *= Math.max(0, 1 - 2 * dt);
    state.job.progress += dt / state.job.seconds;
    if (state.job.progress >= 1) event |= completeJob(state);
  }
  if (state.phase === PHASE_FLY && state.ship.fuel < 25 && !state.lowFuelWarned) {
    state.lowFuelWarned = true;
    state.log.add('LOW FUEL — get back to Hearthgate or scoop at Kestrel’s Veil.', 'warn');
    event |= EVENT_DISCOVERED;
  }
  if (state.phase === PHASE_FLY && state.ship.fuel <= 0) {
    state.log.add('Tanks dry. The ship drifts, cold and quiet.', 'warn');
    return event | finishRun(state, false, 'Out of fuel, adrift in the Reach.');
  }
  if (state.timeLeft <= 0 && state.phase !== PHASE_DONE) {
    if (state.credits >= MISSION.creditTarget) {
      return event | finishRun(state, true, '');
    }
    state.log.add(`Window closed at ${state.credits} credits — short of ${MISSION.creditTarget}.`, 'warn');
    return event | finishRun(state, false, `The window closed at ${state.credits} credits.`);
  }
  return event;
}

export function nearestInScanRange(state) {
  const { body, dist } = nearestBody(state.bodies, state.ship.x, state.ship.y);
  if (body && dist < MISSION.scanRange && !body.scanned) return body;
  return null;
}

export { shipSpeed };
