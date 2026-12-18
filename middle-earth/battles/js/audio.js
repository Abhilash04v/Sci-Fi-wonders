// Sound for the battles, all made in the browser with the Web Audio API: no sound files.
// Beds that run for as long as they are wanted (rain, drums, fire, water, a voice) are set by level;
// one-off sounds (a volley, a clash, thunder, a blast, the Horn of Helm, an Ent's call) are played by name.

export class Sound {
  constructor() { this.ctx = null; this.on = true; this.beds = {}; }

  /** Audio can only start from a click or key press. */
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC());
    this.master = c.createGain(); this.master.gain.value = this.on ? 0.8 : 0;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(c.destination);
    // one second of noise, used by most sounds
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    // a cave-like echo, for the horn and the voice
    const ir = c.createBuffer(2, c.sampleRate * 3, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const o = ir.getChannelData(ch); for (let i = 0; i < o.length; i++) o[i] = (Math.random() * 2 - 1) * (1 - i / o.length) ** 3.2; }
    this.verb = c.createConvolver(); this.verb.buffer = ir;
    this.wet = c.createGain(); this.wet.gain.value = 0.55;
    this.verb.connect(this.wet); this.wet.connect(this.master);
  }

  setOn(on) {
    this.on = on;
    if (this.master) this.master.gain.setTargetAtTime(on ? 0.8 : 0, this.ctx.currentTime, 0.05);
  }

  stopAll() { for (const k of Object.keys(this.beds)) this.bed(k, 0); }

  // ---------------------------------------------------------------- building blocks
  #src(loop = false) { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = loop; s.playbackRate.value = 0.8 + Math.random() * 0.4; return s; }
  #filter(type, f, q = 1) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  #env(peak, a, d, t0 = this.ctx.currentTime) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
    return g;
  }
  #out(node, verb = 0) {
    node.connect(this.master);
    if (verb) { const s = this.ctx.createGain(); s.gain.value = verb; node.connect(s); s.connect(this.verb); }
  }
  #noiseHit(type, f, q, peak, a, d, verb = 0, delay = 0) {
    const c = this.ctx, t0 = c.currentTime + delay, s = this.#src(), fl = this.#filter(type, f, q), g = this.#env(peak, a, d, t0);
    s.connect(fl); fl.connect(g); this.#out(g, verb);
    s.start(t0, Math.random()); s.stop(t0 + a + d + 0.05);
    return fl;
  }
  #tone(type, f, peak, a, d, delay = 0, verb = 0, glide = 0) {
    const c = this.ctx, t0 = c.currentTime + delay, o = c.createOscillator(), g = this.#env(peak, a, d, t0);
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * glide), t0 + a + d);
    o.connect(g); this.#out(g, verb);
    o.start(t0); o.stop(t0 + a + d + 0.05);
  }

  // ---------------------------------------------------------------- one-off sounds
  play(name, k = 1) {
    if (!this.ctx || !this.on) return;
    const now = this.ctx.currentTime;
    switch (name) {
      case 'volley': // a flight of arrows: many small whistles in a rush
        for (let i = 0; i < 5; i++) {
          const f = this.#noiseHit('bandpass', 2400 + Math.random() * 1600, 6, 0.12 * k, 0.04, 0.35, 0.1, i * 0.035);
          f.frequency.exponentialRampToValueAtTime(900, now + 0.45 + i * 0.035);
        }
        break;
      case 'bow': this.#noiseHit('bandpass', 3000, 8, 0.05 * k, 0.01, 0.12); break;
      case 'clash':
        this.#noiseHit('highpass', 3000, 1, 0.12 * k, 0.002, 0.12);
        for (const f of [1650, 2380, 3170]) this.#tone('triangle', f * (0.9 + Math.random() * 0.2), 0.035 * k, 0.002, 0.25);
        break;
      case 'thud': this.#tone('sine', 70, 0.5 * k, 0.005, 0.35, 0, 0.15, 0.5); this.#noiseHit('lowpass', 400, 1, 0.25 * k, 0.005, 0.25); break;
      case 'crash': // a ladder or a wall going down
        this.#noiseHit('lowpass', 900, 0.8, 0.35 * k, 0.01, 0.7, 0.2);
        this.#tone('sine', 55, 0.25 * k, 0.01, 0.5, 0, 0, 0.6);
        break;
      case 'thunder':
        this.#noiseHit('lowpass', 220, 0.7, 0.55 * k, 0.05, 3.2, 0.3);
        this.#noiseHit('lowpass', 900, 0.5, 0.25 * k, 0.005, 0.5, 0.2);
        break;
      case 'boom': // the blasting fire
        this.#noiseHit('lowpass', 600, 0.7, 0.9 * k, 0.005, 2.4, 0.4);
        this.#tone('sine', 48, 0.9 * k, 0.005, 1.8, 0, 0.3, 0.45);
        this.#noiseHit('highpass', 1500, 0.5, 0.3 * k, 0.002, 0.4);
        break;
      case 'pop': this.#noiseHit('lowpass', 1200, 0.7, 0.3 * k, 0.003, 0.35, 0.1); this.#tone('sine', 90, 0.3 * k, 0.003, 0.3, 0, 0, 0.5); break;
      case 'shout': // a crowd's roar
        for (let i = 0; i < 3; i++) this.#noiseHit('bandpass', 500 + i * 380, 2.5, 0.16 * k, 0.15, 1.3, 0.2, i * 0.05);
        break;
      case 'horn': this.#horn(k); break;
      case 'hoom': this.#hoom(k); break;
      case 'crack': this.#noiseHit('highpass', 1800, 0.7, 0.3 * k, 0.002, 0.18); this.#tone('square', 140, 0.06 * k, 0.002, 0.1, 0, 0, 0.5); break;
      case 'smash': this.#noiseHit('lowpass', 700, 0.8, 0.45 * k, 0.004, 0.6, 0.15); this.#tone('sine', 62, 0.4 * k, 0.004, 0.4, 0, 0, 0.6); break;
      case 'whoosh': { const f = this.#noiseHit('bandpass', 400, 1.5, 0.35 * k, 0.15, 0.9, 0.1); f.frequency.exponentialRampToValueAtTime(1600, now + 1); break; }
      case 'hiss': this.#noiseHit('highpass', 3500, 0.6, 0.22 * k, 0.05, 1.2, 0.1); break;
      case 'chime': this.#tone('sine', 880, 0.08 * k, 0.005, 0.6, 0, 0.3); this.#tone('sine', 1320, 0.05 * k, 0.005, 0.8, 0.06, 0.3); break;
      case 'low': this.#tone('sine', 196, 0.08 * k, 0.01, 0.6, 0, 0.2); break;
      case 'tick': this.#tone('triangle', 1400, 0.04 * k, 0.002, 0.06); break;
      case 'staff': // the staff breaking
        this.#noiseHit('highpass', 2500, 0.6, 0.5 * k, 0.001, 0.3, 0.3);
        this.#tone('sawtooth', 220, 0.12 * k, 0.001, 1.2, 0, 0.5, 0.25);
        break;
      default: break;
    }
  }

  /** The Horn of Helm: a deep, swelling call that echoes off the mountains. */
  #horn(k) {
    const c = this.ctx, t0 = c.currentTime, dur = 4.2;
    const lp = this.#filter('lowpass', 300, 1.2);
    lp.frequency.setValueAtTime(300, t0); lp.frequency.linearRampToValueAtTime(2600, t0 + 0.9); lp.frequency.linearRampToValueAtTime(1400, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.42 * k, t0 + 0.7);
    g.gain.setValueAtTime(0.42 * k, t0 + dur - 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 5.2; vg.gain.value = 1.6; vib.connect(vg);
    for (const [f, a] of [[98, 1], [147, 0.55], [196, 0.4], [294, 0.18]]) {
      const o = c.createOscillator(), og = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.94, t0);
      o.frequency.exponentialRampToValueAtTime(f, t0 + 0.4); vg.connect(o.frequency); og.gain.value = a;
      o.connect(og); og.connect(lp); o.start(t0); o.stop(t0 + dur + 0.1);
    }
    vib.start(t0); vib.stop(t0 + dur + 0.1);
    lp.connect(g); this.#out(g, 1.2);
  }

  /** An Ent's slow, booming call. */
  #hoom(k) {
    const c = this.ctx, t0 = c.currentTime, dur = 1.8;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5 * k, t0 + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(62, t0); o.frequency.linearRampToValueAtTime(55, t0 + dur);
    const f1 = this.#filter('bandpass', 280, 4), f2 = this.#filter('bandpass', 620, 5);
    f1.frequency.linearRampToValueAtTime(380, t0 + dur);
    o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g);
    o.start(t0); o.stop(t0 + dur + 0.1);
    this.#out(g, 0.6);
  }

  // ---------------------------------------------------------------- beds
  /** Set a running bed to a level (0 stops it): 'rain', 'drums', 'fire', 'water', 'voice', 'wind'. */
  bed(name, level) {
    if (!this.ctx) return;
    let b = this.beds[name];
    if (!b && level > 0) b = this.beds[name] = this.#makeBed(name);
    if (!b) return;
    b.level = level;
    b.gain.gain.setTargetAtTime(level * b.base, this.ctx.currentTime, 0.4);
  }
  #makeBed(name) {
    const c = this.ctx, gain = c.createGain(); gain.gain.value = 0;
    const b = { gain, base: 0.2, level: 0 };
    if (name === 'rain' || name === 'wind' || name === 'water' || name === 'fire') {
      const s = this.#src(true);
      const f = name === 'rain' ? this.#filter('highpass', 1200, 0.5) : name === 'wind' ? this.#filter('bandpass', 420, 0.8) : name === 'water' ? this.#filter('lowpass', 700, 0.7) : this.#filter('bandpass', 1500, 0.6);
      b.base = name === 'rain' ? 0.16 : name === 'wind' ? 0.22 : name === 'water' ? 0.45 : 0.12;
      s.connect(f); f.connect(gain); s.start();
      if (name === 'wind') { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.13; lg.gain.value = 180; l.connect(lg); lg.connect(f.frequency); l.start(); }
      if (name === 'fire') { // crackles
        b.timer = setInterval(() => { if (b.level > 0.05 && this.on) this.#noiseHit('highpass', 2200 + Math.random() * 2000, 1, 0.05 * b.level, 0.001, 0.03 + Math.random() * 0.05); }, 70);
      }
    } else if (name === 'drums') { // a slow war-drum beat with a heavier stroke every fourth
      b.base = 1;
      let i = 0;
      b.timer = setInterval(() => {
        if (b.level <= 0.02 || !this.on) return;
        const heavy = i++ % 4 === 0;
        this.#tone('sine', heavy ? 58 : 72, (heavy ? 0.55 : 0.3) * b.level, 0.004, heavy ? 0.5 : 0.28, 0, 0.1, 0.55);
        this.#noiseHit('lowpass', 300, 1, 0.12 * b.level, 0.003, 0.15);
      }, 430);
    } else if (name === 'voice') { // Saruman's voice: sweet, low and close, with a whisper in it
      b.base = 0.16;
      for (const [f, d] of [[146.8, 0], [220, 3], [293.7, -4], [370, 2]]) {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = d;
        const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.2 + Math.random() * 0.3; lg.gain.value = 6; l.connect(lg); lg.connect(o.detune); l.start();
        o.connect(gain); o.start();
      }
      const s = this.#src(true), f = this.#filter('bandpass', 2400, 3), wg = c.createGain(); wg.gain.value = 0.3;
      s.connect(f); f.connect(wg); wg.connect(gain); s.start();
    }
    this.#out(gain, name === 'voice' ? 0.8 : 0.05);
    return b;
  }
}
