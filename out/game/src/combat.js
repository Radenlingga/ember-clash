// Ember Clash — the fighting rules: attacks, hits, blocks, projectiles, KO.
// One clear job: turn two fighters' inputs into damage, stun and knockback.

import { ATTACKS, GROUND_Y } from './config.js';
import { attackRect, bodyRect, setState, stepFighter } from './fighters.js';

export function startAttack(f, id) {
  if (f.state === 'attack' || f.state === 'hit' || f.state === 'ko' || f.state === 'win') return false;
  if (!f.onGround) return false;
  if (id === 'special') {
    if (f.meter < ATTACKS.special.cost) return false;
    f.meter -= ATTACKS.special.cost;
  }
  setState(f, 'attack');
  f.attackId = id;
  f.attackT = 0;
  f.hasHit = false;
  f.whiffPlayed = false;
  f.vx = 0;
  return true;
}

// Active window test for an in-progress attack.
export function attackActive(f) {
  if (f.attackId == null) return false;
  const a = ATTACKS[f.attackId];
  return f.attackT >= a.startup && f.attackT < a.startup + a.active;
}

export function attackDone(f) {
  if (f.attackId == null) return true;
  const a = ATTACKS[f.attackId];
  return f.attackT >= a.startup + a.active + a.recovery;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Resolve one attacker's active hit against the defender. Returns 'hit',
// 'block', 'whiff' (active but no contact yet) or null (not active / done).
export function resolveAttack(att, def, fx, audio) {
  if (!attackActive(att)) return null;
  const data = ATTACKS[att.attackId];
  const box = attackRect(att, data);
  if (!box || att.hasHit) return null;
  const body = bodyRect(def);
  if (!rectsOverlap(box, body)) return 'whiff';
  att.hasHit = true;
  const blocking = def.state === 'block' && def.onGround && def.face === -att.face;
  const hitX = def.x - def.face * (def.def.bodyW / 2);
  const hitY = def.y - 110;
  if (blocking) {
    def.vx = att.face * 160;
    setState(def, 'block');
    def.stateT = -data.blockstun; // stay in block through the stun
    fx.blockSpark(hitX, hitY, def.def.colors.glow);
    fx.floatText(hitX, hitY - 30, 'BLOCK', '#cfe8ff', 15);
    audio.block();
    return 'block';
  }
  const dmg = data.damage;
  def.hp = Math.max(0, def.hp - dmg);
  att.meter = Math.min(100, att.meter + data.meter);
  def.meter = Math.min(100, def.meter + data.meter * 0.6);
  def.vx = att.face * data.knockback;
  setState(def, 'hit');
  def.stateT = -data.hitstun; // stay in hit through the stun
  fx.hitSpark(hitX, hitY, att.def.colors.glow, data.damage >= 110);
  fx.floatText(hitX, hitY - 34, String(dmg), att.defId === 'kira' ? '#ffb347' : '#9fe8c0', data.damage >= 110 ? 26 : 19);
  audio.punch(data.damage >= 110);
  if (def.hp <= 0) {
    setState(def, 'ko');
    def.vx = att.face * 220;
    audio.ko();
    fx.koBurst(def.x, def.y - 90);
    return 'ko';
  }
  return 'hit';
}

// A special spawns a travelling bolt the moment its active window opens.
export function maybeSpawnSpecial(f, projectiles, audio) {
  if (f.attackId !== 'special' || f.hasHit) return;
  const data = ATTACKS.special;
  if (f.attackT < data.startup || f.attackT >= data.startup + data.active) return;
  f.hasHit = true;
  projectiles.push({
    x: f.x + f.face * (f.def.bodyW / 2 + 12),
    y: f.y - 108,
    vx: f.face * 640,
    r: 16,
    color: f.def.specialColor,
    owner: f.slot,
    damage: 130,
    life: 1.6,
  });
  audio.special();
}

// Projectiles travel, can be blocked, and die on contact or off the stage.
export function stepProjectiles(list, fighters, fx, audio, dt) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.x += p.vx * dt;
    p.life -= dt;
    fx.trail(p.x, p.y, p.color);
    let dead = p.life <= 0 || p.x < 40 || p.x > 1240;
    for (const f of fighters) {
      if (f.slot === p.owner || f.state === 'ko') continue;
      const body = bodyRect(f);
      if (p.x > body.x - p.r && p.x < body.x + body.w + p.r && p.y > body.y - p.r && p.y < body.y + p.r) {
        const blocking = f.state === 'block' && f.onGround && f.face === -Math.sign(p.vx);
        if (blocking) {
          fx.blockSpark(p.x, p.y, f.def.colors.glow);
          fx.floatText(p.x, p.y - 30, 'BLOCK', '#cfe8ff', 15);
          audio.block();
        } else {
          f.hp = Math.max(0, f.hp - p.damage);
          f.vx = Math.sign(p.vx) * 340;
          setState(f, 'hit');
          f.stateT = -0.45;
          fx.hitSpark(p.x, p.y, p.color, true);
          fx.floatText(p.x, p.y - 34, String(p.damage), '#ffd166', 26);
          audio.punch(true);
          if (f.hp <= 0) {
            setState(f, 'ko');
            audio.ko();
            fx.koBurst(f.x, f.y - 90);
          }
        }
        dead = true;
        break;
      }
    }
    if (dead) list.splice(i, 1);
  }
}

// Per-frame fighter update: facing, movement, jump, block, attacks, landing.
export function updateFighter(f, foe, inp, fx, audio, dt, frozen) {
  // Face the opponent whenever free to act.
  if (f.state !== 'ko' && f.state !== 'win' && f.state !== 'attack') {
    f.face = foe.x >= f.x ? 1 : -1;
  }
  if (frozen) return;

  // Hitstun / blockstun: stateT counts up from a negative start.
  if ((f.state === 'hit' || f.state === 'block') && f.stateT < 0) {
    stepFighter(f, dt);
    if (f.stateT >= 0) setState(f, 'idle');
    return;
  }

  if (f.state === 'attack') {
    if (attackDone(f)) setState(f, 'idle');
    stepFighter(f, dt);
    return;
  }

  if (f.state === 'ko' || f.state === 'win') {
    stepFighter(f, dt);
    return;
  }

  const onGround = f.onGround;
  if (inp.block && onGround) {
    setState(f, 'block');
    f.vx = 0;
  } else if (f.state === 'block' && !inp.block) {
    setState(f, 'idle');
  }

  if (f.state !== 'block') {
    if (inp.jump && onGround) {
      f.vy = -f.def.jumpV;
      f.onGround = false;
      setState(f, 'jump');
      fx.dust(f.x, GROUND_Y, 6);
      audio.jump();
    } else if (onGround) {
      let dir = 0;
      if (inp.left) dir -= 1;
      if (inp.right) dir += 1;
      f.vx = dir * f.def.speed;
      if (dir !== 0) {
        setState(f, 'walk');
        f.walkCycle += dt;
      } else if (f.state === 'walk') {
        setState(f, 'idle');
      }
    }
    if (onGround) {
      if (inp.light) startAttack(f, 'light');
      else if (inp.heavy) startAttack(f, 'heavy');
      else if (inp.special) {
        if (startAttack(f, 'special')) fx.chargeBurst(f.x, f.y - 100, f.def.colors.glow);
      }
    }
  }
  const landed = stepFighter(f, dt);
  if (landed) {
    fx.dust(f.x, GROUND_Y, 5);
    audio.land();
  }
  // Friction on the ground when nobody pushes.
  if (f.onGround && f.state !== 'walk' && f.state !== 'attack') f.vx *= 0.86;
}
