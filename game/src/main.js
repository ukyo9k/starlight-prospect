// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer plus the HUD paint what is there. The game moves
// between title, flying, scanning, mining, docked, and the two summary screens.
//
// ?seed=N fixes the survey chart. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { STEP, BEST_KEY, MISSION } from './config.js';
import { createWorld, startRun, stepWorld, beginJob, contextAction, nearestInScanRange, EVENT_COMPLETE, EVENT_FAILED, EVENT_DISCOVERED, EVENT_SOLD, PHASE_TITLE, PHASE_FLY, PHASE_DONE, PHASE_FAILED } from './world.js';
import { createInput, ACTION_CONFIRM, ACTION_ACT, ACTION_SCAN, ACTION_AUTOPILOT, ACTION_PAUSE, ACTION_MUTE, ACTION_RESTART } from './input.js';
import { createRenderer } from './render.js';
import { createHud } from './hud.js';
import { createAudio } from './audio.js';
import { autopilotStep } from './scan.js';
import { stageShot } from './shots.js';
import { bodyAt, KIND_STATION } from './planets.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const hud = createHud();
const audio = createAudio();
let time = 0;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function announce(event) {
  if (event & EVENT_DISCOVERED) audio.discovered();
  if (event & EVENT_SOLD) audio.sell();
  if (event & EVENT_COMPLETE) audio.complete();
  if (event & EVENT_FAILED) audio.fail();
}

function runShot(name) {
  // Shot mode is a still for the record: hide the status line under the canvas
  // so the 1280x720 frame holds the whole game, edge to edge.
  if (status) status.style.display = 'none';
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, time);
    hud.draw(canvas.getContext('2d'), world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = PHASE_TITLE;
  let paused = false;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function onAction(action) {
    audio.unlock();
    if (action === ACTION_MUTE) {
      const muted = audio.toggleMute();
      world.log.add(muted ? 'Sound muted.' : 'Sound on.', 'info');
      return;
    }
    if (action === ACTION_RESTART && (screen === PHASE_DONE || screen === PHASE_FAILED)) {
      restart();
      return;
    }
    if (action === ACTION_CONFIRM && screen === PHASE_TITLE) {
      startRun(world);
      screen = PHASE_FLY;
      return;
    }
    if (action === ACTION_PAUSE && screen !== PHASE_TITLE) {
      paused = !paused;
      world.log.add(paused ? 'Paused.' : 'Resumed.', 'info');
      return;
    }
    if (paused) return;
    if (action === ACTION_AUTOPILOT && screen === PHASE_FLY) {
      world.autopilot = !world.autopilot;
      world.target = null;
      world.log.add(world.autopilot ? 'Autopilot engaged — flying the survey.' : 'Autopilot off. You have the stick.', 'info');
      return;
    }
    if (action === ACTION_SCAN && screen === PHASE_FLY) {
      const body = nearestInScanRange(world);
      if (body) {
        if (beginJob(world, 'scan', body)) {
          audio.scan();
          screen = world.phase;
        }
      } else {
        world.log.add('Nothing unsurveyed in scan range — fly closer.', 'warn');
      }
      return;
    }
    if (action === ACTION_ACT && screen === PHASE_FLY) {
      const act = contextAction(world);
      if (act) {
        if (beginJob(world, act.kind, act.body)) {
          if (act.kind === 'scan') audio.scan();
          if (act.kind === 'mine') audio.mine();
          screen = world.phase;
        }
      } else {
        world.log.add('Nothing to do here — fly to a body first.', 'warn');
      }
    }
  }

  function onClick(viewX, viewY) {
    audio.unlock();
    if (screen === PHASE_TITLE) {
      startRun(world);
      screen = PHASE_FLY;
      return;
    }
    if (screen === PHASE_DONE || screen === PHASE_FAILED) return;
    if (paused) return;
    // Translate the click into world space through the camera.
    const cam = renderer.camera(world);
    const wx = viewX + cam.x;
    const wy = viewY + cam.y;
    const body = bodyAt(world.bodies, wx, wy);
    if (!body) {
      world.selected = null;
      return;
    }
    world.selected = body;
    world.target = body;
    const dist = Math.hypot(body.x - world.ship.x, body.y - world.ship.y);
    if (body.kind === KIND_STATION && dist < 150) {
      if (beginJob(world, 'dock', body)) screen = world.phase;
    } else if (dist < body.radius + 34) {
      if (beginJob(world, 'mine', body)) {
        audio.mine();
        screen = world.phase;
      }
    } else if (dist < 430 && !body.scanned) {
      if (beginJob(world, 'scan', body)) {
        audio.scan();
        screen = world.phase;
      }
    } else {
      world.log.add(`${body.name} targeted — fly closer to scan or land.`, 'info');
    }
  }

  const input = createInput(canvas, onClick, onAction);

  function restart() {
    const fresh = createWorld(seed);
    Object.keys(world).forEach((k) => delete world[k]);
    Object.assign(world, fresh);
    screen = PHASE_TITLE;
    paused = false;
    best = readBest();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    time += elapsed;
    if (!paused) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const keys = input.read();
        let stepInput = keys;
        if (world.autopilot && screen === PHASE_FLY) stepInput = autopilotStep(world);
        const event = stepWorld(world, stepInput);
        announce(event);
        if (world.phase === PHASE_DONE || world.phase === PHASE_FAILED) {
          screen = world.phase;
          if (world.credits > best) {
            best = world.credits;
            saveBest(best);
          }
        } else if (screen !== PHASE_TITLE) {
          screen = world.phase;
        }
        audio.thrust(world.ship.thrusting && screen === PHASE_FLY);
      }
    }
    const ctx = canvas.getContext('2d');
    renderer.draw(world, screen, time);
    hud.draw(ctx, world, screen);
    if (status) {
      status.textContent = paused
        ? 'Paused — press P to resume'
        : screen === PHASE_TITLE
          ? 'Press ENTER or click to launch'
          : screen === PHASE_DONE
            ? `Survey complete — ${world.credits} credits`
            : screen === PHASE_FAILED
              ? 'Survey ended — press R to fly again'
              : `${world.credits} / ${MISSION.creditTarget} credits · ${Math.round(world.ship.fuel)} fuel`;
    }
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
