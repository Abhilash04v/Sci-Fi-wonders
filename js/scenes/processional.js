// The Processional Way: the broad avenue and ceremonial staircase that lead to the Jedi Temple on Coruscant.
// Two Warrior Masters and two Sage Masters stand at the top of the steps; the Four Masters are carved on the entrance pylons.
// Here the Way, the stairs, the forecourt and the Great Hall beyond the doors are lined with bronzium statues,
// every one lit from its foot.
import * as THREE from 'three';
import { V, UP, mulberry32, merge, ball, buildFigure, canvas, texOf, speckle, plazaCanvas, lawnCanvas, patchUplight } from '../core/sculpt.js';
import { cityUniforms, makeSkyDome, makeDayCycle, pushTower, makeSkyline, makeSkylanes, makeGlowPoints, makeUplightBeams, makeLightPools } from '../core/citysky.js';

export const meta = {
  id: 'processional',
  name: 'The Processional Way',
  tag: 'The statue-lined road to the Jedi Temple',
  blurb: 'A broad avenue that ends in a ceremonial staircase up to the Jedi Temple. Statues of two Warrior Masters and two Sage Masters stand at the top of the steps, the Temple’s enormous entrance pylons are carved with the Four Masters who founded it, and beyond the doors the Great Hall is a forest of pillars and sculpture. On the night of Order 66, Darth Vader led the clone troopers up this way.',
  legend: true,
  screen: 2005,
  isNew: true,
  accent: '#dcae74',
  hint: 'Climb the steps and walk into the Great Hall, or watch the clone troopers march on the Temple. Tap a statue to see who it shows.',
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
const SZ = TZ1 - 14;                              // the four statues stand near the top step
const SPIRE = 330;                                // the central spire, above its plinth
const HW = 56, HB = -160, HF = 252, HC = 104;     // the Great Hall: half width, back wall, front wall, ceiling
// Eight sculpted Jedi. The first four are the Masters: Warrior, Sage, Sage, Warrior.
const VARIANTS = [
  { name: 'Warrior Master', pose: 'saber', hat: 'hood', drape: 'mantle', belt: true, seed: 3301 },
  { name: 'Sage Master', pose: 'folded', hat: 'hood', drape: 'capelet', belt: false, seed: 3417 },
  { name: 'Sage Master', pose: 'holocron', hat: 'hoodDown', drape: null, belt: true, seed: 3529 },
  { name: 'Warrior Master', pose: 'salute', hat: 'hoodDown', drape: 'mantle', belt: true, seed: 3643 },
  { pose: 'staff', hat: 'bare', drape: 'mantle', belt: true, seed: 3761 },
  { pose: 'oath', hat: 'hood', drape: 'capelet', belt: true, seed: 3877 },
  { pose: 'tablet', hat: 'hoodDown', drape: null, belt: true, seed: 3989 },
  { pose: 'welcome', hat: 'hood', drape: 'mantle', belt: false, seed: 4093 },
];
const WHO = {
  way: 'A Jedi of old in bronzium \u00b7 one of eighteen lining the Way',
  stairs: 'A guardian of the steps \u00b7 one of twenty-four on the balustrades',
  six: 'One of six towering bronzium statues before the entrance',
  hall: 'A Jedi hero in the Great Hall',
  colossus: 'A Jedi Master before the rose window, at the end of the Great Hall',
  relief: 'One of the Four Masters, founders of the Temple, carved into a pylon',
};
const PLAZA = { x: 770, z0: -540, z1: 1320 };
const inPlaza = (x, z, m = 0) => Math.abs(x) < PLAZA.x + m && z > PLAZA.z0 - m && z < PLAZA.z1 + m;
const inVista = (x, z) => Math.abs(x) < 430 && z > 1250;
const camClear = (x, z) => inPlaza(x, z, 70) || (Math.abs(x) < 340 && z > 1100);
const VIEW = { target: V(0, 130, 420), theta: 0, phi: 1.49, radius: 880 };   // straight down the Way, the statues converging on the Temple
const yawTo = (dx, dz) => Math.atan2(dx, dz);   // the turn that faces a figure (built facing +z) along (dx, dz)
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

/** One bay of the Great Hall's wall, 26 m wide and 62 m tall: dark coursed stone, and high up a lancet of stained glass. */
function hallWallCanvases(rnd) {
  const W = 256, H = 512, [c, g] = canvas(W, H), [e, ge] = canvas(W, H);
  const PAL = ['#2a5cb8', '#e0a432', '#b8322c', '#3a9054', '#7a40a8', '#e6d6a0', '#2a8a9a', '#2a5cb8'];
  g.fillStyle = '#2c2620'; g.fillRect(0, 0, W, H);
  for (let row = 0; row < 32; row++) for (let x = (row % 2) * 16 - 16; x < W; x += 32) {
    g.fillStyle = `hsl(32, ${12 + rnd() * 6}%, ${27 + rnd() * 7}%)`;
    g.fillRect(x + 1, row * 16 + 1, 30, 14);
  }
  g.fillStyle = '#211c17'; g.fillRect(0, 0, 16, H); g.fillRect(W - 16, 0, 16, H);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  const x0 = 66, x1 = 190, yTop = 22, yBot = 262, mid = (x0 + x1) / 2;
  const lancet = (ctx) => {
    ctx.beginPath(); ctx.moveTo(x0, yBot); ctx.lineTo(x0, yTop + 62);
    ctx.quadraticCurveTo(x0, yTop + 4, mid, yTop); ctx.quadraticCurveTo(x1, yTop + 4, x1, yTop + 62); ctx.lineTo(x1, yBot); ctx.closePath();
  };
  g.fillStyle = '#15110d'; g.save(); g.translate(0, 0); lancet(g); g.lineWidth = 10; g.strokeStyle = '#3d342a'; g.stroke(); g.restore();
  const cells = [];
  for (let y = yTop; y < yBot; y += 11) for (let x = x0; x < x1; x += 11) cells.push([x, y, PAL[(rnd() * PAL.length) | 0], 0.75 + rnd() * 0.5]);
  for (const [ctx, glass] of [[g, false], [ge, true]]) {
    ctx.save(); lancet(ctx); ctx.clip();
    ctx.fillStyle = '#100c09'; ctx.fillRect(x0, yTop, x1 - x0, yBot - yTop);
    for (const [x, y, col, k] of cells) { ctx.globalAlpha = glass ? k * 0.9 : 0.7; ctx.fillStyle = col; ctx.fillRect(x + 1, y + 1, 9, 9); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#100c09';
    for (const x of [x0 + 41, x1 - 41]) ctx.fillRect(x - 2, yTop, 4, yBot - yTop);   // stone mullions
    for (let y = yTop + 70; y < yBot; y += 64) ctx.fillRect(x0, y - 2, x1 - x0, 4);
    ctx.restore();
  }
  return [c, e];
}

/** The Great Hall's end wall, 112 m by 62 m: a great rose window of stained glass above a dark stone wall. */
function roseCanvases(rnd) {
  const W = 1024, H = 568, [c, g] = canvas(W, H), [e, ge] = canvas(W, H);
  g.fillStyle = '#2a241e'; g.fillRect(0, 0, W, H);
  for (let row = 0; row < 36; row++) for (let x = (row % 2) * 24 - 24; x < W; x += 48) {
    g.fillStyle = `hsl(32, ${12 + rnd() * 6}%, ${26 + rnd() * 7}%)`;
    g.fillRect(x + 1, row * 16 + 1, 46, 14);
  }
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  const cx = W / 2, cy = 200, R = 190;
  const PAL = ['#2a5cb8', '#e0a432', '#b8322c', '#3a9054', '#7a40a8', '#e6d6a0', '#2a8a9a'];
  const rings = [[0, 40, 1], [40, 92, 8], [92, 146, 16], [146, R, 24]];
  const segs = rings.map(([r0, r1, n]) => Array.from({ length: n }, () => [PAL[(rnd() * PAL.length) | 0], PAL[(rnd() * PAL.length) | 0]]));
  for (const [ctx, glass] of [[g, false], [ge, true]]) {
    ctx.fillStyle = '#120e0b'; ctx.beginPath(); ctx.arc(cx, cy, R + 14, 0, Math.PI * 2); ctx.fill();
    rings.forEach(([r0, r1, n], ri) => {
      for (let k = 0; k < n; k++) {
        const a0 = (k / n) * Math.PI * 2 - Math.PI / 2, a1 = ((k + 1) / n) * Math.PI * 2 - Math.PI / 2;
        for (let half = 0; half < 2; half++) {
          const ra = half ? (r0 + r1) / 2 : r0, rb = half ? r1 : (r0 + r1) / 2;
          ctx.fillStyle = segs[ri][k][half]; ctx.globalAlpha = glass ? 0.95 : 0.75;
          ctx.beginPath(); ctx.arc(cx, cy, rb - 2, a0 + 0.02, a1 - 0.02); ctx.arc(cx, cy, Math.max(0.1, ra + 2), a1 - 0.02, a0 + 0.02, true); ctx.closePath(); ctx.fill();
        }
      }
    });
    ctx.globalAlpha = 1;
  }
  return [c, e];
}

/** The Great Hall's floor, its full 112 m width by 26 m: dark polished stone, a pale runner down the middle edged in gold. */
function marbleCanvas(rnd) {
  const [c, g] = canvas(1024, 256);
  const X = (u) => 512 + u * (1024 / 112);
  g.fillStyle = '#1b1713'; g.fillRect(0, 0, 1024, 256);
  for (let x = 0; x < 1024; x += 128) for (let y = 0; y < 256; y += 128) { g.fillStyle = `hsl(28, 14%, ${13 + rnd() * 5}%)`; g.fillRect(x + 2, y + 2, 124, 124); }
  for (let k = 0; k < 40; k++) {                     // faint veins
    g.strokeStyle = `rgba(200,180,150,${0.04 + rnd() * 0.05})`; g.lineWidth = 1 + rnd();
    g.beginPath(); let x = rnd() * 1024, y = rnd() * 256; g.moveTo(x, y);
    for (let j = 0; j < 6; j++) { x += (rnd() - 0.5) * 120; y += (rnd() - 0.5) * 60; g.lineTo(x, y); }
    g.stroke();
  }
  g.fillStyle = '#6a5a46'; g.fillRect(X(-9), 0, X(9) - X(-9), 256);
  for (let y = 0; y < 256; y += 64) { g.fillStyle = `hsl(34, 18%, ${36 + rnd() * 5}%)`; g.fillRect(X(-8.4), y + 2, X(8.4) - X(-8.4), 60); }
  g.fillStyle = '#c69a52'; g.fillRect(X(-9) - 2, 0, 4, 256); g.fillRect(X(9) - 2, 0, 4, 256);
  speckle(g, 1024, 256, 6000, rnd, 0.04);
  return c;
}

/** The Great Hall's ceiling, 13 m square: deep coffers. */
function cofferCanvas() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#1c1814'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#2c251e'; g.fillRect(18, 18, 220, 220);
  g.fillStyle = '#120f0c'; g.fillRect(40, 40, 176, 176);
  g.fillStyle = '#3a3026'; g.fillRect(0, 0, 256, 8); g.fillRect(0, 0, 8, 256);
  return c;
}

/** A soft environment for the bronzium to reflect: warm horizon, deep sky above, dark ground. */
function bronzeEnv(renderer) {
  const sc = new THREE.Scene();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; void main(){ float y = normalize(vD).y;
      vec3 hor = vec3(1.0, 0.78, 0.52), top = vec3(0.32, 0.42, 0.62), low = vec3(0.12, 0.09, 0.07);
      vec3 c = y > 0.0 ? mix(hor, top, pow(y, 0.6)) : mix(hor * 0.5, low, pow(-y, 0.5));
      gl_FragColor = vec4(c, 1.0); }`,
  }));
  sc.add(mesh);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(sc, 0.04);
  pm.dispose(); mesh.geometry.dispose(); mesh.material.dispose();
  return rt;
}

/** A pedestal one unit wide and one tall: plinth, step, die, cornice and cap. Scaled to each statue. */
function pedestalGeo() {
  const b = (w, h, y) => new THREE.BoxGeometry(w, h, w).translate(0, y + h / 2, 0);
  return merge([b(1.16, 0.12, 0), b(1.02, 0.1, 0.12), b(0.86, 0.6, 0.22), b(1.04, 0.08, 0.82), b(0.94, 0.1, 0.9)]);
}

/** A pillar of the Great Hall: base, shaft and capital, standing on y = 0 and reaching HC - TY. */
function pillarGeo() {
  const H = HC - TY;
  return merge([
    new THREE.BoxGeometry(11, 3, 11).translate(0, 1.5, 0), new THREE.CylinderGeometry(4.6, 4.9, 2.5, 24).translate(0, 4.25, 0),
    new THREE.CylinderGeometry(3.6, 4.1, H - 12, 24).translate(0, 5.5 + (H - 12) / 2, 0),
    new THREE.CylinderGeometry(5.6, 3.7, 3.5, 24).translate(0, H - 6.5 + 1.75, 0), new THREE.BoxGeometry(12, 3, 12).translate(0, H - 1.5, 0),
  ]);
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
  // ---- every statue, in the order its light comes on: the Way, the stairs, the forecourt, the pylons, the hall
  const plan = [];
  const add$ = (group, v, x, y, z, h, yaw, pw, ph, detail, gap = 4) => plan.push({ group, v, x, y, z, h, yaw, pw, ph, detail, gap });
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) add$('way', (k * 2 + (s > 0 ? 1 : 0)) % 8, s * 86, 0.6, SZ1 + 44 + k * 64, 28, yawTo(-s, 0), 12, 11, 0.55, 5);
  for (let k = 0; k < 12; k++) for (const s of [-1, 1]) { const z = TZ1 + 3 + 12 * k; add$('stairs', (k + (s > 0 ? 4 : 0)) % 8, s * (SW + 7), stairY(z) + 3.2, z, 13, 0, 7, 2, 0.5, 1.5); }
  [[-115, 0], [-40, 1], [40, 2], [115, 3]].forEach(([x, v]) => add$('top', v, x, TY, SZ, 44, 0, 16, 10, 1, 4));
  [[-215, 4], [-150, 5], [-75, 6], [75, 7], [150, 5], [215, 4]].forEach(([x, v]) => add$('six', v, x, TY, 338, 54, 0, 18, 8, 1, 4));
  const RELIEF0 = plan.length;
  PXS.forEach((x, i) => plan.push({ group: 'relief', v: i % 4, x, y: TY + 12, z: PYL.z + PYL.d / 2, h: 92, yaw: 0, detail: 1 }));
  const HALL0 = plan.length;
  for (let k = 0; k < 14; k++) for (const s of [-1, 1]) add$('hall', (k + (s > 0 ? 3 : 0)) % 8, s * 47, TY, HF - 33 - 26 * k, 22, yawTo(-s, 0), 9, 4, 0.5, 3);
  add$('colossus', 4, 0, TY, HB + 26, 42, 0, 20, 6, 1, 5);
  const NL = plan.length;
  const STATUE_COUNT = plan.filter((p) => p.group !== 'relief').length;
  const U = Object.assign(cityUniforms(NL), { upGain: { value: 0 }, upCol: { value: new THREE.Color('#ffd6a0') } });
  // when night falls the lights come on in a wave, from the far end of the Way up to the Temple and into the hall
  const delay = plan.map((p, i) => (i >= HALL0 ? 5.6 + (HF - p.z) / 110 : (WZ1 - p.z) / 170));
  const envRT = bronzeEnv(renderer);
  const FIRE = new THREE.Color('#ff6a22');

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
    const l = new THREE.SpotLight('#ffe0b8', 0, 0, 0.3, 0.7, 0);
    l.position.set(s * 560, 4, 760);                 // from wide on the plaza, aimed high, so the statues keep their own light
    l.target.position.set(s * 60, 230, 40);
    scene.add(l, l.target);
    return l;
  });
  const fireLight = new THREE.PointLight('#ff7a30', 0, 520, 0);
  fireLight.position.set(0, 70, 330);
  scene.add(fireLight);
  const day = makeDayCycle({ scene, renderer, U, sun, hemi, turn: 2.45 });
  day.jump(2);                                      // the Temple is at its grandest after dark: start at night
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
      for (let z = SZ1 + 12; z <= WZ1; z += 32) lampList.push([s * (WAY + 7), z]);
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
  for (const [i, [hw, y0, y1]] of TIERS.entries()) {
    if (i !== 1) { add(boxUV(hw * 2, y1 - y0, hw * 2, 24).translate(0, (y0 + y1) / 2, 0)); continue; }
    // the second tier is built around the Great Hall: two wings, a back block, and jambs either side of the doorway
    const h = y1 - y0, yc = (y0 + y1) / 2, piece = (x0, x1, z0, z1) => add(boxUV(x1 - x0, h, z1 - z0, 24).translate((x0 + x1) / 2, yc, (z0 + z1) / 2));
    piece(-hw, -HW, -hw, hw); piece(HW, hw, -hw, hw); piece(-HW, HW, -hw, HB); piece(-HW, -DW, HF, hw); piece(DW, HW, HF, hw);
    add(boxUV(HW * 2, 0.6, hw - 232, 24).translate(0, y1 + 0.3, (hw + 232) / 2));   // roof over the hall's front, where tier three stops short
  }
  // the terrace, the gatehouse with its doorway, and the entablature the pylons carry
  add(boxUV(THW * 2, TY, TZ1 - TZ0, 64).translate(0, TY / 2, (TZ0 + TZ1) / 2), new THREE.MeshStandardMaterial({ map: texOf(plazaCanvas(rnd), { aniso }), color: '#efe2c8', roughness: 0.82 }), false);
  for (const s of [-1, 1]) add(boxUV(212 - DW, GH - TY, GZ1 - GZ0, 24).translate(s * (DW + 212) / 2, (TY + GH) / 2, (GZ0 + GZ1) / 2));
  add(boxUV(DW * 2, GH - DH, GZ1 - GZ0, 24).translate(0, (DH + GH) / 2, (GZ0 + GZ1) / 2));
  add(boxUV(438, 18, 24, 24).translate(0, TY + PYL.h + 9, PYL.z + 1));
  add(new THREE.BoxGeometry(446, 4, 28).translate(0, TY + PYL.h + 20, PYL.z + 1), stone);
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

  // ================================================================ the Great Hall
  {
    const len = HF - HB, zc = (HF + HB) / 2, hh = HC - TY;
    const [wc, we] = hallWallCanvases(rnd);
    const wallMat = new THREE.MeshStandardMaterial({ map: texOf(wc, { repeat: [len / 26, 1], aniso }), emissiveMap: texOf(we, { repeat: [len / 26, 1], aniso }), emissive: '#ffffff', emissiveIntensity: 1, roughness: 0.85 });
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(len, hh).rotateY(-s * Math.PI / 2).translate(s * (HW - 0.08), TY + hh / 2, zc), wallMat);
      w.receiveShadow = true;
      temple.add(w);
      const front = new THREE.Mesh(new THREE.PlaneGeometry(HW - DW, hh).rotateY(Math.PI).translate(s * (HW + DW) / 2, TY + hh / 2, HF - 0.08), wallMat);
      temple.add(front);
    }
    const [rc, re] = roseCanvases(rnd);
    const roseMat = new THREE.MeshStandardMaterial({ map: texOf(rc), emissiveMap: texOf(re), emissive: '#ffffff', emissiveIntensity: 1.2, roughness: 0.85 });
    temple.add(new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, hh).translate(0, TY + hh / 2, HB + 0.08), roseMat));
    const floorMat = new THREE.MeshStandardMaterial({ map: texOf(marbleCanvas(rnd), { repeat: [1, len / 26], aniso }), color: '#9a948c', roughness: 0.3, metalness: 0.1, envMap: envRT.texture, envMapIntensity: 0.1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, len).rotateX(-Math.PI / 2).translate(0, TY + 0.04, zc), floorMat);
    floor.receiveShadow = true;
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, len).rotateX(Math.PI / 2).translate(0, HC - 0.1, zc), new THREE.MeshStandardMaterial({ map: texOf(cofferCanvas(), { repeat: [HW * 2 / 13, len / 13], aniso }), roughness: 0.9 }));
    temple.add(floor, ceil);
    const cols = [];
    for (let z = HF - 20; z > HB + 20; z -= 26) for (const s of [-1, 1]) cols.push([s * 34, z]);
    const pillars = new THREE.InstancedMesh(pillarGeo(), new THREE.MeshStandardMaterial({ color: '#5e5244', roughness: 0.55, metalness: 0.05, envMap: envRT.texture, envMapIntensity: 0.25 }), cols.length);
    const m4 = new THREE.Matrix4();
    cols.forEach(([x, z], i) => pillars.setMatrixAt(i, m4.makeTranslation(x, TY, z)));
    pillars.receiveShadow = true;
    temple.add(pillars);
    temple.userData.hall = { wallMat, roseMat };
  }
  const hallLight = new THREE.PointLight('#ffd2a0', 0, 230, 0);
  hallLight.position.set(0, 88, 60);
  scene.add(hallLight);

  // ================================================================ the statues: bronzium on pedestals, and the Four Masters in stone
  const bronze = new THREE.MeshStandardMaterial({ color: '#b48550', metalness: 0.62, roughness: 0.38, envMap: envRT.texture, envMapIntensity: 0.9, side: THREE.DoubleSide });
  patchUplight(bronze, U, 1, 'processional-bronze', NL, { top: 0.12, foot: 1.6 });   // bright at the feet, falling into shadow toward the head
  const carved = new THREE.MeshStandardMaterial({ color: '#e0d2b6', roughness: 0.72, side: THREE.DoubleSide });
  patchUplight(carved, U, 1, 'processional-carved', NL, { top: 0.15, foot: 1.5 });
  const pedMat = new THREE.MeshStandardMaterial({ color: '#4c443b', roughness: 0.45, metalness: 0.1 });
  patchUplight(pedMat, U, 1, 'processional-ped', NL, { top: 0.5, foot: 1.6 });
  const pylons = new THREE.InstancedMesh(pylonGeo(), new THREE.MeshStandardMaterial({ color: '#cdb994', roughness: 0.78 }), PXS.length);
  pylons.castShadow = pylons.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  PXS.forEach((x, i) => pylons.setMatrixAt(i, m4.makeTranslation(x, TY, PYL.z)));
  scene.add(pylons);
  const figures = [];
  const glowPts = [];
  const glow = (x, y, z, idx, kind, size, col) => { const c = new THREE.Color(col); glowPts.push(x, y, z, idx, kind, size, c.r, c.g, c.b); };
  const beamList = [], poolList = [];
  {
    // one instanced mesh per sculpture, material and level of detail
    const sets = new Map();
    plan.forEach((p, i) => {
      const relief = p.group === 'relief';
      const key = `${relief ? 'c' : 'b'}|${p.v}|${p.detail}`;
      if (!sets.has(key)) sets.set(key, { relief, v: p.v, detail: p.detail, list: [] });
      sets.get(key).list.push(i);
    });
    for (const set of sets.values()) {
      const V0 = VARIANTS[set.v];
      const { geo } = buildFigure({ seed: V0.seed, pose: V0.pose, hat: V0.hat, drape: V0.drape, belt: V0.belt, detail: set.detail });
      geo.setAttribute('aIdx', new THREE.InstancedBufferAttribute(new Float32Array(set.list), 1));
      const mesh = new THREE.InstancedMesh(geo, set.relief ? carved : bronze, set.list.length);
      set.list.forEach((i, k) => {
        const p = plan[i];
        const scl = p.group === 'relief' ? V(PYL.w * 0.9 / 0.42, p.h, 26) : V(p.h, p.h, p.h);
        mesh.setMatrixAt(k, m4.compose(V(p.x, p.y + (p.ph ?? 0), p.z), q.setFromAxisAngle(UP, p.yaw), scl));
      });
      mesh.castShadow = set.list.some((i) => plan[i].group !== 'hall' && plan[i].group !== 'colossus');   // nothing outside sees the hall's shadows
      mesh.receiveShadow = true;
      mesh.userData.who = set.list.map((i) => plan[i]);
      figures.push(mesh);
      scene.add(mesh);
    }
    // pedestals, floodlight fixtures and their beams
    const standing = plan.map((p, i) => [p, i]).filter(([p]) => p.group !== 'relief');
    const pg = pedestalGeo();
    pg.setAttribute('aIdx', new THREE.InstancedBufferAttribute(new Float32Array(standing.map(([, i]) => i)), 1));
    const peds = new THREE.InstancedMesh(pg, pedMat, standing.length);
    const f = V(0, 0, 0);
    standing.forEach(([p, i], k) => {
      q.setFromAxisAngle(UP, p.yaw);
      peds.setMatrixAt(k, m4.compose(V(p.x, p.y, p.z), q, V(p.pw, p.ph, p.pw)));
      f.set(Math.sin(p.yaw), 0, Math.cos(p.yaw));
      const fix = V(p.x, p.y, p.z).addScaledVector(f, p.pw * 0.58 + p.gap);
      fix.y = p.group === 'stairs' ? stairY(fix.z) + 3.5 : p.y + 0.4;
      const aim = V(p.x, p.y + p.ph + p.h * 0.55, p.z).addScaledVector(f, p.h * 0.08);
      glow(fix.x, fix.y, fix.z, i, 0, Math.max(3.5, p.h * 0.2), '#ffdcaa');
      beamList.push({ from: fix, to: fix.clone().lerp(aim, 1.25), idx: i, s: p.h / 44 });
      const mid = V(p.x, 0, p.z).addScaledVector(f, p.pw * 0.5 + p.gap * 0.4);
      poolList.push({ x: mid.x, y: fix.y - 0.35, z: mid.z, r: p.pw * 0.75 + p.gap, idx: i });
    });
    peds.castShadow = peds.receiveShadow = true;
    scene.add(peds);
    // the carvings are washed from fixtures at the foot of each pylon
    PXS.forEach((x, k) => { glow(x, TY + 0.5, PYL.z + 12, RELIEF0 + k, 0, 7, '#ffdcaa'); poolList.push({ x, y: TY, z: PYL.z + 12, r: 14, idx: RELIEF0 + k }); });
  }
  const beams = makeUplightBeams(U, beamList, NL);
  const pools = makeLightPools(U, poolList, NL);
  scene.add(beams, pools);

  // ================================================================ lights: lamps, floodlights, the door, the fires
  for (const [x, z] of lampList) glow(x, 18.8, z, 0, 1, 5, '#ffdcae');
  for (let u = -300; u <= 300; u += 15) {           // lamps around the Temple's footing, and on the landing platforms
    glow(u, 1.2, -302, 0, 1, 3, '#d6e6ff');
    for (const s of [-1, 1]) { glow(s * 302, 1.2, u, 0, 1, 3, '#d6e6ff'); if (Math.abs(u) > THW + 6) glow(u, 1.2, 302, 0, 1, 3, '#d6e6ff'); }
  }
  for (const s of [-1, 1]) for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; glow(s * 300 + Math.sin(a) * 44, 30.8, 520 + Math.cos(a) * 44, 0, 1, 3.4, '#9fd0ff'); }
  glow(0, (TY + DH) / 2, GZ0 + 4, 0, 3, 70, '#ffcf8f');
  for (const z of [180, 80, -20, -110]) glow((rnd() - 0.5) * 40, TY + 6, z, 0, 5, 40, '#ff7a2c');   // fire in the Great Hall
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
  const lit = new Float32Array(NL), litGoal = new Float32Array(NL);
  const wave = { on: false, at: 0 };

  function readout() {
    if (walk || march) return;
    app.readout(fireGoal ? 'Order 66 · the Temple burns' : `${STATUE_COUNT} statues, and the Four Masters carved on twelve pylons · ${day.name()}`);
  }
  // the floodlights at the statues' feet come on after sunset, one after another up the Way and into the hall
  function stepLights(t, dt) {
    const want = env.night > 0.3;
    if (want !== wave.on) {
      wave.on = want; wave.at = t + (want ? 0.8 : 0);
      if (want && !walk && !march) app.toast('The lights at the statues\u2019 feet come on, from the far end of the Way to the Great Hall.', 3.2);
    }
    for (let i = 0; i < NL; i++) {
      const g = wave.on ? (t - wave.at > delay[i] ? 1 : litGoal[i]) : 0;
      if (g > litGoal[i] && plan[i].group === 'way' && plan[i].x < 0) app.sound.chime(Math.round((plan[i].z - SZ1) / 64) % 8, 196, 0.07);
      if (g > litGoal[i] && plan[i].group === 'colossus') { app.sound.pipe(98, { dur: 4, gain: 0.07 }); app.sound.pipe(146.8, { dur: 4, gain: 0.05, delay: 0.25 }); }
      litGoal[i] = g;
      lit[i] += (litGoal[i] - lit[i]) * (1 - Math.exp(-dt * (litGoal[i] > lit[i] ? 4 : 2.5)));
      U.lit.value[i] = lit[i] * (plan[i].group === 'relief' ? 0.42 : 1);   // pale stone needs less light than bronzium
    }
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
      const inside = z < 205 ? 0 : Math.min(1, (z - 205) / 8);
      const lane = z < PYL.z + 30 ? x * clamp((z - GZ0) / 70, 0.42, 1) : x;   // close up to pass the doorway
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
    if (zOf(march.s - 10 - ROWS * 3) < 200) {                        // the last row is inside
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
      if (walk.t > 2.8) { walk.phase = 'enter'; walk.t = 0; app.readout('Through the doors'); app.sound.whoosh(1.6, false); }
    } else if (P === 'enter') {
      const k = clamp(walk.t / 6, 0, 1), e = k * k * (3 - 2 * k);
      z = lerp(SZ + 6, HF - 22, e);
      pitch = lerp(0.84, 0.1, smooth(0, 0.7, k));
      if (k >= 1) { walk.phase = 'hall'; walk.t = 0; walk.said = 0; app.readout('The Great Hall: enormous pillars, and statues of Jedi heroes'); app.sound.pipe(65.4, { dur: 5, gain: 0.07 }); }
    } else if (P === 'hall') {
      const k = clamp(walk.t / 12, 0, 1), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      z = lerp(HF - 22, HB + 74, e);
      pitch = lerp(0.1, 0.2, k);
      if (k > 0.45 && walk.said === 0) { walk.said = 1; app.readout('Stained glass high in every bay'); }
      if (k > 0.8 && walk.said === 1) { walk.said = 2; app.readout('A Jedi Master before the rose window'); app.sound.chime(0, 130.8, 0.1); app.sound.chime(4, 130.8, 0.07, 0.4); }
      if (walk.t > 14) {
        walk = null;
        app.flash(0.85, 1.3, '#fff0d8');
        orbitView(true);
        app.action('walk', { verb: 'Climb the steps' });
        readout();
        return;
      }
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
      wave.on = false; lit.fill(0); litGoal.fill(0);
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
    dispose() { renderer.shadowMap.autoUpdate = true; envRT.dispose(); },
    resize() { fitView(); },
    onPointerDown() {
      if (!walk) return false;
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
      const p = hit.object.userData.who[hit.instanceId];
      app.readout(p.group === 'top' ? `${VARIANTS[p.v].name} \u00b7 one of two at the top of the steps` : WHO[p.group]);
      app.sound.chime(p.v, 130.8, 0.1);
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
      U.fx.value = env.night * 0.05 * (1 - fire) + fire * flick * 0.7;
      for (const l of floods) l.intensity = env.night * 0.6 * (1 - 0.5 * fire);
      U.upGain.value = 0.15 + 0.85 * env.night;
      U.upCol.value.setRGB(1, 0.84, 0.63).lerp(FIRE, fire * 0.8).multiplyScalar(1.5);
      stepLights(t, dt);
      beams.material.uniforms.uAmt.value = 0.06 + 0.5 * env.night;
      pools.material.uniforms.uAmt.value = 0.1 + 0.9 * env.night;
      bronze.envMapIntensity = 0.2 + 0.8 * (1 - env.night);
      const { wallMat, roseMat } = temple.userData.hall;
      wallMat.emissiveIntensity = (0.35 + 0.9 * (1 - env.night)) * (1 + fire * flick * 0.6);
      roseMat.emissiveIntensity = (0.5 + 1.1 * (1 - env.night)) * (1 + fire * flick * 0.4);
      wallMat.emissive.setRGB(1, 1, 1).lerp(FIRE, fire * 0.5); roseMat.emissive.copy(wallMat.emissive);
      hallLight.color.setRGB(1, 0.82, 0.62).lerp(FIRE, fire);
      hallLight.intensity = 0.12 + 0.18 * env.night + fire * flick * 1.2;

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
