// Ember Clash — all sound is synthesized with WebAudio, no audio files.
// One clear job: punch thuds, block clinks, jumps, bells and a bass pulse.

export class AudioSys {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicOn = false;
    this.musicTimer = 0;
    this.step = 0;
  }

  // Browsers only allow audio after a user gesture; call from any key/click.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    } catch (e) {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = lowpass || 1200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start(t);
  }

  punch(heavy) {
    this.noise(heavy ? 0.16 : 0.09, heavy ? 0.9 : 0.55, heavy ? 700 : 1400);
    this.tone(heavy ? 120 : 170, 0.12, 'sine', 0.8, 45);
  }

  block() {
    this.tone(920, 0.07, 'square', 0.16, 620);
    this.noise(0.05, 0.25, 4200);
  }

  whiff() {
    this.noise(0.08, 0.14, 2600);
  }

  jump() {
    this.tone(280, 0.14, 'sine', 0.22, 620);
  }

  land() {
    this.noise(0.06, 0.2, 500);
  }

  special() {
    this.tone(180, 0.35, 'sawtooth', 0.3, 980);
    this.noise(0.3, 0.3, 3200);
  }

  bell() {
    this.tone(1180, 0.7, 'sine', 0.4);
    this.tone(1770, 0.5, 'sine', 0.18);
  }

  ko() {
    this.noise(0.5, 0.9, 500);
    this.tone(90, 0.5, 'sine', 0.9, 30);
    this.tone(55, 0.7, 'triangle', 0.6, 28);
  }

  select() {
    this.tone(660, 0.08, 'square', 0.18);
    this.tone(990, 0.1, 'square', 0.18);
  }

  // A quiet two-bar bass pulse that runs under a fight. Called from the loop.
  music(dt, fighting) {
    if (!this.ctx || !fighting) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.21;
    const bass = [55, 0, 55, 0, 65.4, 0, 55, 0, 49, 0, 55, 0, 73.4, 0, 65.4, 0];
    const note = bass[this.step % bass.length];
    this.step++;
    if (note) this.tone(note, 0.19, 'triangle', 0.16);
    if (this.step % 4 === 2) this.noise(0.03, 0.05, 6000);
  }
}
