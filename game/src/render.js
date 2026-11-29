// render.js — draws the whole Tinkerfall scene on a 2D canvas: sky, clouds, terrain,
// the player's structure, particles, flags, stars and the goal markers. All art is
// drawn with canvas paths (no image files), so the game loads with zero requests.

export function drawScene(ctx, world, view) {
  const W = 1280, H = 720;
  drawSky(ctx, W, H, world.time);
  drawClouds(ctx, world.time);
  drawTerrain(ctx, world);
  drawGoalMarkers(ctx, view);
  drawSticks(ctx, world);
  drawPoints(ctx, world);
  drawParticles(ctx, world);
  drawGhost(ctx, view);
}

function drawSky(ctx, W, H, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#7ec3ee');
  sky.addColorStop(0.55, '#bfe3f7');
  sky.addColorStop(1, '#fdeed3');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Sun with a slow pulse.
  const pulse = 1 + Math.sin(t * 0.02) * 0.03;
  ctx.save();
  ctx.translate(1120, 90);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255, 217, 77, 0.5)';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawClouds(ctx, t) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const clouds = [
    { x: 180, y: 110, s: 1 }, { x: 520, y: 70, s: 0.7 },
    { x: 860, y: 150, s: 0.9 }, { x: 60, y: 230, s: 0.6 },
  ];
  for (const c of clouds) {
    const x = ((c.x + t * 0.15) % 1400) - 60;
    ctx.beginPath();
    ctx.arc(x, c.y, 26 * c.s, 0, Math.PI * 2);
    ctx.arc(x + 28 * c.s, c.y + 6, 20 * c.s, 0, Math.PI * 2);
    ctx.arc(x - 28 * c.s, c.y + 8, 18 * c.s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTerrain(ctx, world) {
  for (const seg of world.segments) {
    ctx.strokeStyle = seg.color;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();
    // Grass tufts along the top of flat ground.
    if (Math.abs(seg.y2 - seg.y1) < 2) {
      ctx.strokeStyle = '#7fae62';
      ctx.lineWidth = 2;
      for (let x = seg.x1 + 14; x < seg.x2 - 8; x += 46) {
        ctx.beginPath();
        ctx.moveTo(x, seg.y1 - 4);
        ctx.lineTo(x + 3, seg.y1 - 12);
        ctx.moveTo(x + 8, seg.y1 - 4);
        ctx.lineTo(x + 11, seg.y1 - 11);
        ctx.stroke();
      }
    }
  }
}

function drawGoalMarkers(ctx, view) {
  const level = view.level;
  if (!level) return;
  if (level.flag) drawFlag(ctx, level.flag.x, level.flag.y - 46);
  if (level.star) drawStar(ctx, level.star.x, level.star.y, view.won);
  if (level.egg && view.state.eggPoint) drawEgg(ctx, view.state.eggPoint);
  if (level.lantern && view.state.lanternPoint) drawLantern(ctx, view.state.lanternPoint);
  if (level.crate && view.state.cratePoint) drawCrate(ctx, view.state.cratePoint);
}

function drawFlag(ctx, x, y) {
  ctx.strokeStyle = '#5b4636';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y + 46); ctx.lineTo(x, y); ctx.stroke();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 34, y + 9);
  ctx.lineTo(x, y + 18);
  ctx.closePath(); ctx.fill();
}

function drawStar(ctx, x, y, won) {
  const r = won ? 26 : 20;
  const pulse = won ? 1 + Math.sin(Date.now() / 120) * 0.12 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = won ? '#ffd94d' : '#f4c542';
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawEgg(ctx, p) {
  ctx.fillStyle = '#fff8e7';
  ctx.strokeStyle = '#d8c49a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 10, 13, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5b4636';
  ctx.beginPath(); ctx.arc(p.x - 3, p.y - 2, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(p.x + 3, p.y - 2, 1.5, 0, Math.PI * 2); ctx.fill();
}

function drawLantern(ctx, p) {
  ctx.fillStyle = '#f4c542';
  ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a6d4b';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255, 217, 77, 0.35)';
  ctx.beginPath(); ctx.arc(p.x, p.y, 22, 0, Math.PI * 2); ctx.fill();
}

function drawCrate(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(p.y - p.py, p.x - p.px) * 0.2);
  ctx.fillStyle = '#b08954';
  ctx.fillRect(-14, -14, 28, 28);
  ctx.strokeStyle = '#7a5b33';
  ctx.lineWidth = 2;
  ctx.strokeRect(-14, -14, 28, 28);
  ctx.beginPath();
  ctx.moveTo(-14, -14); ctx.lineTo(14, 14);
  ctx.moveTo(14, -14); ctx.lineTo(-14, 14);
  ctx.stroke();
  ctx.restore();
}

function drawSticks(ctx, world) {
  for (const s of world.sticks) {
    if (s.broken) continue;
    const strain = s.strain();
    ctx.strokeStyle = strain > 0.18 ? '#c0392b' : s.color; // red when stressed
    ctx.lineWidth = s.kind === 'spring' ? 3 : s.kind === 'rope' ? 2 : 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (s.kind === 'spring') {
      // Zig-zag spring.
      const mx = (s.a.x + s.b.x) / 2, my = (s.a.y + s.b.y) / 2;
      const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len * 7, ny = dx / len * 7;
      ctx.moveTo(s.a.x, s.a.y);
      for (let i = 1; i <= 6; i++) {
        const t = i / 6;
        const off = i % 2 === 0 ? 1 : -1;
        ctx.lineTo(s.a.x + dx * t + nx * off * (i === 6 ? 0 : 1), s.a.y + dy * t + ny * off * (i === 6 ? 0 : 1));
      }
      ctx.lineTo(s.b.x, s.b.y);
    } else {
      ctx.moveTo(s.a.x, s.a.y);
      ctx.lineTo(s.b.x, s.b.y);
    }
    ctx.stroke();
  }
}

function drawPoints(ctx, world) {
  for (const p of world.points) {
    if (p.dead) continue;
    if (p.kind === 'node') {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#5b4636';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (p.kind === 'wheel') {
      ctx.fillStyle = '#3d4b5c';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8eef4';
      ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
      // Spokes rotate with motion.
      const ang = (p.x * 0.05) % (Math.PI * 2);
      ctx.strokeStyle = '#e8eef4';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x - Math.cos(ang) * 13, p.y - Math.sin(ang) * 13);
      ctx.lineTo(p.x + Math.cos(ang) * 13, p.y + Math.sin(ang) * 13);
      ctx.stroke();
    } else if (p.kind === 'weight') {
      ctx.fillStyle = '#5b5b6b';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('5kg', p.x, p.y);
    } else if (p.kind === 'balloon') {
      ctx.strokeStyle = '#c94f6d';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.x, p.y + 14); ctx.lineTo(p.x, p.y + 26); ctx.stroke();
      ctx.fillStyle = '#e85d75';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 15, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(p.x - 5, p.y - 6, 4, 7, -0.4, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'rocket') {
      const flame = p.fuel > 0 && p.thrusting;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = '#b8452e';
      ctx.beginPath();
      ctx.moveTo(0, -12); ctx.lineTo(8, 8); ctx.lineTo(-8, 8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f4f1e6';
      ctx.beginPath(); ctx.arc(0, -2, 4, 0, Math.PI * 2); ctx.fill();
      if (flame) {
        ctx.fillStyle = '#ff9d2e';
        ctx.beginPath();
        ctx.moveTo(-5, 8); ctx.lineTo(0, 8 + 14 + Math.random() * 8); ctx.lineTo(5, 8);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (p.kind === 'anchor') {
      ctx.fillStyle = '#5b4636';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x - 3, p.y); ctx.lineTo(p.x + 3, p.y);
      ctx.moveTo(p.x, p.y - 3); ctx.lineTo(p.x, p.y + 3);
      ctx.stroke();
    }
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / 30);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// The pale preview line while dragging a beam/spring/rope.
function drawGhost(ctx, view) {
  if (!view.ghost) return;
  const { x1, y1, x2, y2 } = view.ghost;
  ctx.strokeStyle = 'rgba(91, 70, 54, 0.55)';
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(91, 70, 54, 0.55)';
  ctx.beginPath(); ctx.arc(x2, y2, 5, 0, Math.PI * 2); ctx.fill();
}
