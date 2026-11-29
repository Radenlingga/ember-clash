// Ember Clash — keyboard and mouse input, two players on one keyboard.
// One clear job: held keys, pressed edges, and canvas click points.

import { CONTROLS } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: -1, y: -1, clicked: false, clickX: -1, clickY: -1 };
    this.onFirstGesture = null;

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.down.add(e.code);
        this.pressed.add(e.code);
      }
      if (this.onFirstGesture) this.onFirstGesture();
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => {
      this.down.clear();
      this.pressed.clear();
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.clickX = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.clickY = (e.clientY - r.top) * (canvas.height / r.height);
      this.mouse.clicked = true;
      if (this.onFirstGesture) this.onFirstGesture();
    });
  }

  held(code) { return this.down.has(code); }
  wasPressed(code) { return this.pressed.has(code); }

  // Per-player view: {left, right, jump, block, light, heavy, special} booleans,
  // with edge-triggered attack/jump presses.
  player(slot) {
    const c = CONTROLS[slot];
    return {
      left: this.held(c.left),
      right: this.held(c.right),
      jump: this.wasPressed(c.jump),
      jumpHeld: this.held(c.jump),
      block: this.held(c.block),
      light: this.wasPressed(c.light),
      heavy: this.wasPressed(c.heavy),
      special: this.wasPressed(c.special),
    };
  }

  // A click inside rect {x,y,w,h} this frame, in canvas coordinates.
  clickedIn(rect) {
    if (!this.mouse.clicked) return false;
    const { clickX, clickY } = this.mouse;
    return clickX >= rect.x && clickX <= rect.x + rect.w && clickY >= rect.y && clickY <= rect.y + rect.h;
  }

  hoverIn(rect) {
    const { x, y } = this.mouse;
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  // Call at the end of each frame: pressed edges and clicks live one frame.
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
