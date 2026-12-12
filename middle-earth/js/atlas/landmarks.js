// Models for the great works on the map: towers, gates, fortresses, cities, camps and fire.
//
// They are drawn at "map symbol" scale, larger than life so they read from far above, and built
// entirely from simple shapes. A region asks for one by name, e.g. { type: 'tower', tiers: 3 },
// and each model understands a few states ('standing', 'ruin', 'fallen', ...) that the timeline
// switches between. Add a factory to MODELS and every region can use it.
import * as THREE from 'three';

// ---------------------------------------------------------------- shared bits
const glowTextures = new Map();
/** A soft round glow, drawn once on a canvas: no image files. */
function glowTexture(kind = 'round') {
  if (glowTextures.has(kind)) return glowTextures.get(kind);
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  if (kind === 'eye') {
    // a fiery iris around a black slit
    const rg = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    rg.addColorStop(0, 'rgba(255,240,190,1)'); rg.addColorStop(0.18, 'rgba(255,170,60,1)');
    rg.addColorStop(0.45, 'rgba(230,70,10,0.85)'); rg.addColorStop(1, 'rgba(120,10,0,0)');
    g.fillStyle = rg;
    g.beginPath(); g.ellipse(64, 64, 62, 40, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.95)';
    g.beginPath(); g.ellipse(64, 64, 4, 26, 0, 0, Math.PI * 2); g.fill();
  } else {
    const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    rg.addColorStop(0.6, 'rgba(255,255,255,0.12)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c);
  glowTextures.set(kind, t);
  return t;
}

/** A glow that never shrinks below `minPx` pixels on screen, so a light stays a light from afar. */
export function makeGlow(color, size, { kind = 'round', minPx = 10, opacity = 1 } = {}) {
  const mtl = new THREE.SpriteMaterial({ map: glowTexture(kind), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  const s = new THREE.Sprite(mtl);
  s.userData = { size, minPx, base: opacity };
  s.renderOrder = 30;
  return s;
}
export function sizeGlow(s, view, pulse = 1) {
  const depth = s.getWorldPosition(_p).distanceTo(view.camera.position);
  const px = depth * view.pxScale;                         // miles per pixel there
  const sz = Math.max(s.userData.size, s.userData.minPx * px) * pulse;
  s.scale.set(sz, sz, 1);
}
const _p = new THREE.Vector3();

/** Materials remember an inked colour for the parchment style. */
function stone(color, { ink = '#3b2a1a', emissive = '#000000', ei = 0, metal = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: metal ? 0.45 : 0.9, metalness: metal ? 0.6 : 0.05, flatShading: true, emissive, emissiveIntensity: ei });
  m.userData = { relief: new THREE.Color(color), ink: new THREE.Color(ink), ei };
  return m;
}
function styleMaterials(root, k) {
  root.traverse((o) => {
    const m = o.material;
    if (!m?.userData?.relief) return;
    m.color.lerpColors(m.userData.relief, m.userData.ink, k);
    m.emissiveIntensity = m.userData.ei * (1 - k);
  });
}

function box(w, h, d, mtl, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mtl);
  m.position.set(x, y + h / 2, z); return m;
}
function prism(rb, rt, h, sides, mtl, x = 0, y = 0, z = 0, rot = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, sides), mtl);
  m.position.set(x, y + h / 2, z); m.rotation.y = rot; return m;
}
function spike(r, h, mtl, x, y, z, lean = 0, dir = 0) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), mtl);
  m.position.set(x, y + h / 2, z);
  m.rotation.set(Math.cos(dir) * lean, 0, Math.sin(dir) * lean);
  return m;
}

// Smoke, ash and sparks: particles whose whole life is worked out in the shader from the time.
const PLUME_VERT = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime, uPxScale, uRate, uHeight, uSpread, uSize;
uniform vec2 uWind;
varying float vLife, vSeed;
void main(){
  float life = fract(aSeed.x + uTime * uRate * (0.7 + 0.6 * aSeed.y));
  vec3 p = position;
  float rise = life * uHeight;
  float a = aSeed.z * 6.2831;
  float spread = uSpread * (0.15 + life * 1.1);
  p += vec3(cos(a) * spread * aSeed.w, rise, sin(a) * spread * aSeed.w);
  p.xz += uWind * life * life * uHeight;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float worldSize = uSize * (0.35 + life * 1.4);
  gl_PointSize = clamp(worldSize / max(-mv.z * uPxScale, 1e-4), 1.0, 220.0);
  vLife = life; vSeed = aSeed.y;
}
`;
const PLUME_FRAG = /* glsl */ `
uniform vec3 uColor, uHot;
uniform float uOpacity, uStyle;
varying float vLife, vSeed;
void main(){
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q);
  float a = smoothstep(0.5, 0.1, d) * uOpacity * smoothstep(0.0, 0.12, vLife) * (1.0 - smoothstep(0.55, 1.0, vLife));
  vec3 c = mix(uHot, uColor, smoothstep(0.0, 0.35, vLife));
  c = mix(c, vec3(0.35, 0.27, 0.18), uStyle);
  gl_FragColor = vec4(c, a * (0.6 + 0.4 * vSeed) * (1.0 - 0.5 * uStyle));
}
`;
function makePlume(shared, { count = 160, height = 8, spread = 2.2, size = 3.2, rate = 0.05, color = '#2b2622', hot = '#ff6a1c', opacity = 0.55, additive = false } = {}) {
  const pos = new Float32Array(count * 3), seed = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const uniforms = {
    uTime: shared.uTime, uPxScale: shared.uPxScale, uStyle: shared.uStyle,
    uRate: { value: rate }, uHeight: { value: height }, uSpread: { value: spread }, uSize: { value: size },
    uWind: { value: new THREE.Vector2(0.35, 0) }, uColor: { value: new THREE.Color(color) }, uHot: { value: new THREE.Color(hot) },
    uOpacity: { value: opacity },
  };
  const mtl = new THREE.ShaderMaterial({
    uniforms, vertexShader: PLUME_VERT, fragmentShader: PLUME_FRAG,
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const pts = new THREE.Points(geo, mtl);
  pts.frustumCulled = false;
  pts.renderOrder = additive ? 31 : 29;
  return { object: pts, uniforms };
}

// ---------------------------------------------------------------- the models
export const MODELS = {
  /** A black tower of many spires, with the Eye at its summit when its master is home. */
  darkTower(ctx, o) {
    const s = o.size ?? 1;
    const g = new THREE.Group();
    const iron = stone('#16120f', { metal: true, emissive: '#3a0a02', ei: 0.35 });
    const dark = stone('#1d1916', { emissive: '#200600', ei: 0.2 });
    const whole = new THREE.Group(), ruin = new THREE.Group(), rubble = new THREE.Group();
    // foundations: a mountain of masonry in steps
    for (let i = 0; i < 3; i++) whole.add(box((2.6 - i * 0.55) * s, 0.28 * s, (2.2 - i * 0.45) * s, dark, 0, i * 0.28 * s, 0));
    const top = 0.84 * s;
    whole.add(prism(0.42 * s, 0.16 * s, 3.4 * s, 6, iron, 0, top, 0));
    const ring = [[0.55, 0.35, 2.2], [-0.55, 0.3, 1.9], [0.2, -0.6, 2.5], [-0.3, -0.5, 1.6], [0.6, -0.25, 1.3], [-0.65, 0.45, 1.2]];
    ring.forEach(([x, z, h], i) => {
      whole.add(prism(0.2 * s, 0.07 * s, h * s, 5, iron, x * s, top, z * s, i));
      whole.add(spike(0.07 * s, 0.4 * s, iron, x * s, top + h * s, z * s));
    });
    // the two horns at the summit, with the Eye between
    const sum = top + 3.4 * s;
    whole.add(spike(0.07 * s, 0.9 * s, iron, -0.14 * s, sum - 0.1 * s, 0, 0.35, Math.PI));
    whole.add(spike(0.07 * s, 0.9 * s, iron, 0.14 * s, sum - 0.1 * s, 0, 0.35, 0));
    const eye = makeGlow('#ff7a2a', 0.9 * s, { kind: 'eye', minPx: 18 });
    eye.position.set(0, sum + 0.55 * s, 0);
    const halo = makeGlow('#ff3d00', 3.2 * s, { minPx: 46, opacity: 0.55 });
    halo.position.copy(eye.position);
    whole.add(eye, halo);
    // ruin: the foundations that could not be destroyed while the Ring endured
    for (let i = 0; i < 2; i++) ruin.add(box((2.6 - i * 0.55) * s, 0.28 * s, (2.2 - i * 0.45) * s, dark, 0, i * 0.28 * s, 0));
    ruin.add(prism(0.42 * s, 0.3 * s, 0.5 * s, 6, iron, 0, 0.56 * s, 0));
    // fallen: a heap
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry((0.25 + Math.random() * 0.35) * s, 0), dark);
      m.position.set((Math.random() - 0.5) * 2 * s, 0.1 * s, (Math.random() - 0.5) * 1.8 * s);
      m.scale.y = 0.5; rubble.add(m);
    }
    const smoke = makePlume(ctx.shared, { count: 60, height: 4 * s, spread: 1.2 * s, size: 1.6 * s, rate: 0.06, opacity: 0.5 });
    rubble.add(smoke.object);
    g.add(whole, ruin, rubble);
    let status = 'standing', eyeOn = false;
    return {
      object: g,
      setStatus(st, h) {
        status = st;
        whole.visible = st === 'standing' || st === 'building';
        whole.scale.y = st === 'building' ? 0.45 : 1;
        ruin.visible = st === 'ruin';
        rubble.visible = st === 'fallen';
        eyeOn = !!h?.eye && st === 'standing';
        eye.visible = halo.visible = eyeOn;
        g.visible = st !== 'absent';
      },
      glow: () => (eyeOn ? { radius: 9, color: [0.9, 0.3, 0.05] } : status === 'standing' ? { radius: 5, color: [0.35, 0.1, 0.02] } : null),
      update(dt, t, view) {
        if (eyeOn) {
          const pulse = 1 + 0.08 * Math.sin(t * 1.7) + 0.04 * Math.sin(t * 5.3);
          sizeGlow(eye, view, pulse); sizeGlow(halo, view, pulse);
          // the Eye turns to face whoever is looking at the map
          eye.material.rotation = Math.sin(t * 0.3) * 0.05;
        }
      },
      setStyle(k) { styleMaterials(g, k); eye.material.opacity = 1 - k * 0.6; halo.material.opacity = 0.55 * (1 - k); },
    };
  },

  /** A rampart across a pass with towers at its ends and a gate in its middle. `path` is in map miles. */
  wall(ctx, o) {
    const g = new THREE.Group();
    const s = o.size ?? 1;
    const mtl = stone(o.color ?? '#1e1a17', { emissive: '#1a0500', ei: 0.15 });
    const standing = new THREE.Group(), fallen = new THREE.Group();
    const [cx, cy] = o.at;
    const pts = o.path.map(([x, y]) => [x - cx, y - cy]);
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      const len = Math.hypot(bx - ax, by - ay), ang = Math.atan2(by - ay, bx - ax);
      const yA = ctx.terrain.yAt(ax + cx, ay + cy) - ctx.baseY, yB = ctx.terrain.yAt(bx + cx, by + cy) - ctx.baseY;
      const h = (o.height ?? 0.45) * s;
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, h + Math.abs(yB - yA) + 0.3, (o.thick ?? 0.22) * s), mtl);
      m.position.set((ax + bx) / 2, Math.min(yA, yB) - 0.3 + (h + Math.abs(yB - yA) + 0.3) / 2, (ay + by) / 2);
      m.rotation.y = -ang;
      standing.add(m);
      const r = new THREE.Mesh(new THREE.BoxGeometry(len, 0.12 * s, 0.5 * s), mtl);
      r.position.set((ax + bx) / 2, Math.min(yA, yB) + 0.04, (ay + by) / 2); r.rotation.y = -ang;
      fallen.add(r);
    }
    for (const i of o.towers ?? [0, pts.length - 1]) {
      const [x, y] = pts[i];
      const y0 = ctx.terrain.yAt(x + cx, y + cy) - ctx.baseY;
      standing.add(prism(0.24 * s, 0.17 * s, (o.towerHeight ?? 1.1) * s, 6, mtl, x, y0 - 0.2, y));
    }
    if (o.gateAt !== undefined) {
      const [x, y] = pts[o.gateAt];
      const y0 = ctx.terrain.yAt(x + cx, y + cy) - ctx.baseY;
      const door = stone('#0d0b0a', { metal: true, emissive: '#2a0700', ei: 0.4 });
      const gate = box(0.5 * s, 0.62 * s, 0.3 * s, door, x, y0 - 0.1, y);
      gate.rotation.y = -Math.atan2(pts[o.gateAt + 1]?.[1] - y || 0, pts[o.gateAt + 1]?.[0] - x || 1);
      standing.add(gate);
    }
    g.add(standing, fallen);
    return {
      object: g,
      setStatus(st) { standing.visible = st === 'standing'; fallen.visible = st === 'fallen' || st === 'ruin'; g.visible = st !== 'absent'; },
      setStyle(k) { styleMaterials(g, k); },
    };
  },

  /** A watch-tower. `tiers` > 1 steps it down a slope (the Tower of Cirith Ungol was built in three). */
  tower(ctx, o) {
    const s = o.size ?? 1;
    const g = new THREE.Group();
    const mtl = stone(o.color ?? '#2a2522', { emissive: '#120400', ei: 0.1 });
    const standing = new THREE.Group(), ruin = new THREE.Group();
    const tiers = o.tiers ?? 1;
    let y = 0;
    for (let i = 0; i < tiers; i++) {
      const w = (0.7 - i * 0.16) * s, h = (o.height ?? 1.2) * s / tiers * (i === tiers - 1 ? 1.6 : 1);
      const off = (tiers - 1 - i) * 0.18 * s;
      standing.add(box(w, h, w * 0.9, mtl, off, y, 0));
      y += h;
    }
    standing.add(spike(0.09 * s, 0.5 * s, mtl, 0, y, 0));
    ruin.add(box(0.6 * s, 0.35 * s, 0.55 * s, mtl, 0, 0, 0));
    const light = o.light ? makeGlow(o.light, 0.35 * s, { minPx: 5, opacity: 0.9 }) : null;
    if (light) { light.position.set(0, y * 0.8, 0.3 * s); standing.add(light); }
    g.add(standing, ruin);
    let lit = !!light;
    return {
      object: g,
      setStatus(st, h) {
        standing.visible = st === 'standing'; ruin.visible = st === 'ruin' || st === 'fallen'; g.visible = st !== 'absent';
        lit = !!light && st === 'standing' && h?.lit !== false;
        if (light) light.visible = lit;
      },
      update(dt, t, view) { if (lit) sizeGlow(light, view, 1 + 0.15 * Math.sin(t * 3 + s)); },
      setStyle(k) { styleMaterials(g, k); },
    };
  },

  /** A castle: a keep inside a ring of walls and corner towers. */
  castle(ctx, o) {
    const s = o.size ?? 1;
    const g = new THREE.Group();
    const mtl = stone(o.color ?? '#2c2723');
    const standing = new THREE.Group(), ruin = new THREE.Group();
    standing.add(box(0.6 * s, 0.9 * s, 0.6 * s, mtl));
    for (const [x, z] of [[-0.7, -0.6], [0.7, -0.6], [-0.7, 0.6], [0.7, 0.6]]) standing.add(prism(0.16 * s, 0.14 * s, 0.6 * s, 6, mtl, x * s, 0, z * s));
    for (const [w, d, x, z] of [[1.4, 0.1, 0, -0.6], [1.4, 0.1, 0, 0.6], [0.1, 1.2, -0.7, 0], [0.1, 1.2, 0.7, 0]]) standing.add(box(w * s, 0.35 * s, d * s, mtl, x * s, 0, z * s));
    ruin.add(box(0.6 * s, 0.3 * s, 0.6 * s, mtl));
    const light = o.light ? makeGlow(o.light, 0.3 * s, { minPx: 4 }) : null;
    if (light) { light.position.set(0, 0.95 * s, 0); standing.add(light); }
    g.add(standing, ruin);
    let lit = !!light;
    return {
      object: g,
      setStatus(st, h) { standing.visible = st === 'standing'; ruin.visible = st === 'ruin' || st === 'fallen'; g.visible = st !== 'absent'; lit = !!light && h?.lit !== false && st === 'standing'; if (light) light.visible = lit; },
      update(dt, t, view) { if (lit) sizeGlow(light, view, 1 + 0.2 * Math.sin(t * 4.1)); },
      setStyle(k) { styleMaterials(g, k); },
    };
  },

  /** A walled city with a tall tower whose light changes with its masters (moonlight, then corpse-light). */
  city(ctx, o) {
    const s = o.size ?? 1;
    const g = new THREE.Group();
    const mtl = stone(o.color ?? '#9d9a8f', { ink: '#4a3a28', emissive: '#ffffff', ei: 0.0 });
    for (let i = 0; i < 4; i++) g.add(prism((1.05 - i * 0.2) * s, (1.0 - i * 0.2) * s, 0.22 * s, 10, mtl, 0, i * 0.22 * s, 0));
    const tower = prism(0.16 * s, 0.09 * s, 1.8 * s, 6, mtl, 0, 0.88 * s, 0);
    g.add(tower);
    const top = makeGlow('#bfffd4', 0.6 * s, { minPx: 9 });
    top.position.set(0, 2.75 * s, 0);
    const aura = makeGlow('#7dffb0', 2.8 * s, { minPx: 26, opacity: 0.35 });
    aura.position.set(0, 1.2 * s, 0);
    g.add(top, aura);
    let mode = 'standing', hist = null;
    const looks = {
      ithil: { col: '#e6edff', aura: '#b8c8ff', a: 0.3, stone: '#c9cbc8' },
      morgul: { col: '#c4ffd8', aura: '#5dff9c', a: 0.4, stone: '#7f8f86' },
      empty: { col: '#6d7a70', aura: '#304236', a: 0.0, stone: '#4b504c' },
    };
    return {
      object: g,
      setStatus(st, h) {
        mode = st; hist = h;
        const L = looks[h?.look ?? 'morgul'] ?? looks.morgul;
        top.material.color.set(L.col); aura.material.color.set(L.aura); aura.userData.base = L.a;
        aura.visible = L.a > 0; top.visible = L.a > 0;
        mtl.userData.relief.set(L.stone);
        mtl.color.copy(mtl.userData.relief);
        g.visible = st !== 'absent';
      },
      glow: () => {
        const look = hist?.look ?? 'morgul';
        return look === 'morgul' ? { radius: 7, color: [0.1, 0.45, 0.25] } : look === 'ithil' ? { radius: 6, color: [0.3, 0.35, 0.45] } : null;
      },
      update(dt, t, view) {
        // the topmost course of the Morgul tower turns slowly one way, then the other
        tower.rotation.y = Math.sin(t * 0.25) * 0.8;
        sizeGlow(top, view, 1 + 0.12 * Math.sin(t * 1.3));
        sizeGlow(aura, view);
      },
      setStyle(k) { styleMaterials(g, k); top.material.opacity = 1 - k; aura.material.opacity = aura.userData.base * (1 - k); },
    };
  },

  /** A white city of seven tiers, its tower catching the light. */
  whiteCity(ctx, o) {
    const s = o.size ?? 1;
    const g = new THREE.Group();
    const mtl = stone('#e8e4da', { ink: '#5a4630', emissive: '#fff4e0', ei: 0.05 });
    for (let i = 0; i < 7; i++) g.add(prism((1.4 - i * 0.18) * s, (1.35 - i * 0.18) * s, 0.24 * s, 14, mtl, 0, i * 0.24 * s, 0));
    g.add(prism(0.1 * s, 0.06 * s, 1.2 * s, 6, mtl, 0, 1.68 * s, 0));
    const light = makeGlow('#fff2d6', 0.6 * s, { minPx: 8, opacity: 0.85 });
    light.position.set(0, 2.9 * s, 0);
    g.add(light);
    return {
      object: g,
      setStatus(st) { g.visible = st !== 'absent'; },
      glow: () => ({ radius: 6, color: [0.25, 0.24, 0.2] }),
      update(dt, t, view) { sizeGlow(light, view); },
      setStyle(k) { styleMaterials(g, k); light.material.opacity = 0.85 * (1 - k); },
    };
  },

  /** Broken columns and arches: a city in ruins. */
  ruins(ctx, o) {
    const s = o.size ?? 1;
    const g = new THREE.Group();
    const mtl = stone('#a39d90', { ink: '#5a4630' });
    let seed = 7;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 16; i++) {
      const h = (0.15 + r() * 0.6) * s;
      g.add(prism(0.07 * s, 0.07 * s, h, 5, mtl, (r() - 0.5) * 2.4 * s, 0, (r() - 0.5) * 1.6 * s));
    }
    return { object: g, setStatus(st) { g.visible = st !== 'absent'; }, setStyle(k) { styleMaterials(g, k); } };
  },

  /** A camp of huts and fires, flickering. */
  camp(ctx, o) {
    const s = o.size ?? 1, n = o.fires ?? 14, spread = (o.spread ?? 3) * s;
    const g = new THREE.Group();
    const mtl = stone('#1c1815');
    const fires = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * spread;
      const x = Math.cos(a) * d, z = Math.sin(a) * d * 0.7;
      const y = ctx.terrain.yAt(ctx.at[0] + x, ctx.at[1] + z) - ctx.baseY;
      g.add(box(0.18 * s, 0.1 * s, 0.12 * s, mtl, x + 0.15 * s, y, z));
      const f = makeGlow('#ff8a3a', 0.18 * s, { minPx: 3, opacity: 0.9 });
      f.position.set(x, y + 0.1, z);
      f.userData.phase = Math.random() * 10;
      g.add(f); fires.push(f);
    }
    let lit = true;
    return {
      object: g,
      setStatus(st) { g.visible = st === 'standing'; lit = st === 'standing'; },
      glow: () => (lit ? { radius: spread * 1.6, color: [0.3, 0.12, 0.03] } : null),
      update(dt, t, view) { if (g.visible) for (const f of fires) sizeGlow(f, view, 0.8 + 0.25 * Math.sin(t * 7 + f.userData.phase) + 0.1 * Math.sin(t * 13 + f.userData.phase * 2)); },
      setStyle(k) { styleMaterials(g, k); for (const f of fires) f.material.opacity = 0.9 * (1 - k * 0.7); },
    };
  },

  /** The fire of a burning mountain: a glowing throat, a column of smoke, sparks. The cone itself is terrain. */
  fireMountain(ctx, o) {
    const s = o.size ?? 1;
    const g = new THREE.Group();
    const throat = makeGlow('#ff5a14', 1.6 * s, { minPx: 16 });
    throat.position.y = (o.lift ?? 0) + 0.2;
    const halo = makeGlow('#ff2a00', 7 * s, { minPx: 50, opacity: 0.45 });
    halo.position.y = (o.lift ?? 0) + 0.4;
    const smoke = makePlume(ctx.shared, { count: 220, height: 14 * s, spread: 3.2 * s, size: 4.5 * s, rate: 0.035, opacity: 0.55 });
    smoke.object.position.y = o.lift ?? 0;
    const sparks = makePlume(ctx.shared, { count: 120, height: 5 * s, spread: 1.2 * s, size: 0.2 * s, rate: 0.12, color: '#ff9a3c', hot: '#ffe0a0', opacity: 0.95, additive: true });
    sparks.object.position.y = o.lift ?? 0;
    g.add(throat, halo, smoke.object, sparks.object);
    const LEVEL = { quiet: 0.15, smouldering: 0.55, forging: 0.85, erupting: 1.25 };
    let level = 0.55;
    return {
      object: g,
      heat: () => level,
      setStatus(st, h) {
        level = LEVEL[h?.fire ?? st] ?? 0.55;
        throat.userData.base = level;
        smoke.uniforms.uOpacity.value = 0.25 + 0.4 * Math.min(1, level);
        smoke.uniforms.uRate.value = 0.02 + 0.03 * level;
        sparks.object.visible = level > 0.4;
        sparks.uniforms.uHeight.value = 3 * s + 6 * s * Math.max(0, level - 0.5);
        halo.material.opacity = 0.5 * Math.min(1, level);
        throat.material.opacity = Math.min(1, 0.3 + level);
      },
      setWind(x, y) { smoke.uniforms.uWind.value.set(x, y); },
      glow: () => ({ radius: 10 + 8 * level, color: [1.0 * level, 0.3 * level, 0.05 * level] }),
      update(dt, t, view) {
        const flick = 1 + 0.08 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 7.1);
        sizeGlow(throat, view, flick * (0.6 + 0.4 * level));
        sizeGlow(halo, view, flick);
      },
      setStyle(k) {
        throat.material.opacity = Math.min(1, 0.3 + level) * (1 - k * 0.8);
        halo.material.opacity = 0.5 * Math.min(1, level) * (1 - k);
        // on paper the plume is a pale wash, and the sparks are left out
        smoke.uniforms.uOpacity.value = (0.25 + 0.4 * Math.min(1, level)) * (1 - 0.7 * k);
        sparks.object.visible = level > 0.4 && k < 0.5;
      },
    };
  },
};

/**
 * Build a place's model at its spot on the map. `ctx` holds the terrain and shared uniforms.
 * The model sits on the lowest ground under its footprint so it never floats.
 */
export function makeLandmark(place, ctx) {
  const spec = place.model;
  const make = MODELS[spec.type];
  if (!make) throw new Error(`No model called ${spec.type}`);
  const [x, y] = spec.at ?? place.at;
  const r = (spec.size ?? 1) * (spec.footprint ?? 0.8);
  let base = Infinity;
  for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) base = Math.min(base, ctx.terrain.yAt(x + dx, y + dy));
  if (spec.onPeak) base = ctx.terrain.yAt(x, y);          // sit in a crater, not at the mountain's foot
  const lm = make({ ...ctx, at: [x, y], baseY: base }, { ...spec, at: [x, y] });
  lm.object.position.set(x, base + (spec.raise ?? 0), y);
  lm.object.rotation.y = spec.turn ?? 0;
  lm.object.name = `landmark:${place.id}`;
  lm.at = [x, y];
  return lm;
}
