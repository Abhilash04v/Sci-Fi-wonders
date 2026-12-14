// The atlas: turns region files (plain data) into a living map, and keeps it in step with the
// timeline, the layers, the selection and any journey being played. It knows nothing about Mordor;
// everything particular to a place lives in js/regions/. The page's panels talk to it through its
// methods and listen to its events ('select', 'time', 'journey', 'measure', 'spot', 'view', 'hover').
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildHeightfield, sampleFeet } from './heightfield.js';
import { Terrain, makeShared, MAX_GLOWS } from './terrain.js';
import { Lines } from './lines.js';
import { Labels } from './labels.js';
import { MapControls } from './controls.js';
import { makeLandmark, makeGlow, sizeGlow } from './landmarks.js';
import { makeSky } from './sky.js';
import { Journey } from './journeys.js';
import { reckon, stateAt, within, DAYS_PER_YEAR } from './reckoning.js';
import { centroid, pointInPoly, polyArea, cumulative, along, bbox, nearestOnPath, smoothstep } from './geom.js';
import { dist, bearing } from './world.js';

// A map stays in display colours end to end: easier to reason about for a hand-tuned palette.
THREE.ColorManagement.enabled = false;

/** The switches in the Layers panel, in the order they are listed. */
export const LAYERS = [
  { id: 'works', label: 'Strongholds and works', on: true },
  { id: 'land', label: 'Mountains, passes and vales', on: true },
  { id: 'details', label: 'Small things from the lore', on: true },
  { id: 'battles', label: 'Battles', on: true },
  { id: 'names', label: 'Names of lands and ranges', on: true },
  { id: 'roads', label: 'Roads', on: true },
  { id: 'rivers', label: 'Rivers', on: true },
  { id: 'routes', label: 'The Ring’s road', on: true, note: 'Frodo’s way, from Bag End to the Mountain of Fire' },
  { id: 'journeys', label: 'Other journeys', on: false },
  { id: 'conjecture', label: 'Mapmaker’s guesses', on: true, note: 'Roads and routes the books do not trace exactly' },
  { id: 'outside', label: 'The wider world', on: true, note: 'Places only sketched in: off the routes this map follows' },
  { id: 'models', label: 'Towers and fires in 3D', on: true },
  { id: 'reek', label: 'Reek and cloud', on: true },
  { id: 'grid', label: '50-mile grid', on: false },
];

/** Which layer a pin belongs to, by its kind. */
export const KIND_LAYER = {
  fortress: 'works', tower: 'works', gate: 'works', city: 'works', ruin: 'works', camp: 'works', forge: 'works', fields: 'works',
  mountain: 'land', volcano: 'land', pass: 'land', vale: 'land', plain: 'land', water: 'land', river: 'land', lair: 'land',
  hole: 'works', inn: 'works', house: 'works', bridge: 'works', cave: 'land',
  detail: 'details', statue: 'details', stair: 'details', eye: 'details', tree: 'details', road: 'details',
  battle: 'battles', event: 'battles',
};

/** How a feature's certainty is described. */
export const CERTAINTY = {
  text: { label: 'In the text', note: 'The books describe it and where it lies.' },
  maps: { label: 'On Tolkien’s maps', note: 'Named and placed on the published maps; the books say little more.' },
  conjecture: { label: 'Mapmaker’s conjecture', note: 'The books tell of it, but its exact place or course here is a reasoned guess.' },
};

const RANK_DISTANCE = [0, 60, 45, 32, 22, 14, 9];
/** Which district names give way when two would overlap: the bigger the lettering, the stronger. */
const NAME_WEIGHT = { xxl: 6, xl: 5, l: 4, m: 3, s: 2 };

export class Atlas {
  /**
   * `world`: { bounds, step } the whole map, drawn coarse and hazy.
   * `patches`: [{ id, bounds, step, blend }] boxes of finer ground where the story goes.
   */
  constructor({ canvas, labels, world, patches = [], quality = 1 }) {
    this.canvas = canvas;
    this.bounds = world.bounds;
    this.world = world;
    this.patches = patches;
    this.listeners = {};
    this.regions = [];
    this.features = new Map();
    this.moments = [];
    this.atmosphere = [];
    this.layers = Object.fromEntries(LAYERS.map((l) => [l.id, l.on]));
    this.time = reckon('TA 3019-03-01');
    this.styleTarget = 0;
    this.selected = null;
    this.play = null;
    this.measurePts = [];
    this.measuring = false;
    this.landmarks = [];
    // screen space taken by the page's panels: the map centres itself in what is left
    this.insets = { left: 0, right: 0, top: 0, bottom: 0 };
    this.insetNow = { left: 0, right: 0, top: 0, bottom: 0 };
    this.shared = makeShared();
    this.shared.uPxScale = { value: 0.001 };

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.pxMax = Math.min(window.devicePixelRatio || 1, quality < 1 ? 1.5 : 2);
    this.px = this.pxMax;
    this.renderer.setPixelRatio(this.px);
    this.scene = new THREE.Scene();
    this.background = this.shared.uFogColor.value.clone();
    this.scene.background = this.background;
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 4000);

    const sun = new THREE.DirectionalLight('#ffe6cc', 2.2);
    sun.position.set(-1, 1.2, -1);
    this.scene.add(sun, new THREE.HemisphereLight('#a08070', '#201410', 0.9));

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.75, 0.55, 0.78);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.labels = new Labels(labels, {
      onPick: (id) => this.select(id, { fly: true }),
      onHover: (id, on) => this.emit('hover', { id, on }),
      groundY: (x, y) => this.terrain?.yAt(x, y) ?? 0,
    });
  }

  // ------------------------------------------------------------ events
  on(type, fn) { (this.listeners[type] ??= []).push(fn); return this; }
  emit(type, data) { for (const fn of this.listeners[type] ?? []) fn(data); }

  // ------------------------------------------------------------ regions
  /** Take in a region file. Call before build(). */
  addRegion(region) {
    this.regions.push(region);
    const reg = region.id;
    const add = (type, spec, extra = {}) => {
      if (this.features.has(spec.id)) throw new Error(`Two features share the id "${spec.id}"`);
      // a sketched region's things are 'outside': drawn faintly, and hidden with the 'outside' layer
      const f = { ...spec, type, region: reg, outside: !!region.sketch, ...extra };
      this.features.set(spec.id, f);
      return f;
    };
    for (const p of region.places ?? []) add('place', p, { layer: KIND_LAYER[p.kind] ?? 'details' });
    for (const a of region.areas ?? []) add('area', a, { at: a.label?.at ?? centroid(a.poly) });
    for (const r of region.ranges ?? []) add('range', r, { kind: 'mountain', at: r.at ?? midPoint(r.path) });
    for (const r of region.rivers ?? []) add('river', r, { kind: 'river', at: r.at ?? midPoint(r.path) });
    for (const r of region.roads ?? []) add('road', r, { kind: 'road', at: r.at ?? midPoint(r.path) });
    for (const l of region.lakes ?? []) add('lake', l, { kind: 'water', at: l.label?.at ?? centroid(l.poly) });
    for (const j of region.journeys ?? []) add('journey', j, { kind: 'walker' });
    for (const m of region.moments ?? []) this.moments.push({ ...m, t: reckon(m.date), region: reg });
    for (const a of region.atmosphere ?? []) this.atmosphere.push(a);
    this.moments.sort((a, b) => a.t - b.t);
  }

  get(id) { return this.features.get(id); }

  /** Every terrain operation the regions call for, ranges, rivers and lakes included. */
  #terrainOps() {
    const ops = [];
    for (const r of this.regions) {
      ops.push(...(r.terrain ?? []));
      for (const g of r.ranges ?? []) for (const ri of [].concat(g.ridge ?? [])) ops.push({ op: 'ridge', ...ri, path: ri.path ?? g.path });
      // a river may cut its valley in several stretches (above and below a great fall, say)
      for (const v of r.rivers ?? []) for (const c of [].concat(v.carve ?? [])) ops.push({ op: 'carve', ...c, path: c.path ?? v.path });
      for (const l of r.lakes ?? []) ops.push({ op: 'lake', id: l.id, poly: l.poly, level: l.level, depth: l.depth, shore: l.shore, tint: l.tint });
      for (const a of r.areas ?? []) for (const g of a.ground ?? []) ops.push({ op: 'paint', poly: a.poly, ...g });
    }
    return ops;
  }

  // ------------------------------------------------------------ build
  async build(progress = () => {}) {
    const tick = () => new Promise((r) => requestAnimationFrame(() => r()));
    progress('Raising the mountains');
    await tick();
    const ops = this.#terrainOps();
    // the whole world, coarse; then each patch of finer ground, coarsest first, its rim eased into what lies around it
    const layers = [{ id: 'world', field: buildHeightfield({ bounds: this.bounds, step: this.world.step, ops, seed: 11 }), blur: this.world.blur ?? 1, blurReach: this.world.blurReach }];
    for (const p of [...this.patches].sort((a, b) => b.step - a.step)) {
      progress(`Drawing ${p.name ?? p.id}`);
      await tick();
      const field = buildHeightfield({ bounds: p.bounds, step: p.step, ops, seed: 11 });
      blendRim(field, layers, p.blend ?? 2.5 * this.world.step);
      layers.push({ id: p.id, field, blur: p.blur ?? 0, blend: p.blend ?? 2.5 * this.world.step });
    }
    progress('Laying down the land');
    await tick();
    this.terrain = new Terrain(layers, this.shared);
    this.scene.add(this.terrain.group);
    // the reek and cloud hang over the regions that have weather of their own
    const weathered = this.regions.filter((r) => r.atmosphere?.length);
    const wbox = weathered.length ? unionBox(weathered.map((r) => r.bounds)) : null;
    this.sky = makeSky(this.shared, wbox);
    // its darkness reaches as far as the lands around it, and fades out beyond
    this.weatherAt = wbox ? { x: (wbox.x0 + wbox.x1) / 2, y: (wbox.y0 + wbox.y1) / 2, r: Math.hypot(wbox.x1 - wbox.x0, wbox.y1 - wbox.y0) / 2 } : null;
    this.scene.add(this.sky.group);
    this.lines = new Lines(this.terrain, this.shared);
    this.scene.add(this.lines.group);
    progress('Inking roads and rivers');
    await tick();
    this.#buildLines();
    progress('Building towers');
    await tick();
    this.#buildLandmarks();
    this.#buildLabels();
    this.#buildJourneys();
    this.controls = new MapControls(this.camera, this.canvas, {
      bounds: this.bounds, groundY: (x, y) => this.terrain.yAt(x, y), minDistance: 4, maxDistance: 5200,
    });
    this.controls.onUserMove = () => { if (this.play) this.play.follow = false; };
    this.#bindPicking();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    new ResizeObserver(() => this.resize()).observe(this.canvas.parentElement);
    this.setTime(this.time, true);
    this.#loop();
  }

  #buildLines() {
    this.lineOf = new Map();
    for (const f of this.features.values()) {
      if (f.type === 'river') {
        const l = this.lines.add(f.path, { width: f.width ?? 2.2, color: f.color ?? '#5f6d70', ink: '#4f6b78', opacity: 0.9, lift: 1, order: 11 });
        this.lineOf.set(f.id, l);
      } else if (f.type === 'road') {
        const guess = f.certainty === 'conjecture';
        const l = this.lines.add(f.path, {
          width: f.width ?? 1.6, color: f.color ?? '#c9a06a', ink: '#6b3d1c', opacity: guess ? 0.65 : 0.85,
          dash: guess ? 5 : 0, gap: guess ? 5 : 0, lift: 1.6, order: 12,
        });
        this.lineOf.set(f.id, l);
      }
    }
    this.outline = null;
  }

  #buildLandmarks() {
    const ctx = { terrain: this.terrain, shared: this.shared };
    for (const f of this.features.values()) {
      if (f.type !== 'place' || !f.model) continue;
      const lm = makeLandmark(f, ctx);
      lm.feature = f;
      this.landmarks.push(lm);
      this.scene.add(lm.object);
      lm.setStatus?.('standing', null);
    }
    this.fireMountain = this.landmarks.find((l) => l.heat);
  }

  #buildLabels() {
    for (const f of this.features.values()) {
      const base = { id: f.id, ref: f.id, layer: f.layer, feature: f };
      if (f.type === 'place') {
        this.labels.add({ ...base, kind: 'pin', text: f.name, at: f.at, rank: f.rank ?? 4, icon: f.kind, priority: f.priority ?? 0,
          cls: `k-${f.kind}${f.outside ? ' outside' : ''}` });
      } else if (f.type === 'area') {
        const L = f.label ?? {};
        this.labels.add({ ...base, kind: 'area', layer: 'names', text: L.text ?? f.name, at: f.at, minPx: L.minPx ?? 0, maxPx: L.maxPx ?? 9,
          priority: (NAME_WEIGHT[L.size ?? 'm'] ?? 2) - (f.outside ? 0.5 : 0),
          cls: `size-${L.size ?? 'm'}${f.outside ? ' outside' : ''}` });
      } else if (f.type === 'lake') {
        const L = f.label ?? {};
        this.labels.add({ ...base, kind: 'area', layer: 'names', text: f.name, at: f.at, minPx: L.minPx ?? 0, maxPx: L.maxPx ?? 30, cls: 'size-water', priority: 2.5 });
      } else if (f.type === 'range' || f.type === 'river' || f.type === 'road') {
        const L = f.labels ?? [{ t: 0.5 }];
        L.forEach((l, i) => {
          this.labels.add({
            ...base, id: `${f.id}#${i}`, kind: 'line', layer: f.type === 'range' ? 'names' : f.type === 'river' ? 'rivers' : 'roads',
            text: l.text ?? f.name, path: f.labelPath ?? f.path, t: l.t, minPx: l.minPx ?? (f.type === 'range' ? 0 : 3), maxPx: l.maxPx ?? (f.type === 'range' ? 14 : 60),
            lift: f.type === 'range' ? 1.5 : 0.2, priority: (f.type === 'range' ? 3.5 : f.type === 'river' ? 1.5 : 1) - (f.outside ? 0.5 : 0), cls: `line-${f.type}${f.outside ? ' outside' : ''}`,
          });
        });
      }
    }
    for (const r of this.regions) for (const p of r.pointers ?? []) {
      // signposts at the edge of the map, towards lands no region has drawn yet
      this.labels.add({ id: `ptr:${p.id}`, kind: 'area', layer: 'names', text: p.text, at: p.at, minPx: 0, maxPx: 14, cls: 'pointer', pick: false, priority: 0 });
    }
  }

  #buildJourneys() {
    this.journeys = new Map();
    const placeAt = (id) => { const f = this.get(id); if (!f) throw new Error(`Journey stop names unknown place "${id}"`); return f.at; };
    for (const f of this.features.values()) {
      if (f.type !== 'journey') continue;
      const j = new Journey(f, placeAt);
      j.feature = f;
      f.at = j.path[Math.floor(j.path.length / 2)];
      j.line = this.lines.add(j.path, { width: 2.4, color: f.color ?? '#ffd27a', ink: '#8a2a10', opacity: 0.55, dash: 3, gap: 4, lift: 2.5, order: 14, smoothing: 1, step: 0.25 });
      j.glow = this.lines.add(j.path, { width: 9, color: f.color ?? '#ffd27a', opacity: 0.0, lift: 2.5, order: 13, smoothing: 1, step: 0.25, additive: true, soft: 1 });
      this.journeys.set(f.id, j);
    }
    this.walker = makeGlow('#ffe2a0', 0.8, { minPx: 14 });
    this.walker.visible = false;
    this.scene.add(this.walker);
  }

  // ------------------------------------------------------------ the timeline
  /** Show the world as it was at time t (a number from reckon(), or a date string). */
  setTime(t, force = false) {
    t = reckon(t);
    if (!force && t === this.time) return;
    this.time = t;
    for (const f of this.features.values()) {
      if (f.history) {
        const h = stateAt(f.history, t);
        f.now = h ? { status: h.status ?? 'standing', name: h.name ?? f.name, state: h } : { status: 'absent', name: f.name, state: null };
      } else if (f.from || f.to) {
        f.now = within(f, t) ? { status: 'standing', name: f.name } : { status: 'absent', name: f.name };
      } else f.now = { status: 'standing', name: f.name };
      if (f.now.name !== (f.shownName ?? f.name)) {
        f.shownName = f.now.name;
        this.labels.setText(f.id, f.now.name);
      }
    }
    for (const lm of this.landmarks) lm.setStatus?.(lm.feature.now.status, lm.feature.now.state);
    // weather: the Darkness, the clearing wind
    const atm = stateAt(this.atmosphere, t) ?? {};
    this.weather = { dark: atm.dark ?? 0, reek: atm.reek ?? 0.6, cloud: atm.cloud ?? 0.45, wind: atm.wind ?? [-0.4, 0.05] };
    this.fireMountain?.setWind?.(...this.weather.wind);
    this.#refreshLines();
    this.emit('time', t);
  }

  momentIndexAt(t = this.time) {
    let i = -1;
    for (let k = 0; k < this.moments.length; k++) if (this.moments[k].t <= t + 1e-6) i = k;
    return i;
  }

  // ------------------------------------------------------------ layers and style
  setLayer(id, on) {
    this.layers[id] = on;
    if (id === 'grid') this.terrain.uniforms.uGrid.value = on ? 1 : 0;
    this.#refreshLines();
    this.emit('layers', this.layers);
  }

  #refreshLines() {
    if (!this.lineOf) return;
    for (const [id, l] of this.lineOf) {
      const f = this.get(id);
      const guess = f.certainty === 'conjecture';
      l.visible = this.layers[f.type === 'river' ? 'rivers' : 'roads'] && f.now?.status !== 'absent' && (!guess || this.layers.conjecture)
        && (!f.outside || this.layers.outside);
    }
    for (const j of this.journeys?.values() ?? []) {
      // the Ring-bearer's own road (journeys of rank 1) has a layer of its own
      const active = this.play?.j === j || this.selected === j.id, main = j.feature.rank === 1;
      j.line.visible = active || (main ? this.layers.routes : this.layers.journeys);
      j.line.uniforms.uOpacity.value = active ? 0.95 : main ? 0.6 : 0.4;
      j.line.uniforms.uWidthPx.value = active ? 3.2 : main ? 2.4 : 2;
      j.glow.visible = active;
    }
    for (const lm of this.landmarks) lm.object.visible = this.layers.models && lm.feature.now?.status !== 'absent'
      && (!lm.feature.outside || this.layers.outside);
  }

  setStyle(style) {
    this.styleTarget = style === 'parchment' ? 1 : 0;
    this.style = style;
    this.emit('style', style);
  }

  /** Is a label shown under the current layers and date? */
  #labelVisible = (it) => {
    if (it.layer && !this.layers[it.layer]) return false;
    const f = it.feature;
    if (!f) return true;
    if (f.outside && !this.layers.outside && it.id !== this.selected) return false;
    if (f.now?.status === 'absent' && f.id !== this.selected) return false;
    if (f.certainty === 'conjecture' && (f.type === 'road') && !this.layers.conjecture) return false;
    return true;
  };

  // ------------------------------------------------------------ selection
  select(id, { fly = false, quiet = false } = {}) {
    const f = id ? this.get(id) : null;
    this.selected = f ? f.id : null;
    this.labels.select(this.selected);
    this.#highlight(f);
    this.#refreshLines();
    if (f && fly) this.flyTo(f);
    if (!quiet) this.emit('select', f);
  }

  #highlight(f) {
    this.outline?.dispose(); this.outline = null;
    if (!f) return;
    if (f.type === 'area' || f.type === 'lake') {
      this.outline = this.lines.add(f.poly, { closed: true, width: 2, color: '#ffcf7a', ink: '#8a2a10', opacity: 0.9, dash: 6, gap: 4, flow: 6, lift: 2, order: 15 });
    } else if (f.type === 'range') {
      this.outline = this.lines.add(f.path, { width: 3, color: '#ffcf7a', ink: '#8a2a10', opacity: 0.75, dash: 2, gap: 6, flow: 8, lift: 3, order: 15, onTop: true });
    } else if (f.type === 'river' || f.type === 'road') {
      this.outline = this.lines.add(f.path, { width: 6, color: '#ffcf7a', ink: '#8a2a10', opacity: 0.35, lift: 1.8, order: 9, soft: 1 });
    }
  }

  /** Glide to a feature, a point [x, y], or a view { x, y, distance, tilt, heading }. */
  flyTo(f, duration = 1.8) {
    if (Array.isArray(f)) return this.controls.flyTo({ x: f[0], y: f[1] }, duration);
    if (!f.type) return this.controls.flyTo(f, duration);
    if (f.view) return this.controls.flyTo({ x: f.at[0], y: f.at[1], ...f.view }, duration);
    let box;
    if (f.poly) box = bbox(f.poly);
    else if (f.path) box = bbox(f.path);
    else if (f.type === 'journey') box = bbox(this.journeys.get(f.id).path);
    if (box) return this.fitBox(box, duration, f.type === 'journey' ? 0.55 : undefined);
    // a place with no view of its own: close enough to see it, and turned back towards north if the map was spun far round
    const h = this.controls.goal.heading, turned = Math.abs(Math.atan2(Math.sin(h), Math.cos(h))) > 0.6;
    return this.controls.flyTo({ x: f.at[0], y: f.at[1], distance: RANK_DISTANCE[f.rank ?? 4] ?? 30, tilt: Math.max(this.controls.goal.tilt, 0.6), ...(turned ? { heading: 0 } : {}) }, duration);
  }

  /** Tell the map how many pixels of each edge the page's panels cover. */
  setInsets(o) { Object.assign(this.insets, o); }

  /** The distance at which a box of the map fits the part of the screen the panels leave free. */
  fitDistance(box, pad = 1.12) {
    const w = box.x1 - box.x0, h = box.y1 - box.y0, I = this.insets;
    const vw = Math.max(120, this.width - I.left - I.right), vh = Math.max(120, this.height - I.top - I.bottom);
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * (vh / this.height);
    return (Math.max(h, w / (vw / vh)) * pad) / (2 * half);
  }
  fitBox(box, duration = 1.6, tilt) {
    const d = this.fitDistance(box);
    return this.controls.flyTo({ x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2, distance: Math.max(18, d), tilt: tilt ?? Math.min(this.controls.goal.tilt, 0.5) }, duration);
  }

  // ------------------------------------------------------------ questions about the map
  /** The named districts that hold a point, smallest first. */
  areasAt(x, y) {
    const hits = [];
    for (const f of this.features.values()) if ((f.type === 'area' || f.type === 'lake') && pointInPoly(f.poly, x, y)) hits.push(f);
    return hits.sort((a, b) => Math.abs(polyArea(a.poly)) - Math.abs(polyArea(b.poly)));
  }

  /** The nearest features to a point (places, ranges, rivers, roads), with distance and bearing from the point. */
  nearest(x, y, n = 5, { exclude, types = ['place', 'range', 'river', 'lake'] } = {}) {
    const out = [];
    for (const f of this.features.values()) {
      if (!types.includes(f.type) || f.id === exclude) continue;
      if (f.now?.status === 'absent') continue;
      let p = f.at, d;
      if (f.path) { const q = nearestOnPath(f.path, [x, y]); p = [q.x, q.y]; d = q.d; }
      else if (f.poly) { d = dist([x, y], f.at); }
      else d = dist([x, y], p);
      out.push({ f, d, toward: bearing([x, y], p) });
    }
    return out.sort((a, b) => a.d - b.d).slice(0, n);
  }

  /** Everything worth saying about a spot: height, district, neighbours. */
  describe(x, y) {
    return { x, y, feet: this.terrain.feetAt(x, y), areas: this.areasAt(x, y), nearest: this.nearest(x, y, 4) };
  }

  /** Moments and journey stops that happened at a feature. */
  happenings(f) {
    const out = [];
    for (const m of this.moments) if (m.places?.includes(f.id)) out.push({ t: m.t, title: m.title, text: m.text, moment: m });
    for (const j of this.journeys.values()) j.stops.forEach((s, i) => {
      if (s.place === f.id) out.push({ t: s.t, title: s.title, text: s.text, journey: j, stop: i });
    });
    return out.sort((a, b) => a.t - b.t);
  }

  // ------------------------------------------------------------ journeys
  playJourney(id, { from = 0, autoplay = true } = {}) {
    const j = this.journeys.get(id);
    if (!j) return;
    this.play = { j, u: from, playing: autoplay, follow: true, speed: 1 / 55, lastDay: null, lastStop: -1 };
    this.walker.visible = true;
    this.labels.setEmphasis(j.stops.map((s) => s.place).filter(Boolean));
    if (!this.labels.get('walker')) this.labels.add({ id: 'walker', kind: 'pin', text: j.who ?? j.name, at: j.stops[0].at, rank: 1, icon: 'walker', cls: 'walker', layer: null });
    else this.labels.setText('walker', j.who ?? j.name);
    this.labels.get('walker').el.style.setProperty('--c', j.color ?? '#ffd27a');
    this.#refreshLines();
    this.fitBox(bbox(j.path), 1.6, 0.55).then(() => { if (this.play?.j === j) this.play.follow = true; });
    this.#stepJourney(0, true);
    this.emit('journey', this.play);
  }
  pauseJourney(paused = true) { if (this.play) { this.play.playing = !paused; this.emit('journey', this.play); } }
  seekJourney(u) { if (this.play) { this.play.u = Math.min(1, Math.max(0, u)); this.#stepJourney(0, true); } }
  stopJourney() {
    if (!this.play) return;
    this.play.j.line.setProgress(1e9);
    this.play.j.glow.setProgress(1e9);
    this.play.j.line.uniforms.uHeadGlow.value = 0;
    this.play = null;
    this.walker.visible = false;
    this.labels.remove('walker');
    this.labels.setEmphasis([]);
    this.#refreshLines();
    this.emit('journey', null);
  }

  #stepJourney(dt, force = false) {
    const P = this.play; if (!P) return;
    if (P.playing) P.u = Math.min(1, P.u + dt * P.speed);
    const pos = P.j.at(P.u);
    P.pos = pos;
    P.j.line.setProgress(pos.s);
    P.j.glow.setProgress(pos.s);
    P.j.line.uniforms.uHeadGlow.value = 0.6;
    P.j.glow.uniforms.uOpacity.value = 0.22;
    const y = this.terrain.yAt(pos.x, pos.y);
    this.walker.position.set(pos.x, y + 0.3, pos.y);
    const w = this.labels.get('walker');
    if (w) { w.at = [pos.x, pos.y]; w.h3 = y; }
    if (P.follow && P.playing) {
      const g = this.controls.goal;
      g.x += (pos.x - g.x) * Math.min(1, dt * 1.2);
      g.y += (pos.y - g.y) * Math.min(1, dt * 1.2);
    }
    const day = Math.round(pos.t * DAYS_PER_YEAR);
    if (force || day !== P.lastDay) { P.lastDay = day; this.setTime(pos.t); }
    if (force || pos.stop !== P.lastStop) { P.lastStop = pos.stop; this.emit('journey', P); }
    if (P.u >= 1 && P.playing) { P.playing = false; this.emit('journey', P); }
    this.emit('journeyTick', P);
  }

  // ------------------------------------------------------------ measuring
  setMeasuring(on) {
    this.measuring = on;
    if (!on) this.clearMeasure();
    this.canvas.classList.toggle('measuring', on);
    this.emit('measure', { on, points: this.measurePts, miles: 0 });
  }
  clearMeasure() {
    this.measurePts = [];
    this.measureLine?.dispose(); this.measureLine = null;
    for (const id of [...this.labels.items.keys()]) if (id.startsWith('m:')) this.labels.remove(id);
    this.emit('measure', { on: this.measuring, points: [], miles: 0 });
  }
  addMeasurePoint(x, y) {
    this.measurePts.push([x, y]);
    const n = this.measurePts.length;
    this.labels.add({ id: `m:${n}`, kind: 'pin', text: n === 1 ? 'Start' : '', at: [x, y], rank: 1, icon: 'spot', cls: 'measure', layer: null });
    this.measureLine?.dispose();
    if (n > 1) this.measureLine = this.lines.add(this.measurePts, { width: 2.5, color: '#fff3d0', ink: '#2a1a0a', dash: 7, gap: 4, lift: 3, onTop: true, order: 20, smoothing: 0, step: 0.2 });
    let miles = 0;
    for (let i = 1; i < n; i++) miles += dist(this.measurePts[i - 1], this.measurePts[i]);
    if (n > 1) this.labels.setText(`m:${n}`, '');
    this.emit('measure', { on: true, points: this.measurePts, miles });
  }

  // ------------------------------------------------------------ input on the map itself
  #bindPicking() {
    let down = null;
    this.canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now(), n: e.isPrimary }; });
    this.canvas.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const quick = performance.now() - down.t < 500;
      down = null;
      if (moved > 6 || !quick || e.button === 2) return;
      const hit = this.terrain.raycast(this.controls.ray(e.clientX, e.clientY));
      if (!hit) return;
      if (this.measuring) { this.addMeasurePoint(hit.x, hit.y); return; }
      this.emit('spot', this.describe(hit.x, hit.y));
    });
    let last = 0;
    this.canvas.addEventListener('pointermove', (e) => {
      const now = performance.now();
      if (now - last < 60 || e.pointerType !== 'mouse') return;
      last = now;
      const hit = this.terrain.raycast(this.controls.ray(e.clientX, e.clientY));
      this.emit('cursor', hit ? { x: hit.x, y: hit.y, feet: hit.feet, area: this.areasAt(hit.x, hit.y)[0] } : null);
    });
    this.canvas.addEventListener('pointerleave', () => this.emit('cursor', null));
  }

  // ------------------------------------------------------------ frame
  resize() {
    const el = this.canvas.parentElement;
    const w = el.clientWidth || window.innerWidth, h = el.clientHeight || window.innerHeight;
    if (w === this.width && h === this.height) return;
    this.width = w; this.height = h;
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.px);
    this.composer.setSize(w, h);
    this.bloom.resolution.set(w / 2, h / 2);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.emit('resize', { w, h });
  }

  #loop() {
    let last = performance.now(), slow = 0, fast = 0;
    const frame = (now) => {
      const raw = Math.max(0.0001, (now - last) / 1000), dt = Math.min(0.05, raw);
      last = now;
      // draw fewer pixels if frames are slow, more again when there is room
      if (!document.hidden) {
        if (raw > 1 / 32) slow += raw; else slow = Math.max(0, slow - raw * 0.5);
        if (raw < 1 / 55) fast += raw; else fast = 0;
        if (slow > 1.5 && this.px > 1) { this.#setPx(Math.max(1, this.px - 0.25)); slow = 0; fast = 0; }
        if (fast > 6 && this.px < this.pxMax) { this.#setPx(Math.min(this.pxMax, this.px + 0.25)); fast = 0; }
      }
      this.#frame(dt);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  #setPx(v) { this.px = v; this.renderer.setPixelRatio(v); this.width = 0; this.resize(); }

  #frame(dt) {
    const S = this.shared;
    S.uTime.value += dt;
    // slide the centre of view to the middle of the free part of the screen
    const I = this.insets, N = this.insetNow, ki = 1 - Math.exp(-dt * 8);
    for (const key in I) N[key] = Math.abs(I[key] - N[key]) < 0.5 ? I[key] : N[key] + (I[key] - N[key]) * ki;
    const ox = -(N.left - N.right) / 2, oy = (N.bottom - N.top) / 2;
    if (ox || oy) this.camera.setViewOffset(this.width, this.height, ox, oy, this.width, this.height);
    else if (this.camera.view?.enabled) this.camera.clearViewOffset();
    this.controls.update(dt);
    const c = this.controls;
    // style and weather ease towards their targets
    const k = 1 - Math.exp(-dt * 3);
    S.uStyle.value += (this.styleTarget - S.uStyle.value) * k;
    const W = this.weather;
    // the Darkness out of Mordor is felt where you are looking: in the Shire the sun still shines
    const wa = this.weatherAt;
    const reach = wa ? 1 - smoothstep(wa.r * 1.1, wa.r * 2.4, Math.hypot(c.target.x - wa.x, c.target.y - wa.y)) : 1;
    S.uDark.value += (W.dark * reach - S.uDark.value) * k * 0.5;
    S.uReek.value += ((this.layers.reek ? W.reek : 0) - S.uReek.value) * k;
    this.sky.uniforms.uAmount.value += ((this.layers.reek ? W.cloud : 0) - this.sky.uniforms.uAmount.value) * k;
    this.sky.uniforms.uWind.value.set(W.wind[0] * 2, W.wind[1] * 2);
    // fog only beyond what we are looking at, and only when tilted
    const fogTilt = smoothstep(0.1, 1.0, c.tilt);
    S.uFogStart.value = c.distance * 0.9;
    S.uFogDensity.value = (0.0025 + 0.004 * S.uDark.value) * fogTilt * (180 / Math.max(60, c.distance));
    this.background.copy(S.uFogColor.value).lerp(S.uPaper.value, S.uStyle.value);
    this.bloom.strength = 0.75 * (1 - S.uStyle.value);
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2);
    S.uPxScale.value = (2 * half) / this.height;
    const view = { camera: this.camera, pxScale: S.uPxScale.value, width: this.width, height: this.height };

    // landmarks animate, and lend their light to the land around them
    // only so many lights can fall on the land at once: the ones nearest the middle of the view win
    const lights = [];
    for (const lm of this.landmarks) {
      if (lm.object.visible) lm.update?.(dt, S.uTime.value, view);
      lm.setStyle?.(S.uStyle.value);
      const g = lm.object.visible || lm.feature.now?.status !== 'absent' ? lm.glow?.() : null;
      if (g) lights.push({ lm, g, d: Math.hypot(lm.at[0] - c.target.x, lm.at[1] - c.target.y) - g.radius });
    }
    if (lights.length > MAX_GLOWS) lights.sort((a, b) => a.d - b.d);
    let gi = 0;
    for (const { lm, g } of lights) {
      if (gi >= MAX_GLOWS) break;
      this.terrain.setGlow(gi++, lm.at[0], lm.at[1], g.radius, ...g.color.map((v) => v * (1 - S.uStyle.value * 0.9)));
    }
    for (; gi < MAX_GLOWS; gi++) this.terrain.setGlow(gi, 0, 0, 1, 0, 0, 0);
    const heat = this.fireMountain?.heat() ?? 0.5;
    this.terrain.uniforms.uHeat.value += (heat - this.terrain.uniforms.uHeat.value) * k;
    if (this.fireMountain) this.sky.uniforms.uGlowAt.value.set(this.fireMountain.at[0], this.fireMountain.at[1], 10 + 30 * heat);

    if (this.play) this.#stepJourney(dt);
    if (this.walker.visible) sizeGlow(this.walker, view, 1 + 0.15 * Math.sin(S.uTime.value * 4));
    this.sky.update(this.camera, c.tilt);

    const pxPerMile = 1 / c.milesPerPixel(this.height);
    this.labels.update(this.camera, this.width, this.height, pxPerMile, this.#labelVisible);
    this.composer.render();
    this.emit('view', { pxPerMile, milesPerPixel: 1 / pxPerMile, heading: c.heading, tilt: c.tilt, x: c.target.x, y: c.target.y, distance: c.distance });
  }
}

/** Ease the outer `width` miles of a patch's heights into the coarser land around it, so the two meet without a step. */
function blendRim(field, layers, width) {
  const { bounds: b, step, nx, ny, feet } = field;
  const coarser = (x, y) => {
    for (let i = layers.length - 1; i >= 0; i--) {
      const B = layers[i].field.bounds;
      if (x >= B.x0 && x <= B.x1 && y >= B.y0 && y <= B.y1) return sampleFeet(layers[i].field, x, y);
    }
    return null;
  };
  let min = Infinity, max = -Infinity;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = b.x0 + i * step, y = b.y0 + j * step;
    const d = Math.min(x - b.x0, b.x1 - x, y - b.y0, b.y1 - y);
    if (d < width) {
      const c = coarser(x, y);
      if (c !== null) feet[k] += (c - feet[k]) * (1 - smoothstep(0, width, d));
    }
    if (feet[k] < min) min = feet[k]; if (feet[k] > max) max = feet[k];
  }
  field.min = min; field.max = max;
}

function unionBox(list) {
  return list.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }));
}

function midPoint(path) {
  const cum = cumulative(path);
  const p = along(path, cum, cum[cum.length - 1] / 2);
  return [p.x, p.y];
}
