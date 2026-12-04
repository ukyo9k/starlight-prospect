# Starlight Prospect

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ukyo9k/starlight-prospect/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ukyo9k/starlight-prospect/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A 2D canvas space exploration game built for the [make.fun best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200): fly a prospector ship through the Meridian Reach, scan seven bodies, dig what pays, and sell it at Hearthgate before the survey window closes. The game runs entirely from its own static files — no build step, no network.

![Starlight Prospect](screenshot.png)

## The game

You are a prospector for the Starlight Cooperative with a 5-minute survey window and a 600-credit target. Every body in the Reach pays differently, and the further out you fly, the richer the find:

- **Vellum** — rust-red rock, open ferrite seams (6 cr/unit)
- **Tarsis** — dune seas hiding cuprite (9 cr/unit)
- **Kestrel's Veil** — a banded gas giant; scoop helium-3 (12 cr/unit) and it refills your tanks too
- **Mire** — a swamp world where aether crystals grow like reeds (20 cr/unit)
- **The Hollow** — a dead freighter with 80 credits of salvage still warm aboard
- **The Whisper** — a signal with no sender that answers back in your own voice (60 credits of data)

- **Decisions:** thrust burns fuel, and fuel is the route. Go far for the rich ground or work the near rocks and bank early? Your ore hold fits 40 units — fill it, then fly home to sell.
- **Feel:** real drift and thrust with engine flame and speed lines, a scan ring that answers with a discovery, mining sparks, and a low-fuel warning that means it.
- **HUD:** fuel gauge, credits against target, ore hold, survey clock, discoveries found, a live mission log, and a star-chart minimap.
- **Sound:** everything is synthesized with WebAudio — thrust hum, scan pings, mining clinks, sale chimes, warning beeps. No audio files.
- **Controls:** ↑/W thrust, ←/→ turn, click a body to target it (scan / land / dock when close), Q scan, E act, A autopilot, P pause, M mute, R fly again.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static server. The game is plain files under `game/` — `index.html` plus ES modules in `game/src/` — and plays with no network request.

## Layout

- `game/index.html` — page shell and canvas
- `game/src/config.js` — tuning, world size, mission numbers, palette
- `game/src/random.js` — seeded random source for the sky
- `game/src/planets.js` — the seven bodies: names, ores, yields, discoveries
- `game/src/ship.js` — prospector ship physics: thrust, drift, fuel burn
- `game/src/world.js` — the survey run: clock, credits, scan/mine/dock jobs, win/lose
- `game/src/scan.js` — steering and the autopilot that flies a whole survey loop
- `game/src/render.js` — all drawing: nebulae, planets, ship, particles
- `game/src/hud.js` — top bar, mission log, star-chart minimap, screens
- `game/src/audio.js` — synthesized WebAudio sound
- `game/src/log.js` — mission log store
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — deterministic `?shot=` scenes for the screenshots
- `game/src/main.js` — game loop and screen state machine
- `main.ts` — hand-in program: copies game/ and screenshots/ and writes dossier.json
- `serve.ts` — tiny static server for local play-testing
