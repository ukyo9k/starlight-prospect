// The bodies of the Meridian Reach: what each one is, what it yields, and what the
// pilot learns on first scan. Positions are fixed by the survey chart; the surface
// marks (craters, seas, ridges) are seeded so every visit looks the same.
import { WORLD } from './config.js';

export const KIND_PLANET = 'planet';
export const KIND_STATION = 'station';
export const KIND_DERELICT = 'derelict';
export const KIND_ANOMALY = 'anomaly';

const ORES = {
  ferrite: { name: 'Ferrite', price: 6, color: '#c98f5f' },
  cuprite: { name: 'Cuprite', price: 9, color: '#e07a5f' },
  helium: { name: 'Helium-3', price: 12, color: '#6ee7ff' },
  aether: { name: 'Aether crystal', price: 20, color: '#c77dff' },
};

function surfaceMarks(rng, count, radius) {
  const marks = [];
  for (let i = 0; i < count; i += 1) {
    const angle = rng.range(0, Math.PI * 2);
    const dist = rng.range(0, radius * 0.72);
    marks.push({
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      r: rng.range(radius * 0.08, radius * 0.3),
      shade: rng.range(-0.28, 0.22),
    });
  }
  return marks;
}

// The chart: seven bodies worth reaching, each further out paying better.
export function buildBodies(rng) {
  const bodies = [
    {
      id: 'hearthgate', name: 'Hearthgate Station', kind: KIND_STATION,
      x: 300, y: 900, radius: 46, color: '#9fb8d8', glow: '#6ee7ff',
      blurb: 'Home berth. Sell ore and refuel here.',
      discovered: false, scanned: false, mined: 0,
      marks: surfaceMarks(rng, 4, 46),
    },
    {
      id: 'vellum', name: 'Vellum', kind: KIND_PLANET,
      x: 720, y: 480, radius: 58, color: '#b08968', glow: '#e0a458',
      ore: 'ferrite', yield: 12, fuelBonus: 0,
      blurb: 'Rust-red rock, ferrite seams open to the sky.',
      discovery: 'Ferrite seams run in open veins — easy digging, honest pay.',
      discovered: false, scanned: false, mined: 0,
      marks: surfaceMarks(rng, 14, 58),
    },
    {
      id: 'tarsis', name: 'Tarsis', kind: KIND_PLANET,
      x: 1240, y: 1120, radius: 66, color: '#d9a05b', glow: '#f4a261',
      ore: 'cuprite', yield: 10, fuelBonus: 0,
      blurb: 'Dune seas hide cuprite under the sand.',
      discovery: 'Cuprite nodules roll in the dune seas — the sand sings when you dig.',
      discovered: false, scanned: false, mined: 0,
      marks: surfaceMarks(rng, 16, 66),
    },
    {
      id: 'kestrel', name: "Kestrel's Veil", kind: KIND_PLANET,
      x: 1720, y: 430, radius: 88, color: '#7fb5c9', glow: '#6ee7ff',
      ore: 'helium', yield: 8, fuelBonus: 30, ring: true,
      blurb: 'A banded giant. Scoop helium-3 — and top up your tanks.',
      discovery: 'Helium-3 hangs in the cloud bands. Scooping also refills the tanks.',
      discovered: false, scanned: false, mined: 0,
      marks: surfaceMarks(rng, 10, 88),
    },
    {
      id: 'mire', name: 'Mire', kind: KIND_PLANET,
      x: 2140, y: 1240, radius: 62, color: '#5f8d6e', glow: '#9bf6b0',
      ore: 'aether', yield: 6, fuelBonus: 0,
      blurb: 'A swamp world where aether crystals grow like reeds.',
      discovery: 'Aether crystals grow here like reeds — the richest find in the Reach.',
      discovered: false, scanned: false, mined: 0,
      marks: surfaceMarks(rng, 18, 62),
    },
    {
      id: 'hollow', name: 'The Hollow', kind: KIND_DERELICT,
      x: 2280, y: 720, radius: 40, color: '#8a8f98', glow: '#ffb347',
      salvage: 80,
      blurb: 'A dead freighter, drifting. Something aboard is still warm.',
      discovery: 'The Hollow’s vault still holds 80 credits of salvage. Somebody left in a hurry.',
      discovered: false, scanned: false, mined: 0,
      marks: surfaceMarks(rng, 6, 40),
    },
    {
      id: 'whisper', name: 'The Whisper', kind: KIND_ANOMALY,
      x: 1320, y: 1620, radius: 34, color: '#c77dff', glow: '#e0aaff',
      salvage: 60,
      blurb: 'A signal with no sender. It answers back in your own voice.',
      discovery: 'The Whisper repeats your last transmission, one word changed. Worth 60 credits of data.',
      discovered: false, scanned: false, mined: 0,
      marks: surfaceMarks(rng, 5, 34),
    },
  ];
  return bodies;
}

export function oreInfo(key) {
  return ORES[key];
}

export function bodyAt(bodies, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const body of bodies) {
    const d = Math.hypot(body.x - x, body.y - y);
    if (d < body.radius + 26 && d < bestDist) {
      best = body;
      bestDist = d;
    }
  }
  return best;
}

export function nearestBody(bodies, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const body of bodies) {
    const d = Math.hypot(body.x - x, body.y - y);
    if (d < bestDist) {
      best = body;
      bestDist = d;
    }
  }
  return { body: best, dist: bestDist };
}

// How much a body still yields: the first dig is full, the second is half, and
// after that the vein is worked out — the Reach does not refill itself.
export function currentYield(body) {
  if (body.kind !== KIND_PLANET) return 0;
  if (body.mined >= 2) return 0;
  return body.mined === 0 ? body.yield : Math.max(1, Math.floor(body.yield / 2));
}

// Bodies that can be discovered by scanning: everything but the home station.
export function discoverableCount(bodies) {
  return bodies.filter((b) => b.kind !== KIND_STATION).length;
}

export function worldBounds() {
  return WORLD;
}
