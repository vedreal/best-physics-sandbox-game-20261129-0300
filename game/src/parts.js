// parts.js — the buildable parts of Tinkerfall and the tools that place them.
// Every part is built from the physics engine's points and sticks, so the whole
// game is one consistent simulation: a beam is two points plus a stick, a wheel
// is a heavy round point, a rocket is a point that pushes itself.

import { Point, Stick } from './physics.js';

export const PARTS = {
  beam:    { name: 'Beam',    icon: '━', cost: 1, hint: 'Drag between two points to build a beam' },
  wheel:   { name: 'Wheel',   icon: '◉', cost: 2, hint: 'Click to drop a rolling wheel' },
  spring:  { name: 'Spring',  icon: '∿', cost: 2, hint: 'Drag between two points for a bouncy spring' },
  rope:    { name: 'Rope',    icon: '～', cost: 1, hint: 'Drag between two points for a loose rope' },
  rocket:  { name: 'Rocket',  icon: '🚀', cost: 3, hint: 'Click to attach a rocket (fires with Space)' },
  balloon: { name: 'Balloon', icon: '🎈', cost: 2, hint: 'Click to tie on a lifting balloon' },
  weight:  { name: 'Weight',  icon: '●', cost: 2, hint: 'Click to drop a heavy weight' },
  anchor:  { name: 'Anchor',  icon: '⚓', cost: 1, hint: 'Click to pin a fixed anchor point' },
  eraser:  { name: 'Eraser',  icon: '⌫', cost: 0, hint: 'Click a part to remove it' },
  grab:    { name: 'Grab',    icon: '✋', cost: 0, hint: 'Drag any point to move it while playing' },
};

// A node is the small joint point beams connect to.
export function makeNode(world, x, y) {
  return world.addPoint(new Point(x, y, { mass: 0.6, radius: 5, kind: 'node' }));
}

export function makeBeam(world, a, b, kind = 'beam') {
  const opts = kind === 'spring'
    ? { kind: 'spring', strength: 0.9, breakStrain: 0.9, color: '#3f8f5f' }
    : kind === 'rope'
      ? { kind: 'rope', strength: 0.35, breakStrain: 0.6, color: '#a08050' }
      : { kind: 'beam', strength: 1, breakStrain: 0.28, color: '#8a6d4b' };
  return world.addStick(new Stick(a, b, opts));
}

// A wheel: one heavy round point, optionally joined to a node with an axle stick.
export function makeWheel(world, x, y, axleTo = null) {
  const w = world.addPoint(new Point(x, y, { mass: 2.2, radius: 16, kind: 'wheel' }));
  if (axleTo) world.addStick(new Stick(axleTo, w, { kind: 'beam', strength: 1, breakStrain: 0.3, color: '#5b6b7a' }));
  return w;
}

export function makeWeight(world, x, y, attachTo = null) {
  const w = world.addPoint(new Point(x, y, { mass: 5, radius: 13, kind: 'weight' }));
  if (attachTo) world.addStick(new Stick(attachTo, w, { kind: 'beam', strength: 1, breakStrain: 0.25, color: '#7a5b6b' }));
  return w;
}

export function makeBalloon(world, x, y, attachTo = null) {
  const b = world.addPoint(new Point(x, y, { mass: 0.4, radius: 15, kind: 'balloon' }));
  if (attachTo) world.addStick(new Stick(attachTo, b, { kind: 'rope', strength: 0.5, breakStrain: 0.5, color: '#c94f6d' }));
  return b;
}

// A rocket: a light point with a thrust direction; main.js fires it while Space is held.
export function makeRocket(world, x, y, attachTo = null) {
  const r = world.addPoint(new Point(x, y, { mass: 0.8, radius: 9, kind: 'rocket' }));
  r.thrust = { x: 0, y: -1 }; // fires upward by default
  r.fuel = 240;               // frames of thrust
  if (attachTo) world.addStick(new Stick(attachTo, r, { kind: 'beam', strength: 1, breakStrain: 0.3, color: '#b8452e' }));
  return r;
}

export function makeAnchor(world, x, y) {
  return world.addPoint(new Point(x, y, { mass: 1, radius: 6, kind: 'anchor', fixed: true }));
}

// Remove a point and every stick touching it.
export function eraseAt(world, x, y) {
  const p = world.pointAt(x, y, 16);
  if (p && !p.fixed) {
    p.dead = true;
    world.sticks = world.sticks.filter((s) => {
      if (s.a === p || s.b === p) { s.broken = true; return false; }
      return true;
    });
    world.points = world.points.filter((q) => q !== p);
    return true;
  }
  const s = world.stickAt(x, y, 9);
  if (s) {
    s.broken = true;
    world.sticks = world.sticks.filter((q) => q !== s);
    return true;
  }
  return false;
}

// Count the build cost of the player's current structure (for the budget meter).
export function buildCost(world, level) {
  let cost = 0;
  for (const s of world.sticks) if (!s.broken) cost += s.kind === 'beam' ? 1 : 2;
  for (const p of world.points) {
    if (p.fixed || p.kind === 'node') continue;
    // Level props (crate, lantern, egg) are the goal, not the player's build.
    if (p.kind === 'crate' || p.kind === 'lantern' || p.kind === 'egg') continue;
    cost += p.kind === 'wheel' || p.kind === 'weight' ? 2 : p.kind === 'rocket' ? 3 : 2;
  }
  return cost;
}
