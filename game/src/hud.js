// The interface over the sky: the top bar (credits, ore, fuel, clock), the mission
// log, the minimap, the job progress bar, and the title and summary screens.
import { VIEW, WORLD, MISSION, SHIP, PALETTE } from './config.js';
import { oreInfo, discoverableCount } from './planets.js';
import { PHASE_TITLE, PHASE_DONE, PHASE_FAILED, PHASE_SCAN, PHASE_MINE, PHASE_DOCK } from './world.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawTopBar(ctx, state) {
  panel(ctx, 0, 0, VIEW.width, 46);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('STARLIGHT PROSPECT', 16, 24);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('Meridian Reach survey', 218, 25);

  // Credits.
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`${state.credits} cr`, 430, 24);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`/ ${MISSION.creditTarget}`, 500, 25);

  // Ore hold.
  const oreLabel = state.ore > 0
    ? `${state.ore}/${MISSION.oreHold} ${oreInfo(state.oreKind).name} · ${state.oreValue} cr`
    : `0/${MISSION.oreHold} ore`;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = state.ore > 0 ? PALETTE.cyan : PALETTE.dim;
  ctx.fillText(oreLabel, 580, 24);

  // Fuel gauge.
  const fx = 800;
  const fw = 150;
  ctx.fillStyle = '#12263f';
  ctx.fillRect(fx, 16, fw, 14);
  const fuelFrac = state.ship.fuel / SHIP.fuelMax;
  ctx.fillStyle = fuelFrac < 0.25 ? PALETTE.red : fuelFrac < 0.5 ? PALETTE.amber : PALETTE.green;
  ctx.fillRect(fx, 16, fw * fuelFrac, 14);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(fx + 0.5, 16.5, fw, 14);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`FUEL ${Math.round(state.ship.fuel)}`, fx + fw + 8, 24);

  // Clock and discoveries.
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = state.timeLeft < 60 ? PALETTE.red : PALETTE.text;
  ctx.fillText(formatTime(state.timeLeft), 1060, 24);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`✦ ${state.discoveries}/${discoverableCount(state.bodies)} found`, 1130, 24);
}

function drawLog(ctx, state) {
  const entries = state.log.all();
  const x = 14;
  const y = VIEW.height - 34 - entries.length * 24 - 26;
  panel(ctx, x, y, 420, entries.length * 24 + 30);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('MISSION LOG', x + 12, y + 16);
  ctx.font = '13px system-ui, sans-serif';
  entries.forEach((entry, i) => {
    const color = entry.kind === 'find' ? PALETTE.green : entry.kind === 'warn' ? PALETTE.amber : entry.kind === 'sell' ? PALETTE.gold : PALETTE.text;
    ctx.fillStyle = color;
    const text = entry.text.length > 58 ? entry.text.slice(0, 57) + '…' : entry.text;
    ctx.fillText(text, x + 12, y + 36 + i * 24);
  });
}

function drawMinimap(ctx, state) {
  const w = 190;
  const h = 132;
  const x = VIEW.width - w - 14;
  const y = VIEW.height - h - 14;
  panel(ctx, x, y, w, h);
  const sx = w / WORLD.width;
  const sy = h / WORLD.height;
  ctx.strokeStyle = 'rgba(120, 190, 255, 0.3)';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  for (const body of state.bodies) {
    ctx.fillStyle = body.scanned ? body.color : '#5a6b80';
    ctx.beginPath();
    ctx.arc(x + body.x * sx, y + body.y * sy, body.kind === 'station' ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + state.ship.x * sx, y + state.ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(x + state.ship.x * sx, y + state.ship.y * sy, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.textAlign = 'left';
  ctx.fillText('STAR CHART', x + 8, y + 12);
}

function drawJobBar(ctx, state) {
  if (!state.job) return;
  const label = state.phase === PHASE_SCAN
    ? `SCANNING ${state.job.body.name}…`
    : state.phase === PHASE_MINE
      ? state.job.body.kind === 'derelict'
        ? `SALVAGING ${state.job.body.name}…`
        : `MINING ${state.job.body.name}…`
      : state.phase === PHASE_DOCK
        ? 'DOCKED — SELLING + REFUELLING…'
        : '';
  const w = 340;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 96;
  panel(ctx, x, y, w, 44);
  ctx.textAlign = 'center';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText(label, VIEW.width / 2, y + 15);
  ctx.fillStyle = '#12263f';
  ctx.fillRect(x + 16, y + 26, w - 32, 8);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillRect(x + 16, y + 26, (w - 32) * Math.min(1, state.job.progress), 8);
  ctx.textAlign = 'left';
}

function drawHints(ctx, state) {
  const action = state.selected
    ? state.selected.kind === 'station'
      ? 'E — dock · sell ore · refuel'
      : state.selected.scanned
        ? 'E — land & mine'
        : 'Q — scan · E — land & mine'
    : 'Click a body to select it';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.textAlign = 'center';
  ctx.fillText(`↑/W thrust · ←/→ turn · ${action} · A autopilot · M mute · P pause`, VIEW.width / 2, VIEW.height - 12);
  ctx.textAlign = 'left';
}

function drawWarnings(ctx, state) {
  if (state.ship.fuel < 25 && state.phase !== PHASE_DONE && state.phase !== PHASE_FAILED) {
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = state.ship.fuel <= 0 ? PALETTE.red : PALETTE.amber;
    ctx.fillText(state.ship.fuel <= 0 ? 'OUT OF FUEL' : '⚠ LOW FUEL — RETURN TO HEARTHGATE', VIEW.width / 2, 74);
    ctx.textAlign = 'left';
  }
  if (state.timeLeft < 60 && state.phase !== PHASE_DONE && state.phase !== PHASE_FAILED) {
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.red;
    ctx.fillText(`WINDOW CLOSING — ${formatTime(state.timeLeft)} LEFT`, VIEW.width / 2, 98);
    ctx.textAlign = 'left';
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(3, 7, 16, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 54px system-ui, sans-serif';
  ctx.fillText('STARLIGHT PROSPECT', VIEW.width / 2, 210);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('A survey run through the Meridian Reach', VIEW.width / 2, 252);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('Survey the Reach. Dig what pays. Sell at Hearthgate.', VIEW.width / 2, 292);
  ctx.fillText(`Make ${MISSION.creditTarget} credits before the ${formatTime(MISSION.timeLimit)} window closes.`, VIEW.width / 2, 318);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to launch', VIEW.width / 2, 380);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('↑/W thrust · ←/→ turn · click a body to scan it · E land & mine · A autopilot', VIEW.width / 2, 420);
  ctx.textAlign = 'left';
}

function drawSummary(ctx, state, won) {
  ctx.fillStyle = 'rgba(3, 7, 16, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const stats = state.endStats || { credits: state.credits, discoveries: state.discoveries, mined: state.minedTotal, distance: 0, timeUsed: 0 };
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? PALETTE.gold : PALETTE.red;
  ctx.font = '700 44px system-ui, sans-serif';
  ctx.fillText(won ? 'SURVEY COMPLETE' : 'SURVEY ENDED', VIEW.width / 2, 180);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText(
    won
      ? `The Cooperative pays out ${stats.credits} credits. The Reach is mapped — for now.`
      : state.failReason || `The window closed at ${stats.credits} credits.`,
    VIEW.width / 2, 224,
  );
  const rows = [
    ['Credits earned', `${stats.credits} cr`],
    ['Bodies surveyed', `${stats.discoveries} / ${discoverableCount(state.bodies)}`],
    ['Ore mined', `${stats.mined} units`],
    ['Distance flown', `${stats.distance.toLocaleString('en-US')} km`],
    ['Time on the clock', formatTime(stats.timeUsed)],
  ];
  ctx.font = '17px system-ui, sans-serif';
  rows.forEach(([label, value], i) => {
    const y = 290 + i * 34;
    ctx.fillStyle = PALETTE.dim;
    ctx.textAlign = 'right';
    ctx.fillText(label, VIEW.width / 2 - 14, y);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.fillText(value, VIEW.width / 2 + 14, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('Press R to fly again', VIEW.width / 2, 500);
  ctx.textAlign = 'left';
}

export function createHud() {
  function draw(ctx, state, screen) {
    ctx.textBaseline = 'middle';
    if (screen === PHASE_TITLE) {
      drawTopBar(ctx, state);
      drawTitle(ctx, state);
      return;
    }
    drawTopBar(ctx, state);
    drawLog(ctx, state);
    drawMinimap(ctx, state);
    drawJobBar(ctx, state);
    drawHints(ctx, state);
    drawWarnings(ctx, state);
    if (screen === PHASE_DONE) drawSummary(ctx, state, true);
    else if (screen === PHASE_FAILED) drawSummary(ctx, state, false);
  }
  return { draw };
}
