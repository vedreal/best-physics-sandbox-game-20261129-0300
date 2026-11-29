// main.js — Tinkerfall's game loop, level setup, HUD wiring and scoring.
// Builds the world from a level, steps the physics, fires rockets while Space is
// held, checks the level goal, and awards stars from parts used against par.

import { World, Point, Segment } from './physics.js';
import { PARTS, buildCost, makeNode, makeWheel } from './parts.js';
import { LEVELS, levelById } from './levels.js';
import { drawScene } from './render.js';
import { SoundBank } from './audio.js';
import { Input, TOOL_ORDER } from './input.js';
import { DEMOS } from './demo.js';

const $ = (id) => document.getElementById(id);

export class Game {
  constructor() {
    this.canvas = $('game');
    this.ctx = this.canvas.getContext('2d');
    this.world = new World();
    this.sounds = new SoundBank();
    this.levelIndex = 0;
    this.level = LEVELS[0];
    this.state = {};          // level-specific live points (crate, egg, ...)
    this.tool = 'beam';
    this.playing = false;
    this.spaceHeld = false;
    this.won = false;
    this.stars = 0;
    this.view = { level: this.level, state: this.state, ghost: null };
    this.totalScore = 0;
    this.levelsWon = new Set();
    this.world.onBreak = () => this.sounds.snap();
    this.world.onImpact = (p, speed) => this.sounds.thud(Math.min(1, speed / 14));
    this.input = new Input(this.canvas, this);
    this.buildToolbar();
    this.buildLevelButtons();
    this.wireButtons();
    this.setLevel('gap');
    this.loadDemoFromUrl();
    requestAnimationFrame(() => this.loop());
  }

  // ---- level setup ------------------------------------------------------
  setLevel(id) {
    this.levelIndex = LEVELS.findIndex((l) => l.id === id);
    this.level = LEVELS[this.levelIndex];
    this.world = new World();
    this.world.onBreak = () => this.sounds.snap();
    this.world.onImpact = (p, speed) => this.sounds.thud(Math.min(1, speed / 14));
    this.state = {};
    this.won = false;
    this.stars = 0;
    this.playing = false;
    this.view = { level: this.level, state: this.state, ghost: null };
    for (const g of this.level.ground) {
      this.world.addSegment(new Segment(g.x1, g.y1, g.x2, g.y2));
    }
    // Level props: crate, egg, lantern.
    if (this.level.crate) {
      this.state.cratePoint = this.world.addPoint(
        new Point(this.level.crate.x, this.level.crate.y, { mass: 2.5, radius: 14, kind: 'crate' }));
    }
    if (this.level.egg) {
      const dropY = this.level.dropHeight ?? 200;
      this.state.eggPoint = this.world.addPoint(
        new Point(this.level.egg.x, dropY, { mass: 1, radius: 10, kind: 'egg' }));
      this.state.eggPoint.fixed = true; // pinned to the drop platform until Play
      this.state.dropTime = 0;
      this.state.dropped = false;
    }
    if (this.level.lantern) {
      this.state.lanternPoint = this.world.addPoint(
        new Point(this.level.lantern.x, this.level.lantern.y, { mass: 1.2, radius: 12, kind: 'lantern' }));
    }
    this.updateLevelButtons();
    this.refreshHud();
  }

  resetLevel() {
    const id = this.level.id;
    this.setLevel(id);
    this.sounds.pop();
  }

  clearBuild() {
    this.world.clearDynamic();
    // Re-add level props that clearDynamic removed.
    this.setLevel(this.level.id);
  }

  nextLevel() { this.setLevel(LEVELS[(this.levelIndex + 1) % LEVELS.length].id); }
  prevLevel() { this.setLevel(LEVELS[(this.levelIndex + LEVELS.length - 1) % LEVELS.length].id); }

  // ---- play / pause ------------------------------------------------------
  togglePlay() {
    this.playing = !this.playing;
    if (this.playing) {
      // Dropping the egg: unpin it when play starts on the drop level.
      if (this.level.id === 'drop' && this.state.eggPoint && !this.state.dropped) {
        this.state.eggPoint.fixed = false;
        this.state.dropped = true;
        this.state.dropTime = this.world.time;
      }
    }
    this.refreshHud();
  }

  // ---- one simulation tick (also used by demos to pre-run) ---------------
  tick(silent = false) {
    if (this.spaceHeld) this.fireRockets();
    this.world.step();
    if (!silent) this.checkGoal();
    else if (this.level.check(this.world, this.state)) this.markWon(true);
  }

  fireRockets() {
    let any = false;
    for (const p of this.world.points) {
      if (p.kind !== 'rocket' || p.dead || p.fuel <= 0) continue;
      p.fuel -= 1;
      p.thrusting = true;
      any = true;
      const t = p.thrust ?? { x: 0, y: -1 };
      // Strong enough to lift a small cart: two rockets beat the cart's weight.
      p.px -= t.x * 2.6;
      p.py -= t.y * 2.6;
    }
    if (any && Math.random() < 0.3) this.sounds.rocket();
    for (const p of this.world.points) if (p.kind === 'rocket') p.thrusting = p.fuel > 0 && this.spaceHeld;
  }

  checkGoal() {
    if (this.won || this.level.id === 'free') return;
    if (this.playing && this.level.check(this.world, this.state)) this.markWon(false);
  }

  markWon(silent) {
    this.won = true;
    this.levelsWon.add(this.level.id);
    const cost = buildCost(this.world, this.level);
    this.stars = cost <= this.level.par ? 3 : cost <= this.level.par * 1.5 ? 2 : 1;
    this.totalScore += this.stars * 100 + Math.max(0, this.level.budget - cost) * 5;
    if (!silent) {
      this.sounds.win();
      this.showBanner(`★ ${this.stars} star${this.stars > 1 ? 's' : ''} — ${this.level.name} complete! Score ${this.totalScore}`);
    }
    this.refreshHud();
  }

  // ---- UI -----------------------------------------------------------------
  buildToolbar() {
    const bar = $('toolbar');
    bar.innerHTML = '';
    for (const key of TOOL_ORDER) {
      const def = PARTS[key];
      const btn = document.createElement('button');
      btn.className = 'tool';
      btn.dataset.tool = key;
      btn.title = `${def.name} — ${def.hint}`;
      btn.innerHTML = `<span class="icon">${def.icon}</span><span class="label">${def.name}</span><span class="cost">${def.cost ? def.cost + ' pt' : 'free'}</span>`;
      btn.addEventListener('click', () => this.setTool(key));
      bar.appendChild(btn);
    }
    this.setTool('beam');
  }

  setTool(key) {
    this.tool = key;
    document.querySelectorAll('#toolbar .tool').forEach((b) => {
      b.classList.toggle('active', b.dataset.tool === key);
    });
    $('hint').textContent = PARTS[key].hint;
    this.view.ghost = null;
  }

  buildLevelButtons() {
    const row = $('levels');
    row.innerHTML = '';
    LEVELS.forEach((lv) => {
      const btn = document.createElement('button');
      btn.className = 'level';
      btn.dataset.level = lv.id;
      btn.textContent = lv.name;
      btn.addEventListener('click', () => this.setLevel(lv.id));
      row.appendChild(btn);
    });
  }

  updateLevelButtons() {
    document.querySelectorAll('#levels .level').forEach((b) => {
      b.classList.toggle('active', b.dataset.level === this.level.id);
      b.classList.toggle('done', this.levelsWon.has(b.dataset.level));
    });
  }

  wireButtons() {
    $('playBtn').addEventListener('click', () => { this.sounds.ensure(); this.togglePlay(); });
    $('resetBtn').addEventListener('click', () => this.resetLevel());
    $('clearBtn').addEventListener('click', () => this.clearBuild());
    $('muteBtn').addEventListener('click', () => {
      this.sounds.enabled = !this.sounds.enabled;
      this.refreshHud();
    });
  }

  refreshHud() {
    $('levelName').textContent = this.level.name;
    $('levelTag').textContent = this.level.tagline;
    $('goalText').textContent = this.level.goalText;
    const cost = buildCost(this.world, this.level);
    $('budget').textContent = `Parts ${cost} / ${this.level.budget}`;
    $('budget').classList.toggle('over', cost > this.level.budget);
    $('score').textContent = `Score ${this.totalScore}`;
    $('playBtn').textContent = this.playing ? '⏸ Pause (P)' : '▶ Play (Space)';
    $('muteBtn').textContent = this.sounds.enabled ? '🔊 Sound on (M)' : '🔇 Muted (M)';
    $('status').textContent = this.won
      ? `★ Complete! ${this.stars} star${this.stars > 1 ? 's' : ''} — try the next level!`
      : this.playing ? 'Simulating… grab parts to nudge them!' : 'Build mode — place parts, then press Play.';
    this.updateLevelButtons();
  }

  showBanner(text) {
    const b = $('banner');
    b.textContent = text;
    b.classList.add('show');
    setTimeout(() => b.classList.remove('show'), 4000);
  }

  loadDemoFromUrl() {
    const params = new URLSearchParams(location.search);
    const demo = params.get('demo');
    if (demo && DEMOS[demo]) DEMOS[demo](this);
  }

  // ---- frame loop ----------------------------------------------------------
  loop() {
    if (this.playing) this.tick();
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    drawScene(this.ctx, this.world, this.view);
    if (this.playing) this.checkGoal();
    requestAnimationFrame(() => this.loop());
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.game = new Game();
});
