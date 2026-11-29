// Ember Clash — everything the eye sees: stage, HUD, menus and banners.
// One clear job: draw the current screen from the game state, nothing else.

import { VIEW_W, VIEW_H, GROUND_Y, ROUND_TIME, CONTROLS_LABEL } from './config.js';
import { drawFighter, makeFighter } from './fighters.js';

// Button rects, shared by the drawer and the click handling in game.js.
export const MENU_BUTTONS = {
  twoPlayer: { x: 330, y: 478, w: 290, h: 64 },
  cpu: { x: 660, y: 478, w: 290, h: 64 },
  howto: { x: 480, y: 558, w: 320, h: 48 },
};
export const RESULT_BUTTONS = {
  rematch: { x: 390, y: 520, w: 240, h: 60 },
  menu: { x: 650, y: 520, w: 240, h: 60 },
};
export const HOWTO_BUTTONS = {
  back: { x: 490, y: 612, w: 300, h: 52 },
};

function button(ctx, rect, label, hover, accent) {
  ctx.save();
  ctx.fillStyle = hover ? accent : 'rgba(20,10,26,0.85)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hover ? '#1c0f08' : '#ffe9c9';
  ctx.font = '900 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.restore();
}

function titleText(ctx, text, x, y, size, color, shadow) {
  ctx.save();
  ctx.font = `900 ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size / 8);
  ctx.strokeStyle = shadow || 'rgba(30,8,4,0.9)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// ---- stage ----

export function drawStage(ctx, t) {
  // dusk sky
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#2b1740');
  sky.addColorStop(0.45, '#7a2d4d');
  sky.addColorStop(0.72, '#c65a3a');
  sky.addColorStop(1, '#2a1420');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // low sun
  const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 190);
  sun.addColorStop(0, 'rgba(255,214,130,0.95)');
  sun.addColorStop(0.4, 'rgba(255,150,70,0.55)');
  sun.addColorStop(1, 'rgba(255,120,50,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(380, 240, 520, 460);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(640, 470, 52, 0, Math.PI * 2);
  ctx.fill();
  // far mountains
  ctx.fillStyle = '#4a2547';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(180, 380);
  ctx.lineTo(360, 540);
  ctx.lineTo(560, 400);
  ctx.lineTo(760, 550);
  ctx.lineTo(960, 390);
  ctx.lineTo(1140, 540);
  ctx.lineTo(1280, 430);
  ctx.lineTo(1280, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#38203c';
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.lineTo(220, 470);
  ctx.lineTo(430, 590);
  ctx.lineTo(700, 470);
  ctx.lineTo(940, 590);
  ctx.lineTo(1160, 480);
  ctx.lineTo(1280, 580);
  ctx.lineTo(1280, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();
  // shrine pillars and beam
  ctx.fillStyle = '#241428';
  ctx.fillRect(96, 300, 34, 312);
  ctx.fillRect(1150, 300, 34, 312);
  ctx.fillRect(70, 282, 86, 26);
  ctx.fillRect(1124, 282, 86, 26);
  ctx.fillStyle = '#3a2136';
  ctx.fillRect(60, 268, 1160, 18);
  // hanging lanterns, swaying
  for (const lx of [180, 1100]) {
    const sway = Math.sin(t * 1.2 + lx) * 4;
    ctx.strokeStyle = '#1c1020';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 286);
    ctx.lineTo(lx + sway, 330);
    ctx.stroke();
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.roundRect(lx + sway - 16, 330, 32, 40, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.roundRect(lx + sway - 10, 338, 20, 24, 5);
    ctx.fill();
  }
  // stone floor
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  floor.addColorStop(0, '#4b3550');
  floor.addColorStop(0.12, '#3a2a40');
  floor.addColorStop(1, '#1d1220');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = 'rgba(255,190,110,0.16)';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 4);
  // floor seams and moss
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (const sx of [220, 480, 740, 1000]) {
    ctx.beginPath();
    ctx.moveTo(sx, GROUND_Y + 8);
    ctx.lineTo(sx - 24, VIEW_H);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(127,224,178,0.20)';
  ctx.beginPath();
  ctx.ellipse(180, 690, 90, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(1120, 700, 110, 12, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---- HUD ----

function hpBar(ctx, x, y, w, h, frac, ghostFrac, flip, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,14,0.85)';
  ctx.beginPath();
  ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 6);
  ctx.fill();
  // ghost: recent damage, drains slowly
  ctx.fillStyle = '#f5f0e6';
  const gw = w * Math.max(0, Math.min(1, ghostFrac));
  if (flip) ctx.fillRect(x + w - gw, y, gw, h);
  else ctx.fillRect(x, y, gw, h);
  // live health
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd166');
  ctx.fillStyle = grad;
  const hw = w * Math.max(0, Math.min(1, frac));
  if (flip) ctx.fillRect(x + w - hw, y, hw, h);
  else ctx.fillRect(x, y, hw, h);
  ctx.strokeStyle = 'rgba(255,233,201,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.stroke();
  ctx.restore();
}

function meterBar(ctx, x, y, w, h, frac, flip, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,14,0.85)';
  ctx.beginPath();
  ctx.roundRect(x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  ctx.fillStyle = frac >= 1 ? color : 'rgba(127,224,178,0.55)';
  const mw = w * Math.max(0, Math.min(1, frac));
  if (flip) ctx.fillRect(x + w - mw, y, mw, h);
  else ctx.fillRect(x, y, mw, h);
  if (frac >= 1) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPECIAL READY', x + w / 2, y + h + 12);
  }
  ctx.restore();
}

function roundPips(ctx, cx, y, won, color) {
  for (let i = 0; i < 2; i++) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx + (i - 0.5) * 26, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : 'rgba(255,233,201,0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,201,0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

export function drawHUD(ctx, g) {
  const p1 = g.p1;
  const p2 = g.p2;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // names
  ctx.font = '900 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText(p1.def.name, 40, 46);
  ctx.fillText(p1.def.title, 40, 68);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, 1240, 46);
  ctx.fillText(p2.def.title, 1240, 68);
  // health bars
  hpBar(ctx, 40, 78, 500, 24, p1.hp / p1.maxHp, p1.shownHp / p1.maxHp, false, '#ff5a3c');
  hpBar(ctx, 740, 78, 500, 24, p2.hp / p2.maxHp, p2.shownHp / p2.maxHp, true, '#ff5a3c');
  // energy bars
  meterBar(ctx, 40, 110, 300, 12, p1.meter / 100, false, '#ff9a3d');
  meterBar(ctx, 940, 110, 300, 12, p2.meter / 100, true, '#7fe0b2');
  ctx.font = '700 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#cbb8a0';
  ctx.textAlign = 'left';
  ctx.fillText(p1.def.specialName.toUpperCase(), 40, 140);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.specialName.toUpperCase(), 1240, 140);
  // round pips
  roundPips(ctx, 300, 132, p1.roundsWon, '#ff9a3d');
  roundPips(ctx, 980, 132, p2.roundsWon, '#7fe0b2');
  // timer
  ctx.fillStyle = 'rgba(10,6,14,0.85)';
  ctx.beginPath();
  ctx.arc(640, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = g.timer <= 10 ? '#ff5a3c' : 'rgba(255,233,201,0.6)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = g.timer <= 10 ? '#ff8a6a' : '#ffe9c9';
  ctx.font = '900 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(g.timer)), 640, 102);
  ctx.font = '700 11px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#cbb8a0';
  ctx.fillText(`ROUND ${g.round}`, 640, 138);
  // bottom control hint
  ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,233,201,0.55)';
  ctx.fillText('P1: A/D move · W jump · S block · F light · G heavy · H special      P2: Arrows · , light · . heavy · / special', 640, 706);
  ctx.restore();
}

// ---- menus ----

export function drawMenu(ctx, g, t, hover) {
  drawStage(ctx, t);
  // posed fighters flanking the title
  const left = makeFighter('kira', 'p1', 210);
  left.state = 'idle';
  const right = makeFighter('bram', 'p2', 1070);
  right.state = 'idle';
  right.face = -1;
  drawFighter(ctx, left, t);
  drawFighter(ctx, right, t);
  ctx.save();
  ctx.fillStyle = 'rgba(12,6,18,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.restore();
  titleText(ctx, 'EMBER', 640, 150, 92, '#ffb347', 'rgba(30,8,4,0.9)');
  titleText(ctx, 'CLASH', 640, 240, 92, '#ff5a3c', 'rgba(30,8,4,0.9)');
  ctx.save();
  ctx.font = '700 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText('Two fighters. One shrine. Best of three rounds.', 640, 300);
  ctx.font = '700 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#cbb8a0';
  ctx.fillText('KIRA the Ember Fox  vs  BRAM the Stone Warden', 640, 330);
  ctx.fillText('An original game — no borrowed characters, art or music.', 640, 356);
  ctx.restore();
  button(ctx, MENU_BUTTONS.twoPlayer, '2 PLAYERS', hover === 'twoPlayer', '#ff9a3d');
  button(ctx, MENU_BUTTONS.cpu, 'VS CPU', hover === 'cpu', '#7fe0b2');
  button(ctx, MENU_BUTTONS.howto, 'HOW TO PLAY', hover === 'howto', '#ffd166');
  ctx.save();
  ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,233,201,0.6)';
  ctx.fillText('Keyboard and mouse · Click a button or press Enter for 2 players, C for VS CPU', 640, 640);
  ctx.fillText('Made for make.fun — best two-player fighting game bounty', 640, 664);
  ctx.restore();
}

export function drawHowTo(ctx, hover) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,5,16,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,233,201,0.06)';
  ctx.fillRect(240, 60, 800, 520);
  ctx.strokeStyle = 'rgba(255,180,90,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(240, 60, 800, 520, 14);
  ctx.stroke();
  titleText(ctx, 'HOW TO PLAY', 640, 110, 44, '#ffd166');
  ctx.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe9c9';
  ctx.textAlign = 'left';
  const rows = [
    'Win the round: empty the other fighter\u2019s health bar, or hold more health when the 60-second timer ends.',
    'Win the match: take 2 rounds. The first fighter to 2 round wins is the champion.',
    'Light is fast and short. Heavy is slow, long, and hurts. Blocking stops damage but not the push.',
    'Landing hits and blocking builds energy. A full bar unlocks the special: a fire bolt for Kira,',
    'a quake surge for Bram. Specials fly across the whole stage — block them or eat them.',
    'Jump to dodge a low sweep of pressure, or to cross over a cornered opponent.',
  ];
  rows.forEach((r, i) => ctx.fillText(r, 280, 160 + i * 26));
  // control tables
  ctx.font = '900 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ff9a3d';
  ctx.fillText('PLAYER 1 — KIRA', 280, 350);
  ctx.fillStyle = '#7fe0b2';
  ctx.fillText('PLAYER 2 — BRAM', 700, 350);
  ctx.font = '700 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe9c9';
  CONTROLS_LABEL.p1.forEach((row, i) => ctx.fillText(`${row[0]}: ${row[1]}`, 280, 380 + i * 26));
  CONTROLS_LABEL.p2.forEach((row, i) => ctx.fillText(`${row[0]}: ${row[1]}`, 700, 380 + i * 26));
  ctx.restore();
  button(ctx, HOWTO_BUTTONS.back, 'BACK', hover === 'back', '#ffd166');
}

export function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = 'rgba(12,6,18,0.55)';
  ctx.fillRect(0, 250, VIEW_W, 150);
  ctx.restore();
  titleText(ctx, text, 640, 310, 84, color || '#ffd166');
  if (sub) {
    ctx.save();
    ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9c9';
    ctx.fillText(sub, 640, 362);
    ctx.restore();
  }
}

export function drawMatchEnd(ctx, g, t, hover) {
  const winner = g.p1.roundsWon >= 2 ? g.p1 : g.p2;
  const loser = winner === g.p1 ? g.p2 : g.p1;
  drawStage(ctx, t);
  drawFighter(ctx, winner, t);
  drawFighter(ctx, loser, t);
  ctx.save();
  ctx.fillStyle = 'rgba(12,6,18,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.restore();
  titleText(ctx, `${winner.def.name} WINS`, 640, 180, 72, winner.defId === 'kira' ? '#ffb347' : '#7fe0b2');
  ctx.save();
  ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText(`${winner.def.name} ${winner.def.title} takes the shrine, ${winner.roundsWon} — ${loser.roundsWon}.`, 640, 240);
  ctx.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#cbb8a0';
  ctx.fillText('Kira: fast foxfire, light frame.  Bram: stone bulk, heavy hands.  Both original.', 640, 272);
  ctx.restore();
  button(ctx, RESULT_BUTTONS.rematch, 'REMATCH', hover === 'rematch', '#ff9a3d');
  button(ctx, RESULT_BUTTONS.menu, 'MAIN MENU', hover === 'menu', '#ffd166');
}
