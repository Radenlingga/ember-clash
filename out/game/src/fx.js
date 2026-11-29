// Ember Clash — particles, floating text, screen shake and flashes.
// One clear job: every visual effect that is not a fighter or the stage.

export class Fx {
  constructor() {
    this.particles = [];
    this.texts = [];
    this.shake = 0;
    this.flash = 0;
    this.flashColor = '#ffffff';
    this.time = 0;
  }

  update(dt) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 26);
    this.flash = Math.max(0, this.flash - dt * 2.4);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.grav || 0) * dt;
      p.vx *= 0.98;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y -= 42 * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  }

  add(x, y, vx, vy, life, size, color, grav, shape) {
    this.particles.push({ x, y, vx, vy, life, maxLife: life, size, color, grav: grav || 0, shape: shape || 'dot' });
  }

  hitSpark(x, y, color, big) {
    const n = big ? 22 : 12;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (big ? 420 : 300) * (0.4 + Math.random() * 0.8);
      this.add(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 60, 0.28 + Math.random() * 0.22, 2 + Math.random() * 4, i % 3 === 0 ? '#ffffff' : color, 500, 'spark');
    }
    this.add(x, y, 0, 0, 0.14, big ? 46 : 30, '#ffffff', 0, 'ring');
    this.shake = Math.max(this.shake, big ? 13 : 6);
  }

  blockSpark(x, y, color) {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      const sp = 200 + Math.random() * 220;
      this.add(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.22, 2 + Math.random() * 3, i % 2 ? '#cfe8ff' : color, 300, 'spark');
    }
    this.shake = Math.max(this.shake, 3);
  }

  dust(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.add(x + (Math.random() - 0.5) * 50, y - 4, (Math.random() - 0.5) * 160, -30 - Math.random() * 60, 0.4 + Math.random() * 0.25, 4 + Math.random() * 6, 'rgba(190,170,140,0.5)', -40, 'dot');
    }
  }

  trail(x, y, color) {
    this.add(x + (Math.random() - 0.5) * 10, y + (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, 0.25, 3 + Math.random() * 4, color, 0, 'dot');
  }

  chargeBurst(x, y, color) {
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 120 + Math.random() * 200;
      this.add(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.35, 2 + Math.random() * 3, color, 0, 'spark');
    }
  }

  koBurst(x, y) {
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 150 + Math.random() * 500;
      this.add(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 120, 0.6 + Math.random() * 0.5, 3 + Math.random() * 5, i % 2 ? '#ffd166' : '#ff7b2f', 700, 'spark');
    }
    this.shake = 18;
    this.flash = 0.7;
    this.flashColor = '#fff3d6';
  }

  emberDrift(x, y, color) {
    if (Math.random() < 0.5) return;
    this.add(x + (Math.random() - 0.5) * 900, y + Math.random() * 60, (Math.random() - 0.5) * 12, -18 - Math.random() * 22, 2.5 + Math.random() * 2, 1.5 + Math.random() * 2.5, color, -8, 'dot');
  }

  floatText(x, y, text, color, size) {
    this.texts.push({ x, y, text, color, size, life: 0.85 });
  }

  draw(ctx) {
    ctx.save();
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.6 - a * 0.6), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life / 0.4);
      ctx.font = `900 ${t.size}px "Trebuchet MS", Verdana, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(20,8,4,0.85)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }
}
