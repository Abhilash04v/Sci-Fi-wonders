// Shared pieces for the battles: the stage (a 1600 × 900 world scaled to any screen), the loop,
// pointer input, randomness, particles, glow sprites and a few small maths helpers.

export const VW = 1600, VH = 900;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const smooth = (t) => t * t * (3 - 2 * t);

/** A seeded random number generator: rng(seed)() gives 0..1. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (a0, b0) => a0 + (b0 - a0) * r();
  r.pick = (list) => list[Math.floor(r() * list.length)];
  return r;
}

/** Value noise in 2D, 0..1, for clouds, ground and bark. */
export function noise2(seed = 1) {
  const h = (x, y) => {
    let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed, 1442695041);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const v = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = smooth(xf), w = smooth(yf);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  };
  return (x, y, oct = 4) => {
    let t = 0, amp = 1, n = 0;
    for (let i = 0; i < oct; i++) { t += v(x, y) * amp; n += amp; amp *= 0.5; x *= 2.03; y *= 2.03; }
    return t / n;
  };
}

/** An offscreen canvas. */
export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
}

// ------------------------------------------------------------------ glow sprites
const glows = new Map();
/** A soft round light, cached by colour ('255,170,80'). */
export function glowSprite(rgb) {
  let c = glows.get(rgb);
  if (!c) {
    c = canvas(64, 64);
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},0.45)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    glows.set(rgb, c);
  }
  return c;
}
export function drawGlow(ctx, x, y, r, rgb, alpha = 1) {
  if (alpha <= 0 || r <= 0) return;
  ctx.globalAlpha = alpha;
  ctx.drawImage(glowSprite(rgb), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ the stage
/** Fits the 1600 × 900 world into its parent element, keeping its shape, and tracks the scale. */
export class Stage {
  constructor(el) {
    this.canvas = el;
    this.ctx = el.getContext('2d');
    this.resize();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(el.parentElement);
  }
  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cw = Math.max(1, r.width); this.ch = Math.max(1, r.height);
    this.canvas.width = Math.round(this.cw * this.dpr); this.canvas.height = Math.round(this.ch * this.dpr);
    this.scale = Math.min(this.cw / VW, this.ch / VH);
    this.ox = (this.cw - VW * this.scale) / 2; this.oy = (this.ch - VH * this.scale) / 2;
    this.onResize?.();
  }
  /** How many device pixels one world unit covers; offscreen art is painted at about this resolution. */
  get detail() { return clamp(this.scale * this.dpr, 0.75, 1.6); }
  /** Start a frame: clear, then set the world transform (with an optional shake). */
  begin(bg = '#05060a', sx = 0, sy = 0) {
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.fillStyle = bg; c.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const k = this.dpr * this.scale;
    c.setTransform(k, 0, 0, k, this.dpr * (this.ox + sx * this.scale), this.dpr * (this.oy + sy * this.scale));
    return c;
  }
  /** The world area visible on screen, beyond the 1600 × 900 frame when the screen's shape differs. */
  get view() {
    return { x0: -this.ox / this.scale, y0: -this.oy / this.scale, x1: (this.cw - this.ox) / this.scale, y1: (this.ch - this.oy) / this.scale };
  }
  toWorld(cx, cy) {
    const r = this.canvas.getBoundingClientRect();
    return [(cx - r.left - this.ox) / this.scale, (cy - r.top - this.oy) / this.scale];
  }
  destroy() { this.observer.disconnect(); }
}

// ------------------------------------------------------------------ the loop
/** Calls fn(dt, time) every frame until stopped. dt is capped, so a stall does not jump the battle. */
export function loop(fn) {
  let last = performance.now(), raf = 0, running = true;
  const step = (now) => {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    try { fn(dt, now / 1000); } catch (e) { running = false; console.error(e); throw e; }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return { stop() { running = false; cancelAnimationFrame(raf); } };
}

// ------------------------------------------------------------------ pointer
/**
 * Taps, drags and holds on the stage, in world units. Handlers: tap(x, y), down(x, y), drag(x, y, x0, y0),
 * up(x, y, moved). `p.down`, `p.x`, `p.y` give the live state for things held down (pushing a ladder).
 */
export class Pointer {
  constructor(stage, handlers) {
    this.stage = stage; this.h = handlers;
    this.down = false; this.x = 0; this.y = 0; this.moved = false;
    const el = stage.canvas;
    this.onDown = (e) => {
      if (e.button > 0) return;
      el.setPointerCapture?.(e.pointerId);
      const [x, y] = stage.toWorld(e.clientX, e.clientY);
      Object.assign(this, { down: true, x, y, x0: x, y0: y, moved: false, sx: e.clientX, sy: e.clientY });
      this.h.down?.(x, y);
    };
    this.onMove = (e) => {
      const [x, y] = stage.toWorld(e.clientX, e.clientY);
      this.x = x; this.y = y;
      this.h.hover?.(x, y);
      if (!this.down) return;
      if (Math.hypot(e.clientX - this.sx, e.clientY - this.sy) > 9) this.moved = true;
      if (this.moved) this.h.drag?.(x, y, this.x0, this.y0);
    };
    this.onUp = (e) => {
      if (!this.down) return;
      const [x, y] = stage.toWorld(e.clientX, e.clientY);
      this.down = false;
      this.h.up?.(x, y, this.moved);
      if (!this.moved) this.h.tap?.(x, y);
    };
    el.addEventListener('pointerdown', this.onDown);
    el.addEventListener('pointermove', this.onMove);
    el.addEventListener('pointerup', this.onUp);
    el.addEventListener('pointercancel', this.onUp);
  }
  destroy() {
    const el = this.stage.canvas;
    el.removeEventListener('pointerdown', this.onDown);
    el.removeEventListener('pointermove', this.onMove);
    el.removeEventListener('pointerup', this.onUp);
    el.removeEventListener('pointercancel', this.onUp);
  }
}

// ------------------------------------------------------------------ particles
/**
 * Short-lived bits: sparks, embers, smoke, debris, splashes, steam. Each has a kind that picks how it is
 * drawn; `add: true` draws it with light added (fire and sparks).
 */
export class Particles {
  constructor(max = 1800) { this.list = []; this.max = max; }
  add(o) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({ age: 0, life: 1, vx: 0, vy: 0, g: 0, drag: 0, size: 2, grow: 0, rgb: '255,255,255', kind: 'dot', add: false, alpha: 1, ...o });
  }
  burst(n, o, spread = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = (o.speed ?? 80) * (0.3 + Math.random() * 0.9) * spread;
      this.add({ ...o, vx: (o.vx ?? 0) + Math.cos(a) * s, vy: (o.vy ?? 0) + Math.sin(a) * s * (o.flat ?? 1), life: (o.life ?? 1) * (0.6 + Math.random() * 0.7) });
    }
  }
  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.vy += p.g * dt;
      if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.size += p.grow * dt;
    }
    if (this.list.length) this.list = this.list.filter((p) => p.age < p.life);
  }
  draw(ctx, additive) {
    for (const p of this.list) {
      if (!!p.add !== additive) continue;
      const k = 1 - p.age / p.life, a = p.alpha * (p.kind === 'smoke' ? k * k : k);
      if (a <= 0.01) continue;
      if (p.kind === 'glow') { drawGlow(ctx, p.x, p.y, p.size, p.rgb, a); continue; }
      ctx.globalAlpha = a;
      if (p.kind === 'smoke') {
        ctx.fillStyle = `rgb(${p.rgb})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283); ctx.fill();
      } else if (p.kind === 'streak') {
        ctx.strokeStyle = `rgb(${p.rgb})`; ctx.lineWidth = p.size;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); ctx.stroke();
      } else if (p.kind === 'chunk') {
        ctx.fillStyle = `rgb(${p.rgb})`;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.age * (p.spin ?? 6));
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7); ctx.restore();
      } else {
        ctx.fillStyle = `rgb(${p.rgb})`;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }
}

/** Escape text for HTML. */
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
