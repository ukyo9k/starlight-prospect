// Starlight Prospect — tuning, world size and palette. One place for every number
// the rest of the game reads, so balance can be changed without hunting through logic.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1800 };
export const STEP = 1 / 60;

// The survey window and the goal: earn this many credits before the clock runs out.
export const MISSION = {
  timeLimit: 300,
  creditTarget: 600,
  oreHold: 40,
  scanBonus: 5,
  scanRange: 430,
  landRange: 34,
  stationRange: 150,
};

// Ship handling: thrust, turning, drag and fuel burn.
export const SHIP = {
  radius: 14,
  accel: 150,
  turnRate: 3.4,
  drag: 0.1,
  maxSpeed: 330,
  fuelMax: 100,
  thrustBurn: 2.0,
  scanSeconds: 1.6,
  mineSeconds: 3.0,
  dockSeconds: 2.0,
};

// Colours used across the renderer and the HUD.
export const PALETTE = {
  panel: 'rgba(8, 18, 34, 0.82)',
  panelEdge: 'rgba(120, 190, 255, 0.35)',
  text: '#d9ecff',
  dim: '#8fb0cc',
  gold: '#ffd166',
  green: '#7dffb0',
  red: '#ff6b6b',
  cyan: '#6ee7ff',
  amber: '#ffb347',
};

export const BEST_KEY = 'starlight-prospect-best';
