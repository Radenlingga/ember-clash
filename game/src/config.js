// Ember Clash — shared constants: arena, timing, controls, attack data.
// One clear job: every number the rest of the game agrees on lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 612;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const GRAVITY = 2600;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

// Attack table: startup / active / recovery in seconds, reach in px from the
// fighter's front edge, damage, knockback, hitstun, blockstun and meter gain.
// Light is fast and short, heavy is slow and long, special is a projectile.
export const ATTACKS = {
  light:   { startup: 0.07, active: 0.06, recovery: 0.16, range: 92,  damage: 55,  knockback: 120, hitstun: 0.28, blockstun: 0.16, meter: 9 },
  heavy:   { startup: 0.16, active: 0.08, recovery: 0.30, range: 128, damage: 110, knockback: 320, hitstun: 0.45, blockstun: 0.28, meter: 14 },
  special: { startup: 0.22, active: 0.06, recovery: 0.34, range: 70,  damage: 0,   knockback: 0,   hitstun: 0,    blockstun: 0,    meter: 0, cost: 100 },
};

// Keyboard maps: two players, one keyboard, no shared keys.
export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'Comma', heavy: 'Period', special: 'Slash' },
};

export const CONTROLS_LABEL = {
  p1: [
    ['Move', 'A / D'],
    ['Jump', 'W'],
    ['Block', 'S (hold)'],
    ['Light', 'F'],
    ['Heavy', 'G'],
    ['Special', 'H (full meter)'],
  ],
  p2: [
    ['Move', 'Left / Right'],
    ['Jump', 'Up'],
    ['Block', 'Down (hold)'],
    ['Light', ','],
    ['Heavy', '.'],
    ['Special', '/ (full meter)'],
  ],
};

// Fighter definitions: two originals, distinct in silhouette, speed and bulk.
export const FIGHTER_DEFS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    hp: 950,
    speed: 340,
    jumpV: 980,
    bodyW: 62,
    bodyH: 158,
    colors: { skin: '#f4a259', dark: '#c96f2e', cloth: '#e2483d', trim: '#ffd166', glow: '#ff7b2f', hair: '#7a2e1d' },
    specialName: 'Foxfire Bolt',
    specialColor: '#ff9a3d',
    blurb: 'Fast, light, restless. Her fire answers before her feet do.',
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Stone Warden',
    hp: 1150,
    speed: 235,
    jumpV: 880,
    bodyW: 88,
    bodyH: 178,
    colors: { skin: '#8fa3a8', dark: '#5d6f75', cloth: '#3e7d6b', trim: '#bfe3c6', glow: '#7fe0b2', hair: '#33413f' },
    specialName: 'Quake Surge',
    specialColor: '#7fe0b2',
    blurb: 'Slow, heavy, immovable. Every step shakes the shrine floor.',
  },
};
