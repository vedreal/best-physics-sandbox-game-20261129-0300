// input.js — mouse + keyboard input for Tinkerfall. The canvas is the build area:
// click-drag with a beam/spring/rope tool draws a part between two points, click
// with a spawn tool drops that part, eraser removes, grab drags points while the
// simulation runs. Number keys 1-0 switch tools, Space fires rockets and also
// toggles play, P pauses, R resets the level, M mutes.

import { PARTS, makeNode, makeBeam, makeWheel, makeWeight, makeBalloon, makeRocket, makeAnchor, eraseAt } from './parts.js';

export const TOOL_ORDER = ['beam', 'wheel', 'spring', 'rope', 'rocket', 'balloon', 'weight', 'anchor', 'eraser', 'grab'];

export class Input {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game; // main.js Game instance (callbacks live there)
    this.mouse = { x: 0, y: 0, down: false };
    this.dragStart = null; // {x, y, point} when a drag tool is active
    this.grabbed = null;
    this.attachEvents();
  }

  pos(e) {
    const r = this.canvas.getBoundingClientRect();
    const sx = this.canvas.width / r.width;
    const sy = this.canvas.height / r.height;
    return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
  }

  attachEvents() {
    this.canvas.addEventListener('mousedown', (e) => {
      this.game.sounds.ensure();
      const p = this.pos(e);
      this.mouse = { ...p, down: true };
      this.onDown(p);
    });
    this.canvas.addEventListener('mousemove', (e) => {
      const p = this.pos(e);
      this.mouse = { ...p, down: this.mouse.down };
      this.onMove(p);
    });
    window.addEventListener('mouseup', (e) => {
      this.mouse.down = false;
      this.onUp(this.pos(e));
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this.onKey(e));
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') this.game.spaceHeld = false;
    });
  }

  onDown(p) {
    const tool = this.game.tool;
    const world = this.game.world;
    if (tool === 'eraser') {
      if (eraseAt(world, p.x, p.y)) this.game.sounds.pop();
      return;
    }
    if (tool === 'grab') {
      this.grabbed = world.pointAt(p.x, p.y, 20);
      return;
    }
    if (tool === 'beam' || tool === 'spring' || tool === 'rope') {
      // Start from the nearest existing point, or a fresh node.
      const near = world.pointAt(p.x, p.y, 18);
      this.dragStart = { x: p.x, y: p.y, point: near ?? makeNode(world, p.x, p.y) };
      return;
    }
    // Spawn tools: attach to a nearby point when one is close, else free-standing.
    const near = world.pointAt(p.x, p.y, 20);
    const g = this.game;
    if (tool === 'wheel') { makeWheel(world, p.x, p.y, near); g.sounds.place(); }
    else if (tool === 'weight') { makeWeight(world, p.x, p.y, near); g.sounds.place(); }
    else if (tool === 'balloon') { makeBalloon(world, p.x, p.y, near); g.sounds.place(); }
    else if (tool === 'rocket') { makeRocket(world, p.x, p.y, near); g.sounds.place(); }
    else if (tool === 'anchor') { makeAnchor(world, p.x, p.y); g.sounds.place(); }
    g.refreshHud();
  }

  onMove(p) {
    const g = this.game;
    if (this.grabbed) {
      this.grabbed.x = p.x; this.grabbed.y = p.y;
      this.grabbed.px = p.x; this.grabbed.py = p.y;
      return;
    }
    if (this.dragStart) {
      g.view.ghost = { x1: this.dragStart.x, y1: this.dragStart.y, x2: p.x, y2: p.y };
    }
  }

  onUp(p) {
    const g = this.game;
    if (this.grabbed) { this.grabbed = null; return; }
    if (!this.dragStart) return;
    const tool = g.tool;
    const world = g.world;
    const start = this.dragStart;
    this.dragStart = null;
    g.view.ghost = null;
    const end = world.pointAt(p.x, p.y, 18) ?? makeNode(world, p.x, p.y);
    if (end === start.point) return; // too short: not a part
    const dist = Math.hypot(end.x - start.point.x, end.y - start.point.y);
    if (dist < 24) return;
    makeBeam(world, start.point, end, tool);
    g.sounds.place();
    g.refreshHud();
  }

  onKey(e) {
    const g = this.game;
    if (e.code === 'Space') {
      g.spaceHeld = true;
      if (!e.repeat) g.togglePlay();
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyP') { g.togglePlay(); return; }
    if (e.code === 'KeyR') { g.resetLevel(); return; }
    if (e.code === 'KeyM') {
      g.sounds.enabled = !g.sounds.enabled;
      g.refreshHud();
      return;
    }
    if (e.code === 'KeyC') { g.clearBuild(); return; }
    if (e.code === 'Digit1') g.setTool('beam');
    if (e.code === 'Digit2') g.setTool('wheel');
    if (e.code === 'Digit3') g.setTool('spring');
    if (e.code === 'Digit4') g.setTool('rope');
    if (e.code === 'Digit5') g.setTool('rocket');
    if (e.code === 'Digit6') g.setTool('balloon');
    if (e.code === 'Digit7') g.setTool('weight');
    if (e.code === 'Digit8') g.setTool('anchor');
    if (e.code === 'Digit9') g.setTool('eraser');
    if (e.code === 'Digit0') g.setTool('grab');
    if (e.code === 'ArrowRight' || e.code === 'KeyN') g.nextLevel();
    if (e.code === 'ArrowLeft') g.prevLevel();
  }
}

export { PARTS };
