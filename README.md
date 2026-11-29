![Tinkerfall](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/vedreal/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/vedreal/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

# Tinkerfall — Physics Sandbox

Build it. Break it. Launch it.

Tinkerfall is an original 2D canvas physics sandbox game that plays offline in a
desktop browser from its own static files — no network request, no library, just
plain JavaScript and a small Verlet point-and-stick physics engine written for
this game.

Bounty: https://make.fun/bounty/best-physics-sandbox-game-20261129-0300

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open
http://localhost:8080). Pick a tool from the toolbar, build a structure, then
press **Play** (Space) and watch physics do its thing.

**Build tools** (keys 1–0): Beam, Wheel, Spring, Rope, Rocket, Balloon, Weight,
Anchor, Eraser, Grab. Drag beams between points, drop wheels and rockets onto
your structure, tie on balloons, then fire the rockets with Space. Beams glow
red when stressed and snap with a burst of particles when they break.

**Levels** (4 challenges + Free Play):

1. **Span the Gap** — bridge the canyon so the crate can roll to the flag.
2. **Drop Test** — build a cage around the egg that survives a 3-storey drop.
3. **Reach the Star** — lift the lantern up to the star with balloons and rockets.
4. **Rocket Rider** — build a vehicle, fire the rockets, reach the far flag.
5. **Free Play** — no goal, no budget. Just build and break things.

Each level has a parts budget and a par score: finish under par for 3 stars.
Score, budget, stars and progress are shown in the HUD. Sound effects are
synthesized with the Web Audio API (M to mute).

**Screenshot demos:** add `?demo=collapse`, `?demo=flight`, `?demo=build` or
`?demo=result` to the URL to load a pre-built scene in action.

## Source layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`.
- `serve.ts` — tiny static server for local play-testing (`node serve.ts`).
- `game/index.html` — the page, toolbar, HUD and canvas.
- `game/style.css` — flat cream/navy/red UI.
- `game/src/physics.js` — Verlet engine: points, sticks, breakable joints,
  terrain collision, particles.
- `game/src/parts.js` — the buildable parts and the build/erase tools.
- `game/src/levels.js` — the five levels: terrain, goals, budgets, par scores.
- `game/src/render.js` — all canvas drawing (sky, terrain, parts, goal markers).
- `game/src/audio.js` — synthesized sound effects (Web Audio, no audio files).
- `game/src/input.js` — mouse + keyboard input and tool switching.
- `game/src/demo.js` — pre-built demo scenes for the screenshots.
- `game/src/main.js` — game loop, level setup, scoring, HUD wiring.
- `vendor/makefun-game.ts` — the make.fun dossier library, copied unchanged.
- `screenshots/` — four real renders of this game's own code in a browser.
- `shots.json` — the URL query used for each screenshot.

## License

MIT — see `LICENSE`.
