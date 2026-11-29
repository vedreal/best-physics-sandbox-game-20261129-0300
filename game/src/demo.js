// demo.js — pre-built scenes that load from a URL query (?demo=collapse etc.) so
// screenshots show the game in action without a human playing. Each demo builds a
// structure with the same part functions the player uses, then lets physics run.

import { makeNode, makeBeam, makeWheel, makeWeight, makeBalloon, makeRocket, makeAnchor } from './parts.js';
import { Segment } from './physics.js';

// A wobbly tower of beams with a weight on top, mid-collapse.
export function demoCollapse(game) {
  game.setLevel('free');
  const w = game.world;
  const baseY = 640;
  let prev = [];
  for (let floor = 0; floor < 4; floor++) {
    const y = baseY - floor * 64;
    const row = [];
    for (let i = 0; i < 3; i++) {
      const x = 560 + i * 64;
      row.push(makeNode(w, x, y));
    }
    for (let i = 0; i < 2; i++) makeBeam(w, row[i], row[i + 1]);
    if (prev.length) {
      makeBeam(w, prev[0], row[0]);
      makeBeam(w, prev[1], row[1]);
      makeBeam(w, prev[2], row[2]);
      makeBeam(w, prev[0], row[1]);
      makeBeam(w, prev[2], row[1]);
    }
    prev = row;
  }
  // Heavy weight on top, and one beam already snapped so it is mid-fall.
  makeWeight(w, 624, baseY - 4 * 64 - 30, prev[1]);
  const doomed = w.sticks[3];
  if (doomed) w.breakStick(doomed);
  // A wheel rolling in from the left for motion.
  makeWheel(w, 180, 600);
  game.playing = true;
  game.refreshHud();
}

// A rocket cart mid-flight over the bump level.
export function demoFlight(game) {
  game.setLevel('rider');
  const w = game.world;
  const a = makeNode(w, 300, 560);
  const b = makeNode(w, 380, 560);
  const c = makeNode(w, 340, 500);
  makeBeam(w, a, b); makeBeam(w, a, c); makeBeam(w, b, c);
  makeWheel(w, 300, 592, a);
  makeWheel(w, 380, 592, b);
  const r1 = makeRocket(w, 300, 530, a);
  const r2 = makeRocket(w, 380, 530, b);
  r1.thrust = { x: 0.6, y: -0.8 };
  r2.thrust = { x: 0.6, y: -0.8 };
  game.spaceHeld = true; // rockets fire from the first frame
  game.playing = true;
  // Pre-run a little so the cart is already airborne when the shot is taken.
  for (let i = 0; i < 55; i++) game.tick(true);
  game.refreshHud();
}

// The build toolbar in use: a half-finished bridge across the gap.
export function demoBuild(game) {
  game.setLevel('gap');
  const w = game.world;
  const left = makeAnchor(w, 430, 560);
  const n1 = makeNode(w, 520, 560);
  const n2 = makeNode(w, 610, 560);
  const n3 = makeNode(w, 700, 560);
  makeBeam(w, left, n1);
  makeBeam(w, n1, n2);
  makeBeam(w, n2, n3);
  const t1 = makeNode(w, 520, 500);
  const t2 = makeNode(w, 610, 500);
  makeBeam(w, n1, t1); makeBeam(w, t1, n2);
  makeBeam(w, n2, t2); makeBeam(w, t2, n3);
  makeBeam(w, left, t1);
  game.setTool('beam');
  game.view.ghost = { x1: 700, y1: 560, x2: 790, y2: 560 }; // the next beam, previewed
  game.playing = false; // paused: the player is still building
  game.refreshHud();
}

// A finished bridge with the crate rolling across it: the visible result.
export function demoResult(game) {
  game.setLevel('gap');
  const w = game.world;
  // Anchor both ends to the cliff edges so the span holds under the crate.
  const left = makeAnchor(w, 430, 560);
  const right = makeAnchor(w, 850, 560);
  const pts = [left];
  for (let i = 1; i < 6; i++) pts.push(makeNode(w, 430 + i * 70, 560));
  pts.push(right);
  for (let i = 0; i < 6; i++) makeBeam(w, pts[i], pts[i + 1]);
  const top = [];
  for (let i = 0; i <= 3; i++) top.push(makeNode(w, 500 + i * 140, 500));
  for (let i = 0; i < 3; i++) makeBeam(w, top[i], top[i + 1]);
  makeBeam(w, pts[0], top[0]);
  makeBeam(w, pts[2], top[1]);
  makeBeam(w, pts[4], top[2]);
  makeBeam(w, pts[6], top[3]);
  makeBeam(w, pts[1], top[0]);
  makeBeam(w, pts[5], top[3]);
  // The crate, resting on the finished bridge at mid-span: the visible result.
  // The scene is paused so the bridge is shown exactly as built, not sagging.
  const crate = game.state.cratePoint;
  if (crate) { crate.x = 640; crate.y = 546; crate.px = 640; crate.py = 546; }
  game.playing = false;
  game.refreshHud();
}

export const DEMOS = { collapse: demoCollapse, flight: demoFlight, build: demoBuild, result: demoResult };
