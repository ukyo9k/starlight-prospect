// Everything painted on the canvas: the sky, the bodies, the ship, and the effects
// that make a scan or a dig land. The camera follows the ship; the HUD lives in hud.js.
import { VIEW, WORLD, MISSION, SHIP, PALETTE } from './config.js';
import { oreInfo, KIND_STATION, KIND_DERELICT, KIND_ANOMALY } from './planets.js';
import { shipSpeed } from './ship.js';
import { PHASE_SCAN, PHASE_MINE, PHASE_DOCK } from './world.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const particles = [];

  function shade(hex, amount) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.max(0, (n >> 16) + amount));
    const g = Math.min(255, Math.max(0, ((n >> 8) & 0xff) + amount));
    const b = Math.min(255, Math.max(0, (n & 0xff) + amount));
    return `rgb(${r},${g},${b})`;
  }

  function spawnParticles(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7 + Math.random() * 0.5, color });
    }
  }

  function camera(state) {
    const ship = state.ship;
    return {
      x: Math.min(WORLD.width - VIEW.width, Math.max(0, ship.x - VIEW.width / 2)),
      y: Math.min(WORLD.height - VIEW.height, Math.max(0, ship.y - VIEW.height / 2)),
    };
  }

  function drawBody(ctx2, body, time) {
    const { x, y, radius } = body;
    // Atmosphere glow.
    const glow = ctx2.createRadialGradient(x, y, radius * 0.7, x, y, radius * 1.7);
    glow.addColorStop(0, body.glow + '44');
    glow.addColorStop(1, body.glow + '00');
    ctx2.fillStyle = glow;
    ctx2.beginPath();
    ctx2.arc(x, y, radius * 1.7, 0, Math.PI * 2);
    ctx2.fill();
    // Rings for the gas giant.
    if (body.ring) {
      ctx2.save();
      ctx2.translate(x, y);
      ctx2.rotate(-0.35);
      ctx2.strokeStyle = 'rgba(210, 230, 255, 0.5)';
      ctx2.lineWidth = 7;
      ctx2.beginPath();
      ctx2.ellipse(0, 0, radius * 1.65, radius * 0.42, 0, 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.strokeStyle = 'rgba(210, 230, 255, 0.22)';
      ctx2.lineWidth = 3;
      ctx2.beginPath();
      ctx2.ellipse(0, 0, radius * 1.85, radius * 0.5, 0, 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.restore();
    }
    // Surface.
    ctx2.fillStyle = body.color;
    ctx2.beginPath();
    ctx2.arc(x, y, radius, 0, Math.PI * 2);
    ctx2.fill();
    // Seeded surface marks: darker craters and lighter ridges.
    for (const m of body.marks) {
      ctx2.fillStyle = shade(body.color, Math.round(m.shade * 255));
      ctx2.beginPath();
      ctx2.arc(x + m.x, y + m.y, m.r, 0, Math.PI * 2);
      ctx2.fill();
    }
    // Terminator: the night side, so the body reads as a sphere.
    const night = ctx2.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
    night.addColorStop(0, 'rgba(255,255,255,0.10)');
    night.addColorStop(0.55, 'rgba(0,0,0,0)');
    night.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx2.fillStyle = night;
    ctx2.beginPath();
    ctx2.arc(x, y, radius, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx2.lineWidth = 1.5;
    ctx2.beginPath();
    ctx2.arc(x, y, radius, 0, Math.PI * 2);
    ctx2.stroke();

    if (body.kind === KIND_STATION) drawStation(ctx2, body, time);
    if (body.kind === KIND_DERELICT) drawDerelict(ctx2, body, time);
    if (body.kind === KIND_ANOMALY) drawAnomaly(ctx2, body, time);

    // Name label, and what a scan found.
    ctx2.font = '600 13px system-ui, sans-serif';
    ctx2.textAlign = 'center';
    ctx2.fillStyle = '#eaf6ff';
    ctx2.fillText(body.name, x, y - radius - 10);
    ctx2.font = '11px system-ui, sans-serif';
    ctx2.fillStyle = body.scanned ? PALETTE.green : PALETTE.dim;
    const tag = body.kind === KIND_STATION
      ? 'HOME · SELL + REFUEL'
      : body.scanned
        ? body.kind === KIND_ANOMALY || body.kind === KIND_DERELICT
          ? (body.mined > 0 ? 'SURVEYED · DONE' : 'SURVEYED · SALVAGE READY')
          : `${oreInfo(body.ore).name} · ${body.mined > 0 ? 'HALF YIELD LEFT' : 'RICH'}`
        : 'UNSURVEYED';
    ctx2.fillText(tag, x, y + radius + 18);
  }

  function drawStation(ctx2, body, time) {
    const { x, y } = body;
    ctx2.save();
    ctx2.translate(x, y);
    ctx2.rotate(time * 0.15);
    ctx2.strokeStyle = '#dfe9f5';
    ctx2.lineWidth = 3;
    ctx2.strokeRect(-26, -26, 52, 52);
    ctx2.strokeStyle = '#6ee7ff';
    ctx2.lineWidth = 2;
    ctx2.beginPath();
    ctx2.moveTo(-40, 0);
    ctx2.lineTo(40, 0);
    ctx2.moveTo(0, -40);
    ctx2.lineTo(0, 40);
    ctx2.stroke();
    ctx2.restore();
    ctx2.fillStyle = '#ffd166';
    ctx2.beginPath();
    ctx2.arc(x, y, 6, 0, Math.PI * 2);
    ctx2.fill();
  }

  function drawDerelict(ctx2, body, time) {
    const { x, y } = body;
    ctx2.save();
    ctx2.translate(x, y);
    ctx2.rotate(0.5 + Math.sin(time * 0.2) * 0.05);
    ctx2.fillStyle = '#5c6470';
    ctx2.fillRect(-26, -7, 52, 14);
    ctx2.fillStyle = '#7c8593';
    ctx2.fillRect(-14, -16, 20, 9);
    ctx2.fillStyle = body.mined > 0 ? '#3a4048' : '#ffb347';
    ctx2.beginPath();
    ctx2.arc(18, 0, 3.5, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.restore();
  }

  function drawAnomaly(ctx2, body, time) {
    const { x, y } = body;
    const pulse = 1 + Math.sin(time * 2.4) * 0.18;
    ctx2.save();
    ctx2.translate(x, y);
    ctx2.rotate(time * 0.6);
    ctx2.strokeStyle = '#e0aaff';
    ctx2.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx2.rotate(Math.PI / 3);
      ctx2.beginPath();
      ctx2.moveTo(0, -10 * pulse);
      ctx2.lineTo(7 * pulse, 8 * pulse);
      ctx2.lineTo(-7 * pulse, 8 * pulse);
      ctx2.closePath();
      ctx2.stroke();
    }
    ctx2.restore();
  }

  function drawShip(ctx2, ship, time) {
    const { x, y, angle } = ship;
    ctx2.save();
    ctx2.translate(x, y);
    ctx2.rotate(angle);
    // Engine flame: two flickering tongues while thrusting.
    if (ship.thrusting) {
      const flick = 26 + Math.random() * 12;
      ctx2.fillStyle = 'rgba(255, 170, 60, 0.9)';
      ctx2.beginPath();
      ctx2.moveTo(-12, 5);
      ctx2.lineTo(-12 - flick, 0);
      ctx2.lineTo(-12, -5);
      ctx2.closePath();
      ctx2.fill();
      ctx2.fillStyle = 'rgba(255, 230, 150, 0.95)';
      ctx2.beginPath();
      ctx2.moveTo(-12, 3);
      ctx2.lineTo(-12 - flick * 0.6, 0);
      ctx2.lineTo(-12, -3);
      ctx2.closePath();
      ctx2.fill();
    }
    // Hull: a swept dart with a spine fin, in cooperative teal and gold.
    ctx2.fillStyle = '#2ec4b6';
    ctx2.beginPath();
    ctx2.moveTo(18, 0);
    ctx2.lineTo(-10, 11);
    ctx2.lineTo(-5, 0);
    ctx2.lineTo(-10, -11);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = '#ffd166';
    ctx2.beginPath();
    ctx2.moveTo(18, 0);
    ctx2.lineTo(-2, 4);
    ctx2.lineTo(-2, -4);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = '#0b1526';
    ctx2.beginPath();
    ctx2.arc(6, 0, 3.4, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.restore();
    // Soft glow so the ship reads against dark space.
    const glow = ctx2.createRadialGradient(x, y, 4, x, y, 34);
    glow.addColorStop(0, 'rgba(110, 231, 255, 0.16)');
    glow.addColorStop(1, 'rgba(110, 231, 255, 0)');
    ctx2.fillStyle = glow;
    ctx2.beginPath();
    ctx2.arc(x, y, 34, 0, Math.PI * 2);
    ctx2.fill();
    // Speed lines when moving fast.
    const speed = shipSpeed(ship);
    if (speed > 140) {
      ctx2.strokeStyle = 'rgba(180, 220, 255, 0.35)';
      ctx2.lineWidth = 1.5;
      for (let i = 0; i < 3; i += 1) {
        const off = (i - 1) * 14;
        const px = x - Math.cos(angle) * 26 + Math.cos(angle + Math.PI / 2) * off;
        const py = y - Math.sin(angle) * 26 + Math.sin(angle + Math.PI / 2) * off;
        ctx2.beginPath();
        ctx2.moveTo(px, py);
        ctx2.lineTo(px - Math.cos(angle) * speed * 0.12, py - Math.sin(angle) * speed * 0.12);
        ctx2.stroke();
      }
    }
  }

  function draw(state, screen, time) {
    const cam = camera(state);
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#050a14';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    // Nebulae, far behind everything.
    for (const neb of state.nebulae) {
      const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
      g.addColorStop(0, `rgba(${neb.color}, 0.20)`);
      g.addColorStop(1, `rgba(${neb.color}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(neb.x, neb.y, neb.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Stars, twinkling gently.
    for (const s of state.stars) {
      const a = 0.45 + 0.4 * Math.sin(time * 1.5 + s.tw);
      ctx.fillStyle = `rgba(220, 235, 255, ${a * s.depth})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // World edge.
    ctx.strokeStyle = 'rgba(120, 190, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, WORLD.width - 40, WORLD.height - 40);

    // Scan range ring around the ship, and the course line to the target.
    const ship = state.ship;
    if (state.phase !== 'title') {
      ctx.strokeStyle = 'rgba(110, 231, 255, 0.20)';
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, MISSION.scanRange, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (state.target && state.phase !== 'title') {
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.lineTo(state.target.x, state.target.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(state.target.x, state.target.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Selected body marker.
    if (state.selected && state.phase !== 'title') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.selected.x, state.selected.y, state.selected.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const body of state.bodies) drawBody(ctx, body, time);
    // Scan pulse while scanning.
    if (state.phase === PHASE_SCAN && state.job) {
      const r = state.job.body.radius + state.job.progress * 260;
      ctx.strokeStyle = `rgba(110, 231, 255, ${1 - state.job.progress})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(state.job.body.x, state.job.body.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Mining sparks.
    if (state.phase === PHASE_MINE && state.job) {
      if (Math.random() < 0.5) {
        spawnParticles(state.job.body.x, state.job.body.y, '#ffd166', 2, 90);
      }
    }
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= 1 / 60;
      p.x += p.vx / 60;
      p.y += p.vy / 60;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      ctx.globalAlpha = 1;
    }
    drawShip(ctx, ship, time); // The title sits over a live sky, ship and all.
    ctx.restore();
    void screen;
  }

  return { draw, camera };
}
