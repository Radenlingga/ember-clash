// Ember Clash — the CPU opponent: a simple readable state machine.
// One clear job: turn the fight's geometry into believable button presses.
// It approaches out of range, strikes in range, blocks sometimes after being
// hit, jumps in rarely, and spends a full meter on its special.

export function makeAi() {
  return {
    mode: 'approach',
    modeT: 0,
    thinkT: 0,
    reaction: 0.22,
    aggression: 0.62,
    blockChance: 0.3,
    jumpChance: 0.1,
  };
}

export function aiInput(ai, me, foe, dt) {
  const out = { left: false, right: false, jump: false, jumpHeld: false, block: false, light: false, heavy: false, special: false };
  if (me.state === 'ko' || me.state === 'win' || me.state === 'hit' || me.state === 'attack') return out;

  ai.thinkT -= dt;
  ai.modeT += dt;
  const dist = Math.abs(foe.x - me.x);
  const dirToFoe = foe.x > me.x ? 1 : -1;
  const lightRange = 92 + me.def.bodyW / 2 + foe.def.bodyW / 2;
  const heavyRange = 128 + me.def.bodyW / 2 + foe.def.bodyW / 2;

  // Re-think every reaction window, or when the situation flips.
  if (ai.thinkT <= 0) {
    ai.thinkT = ai.reaction + Math.random() * 0.12;
    if (foe.state === 'attack' && dist < heavyRange + 40 && Math.random() < ai.blockChance) {
      ai.mode = 'block';
      ai.modeT = 0;
    } else if (dist > heavyRange) {
      ai.mode = Math.random() < 0.12 ? 'jumpIn' : 'approach';
      ai.modeT = 0;
    } else if (me.meter >= 100 && Math.random() < 0.5) {
      ai.mode = 'special';
      ai.modeT = 0;
    } else if (Math.random() < ai.aggression) {
      ai.mode = Math.random() < 0.55 ? 'light' : 'heavy';
      ai.modeT = 0;
    } else {
      ai.mode = 'retreat';
      ai.modeT = 0;
    }
  }

  switch (ai.mode) {
    case 'approach':
      if (dirToFoe > 0) out.right = true; else out.left = true;
      break;
    case 'retreat':
      if (dirToFoe > 0) out.left = true; else out.right = true;
      break;
    case 'jumpIn':
      if (dirToFoe > 0) out.right = true; else out.left = true;
      if (me.onGround && ai.modeT < 0.05) out.jump = true;
      if (dist < heavyRange) { out.heavy = true; ai.mode = 'approach'; }
      break;
    case 'block':
      out.block = true;
      if (ai.modeT > 0.45) { ai.mode = 'approach'; ai.thinkT = 0; }
      break;
    case 'light':
      if (dist < lightRange) out.light = true;
      else if (dirToFoe > 0) out.right = true; else out.left = true;
      ai.mode = 'approach';
      break;
    case 'heavy':
      if (dist < heavyRange) out.heavy = true;
      else if (dirToFoe > 0) out.right = true; else out.left = true;
      ai.mode = 'approach';
      break;
    case 'special':
      out.special = true;
      ai.mode = 'approach';
      break;
    default:
      break;
  }
  return out;
}
