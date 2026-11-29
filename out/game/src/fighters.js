// Ember Clash — fighter state and procedural sprite drawing.
// One clear job: what a fighter is, and how each one looks in every pose.
// Sprites are drawn in code (vector shapes), so the game ships no image files
// and the two fighters stay distinct in silhouette and colour by construction.

import { FIGHTER_DEFS, GRAVITY, GROUND_Y, ARENA_LEFT, ARENA_RIGHT } from './config.js';

export function makeFighter(defId, slot, x) {
  const def = FIGHTER_DEFS[defId];
  return {
    defId,
    slot,
    def,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    face: slot === 'p1' ? 1 : -1,
    hp: def.hp,
    maxHp: def.hp,
    meter: 0,
    state: 'idle', // idle | walk | jump | attack | block | hit | ko | win
    stateT: 0,
    attackId: null,
    attackT: 0,
    hasHit: false,
    roundsWon: 0,
    walkCycle: 0,
    onGround: true,
  };
}

export function bodyRect(f) {
  const w = f.def.bodyW;
  const h = f.state === 'ko' ? 46 : f.def.bodyH;
  return { x: f.x - w / 2, y: f.y - h, w, h };
}

// Attack reach box while the attack is in its active window, else null.
export function attackRect(f, attack) {
  if (!attack) return null;
  const dir = f.face;
  const front = f.x + dir * (f.def.bodyW / 2);
  const x = dir > 0 ? front : front - attack.range;
  return { x, y: f.y - 128, w: attack.range, h: 84 };
}

// ---- physics + state timers (called from combat.js) ----

export function stepFighter(f, dt) {
  f.stateT += dt;
  if (f.attackId) f.attackT += dt;
  if (!f.onGround) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') setState(f, 'idle');
      return true; // landed
    }
  }
  f.x += f.vx * dt;
  if (f.x < ARENA_LEFT + f.def.bodyW / 2) f.x = ARENA_LEFT + f.def.bodyW / 2;
  if (f.x > ARENA_RIGHT - f.def.bodyW / 2) f.x = ARENA_RIGHT - f.def.bodyW / 2;
  return false;
}

export function setState(f, state) {
  if (f.state === state) return;
  f.state = state;
  f.stateT = 0;
  if (state !== 'attack') {
    f.attackId = null;
    f.attackT = 0;
    f.hasHit = false;
  }
  if (state === 'idle' || state === 'block') f.vx = 0;
}

// ---- drawing ----

function limb(ctx, x, y, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawKira(ctx, f, t) {
  const c = f.def.colors;
  const d = f.face;
  const bob = f.state === 'idle' ? Math.sin(t * 3 + (f.slot === 'p2' ? 2 : 0)) * 2 : 0;
  const hipY = f.y - 78 + bob;
  const lean = f.state === 'walk' ? 0.12 * d : f.state === 'attack' ? 0.28 * d : 0;
  ctx.save();
  ctx.translate(f.x, hipY);
  ctx.rotate(lean * 0.4);
  ctx.scale(d, 1);
  // tail, sweeping behind
  const wag = Math.sin(t * 5) * 8;
  ctx.strokeStyle = c.hair;
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -6);
  ctx.quadraticCurveTo(-42, 6 + wag, -58, -18 + wag);
  ctx.stroke();
  ctx.strokeStyle = c.glow;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-30, 2 + wag * 0.5);
  ctx.quadraticCurveTo(-46, 2 + wag * 0.7, -56, -16 + wag);
  ctx.stroke();
  // legs
  const step = f.state === 'walk' ? Math.sin(f.walkCycle * 10) * 16 : 0;
  limb(ctx, 0, 0, -12 + step, 76, 13, c.dark);
  limb(ctx, 0, 0, 14 - step, 76, 13, c.skin);
  // torso, sash and scarf
  ctx.fillStyle = c.cloth;
  ctx.beginPath();
  ctx.roundRect(-20, -58, 40, 62, 10);
  ctx.fill();
  ctx.fillStyle = c.trim;
  ctx.fillRect(-20, -14, 40, 7);
  ctx.fillStyle = c.glow;
  ctx.beginPath();
  ctx.moveTo(16, -52);
  ctx.lineTo(44 + Math.sin(t * 4) * 4, -40);
  ctx.lineTo(16, -38);
  ctx.closePath();
  ctx.fill();
  // head with fox ears
  const headY = -84;
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(6, headY, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.moveTo(-12, headY - 12);
  ctx.lineTo(-6, headY - 38);
  ctx.lineTo(2, headY - 14);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, headY - 14);
  ctx.lineTo(20, headY - 36);
  ctx.lineTo(26, headY - 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.glow;
  ctx.beginPath();
  ctx.arc(20, headY - 30, 3, 0, Math.PI * 2);
  ctx.fill();
  // eye
  ctx.fillStyle = '#241207';
  ctx.beginPath();
  ctx.arc(14, headY - 2, 3.4, 0, Math.PI * 2);
  ctx.fill();
  // arms: pose by state
  const arm = armPose(f);
  limb(ctx, 8, -48, arm.fx, arm.fy, 11, c.skin);
  limb(ctx, 4, -44, arm.bx, arm.by, 11, c.dark);
  ctx.restore();
}

function drawBram(ctx, f, t) {
  const c = f.def.colors;
  const d = f.face;
  const bob = f.state === 'idle' ? Math.sin(t * 2 + 1) * 1.5 : 0;
  const hipY = f.y - 88 + bob;
  const lean = f.state === 'walk' ? 0.08 * d : f.state === 'attack' ? 0.2 * d : 0;
  ctx.save();
  ctx.translate(f.x, hipY);
  ctx.rotate(lean * 0.4);
  ctx.scale(d, 1);
  // legs, thick stone columns
  const step = f.state === 'walk' ? Math.sin(f.walkCycle * 8) * 10 : 0;
  limb(ctx, -8, 0, -18 + step, 86, 22, c.dark);
  limb(ctx, 10, 0, 20 - step, 86, 22, c.skin);
  // broad torso with stone plates
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.roundRect(-34, -72, 68, 78, 12);
  ctx.fill();
  ctx.fillStyle = c.dark;
  ctx.beginPath();
  ctx.roundRect(-34, -72, 68, 20, 10);
  ctx.fill();
  ctx.fillStyle = c.cloth;
  ctx.fillRect(-34, -30, 68, 10);
  ctx.fillStyle = c.trim;
  ctx.beginPath();
  ctx.arc(0, -52, 9, 0, Math.PI * 2);
  ctx.fill();
  // shoulder plates
  ctx.fillStyle = c.dark;
  ctx.beginPath();
  ctx.arc(-32, -64, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(32, -64, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.glow;
  ctx.beginPath();
  ctx.arc(-32, -64, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(32, -64, 5, 0, Math.PI * 2);
  ctx.fill();
  // head, small under a stone brow
  const headY = -96;
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.roundRect(-14, headY - 16, 32, 30, 8);
  ctx.fill();
  ctx.fillStyle = c.dark;
  ctx.fillRect(-16, headY - 20, 36, 10);
  ctx.fillStyle = c.glow;
  ctx.fillRect(4, headY - 8, 10, 3);
  ctx.fillRect(16, headY - 8, 4, 3);
  // arms: pose by state
  const arm = armPose(f);
  limb(ctx, 14, -58, arm.fx, arm.fy, 17, c.skin);
  limb(ctx, 8, -52, arm.bx, arm.by, 17, c.dark);
  ctx.restore();
}

// Arm endpoints per pose, in local (facing-right) space.
function armPose(f) {
  const a = f.attackId;
  if (a === 'light') return { fx: 62, fy: -58, bx: 20, by: -30 };
  if (a === 'heavy') return { fx: 78, fy: -84, bx: 30, by: -20 };
  if (a === 'special') return { fx: 58, fy: -108, bx: 44, by: -96 };
  if (f.state === 'block') return { fx: 44, fy: -66, bx: 40, by: -44 };
  if (f.state === 'hit') return { fx: -18, fy: -70, bx: -8, by: -40 };
  if (f.state === 'jump') return { fx: 30, fy: -96, bx: -6, by: -84 };
  if (f.state === 'win') return { fx: 34, fy: -110, bx: 44, by: -96 };
  return { fx: 34, fy: -34, bx: 26, by: -22 };
}

export function drawFighter(ctx, f, t) {
  ctx.save();
  // soft shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 8, f.def.bodyW * 0.62, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  if (f.state === 'ko') {
    // lying flat on the ground, facing up
    ctx.translate(f.x, GROUND_Y);
    ctx.scale(f.face, 1);
    ctx.fillStyle = f.def.colors.skin;
    ctx.beginPath();
    ctx.roundRect(-70, -26, 140, 26, 12);
    ctx.fill();
    ctx.fillStyle = f.def.colors.cloth;
    ctx.beginPath();
    ctx.roundRect(-30, -26, 56, 26, 10);
    ctx.fill();
    ctx.fillStyle = f.def.colors.skin;
    ctx.beginPath();
    ctx.arc(72, -14, 15, 0, Math.PI * 2);
    ctx.fill();
    // dizzy stars
    ctx.fillStyle = f.def.colors.glow;
    for (let i = 0; i < 3; i++) {
      const a = t * 2 + i * 2.1;
      ctx.beginPath();
      ctx.arc(72 + Math.cos(a) * 22, -34 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  // hit flash
  if (f.state === 'hit' && Math.floor(f.stateT * 24) % 2 === 0) {
    ctx.globalAlpha = 0.85;
  }
  if (f.defId === 'kira') drawKira(ctx, f, t);
  else drawBram(ctx, f, t);
  ctx.restore();
  // block shield shimmer
  if (f.state === 'block') {
    ctx.save();
    ctx.globalAlpha = 0.35 + Math.sin(t * 6) * 0.08;
    ctx.strokeStyle = f.def.colors.glow;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(f.x + f.face * (f.def.bodyW / 2 + 6), f.y - f.def.bodyH / 2, 62, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
    ctx.restore();
  }
}
