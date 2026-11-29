// levels.js — the challenges of Tinkerfall. Each level is a small world: terrain
// segments, a goal to reach, a parts budget, and a par score. Free Play has no goal.

export const LEVELS = [
  {
    id: 'gap',
    name: '1 · Span the Gap',
    tagline: 'Bridge the canyon so the crate can roll across.',
    budget: 24,
    par: 14,
    ground: [
      // left cliff, right cliff, canyon floor far below
      { x1: 0, y1: 560, x2: 430, y2: 560 },
      { x1: 850, y1: 560, x2: 1280, y2: 560 },
      { x1: 430, y1: 560, x2: 470, y2: 700 },
      { x1: 850, y1: 560, x2: 810, y2: 700 },
      { x1: 470, y1: 700, x2: 810, y2: 700 },
    ],
    // The crate the player must get to the flag.
    crate: { x: 120, y: 520 },
    flag: { x: 1150, y: 560 },
    goalText: 'Get the crate to the flag on the far cliff.',
    check(world, state) {
      const c = state.cratePoint;
      if (!c) return false;
      return Math.hypot(c.x - 1150, c.y - 560) < 70;
    },
    hint: 'Beams are cheap. Triangles are strong. Anchor to the cliff edges.',
  },
  {
    id: 'drop',
    name: '2 · Drop Test',
    tagline: 'Build a cage around the egg that survives a 3-storey drop.',
    budget: 30,
    par: 18,
    ground: [
      { x1: 0, y1: 640, x2: 1280, y2: 640 },
    ],
    dropHeight: 180,
    egg: { x: 640, y: 220 },
    goalText: 'Drop the cage from the platform. The egg must not crack.',
    check(world, state) {
      if (!state.dropped || world.time < state.dropTime + 150) return false;
      const e = state.eggPoint;
      if (!e || e.dead) return false;
      // Egg survives if it is still near the ground, intact, and slow.
      return e.y > 560 && Math.abs(e.y - e.py) < 2.5;
    },
    hint: 'Springs and ropes soak up the fall. A rigid box shatters.',
  },
  {
    id: 'star',
    name: '3 · Reach the Star',
    tagline: 'Lift the lantern up to the star with balloons and rockets.',
    budget: 26,
    par: 16,
    ground: [
      { x1: 0, y1: 640, x2: 1280, y2: 640 },
      { x1: 900, y1: 640, x2: 1280, y2: 480 }, // a hill on the right
    ],
    lantern: { x: 320, y: 600 },
    star: { x: 320, y: 120 },
    goalText: 'Raise the lantern to touch the star.',
    check(world, state) {
      const l = state.lanternPoint;
      if (!l) return false;
      return Math.hypot(l.x - 320, l.y - 120) < 60;
    },
    hint: 'Balloons lift gently, rockets lift fast. Tie them to the lantern.',
  },
  {
    id: 'rider',
    name: '4 · Rocket Rider',
    tagline: 'Build a vehicle, fire the rockets, reach the far flag.',
    budget: 34,
    par: 20,
    ground: [
      { x1: 0, y1: 620, x2: 500, y2: 620 },
      { x1: 500, y1: 620, x2: 700, y2: 560 }, // a bump
      { x1: 700, y1: 560, x2: 900, y2: 620 },
      { x1: 900, y1: 620, x2: 1280, y2: 620 },
    ],
    flag: { x: 1200, y: 620 },
    startPad: { x: 140, y: 600 },
    goalText: 'Drive or fly any vehicle to the flag. Hold Space to fire rockets.',
    check(world, state) {
      // Any player-built point near the flag counts.
      for (const p of world.points) {
        if (p.fixed || p.dead || p.kind === 'node') continue;
        if (Math.hypot(p.x - 1200, p.y - 620) < 80) return true;
      }
      return false;
    },
    hint: 'Wheels roll, rockets push. A wheel + rocket cart is a good start.',
  },
  {
    id: 'free',
    name: 'Free Play',
    tagline: 'No goal, no budget. Just build and break things.',
    budget: 999,
    par: 0,
    ground: [
      { x1: 0, y1: 640, x2: 1280, y2: 640 },
      { x1: 200, y1: 640, x2: 420, y2: 520 },
      { x1: 860, y1: 640, x2: 1080, y2: 520 },
    ],
    goalText: 'Free play: build anything, then press Play and watch it fall.',
    check() { return false; },
    hint: 'Try a tall tower, a swing, or a rocket-powered swing set.',
  },
];

export function levelById(id) {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}
