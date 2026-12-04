// The deterministic screenshot scenes behind ?shot=start|play|end. Each one plays
// the real rules forward from a fresh world, flown by the same autopilot a player
// can switch on with A — so every frame is what a real survey looks like, and the
// same seed always paints the same frame.
//
// start: the title over a ship that has drifted out from Hearthgate.
// play:  the autopilot scans Vellum, mines it, and is halfway to Tarsis.
// end:   the autopilot flies the whole survey until the credits target lands.
import { STEP } from './config.js';
import { startRun, stepWorld, PHASE_TITLE } from './world.js';
import { autopilotStep } from './scan.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 48;
const END_LIMIT_SECONDS = 600;

/**
 * Stage the named scene on `world` and return the screen to draw over it.
 * `world` is reset first, so a shot never depends on anything before it.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'end') {
    startRun(world);
    // Drift gently away from the station so the title sits over a live sky.
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      const input = { thrust: i < 90, turn: 0 };
      stepWorld(world, input);
    }
    world.phase = PHASE_TITLE;
    world.timeLeft = 300;
    world.elapsed = 0;
    return { screen: PHASE_TITLE };
  }
  startRun(world);
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    const input = autopilotStep(world);
    stepWorld(world, input);
    if (world.phase === 'done' || world.phase === 'failed') break;
  }
  return { screen: world.phase };
}
