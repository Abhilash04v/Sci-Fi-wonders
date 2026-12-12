// Names on the map, as HTML laid over the 3D view.
//
// Every frame each label is projected to the screen, then placed in order of importance; a name
// that would collide with a more important one waits until you zoom in. Pins are real buttons, so
// the map can be used with a keyboard and read by a screen reader.
//
// Kinds of label:
//   pin     a place: glyph + name. `rank` 1 (always shown) to 6 (only very close up).
//   area    a district's name in wide capitals (Gorgoroth); shown within a band of zoom levels.
//   line    a name that follows a range, river or road, turned to lie along it.
import * as THREE from 'three';
import { icon } from './icons.js';
import { cumulative, along } from './geom.js';

// Pixels on screen per mile of ground before a pin of each rank is shown.
export const RANK_PX = [0, 0, 1.25, 2.6, 5.5, 11, 26];

const v3 = new THREE.Vector3();

export class Labels {
  constructor(root, { onPick, onHover, groundY }) {
    this.root = root;
    this.onPick = onPick;
    this.onHover = onHover;
    this.groundY = groundY;
    this.items = new Map();
    this.selected = null;
    this.emphasis = new Set();          // ids lit up by a search or a journey
    this.filter = () => true;
    this.blockers = [];                 // screen boxes covered by the page's panels: no label is placed there
    root.addEventListener('pointerover', (e) => { const el = e.target.closest('[data-id]'); if (el) this.onHover?.(el.dataset.id, true); });
    root.addEventListener('pointerout', (e) => { const el = e.target.closest('[data-id]'); if (el) this.onHover?.(el.dataset.id, false); });
    root.addEventListener('click', (e) => {
      const el = e.target.closest('[data-id]');
      if (el && el.dataset.pick !== 'no') { e.stopPropagation(); this.onPick?.(el.dataset.id); }
    });
    document.fonts?.ready?.then(() => this.measure());
  }

  /** Add a label. Returns it, so the caller can keep a handle. */
  add(o) {
    const item = { rank: 3, priority: 0, kind: 'pin', ...o, el: null, w: 0, h: 0, last: '', shown: null };
    const el = document.createElement(o.kind === 'pin' ? 'button' : 'div');
    el.className = `lbl lbl-${item.kind}` + (o.cls ? ` ${o.cls}` : '');
    el.dataset.id = o.ref ?? o.id;
    if (o.kind === 'pin') {
      el.type = 'button';
      el.innerHTML = `<span class="pin-ico">${icon(o.icon)}</span><span class="pin-txt"></span>`;
      el.querySelector('.pin-txt').textContent = o.text;
      el.setAttribute('aria-label', o.aria ?? o.text);
    } else {
      el.textContent = o.text;
      if (o.pick === false) el.dataset.pick = 'no';
    }
    if (o.color) el.style.setProperty('--c', o.color);
    this.root.append(el);
    item.el = el;
    if (o.path) { item.cum = cumulative(o.path); item.len = item.cum[item.cum.length - 1]; }
    this.items.set(o.id, item);
    this.#measure(item);
    return item;
  }

  remove(id) { const it = this.items.get(id); if (it) { it.el.remove(); this.items.delete(id); } }
  get(id) { return this.items.get(id); }

  setText(id, text) {
    const it = this.items.get(id); if (!it || it.text === text) return;
    it.text = text;
    if (it.kind === 'pin') { it.el.querySelector('.pin-txt').textContent = text; it.el.setAttribute('aria-label', text); }
    else it.el.textContent = text;
    this.#measure(it);
  }

  measure() { for (const it of this.items.values()) this.#measure(it); }
  #measure(it) {
    const was = it.el.style.display;
    it.el.style.display = '';
    it.el.style.transform = 'translate(-9999px,-9999px)';
    it.w = it.el.offsetWidth; it.h = it.el.offsetHeight;
    it.iw = it.kind === 'pin' ? (it.el.querySelector('.pin-ico')?.offsetWidth ?? 18) : it.w;
    it.el.style.display = was;
    it.last = '';
  }

  select(id) {
    if (this.selected) this.items.get(this.selected)?.el.classList.remove('sel');
    for (const it of this.items.values()) if (it.ref === this.selected) it.el.classList.remove('sel');
    this.selected = id;
    for (const it of this.items.values()) if (it.id === id || it.ref === id) it.el.classList.add('sel');
  }

  setEmphasis(ids) {
    for (const id of this.emphasis) this.items.get(id)?.el.classList.remove('lit');
    this.emphasis = new Set(ids);
    for (const id of this.emphasis) this.items.get(id)?.el.classList.add('lit');
  }

  #project(camera, x, y, h, W, H) {
    v3.set(x, h, y).applyMatrix4(camera.matrixWorldInverse);
    if (v3.z > -0.01) return null;                       // behind the camera
    v3.applyMatrix4(camera.projectionMatrix);
    return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H };
  }

  /** Place every label for this frame. `pxPerMile` is the zoom; `visible(item)` filters by layer and time. */
  update(camera, W, H, pxPerMile, visible = () => true) {
    const placed = [...this.blockers];
    const hits = (r) => { for (const q of placed) if (r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0) return true; return false; };
    const pins = [], others = [];
    for (const it of this.items.values()) {
      let show = visible(it);
      if (show && it.kind === 'pin') {
        const forced = it.id === this.selected || it.ref === this.selected || this.emphasis.has(it.id);
        show = forced || pxPerMile >= RANK_PX[it.rank];
        it.forced = forced;
      } else if (show) {
        show = pxPerMile >= (it.minPx ?? 0) && pxPerMile < (it.maxPx ?? Infinity);
      }
      if (!show) { this.#hide(it); continue; }
      (it.kind === 'pin' ? pins : others).push(it);
    }
    // pins: most important first; ties go to the one nearer the middle of the screen
    for (const it of pins) {
      const g = it.h3 ?? (it.h3 = this.groundY(it.at[0], it.at[1]));
      it.scr = this.#project(camera, it.at[0], it.at[1], g, W, H);
      it.order = (it.forced ? -100 : 0) + it.rank - (it.priority ?? 0) * 0.1
        + (it.scr ? Math.hypot(it.scr.x - W / 2, it.scr.y - H / 2) / (W + H) : 0);
    }
    pins.sort((a, b) => a.order - b.order);
    for (const it of pins) {
      const s = it.scr;
      if (!s || s.x < -40 || s.x > W + 40 || s.y < -20 || s.y > H + 20) { this.#hide(it); continue; }
      const ih = it.iw / 2;
      const iconBox = { x0: s.x - ih, x1: s.x + ih, y0: s.y - ih, y1: s.y + ih };
      const full = { x0: s.x - ih - 2, x1: s.x - ih + it.w + 4, y0: s.y - it.h / 2 - 1, y1: s.y + it.h / 2 + 1 };
      // the selected pin always shows in full; pins lit by a journey or search show at least as a dot
      const sel = it.id === this.selected || it.ref === this.selected;
      let mode;
      if (sel || !hits(full)) { mode = 'full'; placed.push(full); }
      else if (!hits(iconBox) || it.forced) { mode = 'dot'; placed.push(iconBox); }
      else { this.#hide(it); continue; }
      this.#show(it, `translate(${(s.x - ih).toFixed(1)}px,${(s.y - it.h / 2).toFixed(1)}px)`, mode);
    }
    // names of districts and lines: drawn underneath, never pushing a pin aside, but kept apart
    // from each other (the bigger name wins)
    const names = [...this.blockers];
    const clash = (r) => { for (const q of names) if (r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0) return true; return false; };
    others.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
    for (const it of others) {
      let x, y, h, angle = 0;
      if (it.path) {
        const p = along(it.path, it.cum, it.len * (it.t ?? 0.5));
        h = this.groundY(p.x, p.y) + (it.lift ?? 0);
        const a = this.#project(camera, p.x - p.dx * 4, p.y - p.dy * 4, h, W, H);
        const b = this.#project(camera, p.x + p.dx * 4, p.y + p.dy * 4, h, W, H);
        if (!a || !b) { this.#hide(it); continue; }
        angle = Math.atan2(b.y - a.y, b.x - a.x);
        if (angle > Math.PI / 2) angle -= Math.PI; if (angle < -Math.PI / 2) angle += Math.PI;
        x = (a.x + b.x) / 2; y = (a.y + b.y) / 2;
      } else {
        h = it.h3 ?? (it.h3 = this.groundY(it.at[0], it.at[1]));
        const s = this.#project(camera, it.at[0], it.at[1], h + (it.lift ?? 0), W, H);
        if (!s) { this.#hide(it); continue; }
        x = s.x; y = s.y;
      }
      if (x < -it.w || x > W + it.w || y < -it.h || y > H + it.h) { this.#hide(it); continue; }
      const c = Math.abs(Math.cos(angle)), sn = Math.abs(Math.sin(angle));
      const hw = (it.w * c + it.h * sn) * 0.45, hh = (it.w * sn + it.h * c) * 0.42;
      const box = { x0: x - hw, x1: x + hw, y0: y - hh, y1: y + hh };
      if (it.ref !== this.selected && clash(box)) { this.#hide(it); continue; }
      names.push(box);
      this.#show(it, `translate(${(x - it.w / 2).toFixed(1)}px,${(y - it.h / 2).toFixed(1)}px) rotate(${angle.toFixed(3)}rad)`, 'full');
    }
  }

  #show(it, transform, mode) {
    if (it.shown !== mode) {
      it.el.style.display = '';
      it.el.classList.toggle('dot', mode === 'dot');
      it.shown = mode;
    }
    if (it.last !== transform) { it.el.style.transform = transform; it.last = transform; }
  }
  #hide(it) {
    if (it.shown !== false) { it.el.style.display = 'none'; it.shown = false; }
  }
}
