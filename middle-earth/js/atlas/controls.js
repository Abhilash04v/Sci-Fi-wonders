// A map camera. Straight down it reads like a paper map with north at the top; tilt it and
// the same map becomes a landscape. Drag pans (the ground under the finger stays under it),
// the wheel or a pinch zooms towards the pointer, right-drag or two fingers turn and tilt.
import * as THREE from 'three';
import { clamp, lerp } from './geom.js';

const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export class MapControls {
  constructor(camera, dom, { bounds, groundY = () => 0, minDistance = 8, maxDistance = 900 }) {
    this.camera = camera;
    this.dom = dom;
    this.bounds = bounds;
    this.groundY = groundY;
    this.minDistance = minDistance;
    this.maxDistance = maxDistance;
    this.maxTilt = 1.22;                 // radians from straight down
    // what we are showing (map x, map y, distance in miles, tilt, heading) ...
    this.target = new THREE.Vector2((bounds.x0 + bounds.x1) / 2, (bounds.y0 + bounds.y1) / 2);
    this.distance = 500; this.tilt = 0; this.heading = 0;
    // ... and what we are easing towards
    this.goal = { x: this.target.x, y: this.target.y, distance: this.distance, tilt: this.tilt, heading: this.heading };
    this.pivotY = 0;
    this.flight = null;
    this.enabled = true;
    this.onUserMove = null;              // called when a person moves the map (stops a camera that is following)
    this.keys = new Set();
    this._ray = new THREE.Raycaster();
    this._plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._pointers = new Map();
    this.#bind();
  }

  // ------------------------------------------------------------ helpers
  ndc(clientX, clientY) {
    const r = this.dom.getBoundingClientRect();
    return new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  }
  /** Where a screen point meets a flat plane at the pivot's height (good enough for panning and zooming). */
  groundPoint(clientX, clientY) {
    this._ray.setFromCamera(this.ndc(clientX, clientY), this.camera);
    this._plane.constant = -this.pivotY;
    const p = new THREE.Vector3();
    return this._ray.ray.intersectPlane(this._plane, p) ? p : null;
  }
  ray(clientX, clientY) { this._ray.setFromCamera(this.ndc(clientX, clientY), this.camera); return this._ray.ray; }

  clampGoal() {
    const b = this.bounds, g = this.goal;
    g.x = clamp(g.x, b.x0, b.x1);
    g.y = clamp(g.y, b.y0, b.y1);
    g.distance = clamp(g.distance, this.minDistance, this.maxDistance);
    g.tilt = clamp(g.tilt, 0, this.maxTilt);
  }

  /** Jump or glide to a view. Any of x, y, distance, tilt, heading; `duration` in seconds (0 = cut). */
  flyTo(view, duration = 1.6) {
    const from = { x: this.target.x, y: this.target.y, distance: this.distance, tilt: this.tilt, heading: this.heading };
    const to = { ...from, ...view };
    // turn the short way round
    let dh = (to.heading - from.heading) % (Math.PI * 2);
    if (dh > Math.PI) dh -= Math.PI * 2; if (dh < -Math.PI) dh += Math.PI * 2;
    to.heading = from.heading + dh;
    Object.assign(this.goal, to);
    this.clampGoal();
    Object.assign(to, this.goal);
    if (!duration) { this.flight = null; this.#snap(); return Promise.resolve(); }
    const hop = Math.hypot(to.x - from.x, to.y - from.y);
    // on a long hop rise a little, as if lifting off the page, then settle
    const peak = Math.max(from.distance, to.distance, Math.min(this.maxDistance, hop * 0.9));
    return new Promise((resolve) => { this.flight = { from, to, peak, t: 0, dur: duration, resolve }; });
  }

  #snap() {
    this.target.set(this.goal.x, this.goal.y);
    this.distance = this.goal.distance; this.tilt = this.goal.tilt; this.heading = this.goal.heading;
  }

  /** Miles of ground per screen pixel at the point we are looking at. */
  milesPerPixel(viewportHeight) {
    return (2 * this.distance * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2)) / viewportHeight;
  }

  // ------------------------------------------------------------ per frame
  update(dt) {
    if (this.flight) {
      const f = this.flight;
      f.t += dt;
      const k = Math.min(1, f.t / f.dur), e = ease(k);
      this.target.set(lerp(f.from.x, f.to.x, e), lerp(f.from.y, f.to.y, e));
      const arc = Math.sin(Math.PI * k);
      const base = Math.exp(lerp(Math.log(f.from.distance), Math.log(f.to.distance), e));
      this.distance = lerp(base, Math.max(base, f.peak), arc * 0.6);
      this.tilt = lerp(f.from.tilt, f.to.tilt, e);
      this.heading = lerp(f.from.heading, f.to.heading, e);
      if (k >= 1) { this.flight = null; Object.assign(this.goal, f.to); f.resolve(); }
    } else {
      this.#keyboard(dt);
      const k = 1 - Math.exp(-dt * 9);
      this.target.x += (this.goal.x - this.target.x) * k;
      this.target.y += (this.goal.y - this.target.y) * k;
      this.distance *= Math.exp((Math.log(this.goal.distance) - Math.log(this.distance)) * k);
      this.tilt += (this.goal.tilt - this.tilt) * k;
      this.heading += (this.goal.heading - this.heading) * k;
    }
    // pivot on the ground, eased so the camera does not bob over every hill
    const gy = this.groundY(this.target.x, this.target.y);
    this.pivotY += (gy - this.pivotY) * (1 - Math.exp(-dt * 3));
    const c = this.camera, t = this.tilt, h = this.heading;
    const sh = Math.sin(h), ch = Math.cos(h);
    // offset from the pivot: up, and back towards the "bottom" of the screen
    const back = Math.sin(t) * this.distance, up = Math.cos(t) * this.distance;
    c.position.set(this.target.x - sh * back, this.pivotY + up, this.target.y + ch * back);
    c.up.set(sh * Math.cos(t), Math.sin(t), -ch * Math.cos(t));
    c.lookAt(this.target.x, this.pivotY, this.target.y);
    c.near = Math.max(0.05, this.distance * 0.01);
    c.far = this.distance * 6 + 1200;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }

  #keyboard(dt) {
    if (!this.keys.size) return;
    const pan = this.distance * 0.9 * dt;
    const sh = Math.sin(this.heading), ch = Math.cos(this.heading);
    let mx = 0, my = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('a')) mx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('d')) mx += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('w')) my -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('s')) my += 1;
    if (mx || my) { this.goal.x += (mx * ch - my * sh) * pan; this.goal.y += (mx * sh + my * ch) * pan; this.onUserMove?.(); }
    if (this.keys.has('=') || this.keys.has('+')) this.goal.distance *= Math.exp(-1.6 * dt);
    if (this.keys.has('-') || this.keys.has('_')) this.goal.distance *= Math.exp(1.6 * dt);
    if (this.keys.has('q')) this.goal.heading -= 1.2 * dt;
    if (this.keys.has('e')) this.goal.heading += 1.2 * dt;
    if (this.keys.has('r') || this.keys.has('PageUp')) this.goal.tilt += 0.9 * dt;
    if (this.keys.has('f') || this.keys.has('PageDown')) this.goal.tilt -= 0.9 * dt;
    this.clampGoal();
  }

  // ------------------------------------------------------------ input
  #bind() {
    const el = this.dom;
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      try { el.setPointerCapture(e.pointerId); } catch {}
      const turn = e.button === 2 || e.ctrlKey || e.shiftKey || e.altKey;
      this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, turn, grab: this.groundPoint(e.clientX, e.clientY) });
      this.flight = null;
      if (this._pointers.size === 2) this.#startPinch();
    });
    el.addEventListener('pointermove', (e) => {
      const p = this._pointers.get(e.pointerId);
      if (!p || !this.enabled) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (this._pointers.size >= 2) { this.#pinch(); return; }
      if (Math.abs(dx) + Math.abs(dy) > 0) this.onUserMove?.();
      if (p.turn) {
        this.goal.heading -= dx * 0.006;
        this.goal.tilt += dy * 0.006;
        this.clampGoal();
      } else if (p.grab) {
        // keep the grabbed spot under the pointer
        this.#snapPan();
        this.update(0);
        const now = this.groundPoint(e.clientX, e.clientY);
        if (now) {
          this.goal.x += p.grab.x - now.x; this.goal.y += p.grab.z - now.z;
          this.clampGoal();
          this.target.set(this.goal.x, this.goal.y);
          this.update(0);
        }
      }
    });
    const end = (e) => {
      this._pointers.delete(e.pointerId);
      if (this._pointers.size === 1) {               // back to one finger: grab afresh so it does not jump
        const [q] = this._pointers.values();
        q.grab = this.groundPoint(q.x, q.y);
      }
      this._pinch = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      this.flight = null;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      this.zoomAt(e.clientX, e.clientY, Math.exp(e.deltaY * unit * 0.0015));
      this.onUserMove?.();
    }, { passive: false });
  }

  #snapPan() { this.target.set(this.goal.x, this.goal.y); }

  /** Zoom by `factor` (<1 is closer), keeping the ground under the pointer still. */
  zoomAt(clientX, clientY, factor) {
    const before = this.groundPoint(clientX, clientY);
    const d0 = this.goal.distance;
    this.goal.distance = clamp(d0 * factor, this.minDistance, this.maxDistance);
    const real = this.goal.distance / d0;
    if (before) {
      this.goal.x = before.x + (this.goal.x - before.x) * real;
      this.goal.y = before.z + (this.goal.y - before.z) * real;
    }
    this.clampGoal();
  }

  #startPinch() {
    const [a, b] = [...this._pointers.values()];
    this._pinch = {
      d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x),
      mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2,
    };
  }
  #pinch() {
    if (!this._pinch) this.#startPinch();
    const [a, b] = [...this._pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const P = this._pinch;
    this.onUserMove?.();
    if (P.d > 0 && d > 0) this.zoomAt(mx, my, P.d / d);
    let da = ang - P.ang; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    this.goal.heading -= da;
    // both fingers sliding up or down together tilts the view
    this.goal.tilt += (my - P.my) * -0.006;
    this.clampGoal();
    this._pinch = { d, ang, mx, my };
  }
}
