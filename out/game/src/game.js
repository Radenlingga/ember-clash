// Ember Clash — the game itself: state machine, main loop, rounds, screenshots.
// One clear job: own the match (menu, rounds, KO, result) and drive the loop.
// Open with ?shot=menu|fight|special|ko to stage a fixed scene for screenshots:
// the scene is a real render of this code, frozen mid-action.

import { VIEW_W, VIEW_H, ROUND_TIME, ATTACKS } from './config.js';
import { makeFighter, drawFighter, setState } from './fighters.js';
import { resolveAttack, maybeSpawnSpecial, stepProjectiles, updateFighter } from './combat.js';
import { makeAi, aiInput } from './ai.js';
import { Fx } from './fx.js';
import { AudioSys } from './audio.js';
import { Input } from './input.js';
import {
  drawStage, drawHUD, drawMenu, drawHowTo, drawBanner, drawMatchEnd,
  MENU_BUTTONS, RESULT_BUTTONS, HOWTO_BUTTONS,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = new Input(canvas);
const audio = new AudioSys();
input.onFirstGesture = () => audio.ensure();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const fx = new Fx();
const ai = makeAi();

const g = {
  mode: 'menu', // menu | howto | intro | fight | roundEnd | matchEnd
  vsCpu: false,
  round: 1,
  timer: ROUND_TIME,
  banner: '',
  bannerSub: '',
  bannerT: 0,
  p1: makeFighter('kira', 'p1', 420),
  p2: makeFighter('bram', 'p2', 860),
  projectiles: [],
  hitstop: 0,
  time: 0,
  demo: false,
  demoSparkT: 0,
  roundWinner: null,
};

g.p1.shownHp = g.p1.maxHp;
g.p2.shownHp = g.p2.maxHp;

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function resetRound() {
  const wins1 = g.p1.roundsWon;
  const wins2 = g.p2.roundsWon;
  const keepMeter1 = g.p1.meter;
  const keepMeter2 = g.p2.meter;
  g.p1 = makeFighter('kira', 'p1', 420);
  g.p2 = makeFighter('bram', 'p2', 860);
  g.p1.roundsWon = wins1;
  g.p2.roundsWon = wins2;
  g.p1.meter = keepMeter1;
  g.p2.meter = keepMeter2;
  g.p1.shownHp = g.p1.maxHp;
  g.p2.shownHp = g.p2.maxHp;
  g.projectiles = [];
  g.timer = ROUND_TIME;
  g.hitstop = 0;
  g.roundWinner = null;
}

function startMatch(vsCpu) {
  g.vsCpu = vsCpu;
  g.p1.roundsWon = 0;
  g.p2.roundsWon = 0;
  g.round = 1;
  resetRound();
  g.mode = 'intro';
  g.banner = `ROUND ${g.round}`;
  g.bannerSub = vsCpu ? 'Kira vs Bram — CPU controls Bram' : 'Kira vs Bram — two players, one keyboard';
  g.bannerT = 1.5;
  audio.ensure();
  audio.bell();
  announce(`Round ${g.round}. Fight!`);
}

function endRound(winner, how) {
  g.roundWinner = winner;
  if (winner) {
    winner.roundsWon += 1;
    setState(winner, 'win');
    audio.bell();
  }
  g.mode = 'roundEnd';
  g.banner = how === 'ko' ? 'K.O.!' : how === 'time' ? 'TIME UP' : 'DRAW';
  g.bannerSub = winner
    ? `${winner.def.name} takes round ${g.round} — ${g.p1.roundsWon} : ${g.p2.roundsWon}`
    : 'Even health — the round is fought again';
  g.bannerT = 2.2;
  announce(g.bannerSub);
}

function nextAfterRound() {
  if (g.roundWinner && g.roundWinner.roundsWon >= 2) {
    g.mode = 'matchEnd';
    announce(`${g.roundWinner.def.name} wins the match.`);
    return;
  }
  if (g.roundWinner) g.round += 1;
  resetRound();
  g.mode = 'intro';
  g.banner = `ROUND ${g.round}`;
  g.bannerSub = 'Fight!';
  g.bannerT = 1.5;
  audio.bell();
}

function separateFighters() {
  const a = g.p1;
  const b = g.p2;
  if (!a.onGround || !b.onGround) return;
  if (a.state === 'ko' || b.state === 'ko') return;
  const minDist = (a.def.bodyW + b.def.bodyW) / 2 - 6;
  const dx = b.x - a.x;
  if (Math.abs(dx) < minDist) {
    const push = (minDist - Math.abs(dx)) / 2;
    const dir = dx >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
  }
}

function updateFight(dt) {
  const p1in = input.player('p1');
  const p2in = g.vsCpu ? aiInput(ai, g.p2, g.p1, dt) : input.player('p2');
  updateFighter(g.p1, g.p2, p1in, fx, audio, dt, false);
  updateFighter(g.p2, g.p1, p2in, fx, audio, dt, false);
  separateFighters();
  // whiff sound once per swing, at the moment the limb extends
  for (const f of [g.p1, g.p2]) {
    if (f.attackId && !f.whiffPlayed && f.attackT >= ATTACKS[f.attackId].startup) {
      f.whiffPlayed = true;
      audio.whiff();
    }
    if (f.attackId === 'special') maybeSpawnSpecial(f, g.projectiles, audio);
  }
  // hit resolution, both directions
  for (const [att, def] of [[g.p1, g.p2], [g.p2, g.p1]]) {
    const result = resolveAttack(att, def, fx, audio);
    if (result === 'hit') g.hitstop = 0.06;
    if (result === 'ko') {
      g.hitstop = 0.14;
      endRound(att, 'ko');
      return;
    }
  }
  stepProjectiles(g.projectiles, [g.p1, g.p2], fx, audio, dt);
  for (const [att, def] of [[g.p1, g.p2], [g.p2, g.p1]]) {
    if (def.hp <= 0 && def.state === 'ko') {
      endRound(att, 'ko');
      return;
    }
  }
  g.timer -= dt;
  if (g.timer <= 0) {
    g.timer = 0;
    if (g.p1.hp === g.p2.hp) endRound(null, 'draw');
    else endRound(g.p1.hp > g.p2.hp ? g.p1 : g.p2, 'time');
  }
  audio.music(dt, true);
}

function update(dt) {
  g.time += dt;
  fx.emberDrift(640, 560, '#ff9a3d');
  if (g.demo) {
    // frozen staged scene: keep sparks alive so any snapshot shows the clash
    g.demoSparkT -= dt;
    if (g.demoSparkT <= 0) {
      g.demoSparkT = 0.55;
      fx.hitSpark(640, 500, '#ff9a3d', true);
    }
    fx.update(dt);
    return;
  }
  fx.update(dt);
  // ghost health bars drain toward the real value
  for (const f of [g.p1, g.p2]) {
    if (f.shownHp > f.hp) f.shownHp = Math.max(f.hp, f.shownHp - dt * 220);
    else f.shownHp = f.hp;
  }
  if (g.hitstop > 0) {
    g.hitstop -= dt;
    return;
  }
  switch (g.mode) {
    case 'intro':
      g.bannerT -= dt;
      if (g.bannerT <= 0) {
        g.mode = 'fight';
        g.banner = 'FIGHT!';
        g.bannerSub = '';
        g.bannerT = 0.55;
      }
      break;
    case 'fight':
      updateFight(dt);
      break;
    case 'roundEnd':
      g.bannerT -= dt;
      if (g.bannerT <= 0) nextAfterRound();
      break;
    default:
      break;
  }
  // banners linger briefly over the fight's first moments
  if (g.mode === 'fight' && g.bannerT > 0) g.bannerT -= dt;
}

function hoverName(rects) {
  for (const [name, rect] of Object.entries(rects)) {
    if (input.hoverIn(rect)) return name;
  }
  return null;
}

function handleMenuClicks() {
  if (input.wasPressed('Enter')) { startMatch(false); return; }
  if (input.wasPressed('KeyC')) { startMatch(true); return; }
  if (input.clickedIn(MENU_BUTTONS.twoPlayer)) { audio.select(); startMatch(false); }
  else if (input.clickedIn(MENU_BUTTONS.cpu)) { audio.select(); startMatch(true); }
  else if (input.clickedIn(MENU_BUTTONS.howto)) { audio.select(); g.mode = 'howto'; }
}

function handleHowTo() {
  if (input.wasPressed('Escape') || input.clickedIn(HOWTO_BUTTONS.back)) {
    audio.select();
    g.mode = 'menu';
  }
}

function handleMatchEnd() {
  if (input.wasPressed('KeyR') || input.clickedIn(RESULT_BUTTONS.rematch)) {
    audio.select();
    startMatch(g.vsCpu);
  } else if (input.wasPressed('Escape') || input.clickedIn(RESULT_BUTTONS.menu)) {
    audio.select();
    g.mode = 'menu';
  }
}

function render() {
  ctx.save();
  if (fx.shake > 0) {
    ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
  }
  drawStage(ctx, g.time);
  if (g.mode === 'menu') {
    drawMenu(ctx, g, g.time, hoverName(MENU_BUTTONS));
    fx.draw(ctx);
  } else if (g.mode === 'howto') {
    drawHowTo(ctx, hoverName(HOWTO_BUTTONS));
  } else {
    // fighters, projectiles and effects
    drawFighter(ctx, g.p2, g.time);
    drawFighter(ctx, g.p1, g.time);
    for (const p of g.projectiles) {
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    fx.draw(ctx);
    drawHUD(ctx, g);
    if (g.mode === 'intro' || g.mode === 'roundEnd') {
      drawBanner(ctx, g.banner, g.bannerSub);
    } else if (g.mode === 'fight' && g.bannerT > 0 && g.banner === 'FIGHT!') {
      drawBanner(ctx, 'FIGHT!', '');
    }
    if (g.mode === 'matchEnd') {
      drawMatchEnd(ctx, g, g.time, hoverName(RESULT_BUTTONS));
    }
  }
  ctx.restore();
  // KO flash over everything
  if (fx.flash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.55, fx.flash);
    ctx.fillStyle = fx.flashColor;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (g.mode === 'menu') handleMenuClicks();
  else if (g.mode === 'howto') handleHowTo();
  else if (g.mode === 'matchEnd') handleMatchEnd();
  update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

// ---- staged screenshot scenes: real renders of this code, frozen mid-action ----

function applyShot() {
  if (!shot) return;
  g.demo = true;
  if (shot === 'fight') {
    g.mode = 'fight';
    g.timer = 42;
    g.p1.x = 520; g.p1.hp = 640; g.p1.shownHp = 700; g.p1.meter = 62;
    g.p2.x = 700; g.p2.hp = 580; g.p2.shownHp = 660; g.p2.meter = 38;
    setState(g.p1, 'attack');
    g.p1.attackId = 'heavy'; g.p1.attackT = 0.18;
    setState(g.p2, 'block');
    g.p1.face = 1; g.p2.face = -1;
    fx.hitSpark(640, 500, '#ff9a3d', true);
  } else if (shot === 'special') {
    g.mode = 'fight';
    g.timer = 27;
    g.p1.x = 400; g.p1.hp = 700; g.p1.shownHp = 700; g.p1.meter = 0;
    g.p2.x = 860; g.p2.hp = 410; g.p2.shownHp = 480; g.p2.meter = 81;
    setState(g.p1, 'attack');
    g.p1.attackId = 'special'; g.p1.attackT = 0.24;
    g.projectiles.push({ x: 640, y: 504, vx: 640, r: 16, color: '#ff9a3d', owner: 'p1', damage: 130, life: 1.6 });
    g.p1.face = 1; g.p2.face = -1;
    fx.chargeBurst(430, 500, '#ff9a3d');
  } else if (shot === 'ko') {
    g.mode = 'roundEnd';
    g.round = 2;
    g.banner = 'K.O.!';
    g.bannerSub = 'KIRA takes round 2 — 2 : 1';
    g.p1.roundsWon = 2; g.p2.roundsWon = 1;
    g.p1.x = 560; g.p1.hp = 520; g.p1.shownHp = 520; g.p1.meter = 40;
    g.p2.x = 820; g.p2.hp = 0; g.p2.shownHp = 0; g.p2.meter = 90;
    setState(g.p1, 'win');
    setState(g.p2, 'ko');
    g.p1.face = 1; g.p2.face = -1;
    g.timer = 0;
    fx.koBurst(820, 520);
  }
  // shot=menu (or anything else) leaves the title screen as it is.
}

applyShot();
requestAnimationFrame(frame);
