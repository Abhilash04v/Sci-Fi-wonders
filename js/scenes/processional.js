// The Processional Way: the broad avenue and ceremonial staircase that lead to the Jedi Temple on Coruscant.
// Two Warrior Masters and two Sage Masters stand at the top of the steps; the Four Masters are carved on the entrance pylons.
import * as THREE from 'three';
import { V, UP, mulberry32, merge, ball, buildFigure, canvas, texOf, speckle, plazaCanvas, lawnCanvas, patchUplight } from '../core/sculpt.js';
import { cityUniforms, makeSkyDome, makeDayCycle, pushTower, makeSkyline, makeSkylanes, makeGlowPoints } from '../core/citysky.js';

export const meta = {
  id: 'processional',
  name: 'The Processional Way',
  tag: 'The statue-lined road to the Jedi Temple',
  blurb: 'A broad avenue that ends in a ceremonial staircase up to the Jedi Temple. Statues of two Warrior Masters and two Sage Masters stand at the top of the steps, and the Temple’s enormous entrance pylons are carved with the Four Masters who founded it. On the night of Order 66, Darth Vader led the clone troopers up this way.',
  legend: true,
  screen: 2005,
  isNew: true,
  accent: '#dcae74',
  hint: 'Watch the clone troopers march on the Temple, or climb the steps yourself. Tap a statue to see who it shows.',
  bloom: { strength: 0.62, radius: 0.55, threshold: 0.86 },
  fov: 52,
  scrim: 0.6,
  drone: 49,
};

// ---------------------------------------------------------------- layout (one unit is about a metre; the Temple faces +z)
const TIERS = [[290, 0, 42], [262, 42, 104], [232, 104, 160], [200, 160, 210], [170, 210, 252]];   // half width, bottom, top
const TY = 42;                                   // the terrace at the top of the steps, level with the first tier
const TZ0 = 290, TZ1 = 395, THW = 234;           // the terrace runs from the Temple's face out to the top step
const SW = 110;                                  // half width of the staircase
const RISE = 0.35, TREAD = 1, STEPS = 60, LAND = 14;
const FLIGHT = STEPS * TREAD, FH = STEPS * RISE; // each of the two flights: 60 m deep, 21 m high
const SZ1 = TZ1 + 2 * FLIGHT + LAND;             // the foot of the stairs
const WAY = 70, WZ1 = 1160;                      // the Way: half width and far end
const GZ0 = 262, GZ1 = 290, DW = 24, DH = 104, GH = 178;   // the gatehouse, its doorway (half width, top) and its height
const PYL = { w: 22, d: 12, h: 118, z: 300 };
const PXS = [43, 75.5, 108, 140.5, 173, 205.5].flatMap((x) => [-x, x]).sort((a, b) => a - b);
const STATUE = 40, PED = 10, SZ = TZ1 - 14;
const SPIRE = 330;                                // the central spire, above its plinth      // the four statues stand near the top step
const MASTERS = [
  { name: 'Warrior Master', pose: 'saber', hat: 'hood', drape: 'mantle', belt: true, seed: 3301 },
  { name: 'Sage Master', pose: 'folded', hat: 'hood', drape: 'capelet', belt: false, seed: 3417 },
  { name: 'Sage Master', pose: 'holocron', hat: 'hoodDown', drape: null, belt: true, seed: 3529 },
  { name: 'Warrior Master', pose: 'salute', hat: 'hoodDown', drape: 'mantle', belt: true, seed: 3643 },
];
const STATUES = [[-150, 0], [-50, 1], [50, 2], [150, 3]];   // left to right: warrior, sage, sage, warrior
const NL = STATUES.length + PXS.length;          // floodlit figures: four statues, twelve carvings
const PLAZA = { x: 770, z0: -540, z1: 1320 };
const inPlaza = (x, z, m = 0) => Math.abs(x) < PLAZA.x + m && z > PLAZA.z0 - m && z < PLAZA.z1 + m;
const inVista = (x, z) => Math.abs(x) < 430 && z > 1250;
const camClear = (x, z) => inPlaza(x, z, 70) || (Math.abs(x) < 340 && z > 1100);
const VIEW = { target: V(0, 190, 340), theta: 0, phi: 1.45, radius: 720 };
const MARCH_Z = 800, COLS = 12, ROWS = 30, MARCH_S0 = 10 + ROWS * 3;   // the column's head starts at MARCH_Z - MARCH_S0
const SMOKE = [[0, 190, 268], [-150, 120, 200], [150, 172, 150], [-70, 262, -30], [96, 232, -110]];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Height of the ground along the centre line: the Way, the two flights and the landing, then the terrace. */
function stairY(z) {
  if (z <= TZ1) return TY;
  const d = z - TZ1;
  if (d < FLIGHT) return TY - (d / FLIGHT) * FH;
  if (d < FLIGHT + LAND) return TY - FH;
  if (d < 2 * FLIGHT + LAND) return TY - FH - ((d - FLIGHT - LAND) / FLIGHT) * FH;
  return 0.3;
}

// ---------------------------------------------------------------- smoke
const SMOKE_VERT = /* glsl */ `
attribute vec3 aSrc;
attribute vec2 aSeed;
uniform float uTime, uH, uAmt, uFire;
uniform vec3 uLight, uFireCol;
varying vec3 vCol;
varying float vA;
void main(){
  float life = 16.0;
  float age = fract(uTime / life + aSeed.x) * life, k = age / life;
  float h = 6.0 * age + 0.22 * age * age;
  float sway = sin(age * 0.45 + aSeed.y * 6.3) * (3.0 + age * 0.9);
  vec3 p = aSrc + vec3(sway + age * age * 0.12, h, cos(age * 0.38 + aSeed.y * 4.1) * (2.0 + age * 0.7) - age * age * 0.05);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(mix(28.0, 150.0, sqrt(k)) * projectionMatrix[1][1] * uH / -mv.z, 1.0, 256.0);
  float under = exp(-h * 0.045) * uFire;
  vCol = vec3(0.05, 0.046, 0.043) * (0.8 + 0.4 * aSeed.y) + uLight * 0.18 + uFireCol * under * 0.7;
  vA = smoothstep(0.0, 0.05, k) * (1.0 - smoothstep(0.5, 1.0, k)) * 0.55 * uAmt;
}
`;
const SMOKE_FRAG = /* glsl */ `
varying vec3 vCol;
varying float vA;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float a = (1.0 - smoothstep(0.15, 0.5, d)) * vA;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vCol, a);
}
`;

// ---------------------------------------------------------------- geometry
/** A box whose faces carry texture coordinates in world units, so one stone texture reads at one scale everywhere. */
function boxUV(w, h, d, period) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];   // +x, -x, +y, -y, +z, -z
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / period, uv.getY(i) * dims[f][1] / period); }
  return g;
}

/** A spire: a ribbed, tapering needle on a square plinth. */
function spireGeo(R, H) {
  const prof = [[0, 1], [0.05, 0.94], [0.12, 0.8], [0.3, 0.63], [0.55, 0.5], [0.7, 0.44], [0.78, 0.47], [0.83, 0.38], [0.92, 0.2], [0.97, 0.08], [1, 0.001]];
  const segs = 48, cols = segs + 1, pos = [], idx = [];
  prof.forEach(([y, r], i) => {
    const rib = 0.28 * (1 - y);
    for (let j = 0; j < cols; j++) {
      const a = (j / segs) * Math.PI * 2, k = 1 + rib * Math.pow(Math.abs(Math.cos(a * 4)), 6);
      pos.push(Math.sin(a) * r * R * k, y * H, Math.cos(a) * r * R * k);
    }
  });
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < segs; j++) {
    const a = i * cols + j, b = a + cols;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * The staircase as treads and risers only (the cheeks hide the sides). Every face carries the slope's normal,
 * with the risers a shade darker, so a hundred and twenty steps read as stairs up close and do not shimmer far off.
 */
function stairGeo() {
  const pos = [], nrm = [], col = [], idx = [];
  const n = new THREE.Vector3(0, TREAD, RISE).normalize();
  const quad = (a, b, c, d, shade) => {
    const o = pos.length / 3;
    for (const p of [a, b, c, d]) { pos.push(...p); nrm.push(n.x, n.y, n.z); col.push(shade, shade, shade * 0.98); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  const step = (z0, top, depth) => {
    quad([-SW, top, z0 + depth], [SW, top, z0 + depth], [SW, top, z0], [-SW, top, z0], 1);                       // tread
    quad([-SW, top, z0], [SW, top, z0], [SW, top + RISE, z0], [-SW, top + RISE, z0], 0.95);                    // riser
  };
  for (let k = 0; k < STEPS; k++) step(TZ1 + k * TREAD, TY - (k + 1) * RISE, TREAD);
  quad([-SW, TY - FH, TZ1 + FLIGHT + LAND], [SW, TY - FH, TZ1 + FLIGHT + LAND], [SW, TY - FH, TZ1 + FLIGHT], [-SW, TY - FH, TZ1 + FLIGHT], 1);
  for (let k = 0; k < STEPS; k++) step(TZ1 + FLIGHT + LAND + k * TREAD, TY - FH - (k + 1) * RISE, TREAD);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function pylonGeo() {
  const b = (w, h, d, y, z = 0) => new THREE.BoxGeometry(w, h, d).translate(0, y + h / 2, z);
  return merge([b(PYL.w + 5, 5, PYL.d + 5, 0), b(PYL.w, PYL.h - 10, PYL.d, 5), b(PYL.w + 4, 5, PYL.d + 3, PYL.h - 5)]);
}

function trooperGeo() {
  const white = new THREE.Color('#e9e9ee'), dark = new THREE.Color('#2a2c31'), blue = new THREE.Color('#3b5fb4');
  const b = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  return merge([
    b(0.22, 0.9, 0.24, -0.13, 0.45, 0), b(0.22, 0.9, 0.24, 0.13, 0.45, 0), b(0.5, 0.62, 0.3, 0, 1.22, 0),
    b(0.52, 0.1, 0.32, 0, 0.92, 0), b(0.14, 0.62, 0.16, -0.33, 1.2, 0), b(0.14, 0.62, 0.16, 0.33, 1.2, 0),
    ball(V(0, 1.68, 0), 0.15, 0.17, 0.16, 10), b(0.2, 0.05, 0.05, 0, 1.69, 0.15), b(0.08, 0.1, 0.6, 0.18, 1.15, 0.25),
  ], -1, [white, white, white, dark, blue, blue, white, dark, dark]);
}

// ---------------------------------------------------------------- painted surfaces
/** The Temple's sandstone, 24 m square: coursed blocks with narrow window slits, and the slits alone for the glow. */
function templeCanvases(rnd) {
  const [c, g] = canvas(256, 256), [e, ge] = canvas(256, 256);
  g.fillStyle = '#9c8a6c'; g.fillRect(0, 0, 256, 256);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const off = row % 2 ? 21 : 0;
    for (let x = -off; x < 256; x += 43) {
      g.fillStyle = `hsl(38, ${22 + rnd() * 8}%, ${66 + rnd() * 8}%)`;
      g.fillRect(x + 1, row * 32 + 1, 41, 30);
    }
  }
  speckle(g, 256, 256, 3000, rnd, 0.05);
  for (const x of [32, 117, 202]) {
    g.fillStyle = '#2f271d'; g.fillRect(x, 96, 13, 70);
    ge.fillStyle = '#fff'; ge.fillRect(x + 2, 98, 9, 66);
  }
  return [c, e];
}

/** The Way: wide pale slabs, a darker centre band, a bronze line either side of it. 140 m across, 35 m along. */
function wayCanvas(rnd) {
  const [c, g] = canvas(1024, 256);
  const X = (u) => 512 + u * (1024 / 140);
  g.fillStyle = '#8a8070'; g.fillRect(0, 0, 1024, 256);
  for (let row = 0; row < 4; row++) for (let x = 0; x < 1024; x += 73) {
    g.fillStyle = `hsl(38, ${12 + rnd() * 6}%, ${68 + rnd() * 8}%)`;
    g.fillRect(x + (row % 2) * 36 + 1, row * 64 + 1, 71, 62);
  }
  g.fillStyle = '#6d6455'; g.fillRect(X(-12), 0, X(12) - X(-12), 256);
  for (let row = 0; row < 2; row++) { g.fillStyle = `hsl(32, 10%, ${40 + rnd() * 5}%)`; g.fillRect(X(-11) + 1, row * 128 + 2, X(11) - X(-11) - 2, 124); }
  g.fillStyle = '#b48a4c'; g.fillRect(X(-12) - 3, 0, 4, 256); g.fillRect(X(12) - 1, 0, 4, 256);
  speckle(g, 1024, 256, 9000, rnd, 0.05);
  return c;
}

// ---------------------------------------------------------------- the scene
export function create(app) {
  const scene = new THREE.Scene();
  const renderer = app.renderer;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const rnd = mulberry32(6607);
  scene.fog = new THREE.FogExp2('#c3d5e6', 0.0003);
  const U = Object.assign(cityUniforms(NL), { upGain: { value: 0 }, upCol: { value: new THREE.Color('#ffd6a0') } });
  U.lit.value.fill(1);
  const FIRE = new THREE.Color('#ff6a22'), EMBER = new THREE.Color(1, 0.42, 0.12);

  // ================================================================ sky and light
  const sky = makeSkyDome(U);
  scene.add(sky);
  const hemi = new THREE.HemisphereLight('#c0d6f0', '#8c7e6c', 1.1);
  const sun = new THREE.DirectionalLight('#fff0dc', 2.9);
  sun.castShadow = true;
  const SM = app.coarse ? 1024 : 2048;
  sun.shadow.mapSize.set(SM, SM);
  Object.assign(sun.shadow.camera, { left: -820, right: 820, top: 820, bottom: -820, near: 700, far: 3200 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0001;
  sun.shadow.normalBias = 0.5;
  sun.target.position.set(0, 0, 360);
  scene.add(hemi, sun, sun.target);
  // floodlights on the Temple's face after dark
  const floods = [-1, 1].map((s) => {
    const l = new THREE.SpotLight('#ffe0b8', 0, 0, 0.36, 0.7, 0);
    l.position.set(s * 420, 6, 820);
    l.target.position.set(s * 60, 150, 120);
    scene.add(l, l.target);
    return l;
  });
  const fireLight = new THREE.PointLight('#ff7a30', 0, 520, 0);
  fireLight.position.set(0, 70, 330);
  scene.add(fireLight);
  const day = makeDayCycle({ scene, renderer, U, sun, hemi, turn: 2.45 });
  const env = day.env;

  // ================================================================ the Temple Precinct
  const stone = new THREE.MeshStandardMaterial({ color: '#d1bf9c', roughness: 0.82 });
  const darkStone = new THREE.MeshStandardMaterial({ color: '#6d6455', roughness: 0.75 });
  const pw = PLAZA.x * 2, pd = PLAZA.z1 - PLAZA.z0;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd).rotateX(-Math.PI / 2).translate(0, 0, (PLAZA.z0 + PLAZA.z1) / 2),
    new THREE.MeshStandardMaterial({ map: texOf(plazaCanvas(rnd), { repeat: [pw / 64, pd / 64], aniso }), color: '#f0e6d4', roughness: 0.85 }));
  ground.receiveShadow = true;
  const sides = new THREE.Mesh(new THREE.BoxGeometry(pw, 90, pd).translate(0, -45.05, (PLAZA.z0 + PLAZA.z1) / 2), darkStone);
  scene.add(ground, sides);

  // the Way
  const wayLen = WZ1 - SZ1;
  const way = new THREE.Mesh(new THREE.PlaneGeometry(WAY * 2, wayLen).rotateX(-Math.PI / 2).translate(0, 0.3, (SZ1 + WZ1) / 2),
    new THREE.MeshStandardMaterial({ map: texOf(wayCanvas(rnd), { repeat: [1, wayLen / 35], aniso }), roughness: 0.6 }));
  way.receiveShadow = true;
  const curb = new THREE.Mesh(merge([
    new THREE.BoxGeometry(WAY * 2, 0.29, wayLen).translate(0, 0.145, (SZ1 + WZ1) / 2),
    new THREE.BoxGeometry(2, 0.7, wayLen).translate(-WAY - 1, 0.35, (SZ1 + WZ1) / 2),
    new THREE.BoxGeometry(2, 0.7, wayLen).translate(WAY + 1, 0.35, (SZ1 + WZ1) / 2),
  ]), darkStone);
  scene.add(way, curb);

  // lawns and rows of trees either side of the Way, and lamp obelisks along its edges
  const lampList = [];
  {
    const lawnMat = new THREE.MeshStandardMaterial({ map: texOf(lawnCanvas(rnd), { repeat: [6, 1], aniso }), roughness: 0.95 });
    const treeList = [];
    for (const s of [-1, 1]) {
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(70, 0.6, wayLen - 30).translate(s * 118, 0.3, (SZ1 + WZ1) / 2 + 15), lawnMat);
      lawn.receiveShadow = true;
      scene.add(lawn);
      for (let z = SZ1 + 34; z <= WZ1 - 12; z += 22) for (const x of [97, 118, 139]) treeList.push([s * x, z]);
      for (let z = SZ1 + 20; z <= WZ1; z += 40) lampList.push([s * (WAY + 7), z]);
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    const treeGeo = merge([new THREE.CylinderGeometry(0.5, 0.7, 4, 6).translate(0, 2, 0), new THREE.IcosahedronGeometry(4.8, 1).scale(1, 1.1, 1).translate(0, 8, 0)]);
    const trees = new THREE.InstancedMesh(treeGeo, new THREE.MeshStandardMaterial({ color: '#3f6a37', roughness: 0.9, flatShading: true }), treeList.length);
    treeList.forEach(([x, z], i) => trees.setMatrixAt(i, m4.compose(V(x, 0.6, z), q.setFromAxisAngle(UP, rnd() * 6), V(1, 0.9 + rnd() * 0.3, 1))));
    trees.castShadow = trees.receiveShadow = true;
    const lampGeo = merge([
      new THREE.BoxGeometry(4, 2, 4).translate(0, 1, 0), new THREE.CylinderGeometry(0.55, 1.1, 15, 4).rotateY(Math.PI / 4).translate(0, 9.5, 0),
      new THREE.BoxGeometry(2, 1.6, 2).translate(0, 17.8, 0),
    ]);
    const lamps = new THREE.InstancedMesh(lampGeo, darkStone, lampList.length);
    lampList.forEach(([x, z], i) => lamps.setMatrixAt(i, m4.makeTranslation(x, 0, z)));
    lamps.castShadow = true;
    scene.add(trees, lamps);
  }

  // parks on the wide plaza: groves on a grid of paths, either side of the Way and of the Temple
  {
    const lawnMat = new THREE.MeshStandardMaterial({ map: texOf(lawnCanvas(rnd), { repeat: [8, 1], aniso }), roughness: 0.95 });
    const grove = [];
    for (const s of [-1, 1]) {
      for (const [x0, x1, z0, z1] of [[210, 640, 600, 1220], [330, 640, -420, 420]]) {
        const lawn = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.6, z1 - z0).translate(s * (x0 + x1) / 2, 0.3, (z0 + z1) / 2), lawnMat);
        lawn.receiveShadow = true;
        scene.add(lawn);
        for (let x = x0 + 18; x < x1 - 10; x += 26) for (let z = z0 + 18; z < z1 - 10; z += 26) {
          if ((Math.round((x - x0) / 26) % 4 === 2) || (Math.round((z - z0) / 26) % 5 === 2)) continue;   // the paths
          grove.push([s * x + (rnd() - 0.5) * 6, z + (rnd() - 0.5) * 6]);
        }
      }
    }
    const geo = merge([new THREE.CylinderGeometry(0.5, 0.7, 4, 6).translate(0, 2, 0), new THREE.IcosahedronGeometry(5.4, 1).scale(1, 0.95, 1).translate(0, 8, 0)]);
    const trees = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#46713a', roughness: 0.9, flatShading: true }), grove.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    grove.forEach(([x, z], i) => {
      const k = 0.8 + rnd() * 0.5;
      trees.setMatrixAt(i, m4.compose(V(x, 0.6, z), q.setFromAxisAngle(UP, rnd() * 6), V(k, k * (0.9 + rnd() * 0.3), k)));
      trees.setColorAt(i, c.setHSL(0.27 + rnd() * 0.06, 0.32 + rnd() * 0.12, 0.26 + rnd() * 0.08));
    });
    trees.castShadow = trees.receiveShadow = true;
    scene.add(trees);
    // two landing platforms on columns, where ships set down near the steps
    const padGeo = merge([
      new THREE.CylinderGeometry(9, 12, 26, 24).translate(0, 13, 0), new THREE.CylinderGeometry(46, 44, 4, 64).translate(0, 28, 0),
      new THREE.TorusGeometry(44, 0.8, 6, 64).rotateX(Math.PI / 2).translate(0, 30.2, 0),
    ]);
    const pads = new THREE.InstancedMesh(padGeo, new THREE.MeshStandardMaterial({ color: '#9b9488', roughness: 0.55, metalness: 0.2 }), 2);
    [-1, 1].forEach((s, i) => pads.setMatrixAt(i, m4.makeTranslation(s * 300, 0, 520)));
    pads.castShadow = pads.receiveShadow = true;
    scene.add(pads);
  }

  // ================================================================ the Temple
  const [tc, te] = templeCanvases(rnd);
  const templeMat = new THREE.MeshStandardMaterial({ map: texOf(tc, { aniso }), emissiveMap: texOf(te, { aniso }), emissive: '#ffd9a6', emissiveIntensity: 0, roughness: 0.82 });
  const temple = new THREE.Group();
  scene.add(temple);
  const add = (geo, mat = templeMat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; temple.add(m); return m; };
  for (const [hw, y0, y1] of TIERS) add(boxUV(hw * 2, y1 - y0, hw * 2, 24).translate(0, (y0 + y1) / 2, 0));
  // the terrace, the gatehouse with its doorway, and the entablature the pylons carry
  add(boxUV(THW * 2, TY, TZ1 - TZ0, 64).translate(0, TY / 2, (TZ0 + TZ1) / 2), new THREE.MeshStandardMaterial({ map: texOf(plazaCanvas(rnd), { aniso }), color: '#efe2c8', roughness: 0.82 }), false);
  for (const s of [-1, 1]) add(boxUV(212 - DW, GH - TY, GZ1 - GZ0, 24).translate(s * (DW + 212) / 2, (TY + GH) / 2, (GZ0 + GZ1) / 2));
  add(boxUV(DW * 2, GH - DH, GZ1 - GZ0, 24).translate(0, (DH + GH) / 2, (GZ0 + GZ1) / 2));
  add(boxUV(438, 18, 24, 24).translate(0, TY + PYL.h + 9, PYL.z + 1));
  add(new THREE.BoxGeometry(446, 4, 28).translate(0, TY + PYL.h + 20, PYL.z + 1), stone);
  const doorMat = new THREE.MeshBasicMaterial({ color: '#000' });
  const door = new THREE.Mesh(new THREE.PlaneGeometry(DW * 2, DH - TY).translate(0, (TY + DH) / 2, GZ0 + 0.3), doorMat);
  temple.add(door);
  // five spires
  const spireMat = new THREE.MeshStandardMaterial({ color: '#dccaa6', roughness: 0.6, metalness: 0.08 });
  const tipMat = new THREE.MeshStandardMaterial({ color: '#c9a35e', roughness: 0.35, metalness: 0.6 });
  const top = TIERS[TIERS.length - 1][2];
  for (const [x, z, R, H, base] of [[0, 0, 24, SPIRE, 40], [-108, -108, 15, 190, 28], [108, -108, 15, 190, 28], [-108, 108, 15, 190, 28], [108, 108, 15, 190, 28]]) {
    add(new THREE.BoxGeometry(base, 22, base).translate(x, top + 11, z), stone);
    add(spireGeo(R, H).translate(x, top + 22, z), spireMat);
    add(new THREE.ConeGeometry(R * 0.12, H * 0.08, 12).translate(x, top + 22 + H * 0.995, z), tipMat, false);
  }
  const spireTop = top + 22 + SPIRE;

  // the stairs: two flights and a landing, with stepped cheeks either side and plinths at the foot
  {
    const cheeks = [];
    for (const s of [-1, 1]) {
      for (let k = 0; k < 2 * FLIGHT + LAND; k += 6) {
        const h = stairY(TZ1 + k + 3) + 3.2;
        cheeks.push(new THREE.BoxGeometry(14, h, 6).translate(s * (SW + 7), h / 2, TZ1 + k + 3));
      }
      cheeks.push(new THREE.BoxGeometry(22, 12, 22).translate(s * (SW + 9), 6, SZ1 + 6));
    }
    const stairs = new THREE.Mesh(stairGeo(), new THREE.MeshStandardMaterial({ color: '#d6c5a3', roughness: 0.8, vertexColors: true }));
    stairs.receiveShadow = true;
    const ch = new THREE.Mesh(merge(cheeks), stone);
    ch.castShadow = ch.receiveShadow = true;
    scene.add(stairs, ch);
  }

  // ================================================================ the Masters: four statues and twelve carvings
  const figMat = new THREE.MeshStandardMaterial({ color: '#e0d2b6', roughness: 0.72, side: THREE.DoubleSide });
  patchUplight(figMat, U, 1, 'processional-figure', NL);
  const pylonMat = new THREE.MeshStandardMaterial({ color: '#cdb994', roughness: 0.78 });
  const pylons = new THREE.InstancedMesh(pylonGeo(), pylonMat, PXS.length);
  pylons.castShadow = pylons.receiveShadow = true;
  const figures = [];       // one instanced mesh per Master; instance 0 is the statue, the rest are carvings
  const statueSlots = [];   // [mesh, instance] for each statue, left to right
  {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    PXS.forEach((x, i) => pylons.setMatrixAt(i, m4.makeTranslation(x, TY, PYL.z)));
    const uses = MASTERS.map(() => []);
    STATUES.forEach(([x, mi], si) => uses[mi].push({ kind: 'statue', idx: si, m: new THREE.Matrix4().compose(V(x, TY + PED, SZ), q, V(STATUE, STATUE, STATUE)) }));
    PXS.forEach((x, pi) => uses[pi % 4].push({ kind: 'carving', idx: STATUES.length + pi, m: new THREE.Matrix4().compose(V(x, TY + 12, PYL.z + PYL.d / 2), q, V(PYL.w * 0.9 / 0.42, 92, 26)) }));
    MASTERS.forEach((M, mi) => {
      const { geo } = buildFigure({ seed: M.seed, pose: M.pose, hat: M.hat, drape: M.drape, belt: M.belt });
      const list = uses[mi];
      geo.setAttribute('aIdx', new THREE.InstancedBufferAttribute(new Float32Array(list.map((u) => u.idx)), 1));
      const mesh = new THREE.InstancedMesh(geo, figMat, list.length);
      list.forEach((u, k) => { mesh.setMatrixAt(k, u.m); if (u.kind === 'statue') statueSlots[u.idx] = [mesh, k]; });
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.master = mi;
      mesh.userData.kinds = list.map((u) => u.kind);
      figures.push(mesh);
      scene.add(mesh);
    });
    const pedGeo = merge([new THREE.BoxGeometry(17, 2, 17).translate(0, 1, 0), new THREE.BoxGeometry(14, PED - 3.5, 14).translate(0, 2 + (PED - 3.5) / 2, 0), new THREE.BoxGeometry(16, 1.5, 16).translate(0, PED - 0.75, 0)]);
    const peds = new THREE.InstancedMesh(pedGeo, darkStone, STATUES.length);
    STATUES.forEach(([x], i) => peds.setMatrixAt(i, m4.makeTranslation(x, TY, SZ)));
    peds.castShadow = peds.receiveShadow = true;
    scene.add(pylons, peds);
  }

  // ================================================================ lights: lamps, floodlights, the door, the fires
  const glowPts = [];
  const glow = (x, y, z, idx, kind, size, col) => { const c = new THREE.Color(col); glowPts.push(x, y, z, idx, kind, size, c.r, c.g, c.b); };
  for (const [x, z] of lampList) glow(x, 18.8, z, 0, 1, 5, '#ffdcae');
  STATUES.forEach(([x], i) => glow(x, TY + 0.5, SZ + 12, i, 0, 8, '#ffd9a6'));
  PXS.forEach((x, i) => glow(x, TY + 0.5, PYL.z + 12, STATUES.length + i, 0, 7, '#ffd9a6'));
  for (let u = -300; u <= 300; u += 15) {           // lamps around the Temple's footing, and on the landing platforms
    glow(u, 1.2, -302, 0, 1, 3, '#d6e6ff');
    for (const s of [-1, 1]) { glow(s * 302, 1.2, u, 0, 1, 3, '#d6e6ff'); if (Math.abs(u) > THW + 6) glow(u, 1.2, 302, 0, 1, 3, '#d6e6ff'); }
  }
  for (const s of [-1, 1]) for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; glow(s * 300 + Math.sin(a) * 44, 30.8, 520 + Math.cos(a) * 44, 0, 1, 3.4, '#9fd0ff'); }
  glow(0, (TY + DH) / 2, GZ0 + 8, 0, 3, 80, '#ffcf8f');
  glow(0, spireTop + 4, 0, 0, 4, 12, '#ff3a24');
  SMOKE.forEach(([x, y, z], i) => glow(x, y + 4, z, i, 5, 60, '#ff7a2c'));
  for (let k = 0; k < 34; k++) {                     // fire seen through the window slits, on the front and the sides
    const t = TIERS[1 + Math.floor(rnd() * 3)], side = Math.floor(rnd() * 3), u = (rnd() * 2 - 1) * t[0] * 0.9, y = lerp(t[1], t[2], 0.3 + rnd() * 0.4);
    const [x, z] = side === 0 ? [u, t[0] + 1] : side === 1 ? [-t[0] - 1, u] : [t[0] + 1, u];
    glow(x, y, z, k, 5, 14 + rnd() * 16, '#ff8a3a');
  }
  const glows = makeGlowPoints(U, glowPts, NL);
  scene.add(glows);

  // smoke rising from the Temple
  const smokeMat = new THREE.ShaderMaterial({
    vertexShader: SMOKE_VERT, fragmentShader: SMOKE_FRAG, transparent: true, depthWrite: false,
    uniforms: { uTime: U.time, uH: U.H, uAmt: { value: 0 }, uFire: U.fire, uLight: U.light, uFireCol: { value: FIRE } },
  });
  {
    const per = 220, n = SMOKE.length * per, src = new Float32Array(n * 3), seed = new Float32Array(n * 2);
    SMOKE.forEach(([x, y, z], s) => { for (let k = 0; k < per; k++) { const j = s * per + k; src.set([x + (rnd() - 0.5) * 18, y, z + (rnd() - 0.5) * 18], j * 3); seed.set([rnd(), rnd()], j * 2); } });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aSrc', new THREE.BufferAttribute(src, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 2));
    const smoke = new THREE.Points(g, smokeMat);
    smoke.frustumCulled = false;
    smoke.renderOrder = 5;
    scene.add(smoke);
  }

  // ================================================================ people
  const personGeo = merge([new THREE.CylinderGeometry(0.17, 0.3, 1.42, 7).translate(0, 0.71, 0), ball(V(0, 1.56, 0), 0.115, 0.115, 0.115, 8)]);
  const ROBES = ['#d9c9a6', '#b89a6a', '#8a6a44', '#e8e0cc', '#6a5238', '#4a5a7a', '#8c2f39'];
  const walkers = [];
  for (let i = 0; i < 170; i++) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    walkers.push({ x: (Math.random() * 2 - 1) * (WAY - 6), z: Math.random(), v: dir * (1.1 + Math.random() * 0.6), q: new THREE.Quaternion().setFromAxisAngle(UP, dir > 0 ? 0 : Math.PI) });
  }
  const standers = [];
  const group = (cx, cz, y, n) => { for (let k = 0; k < n; k++) standers.push([cx + (Math.random() - 0.5) * 6, y, cz + (Math.random() - 0.5) * 6, Math.random() * 6.28]); };
  for (let k = 0; k < 14; k++) group((Math.random() * 2 - 1) * 200, TZ0 + 30 + Math.random() * 60, TY, 2 + (Math.random() * 4 | 0));
  for (let k = 0; k < 22; k++) { const s = Math.random() < 0.5 ? -1 : 1; group(s * (164 + Math.random() * 34), 560 + Math.random() * 620, 0, 2 + (Math.random() * 4 | 0)); }
  const people = new THREE.InstancedMesh(personGeo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), walkers.length + standers.length);
  {
    const m4 = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion();
    for (let i = 0; i < people.count; i++) people.setColorAt(i, c.set(ROBES[(Math.random() * ROBES.length) | 0]));
    standers.forEach(([x, y, z, a], j) => people.setMatrixAt(walkers.length + j, m4.compose(V(x, y, z), q.setFromAxisAngle(UP, a), V(1, 0.94 + Math.random() * 0.12, 1))));
  }
  people.frustumCulled = false;
  // Temple Guards in tan robes and masks, either side of the doorway
  const guardGeo = merge([
    new THREE.CylinderGeometry(0.2, 0.36, 1.55, 8).translate(0, 0.78, 0), ball(V(0, 1.68, 0), 0.13, 0.15, 0.13, 8),
    new THREE.CylinderGeometry(0.02, 0.02, 2.4, 6).rotateZ(Math.PI / 2).translate(0, 1.1, 0.25),
  ], -1, [new THREE.Color('#cdb88e'), new THREE.Color('#f2efe6'), new THREE.Color('#e8c040')]);
  const guards = new THREE.InstancedMesh(guardGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), 6);
  [-36, -30, -26, 26, 30, 36].forEach((x, i) => guards.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, TY, GZ1 + 5 + (i % 3) * 2)));
  scene.add(people, guards);

  // the clone troopers, and the dark figure who leads them
  const troops = new THREE.InstancedMesh(trooperGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.05, emissive: '#3a3c42' }), COLS * ROWS);
  troops.frustumCulled = false;
  troops.visible = false;
  const leader = new THREE.Mesh(merge([new THREE.CylinderGeometry(0.22, 0.42, 1.7, 10).translate(0, 0.85, 0), ball(V(0, 1.8, 0), 0.17, 0.19, 0.17, 10)]), new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.5 }));
  leader.visible = false;
  scene.add(troops, leader);

  // ================================================================ the city
  const towerList = [];
  const laneX = [860, 900, 990], laneZ = [-720, 1650];
  for (let i = 0; i < 640; i++) {
    const a = rnd() * Math.PI * 2, r = 1 + Math.pow(rnd(), 0.9) * 2.4;
    const x = Math.cos(a) * 980 * r, z = 390 + Math.sin(a) * 1180 * r;
    if (inPlaza(x, z, 110) || inVista(x, z) || Math.hypot(x, z - 390) > 3300) continue;
    if (laneX.some((lx) => Math.abs(Math.abs(x) - lx) < 55) || laneZ.some((lz) => Math.abs(z - lz) < 55)) continue;
    if (Math.abs(Math.hypot(x, z) - 1180) < 80) continue;
    pushTower(towerList, rnd, x, z, clamp((r - 1.1) / 1.4, 0, 1));
  }
  scene.add(makeSkyline(U, towerList, rnd));
  const lanes = [];
  for (const s of [-1, 1]) lanes.push([0, s * 860, 240, s * 44], [0, s * 900, 262, -s * 40], [0, s * 990, 330, s * 56]);
  lanes.push([1, -720, 300, 50], [1, -720, 322, -46], [1, 1650, 270, 44], [1, 1650, 292, -50], [2, 1180, 440, 40], [2, 1180, 470, -42]);
  const { speeders, trails } = makeSkylanes(U, lanes);
  scene.add(speeders, trails);

  // ================================================================ state
  const tmpA = V(0, 0, 0), tmpB = V(0, 0, 0), look = V(0, 0, 0), S1 = V(1, 1, 1), M4 = new THREE.Matrix4();
  const back = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI);
  let shadowDirty = true, kicked = false;
  let march = null, fire = 0, fireGoal = 0, smoke = 0, smokeGoal = 0, crowd = 1, crowdGoal = 1, tok = 0;
  let walk = null, yawOff = 0, pitchOff = 0, lastLook = -10;

  function readout() {
    if (walk || march) return;
    app.readout(fireGoal ? 'Order 66 · the Temple burns' : `Four statues at the top of the steps, the Four Masters on the pylons · ${day.name()}`);
  }
  function cycleHour() {
    day.set((day.goal + 1) % 3);
    app.sound.chime(day.goal === 2 ? 0 : day.goal === 1 ? 2 : 4, 220, 0.1);
    app.toast(['Afternoon. The sun on the Temple’s face.', 'Sunset. The spires catch the last of the light.', 'Night. The Temple keeps its lamps lit.'][day.goal], 2.6);
    readout();
  }

  // ---------------------------------------------------------------- Order 66
  function startMarch() {
    if (march) return;
    if (fireGoal) { clearSmoke(); return; }
    const my = ++tok;
    march = { s: MARCH_S0, beat: 0, at: 'way', tok: my };
    troops.visible = leader.visible = true;
    crowdGoal = 0;
    if (day.hour < 1.8) day.set(2, 0.3);
    app.action('march', { verb: 'Marching…' });
    app.toast('Order 66. The clone troopers march on the Jedi Temple.', 3.2);
    app.readout(`${COLS * ROWS} clone troopers on the Processional Way`);
  }
  function clearSmoke() {
    fireGoal = 0; smokeGoal = 0; crowdGoal = 1;
    app.action('march', { verb: 'Order 66' });
    app.toast('The smoke clears.', 2);
    app.sound.tone({ freq: 98, to: 73, dur: 2.4, gain: 0.06, type: 'triangle', wet: 0.5 });
    readout();
  }
  function stepMarch(dt) {
    const zone = MARCH_Z - march.s > SZ1 ? 'way' : MARCH_Z - march.s > TZ1 ? 'steps' : 'terrace';
    march.s += dt * (zone === 'way' ? 24 : zone === 'steps' ? 12 : 18);
    if (zone !== march.at) {
      march.at = zone;
      app.readout(zone === 'steps' ? 'Up the ceremonial staircase' : 'Past the Warrior Masters and the Sage Masters');
    }
    // the beat of boots
    march.beat += dt;
    if (march.beat > 0.42) {
      march.beat = 0;
      app.sound.tone({ freq: 72, to: 44, dur: 0.16, gain: 0.07, type: 'triangle' });
      app.sound.noise({ dur: 0.08, gain: 0.05, from: 2400, to: 900, q: 1.2, attack: 0.005 });
    }
    const zOf = (s) => MARCH_Z - s;
    const place = (s, x, m, i) => {
      const z = zOf(s);
      const inside = z < GZ1 ? 0 : Math.min(1, (z - GZ1) / 6);
      const lane = z < PYL.z + 30 ? x * clamp((z - GZ1) / 40, 0.5, 1) : x;   // close up to pass the doorway
      const y = stairY(z) + Math.abs(Math.sin(s * 1.4 + i)) * 0.06;
      return m.compose(tmpB.set(lane, y, z), back, S1.setScalar(Math.max(0.001, s < 0 ? 0 : inside)));
    };
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) troops.setMatrixAt(r * COLS + c, place(march.s - 10 - r * 3, (c - (COLS - 1) / 2) * 3.1, M4, r * COLS + c));
    troops.instanceMatrix.needsUpdate = true;
    place(march.s, 0, M4, 0).decompose(leader.position, leader.quaternion, leader.scale);
    if (!march.burning && zOf(march.s) < GZ1 + 2) {
      march.burning = true;
      fireGoal = 1; smokeGoal = 1;
      app.sound.boom(0.7);
      app.sound.noise({ dur: 6, gain: 0.12, from: 600, to: 200, type: 'lowpass', q: 0.4, attack: 1.5 });
      app.toast('The Temple burns.', 2.6);
      app.readout('Order 66 · the Temple burns');
    }
    if (zOf(march.s - 10 - ROWS * 3) < GZ1 - 4) {                   // the last row is inside
      march = null;
      troops.visible = leader.visible = false;
      app.action('march', { verb: 'Let the smoke clear' });
      readout();
    }
  }

  // ---------------------------------------------------------------- cameras
  function fitView() { app.rig.fit = Math.min(app.rig.fit, app.camera.aspect < 1 ? 1.3 : 1); }
  function orbitView(snap) {
    app.rig.enabled = true;
    app.rig.set({ target: VIEW.target, theta: VIEW.theta, phi: VIEW.phi, radius: VIEW.radius, snap, auto: 0, minPhi: 0.35, maxPhi: 1.5, minRadius: 120, maxRadius: 1300, damping: 3, minY: 3 });
    fitView();
  }
  function orbitPos(out) {
    const r = VIEW.radius * app.rig.fit, sp = Math.sin(VIEW.phi);
    return out.set(VIEW.target.x + r * sp * Math.sin(VIEW.theta), VIEW.target.y + r * Math.cos(VIEW.phi), VIEW.target.z + r * sp * Math.cos(VIEW.theta));
  }
  // the orbit view stays in front of the Temple, sways gently when left alone, and stops short of the towers
  function holdOrbit(t, dt) {
    const rig = app.rig;
    if (rig.idle > 4 && !app.reduced) rig.goalTheta += (0.3 * Math.sin(t * 0.045) - rig.goalTheta) * (1 - Math.exp(-dt * 0.08));
    rig.goalTheta = clamp(rig.goalTheta, -1.2, 1.2);
    const c = app.camera.position, T = rig.target;
    let k = 1;
    for (let i = 0; i < 24 && !camClear(T.x + (c.x - T.x) * k, T.z + (c.z - T.z) * k); i++) k *= 0.94;
    if (k < 1) c.set(T.x + (c.x - T.x) * k, T.y + (c.y - T.y) * k, T.z + (c.z - T.z) * k);
  }

  function startWalk() {
    if (walk) return;
    walk = { phase: 'way', t: 0, said: 0 };
    yawOff = pitchOff = 0;
    app.rig.enabled = false;
    app.action('walk', { verb: 'Stop' });
    app.fold();
    app.sound.whoosh(1.2, true);
    app.readout('The Processional Way');
  }
  function stopWalk() {
    if (!walk) return;
    walk = null;
    const cam = app.camera.position, fwd = app.camera.getWorldDirection(tmpA);
    const target = tmpB.copy(cam).addScaledVector(fwd, 160);
    const off = cam.clone().sub(target), r = off.length();
    app.rig.enabled = true;
    app.rig.set({ target, theta: Math.atan2(off.x, off.z), phi: Math.acos(clamp(off.y / r, -1, 1)), radius: r / app.rig.fit, snap: true });
    orbitView(false);
    app.action('walk', { verb: 'Climb the steps' });
    readout();
  }
  const EYE = 3.6;
  function walkCamera(dt) {
    const cam = app.camera;
    walk.t += dt;
    if (app.time - lastLook > 2.5) { yawOff *= Math.exp(-dt * 1.2); pitchOff *= Math.exp(-dt * 1.2); }
    let z, y, pitch;
    const P = walk.phase;
    if (P === 'way') {
      const k = clamp(walk.t / 9, 0, 1), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      z = lerp(WZ1 - 20, SZ1 + 6, e);
      pitch = lerp(0.1, 0.24, smooth(800, SZ1, z));
      if (k >= 1) { walk.phase = 'steps'; walk.t = 0; app.readout('Up the ceremonial staircase'); }
    } else if (P === 'steps') {
      const k = clamp(walk.t / 7, 0, 1);
      z = lerp(SZ1 + 6, TZ1 + 4, k);
      pitch = 0.24 + 0.08 * k;
      if (z < TZ1 + 30 && !walk.said) { walk.said = 1; app.readout('At the top of the steps: two Warrior Masters and two Sage Masters'); app.sound.pipe(130.8, { dur: 3, gain: 0.06 }); app.sound.pipe(196, { dur: 3, gain: 0.04, delay: 0.3 }); }
      if (k >= 1) { walk.phase = 'gate'; walk.t = 0; }
    } else if (P === 'gate') {
      const k = clamp(walk.t / 3.5, 0, 1);
      z = lerp(TZ1 + 4, SZ + 6, 1 - Math.pow(1 - k, 3));
      pitch = lerp(0.32, 0.42, k);
      if (k >= 1) { walk.phase = 'look'; walk.t = 0; app.readout('The Four Masters, carved into the pylons'); app.sound.chime(0, 98, 0.12); app.sound.chime(4, 98, 0.08, 0.3); }
    } else if (P === 'look') {
      z = SZ + 6;
      pitch = 0.42 + 0.42 * smooth(0, 2.6, walk.t);
      if (walk.t > 2.8) {
        walk.phase = 'crane'; walk.t = 0;
        walk.from = cam.position.clone(); walk.to = orbitPos(V(0, 0, 0));
        walk.lookFrom = cam.position.clone().add(cam.getWorldDirection(tmpA).multiplyScalar(80));
        app.readout('Up the face of the Temple to its spires');
      }
    }
    if (walk.phase === 'crane') {
      const k = clamp(walk.t / 7, 0, 1), e = k * k * (3 - 2 * k), a = 1 - e;
      const ctrl = V(0, 330, 470);
      cam.position.set(0, 0, 0).addScaledVector(walk.from, a * a).addScaledVector(ctrl, 2 * a * e).addScaledVector(walk.to, e * e);
      look.copy(walk.lookFrom).lerp(VIEW.target, smooth(0, 0.85, e));
      cam.lookAt(look);
      if (k >= 1) { walk = null; orbitView(true); app.action('walk', { verb: 'Climb the steps' }); readout(); }
      return;
    }
    y = stairY(z) + EYE;
    cam.position.set(0, y, z);
    const p = pitch + pitchOff;
    look.set(Math.sin(yawOff) * -Math.cos(p), Math.sin(p), -Math.cos(yawOff) * Math.cos(p)).add(cam.position);
    cam.lookAt(look);
  }

  // ---------------------------------------------------------------- actions
  const actions = [
    { id: 'march', verb: 'Order 66', how: 'Tap · Space', kind: 'tap', key: ' ', down() { startMarch(); } },
    { id: 'walk', verb: 'Climb the steps', how: 'Tap · W', kind: 'tap', key: 'w', down() { walk ? stopWalk() : startWalk(); } },
    { id: 'hour', verb: 'Change the hour', how: 'Tap · H', kind: 'tap', key: 'h', down() { cycleHour(); } },
  ];

  return {
    scene,
    actions,
    enter() {
      app.camera.near = 0.5; app.camera.far = 9000; app.camera.updateProjectionMatrix();
      renderer.shadowMap.autoUpdate = false;
      shadowDirty = true;
      walk = null;
      orbitView(true);
      app.action('march', { verb: march ? 'Marching…' : fireGoal ? 'Let the smoke clear' : 'Order 66' });
      readout();
    },
    leave() {
      walk = null;
      app.camera.near = 0.1; app.camera.far = 3000; app.camera.updateProjectionMatrix();
      renderer.shadowMap.autoUpdate = true;
      app.rig.enabled = true;
      app.sound.stopWind();
    },
    dispose() { renderer.shadowMap.autoUpdate = true; },
    resize() { fitView(); },
    onPointerDown() {
      if (!walk || walk.phase === 'crane') return false;
      lastLook = app.time;
      return true;
    },
    onPointerMove(e, ndc, d) {
      yawOff = clamp(yawOff + d.dx * 0.004, -1.3, 1.3);
      pitchOff = clamp(pitchOff + d.dy * 0.004, -0.5, 0.7);
      lastLook = app.time;
    },
    onTap(ndc) {
      if (walk) return;
      const hit = app.pick(ndc, figures)[0];
      if (!hit) return;
      const mi = hit.object.userData.master, kind = hit.object.userData.kinds[hit.instanceId];
      const M = MASTERS[mi];
      app.readout(kind === 'statue'
        ? `${M.name} · one of two at the top of the steps`
        : 'One of the Four Masters, founders of the Temple, carved into a pylon');
      app.sound.chime(mi * 2, 130.8, 0.1);
    },
    async demo(cue) {
      cue.say('The road to the Jedi Temple.', 3);
      if (!(await cue.wait(3.2))) return;
      if (fireGoal) { cue.press('march'); if (!(await cue.wait(4))) return; }
      cue.press('march');
      if (!(await cue.until(() => fire > 0.6, 40))) return;
      await cue.wait(6);
    },

    update(dt, t) {
      U.time.value = t;
      U.H.value = app.height * app.px * 0.5;
      if (day.changing && !march && Math.floor(t * 2) !== Math.floor((t - dt) * 2)) readout();
      if (day.update(dt)) shadowDirty = true;
      if (shadowDirty) { renderer.shadowMap.needsUpdate = true; shadowDirty = false; }

      // fire and smoke
      fire += (fireGoal - fire) * (1 - Math.exp(-dt * (fireGoal ? 0.8 : 0.5)));
      smoke += (smokeGoal - smoke) * (1 - Math.exp(-dt * (smokeGoal ? 0.5 : 0.35)));
      const flick = 0.85 + 0.1 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 19.1);
      U.fire.value = fire * flick;
      smokeMat.uniforms.uAmt.value = smoke;
      fireLight.intensity = fire * flick * 2.2;
      templeMat.emissive.setRGB(1, 0.85, 0.64).lerp(FIRE, fire);
      templeMat.emissiveIntensity = env.night * 0.55 + fire * flick * 1.4;
      doorMat.color.setRGB(1, 0.8, 0.55).multiplyScalar(0.02 + env.night * 0.16).lerp(EMBER, fire);
      if (fire > 0.01) doorMat.color.multiplyScalar(1 + fire * 2.2 * flick);
      U.fx.value = env.night * 0.05 * (1 - fire) + fire * flick * 0.7;
      for (const l of floods) l.intensity = env.night * 0.9 * (1 - 0.5 * fire);
      U.upGain.value = 0.08 + 0.72 * env.night;
      U.upCol.value.setRGB(1, 0.84, 0.63).lerp(FIRE, fire * 0.8).multiplyScalar(1.15);

      // people leave the Way while the troopers march, and come back once the smoke clears
      crowd += (crowdGoal - crowd) * (1 - Math.exp(-dt * 2));
      people.visible = guards.visible = crowd > 0.05;
      if (people.visible) {
        const zA = SZ1 + 8, L = WZ1 - zA - 6;
        for (let i = 0; i < walkers.length; i++) {
          const w = walkers[i];
          const zz = zA + (((w.z * L + t * w.v) % L) + L) % L;
          const k = Math.min(1, (zz - zA) / 6, (zA + L - zz) / 6) * crowd;
          S1.setScalar(Math.max(0.001, k));
          people.setMatrixAt(i, M4.compose(tmpB.set(w.x, 0.3, zz), w.q, S1));
        }
        people.instanceMatrix.needsUpdate = true;
      }
      if (march) stepMarch(dt);

      if (walk) walkCamera(dt);
      else if (app.rig.enabled) holdOrbit(t, dt);
      if (walk && walk.phase === 'way') { app.fovKick = 4 * Math.sin(clamp(walk.t / 9, 0, 1) * Math.PI); kicked = true; }
      else if (kicked) { app.fovKick = 0; kicked = false; }

      if (!app.sound.windNodes && app.sound.ready) app.sound.startWind();
      app.sound.setWind(0.06 + fire * 0.18 + (walk && walk.phase === 'way' ? 0.12 : 0));
      sky.position.copy(app.camera.position);
    },
  };
}
