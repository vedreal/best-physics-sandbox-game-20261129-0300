// physics.js — a small Verlet point-and-stick physics engine, written for Tinkerfall.
// Points carry position and previous position; sticks hold pairs of points at a rest
// length and snap (with a particle burst) when stretched past their breaking strain.
// Circles (wheels, weights, balloons) collide with terrain segments as discs.

export class Vec {
  static dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
}

export class Point {
  constructor(x, y, opts = {}) {
    this.x = x; this.y = y;
    this.px = x; this.py = y;
    this.mass = opts.mass ?? 1;
    this.fixed = !!opts.fixed;
    this.radius = opts.radius ?? 4;
    this.kind = opts.kind ?? 'node'; // node | wheel | weight | balloon | rocket | anchor
    this.dead = false;
  }
  get vx() { return this.x - this.px; }
  get vy() { return this.y - this.py; }
}

export class Stick {
  constructor(a, b, opts = {}) {
    this.a = a; this.b = b;
    this.rest = Vec.dist(a.x, a.y, b.x, b.y);
    this.strength = opts.strength ?? 1;   // 0..1, how stiff the correction is
    this.breakStrain = opts.breakStrain ?? 0.35; // stretch ratio that snaps it
    this.kind = opts.kind ?? 'beam';      // beam | spring | rope
    this.broken = false;
    this.color = opts.color ?? '#8a6d4b';
  }
  strain() {
    const d = Vec.dist(this.a.x, this.a.y, this.b.x, this.b.y);
    return Math.abs(d - this.rest) / this.rest;
  }
}

// A terrain segment: a static line the world collides with. `oneWay` lets things
// pass from below (platforms); otherwise it is solid from both sides.
export class Segment {
  constructor(x1, y1, x2, y2, opts = {}) {
    this.x1 = x1; this.y1 = y1; this.x2 = x2; this.y2 = y2;
    this.oneWay = !!opts.oneWay;
    this.color = opts.color ?? '#5c7a4d';
  }
}

export class World {
  constructor(opts = {}) {
    this.gravity = opts.gravity ?? 0.45;
    this.airDrag = opts.airDrag ?? 0.999;
    this.iterations = opts.iterations ?? 5;
    this.points = [];
    this.sticks = [];
    this.segments = [];
    this.particles = [];
    this.onBreak = null;   // (stick) => void, hooked up for sound + particles
    this.onImpact = null;  // (point, speed) => void
    this.time = 0;
  }

  addPoint(p) { this.points.push(p); return p; }
  addStick(s) { this.sticks.push(s); return s; }
  addSegment(s) { this.segments.push(s); return s; }

  clearDynamic() {
    this.points = this.points.filter((p) => p.fixed);
    this.sticks = [];
    this.particles = [];
  }

  // ---- simulation step -------------------------------------------------
  step(dt = 1) {
    this.time += dt;
    const g = this.gravity * dt;
    for (const p of this.points) {
      if (p.fixed || p.dead) continue;
      const vx = (p.x - p.px) * this.airDrag;
      const vy = (p.y - p.py) * this.airDrag;
      p.px = p.x; p.py = p.y;
      // Balloons float up; rockets are pushed by their own thrust in main.js.
      const lift = p.kind === 'balloon' ? -0.55 : 0;
      p.x += vx;
      p.y += vy + g * p.mass + lift;
    }
    for (let i = 0; i < this.iterations; i++) this.solveConstraints();
    this.collide();
    this.updateParticles();
  }

  solveConstraints() {
    for (const s of this.sticks) {
      if (s.broken || s.a.dead || s.b.dead) continue;
      const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y;
      const d = Math.hypot(dx, dy) || 0.0001;
      const diff = (d - s.rest) / d;
      // Springs are soft; beams are near-rigid.
      const k = s.kind === 'spring' ? 0.12 * s.strength : 0.85 * s.strength;
      const wa = s.a.fixed ? 0 : 1 / s.a.mass;
      const wb = s.b.fixed ? 0 : 1 / s.b.mass;
      const wsum = wa + wb;
      if (wsum === 0) continue;
      const ox = dx * diff * k, oy = dy * diff * k;
      if (!s.a.fixed) { s.a.x += ox * (wa / wsum); s.a.y += oy * (wa / wsum); }
      if (!s.b.fixed) { s.b.x -= ox * (wb / wsum); s.b.y -= oy * (wb / wsum); }
      if (s.strain() > s.breakStrain) this.breakStick(s);
    }
  }

  breakStick(s) {
    if (s.broken) return;
    s.broken = true;
    this.spawnBurst((s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2, '#d9a441', 10);
    if (this.onBreak) this.onBreak(s);
  }

  collide() {
    for (const p of this.points) {
      if (p.fixed || p.dead) continue;
      for (const seg of this.segments) {
        this.collidePointSegment(p, seg);
      }
      // World bounds: soft walls left/right, floor handled by segments.
      if (p.x < p.radius) { p.x = p.radius; }
      if (p.x > World.WIDTH - p.radius) { p.x = World.WIDTH - p.radius; }
      if (p.y > World.HEIGHT - p.radius) {
        p.y = World.HEIGHT - p.radius;
        // Bounce a little, lose energy.
        const vy = p.y - p.py;
        p.py = p.y + vy * 0.35;
      }
    }
  }

  collidePointSegment(p, seg) {
    const dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1;
    const lenSq = dx * dx + dy * dy || 0.0001;
    let t = ((p.x - seg.x1) * dx + (p.y - seg.y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const cx = seg.x1 + dx * t, cy = seg.y1 + dy * t;
    let nx = p.x - cx, ny = p.y - cy;
    const d = Math.hypot(nx, ny);
    const r = p.radius;
    if (d >= r) return;
    if (seg.oneWay && p.py - p.y > 0 && p.y - r > cy) return; // fell through from above only
    if (d === 0) { nx = 0; ny = -1; } else { nx /= d; ny /= d; }
    const push = r - d;
    p.x += nx * push; p.y += ny * push;
    // Friction: damp the tangential velocity a touch.
    const vx = p.x - p.px, vy = p.y - p.py;
    const impact = Math.abs(vx * nx + vy * ny);
    if (impact > 6 && this.onImpact) this.onImpact(p, impact);
    p.px = p.x - vx * 0.92;
    p.py = p.y - vy * 0.92;
  }

  // ---- particles -------------------------------------------------------
  spawnBurst(x, y, color, n = 8) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1 + Math.random() * 3;
      this.particles.push({
        x, y, px: x - Math.cos(a) * sp, py: y - Math.sin(a) * sp,
        life: 24 + Math.random() * 18, color, size: 2 + Math.random() * 3,
      });
    }
  }
  updateParticles() {
    for (const pt of this.particles) {
      const vx = (pt.x - pt.px) * 0.98, vy = (pt.y - pt.py) * 0.98;
      pt.px = pt.x; pt.py = pt.y;
      pt.x += vx; pt.y += vy + 0.25;
      pt.life--;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  // ---- queries ---------------------------------------------------------
  pointAt(x, y, maxDist = 14) {
    let best = null, bestD = maxDist;
    for (const p of this.points) {
      if (p.dead) continue;
      const d = Vec.dist(x, y, p.x, p.y);
      if (d < bestD) { best = p; bestD = d; }
    }
    return best;
  }
  stickAt(x, y, maxDist = 8) {
    for (const s of this.sticks) {
      if (s.broken) continue;
      const d = World.distToSegment(x, y, s.a.x, s.a.y, s.b.x, s.b.y);
      if (d < maxDist) return s;
    }
    return null;
  }
  static distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy || 0.0001;
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
  }

  get aliveSticks() { return this.sticks.filter((s) => !s.broken); }
  get brokenCount() { return this.sticks.filter((s) => s.broken).length; }
}

World.WIDTH = 1280;
World.HEIGHT = 720;
