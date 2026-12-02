// The Avenue of the Core Founders: the processional way across Coruscant's Senate Plaza.
// Twenty-two colossi, one for each world that founded the Republic, line the road to the Great Door of the Senate.
import * as THREE from 'three';
import { NOISE } from '../core/glsl.js';

export const meta = {
  id: 'founders',
  name: 'The Avenue of the Core Founders',
  tag: 'The road to the Galactic Senate',
  blurb: 'Twenty-two worlds founded the Republic, and each one has a colossus here. Their statues line the processional way across Coruscant’s Senate Plaza, between the Garden of Justice and the Garden of Equality, to the durasteel Great Door of the Senate dome.',
  legend: true,
  screen: 1999,
  isNew: true,
  accent: '#f1e2c2',
  hint: 'Light the founders at nightfall, or tap one to light it alone. Approach the Senate and the Great Door opens.',
  bloom: { strength: 0.6, radius: 0.55, threshold: 0.86 },
  scrim: 0.6,
  drone: 58.27,
};

// ---------------------------------------------------------------- layout (one unit is about a metre)
const FOUNDERS = 22, PAIRS = 11;
const Z_FAR = 1020, DZ = 68;              // pair k stands at Z_FAR - k * DZ; pair 0 greets you at the entrance
const AX = 50;                             // the statues stand this far either side of the centre line
const CW = 64, CY = 1.5;                   // half width and height of the raised causeway
const CZ0 = 240, CZ1 = 1100;               // the causeway runs from under the Senate terrace out to here
const PED = 30, STAT = 44;                 // pedestal and statue heights
const TERRACE = 8;                         // the terrace the Senate stands on
const DOOR_Z = 212, DOOR_W = 22, DOOR_H = 36;
const DOME_R = 250, DOME_H = 110, DOME_C = 120;   // the dome: widest radius, half height, height of its waist
const PX0 = 650, PZ0 = 870, PZC = 330;     // the plaza: an oval, centred a little in front of the Senate
const inPlaza = (x, z, k = 1) => (x / (PX0 * k)) ** 2 + ((z - PZC) / (PZ0 * k)) ** 2 < 1;
const inVista = (x, z) => Math.abs(x) < 400 && z > 1100;   // the city keeps a clear view down the avenue's axis
const camClear = (x, z) => inPlaza(x, z, 1.1) || (Math.abs(x) < 330 && z > 1000);
const START_Z = 1112, STOP_Z = 262, GLIDE = 15, CRANE = 6.5;
const VIEW = { target: new THREE.Vector3(0, 42, 470), theta: 0, phi: 1.42, radius: 700 };
const GX = 206, POOL = 13;                 // the gardens' long pools

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pairZ = (k) => Z_FAR - k * DZ;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- the light through the day
// Keyed by "hour": 0 afternoon, 1 sunset, 1.5 dusk, 2 night. el/az place the sun in degrees and radians.
const HOURS = [
  { h: 0, el: 34, az: -2.15, zen: '#2a62bc', hor: '#b2cbe4', sun: '#fff0dc', sunI: 2.9, sky: '#c0d6f0', gnd: '#8c7e6c', hemi: 1.1, fogD: 0.00024, glow: '#000000', night: 0, exp: 1.0 },
  { h: 1, el: 3.2, az: -2.62, zen: '#283f7c', hor: '#ffae6e', sun: '#ff9c4c', sunI: 2.5, sky: '#ffc49c', gnd: '#6e4c3a', hemi: 0.85, fogD: 0.0003, glow: '#000000', night: 0.12, exp: 1.06 },
  { h: 1.5, el: -6, az: -2.75, zen: '#131a46', hor: '#8e5272', sun: '#ff5a3a', sunI: 0.55, sky: '#6a5c94', gnd: '#3e2a36', hemi: 0.7, fogD: 0.00038, glow: '#2a141c', night: 0.7, exp: 1.18 },
  { h: 2, el: -24, az: -2.75, zen: '#03061a', hor: '#191a36', sun: '#8a9cd0', sunI: 0.4, sky: '#26305a', gnd: '#3a2018', hemi: 0.55, fogD: 0.00034, glow: '#46281a', night: 1, exp: 1.3 },
].map((k) => {
  const o = { ...k };
  for (const n of ['zen', 'hor', 'sun', 'sky', 'gnd', 'glow']) o[n] = new THREE.Color(k[n]);
  return o;
});
const HOUR_NAMES = ['Afternoon', 'Sunset', 'Night'];
const MOON = V(0.42, 0.62, 0.66).normalize();

// ---------------------------------------------------------------- shaders
const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const SKY_FRAG = /* glsl */ `
varying vec3 vDir;
uniform vec3 uZenith, uHorizon, uGlow, uSunDir, uSunCol, uMoonDir;
uniform float uNight, uSunVis, uTime;
${NOISE}
float hash3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main(){
  vec3 d = normalize(vDir);
  float y = d.y, yy = max(y, 0.0);
  vec3 col = mix(uHorizon, uZenith, pow(yy, 0.55));
  col += uGlow * exp(-yy * 9.0);
  float sd = max(dot(d, uSunDir), 0.0);
  col += uSunCol * (pow(sd, 5.0) * 0.32 + pow(sd, 40.0) * 0.6);
  if (y > 0.0) {
    // a thin high deck of cloud, sunlit by day and lit orange from below by the city at night
    vec2 p = d.xz / (y + 0.1);
    float n = fbm3(vec3(p * 0.8 + vec2(uTime * 0.006, 0.0), 2.0)) * 0.5 + 0.5;
    float c = smoothstep(0.5, 0.82, n) * smoothstep(0.0, 0.18, y) * (1.0 - 0.5 * smoothstep(0.5, 1.0, y));
    vec3 cc = mix(uHorizon * 1.04 + uZenith * 0.12, uSunCol * 0.85 + uHorizon * 0.3, pow(sd, 3.0));
    cc = mix(cc, uGlow * 2.6 + uZenith * 1.2, uNight);
    col = mix(col, cc, c * 0.65);
    vec3 sp = d * 180.0, cell = floor(sp);
    float st = step(0.986, hash3(cell)) * (1.0 - smoothstep(0.0, 0.45, length(fract(sp) - 0.5)));
    col += vec3(0.85, 0.9, 1.0) * st * uNight * smoothstep(0.08, 0.4, y) * (0.4 + hash3(cell + 3.0)) * (1.0 - c);
    float m = dot(d, uMoonDir);
    col += vec3(0.95, 0.92, 0.85) * (smoothstep(0.99935, 0.9996, m) * 1.4 + pow(max(m, 0.0), 160.0) * 0.1) * uNight;
  }
  col += uSunCol * pow(sd, 1400.0) * 30.0 * uSunVis;
  if (y < 0.0) col = uHorizon + uGlow;
  gl_FragColor = vec4(col, 1.0);
}
`;

const TOWER_VERT = /* glsl */ `
attribute float aSeed;
varying vec3 vWP;
varying vec3 vLocal;
varying vec3 vN;
varying float vSeed;
void main(){
  vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vWP = wp.xyz;
  vLocal = position * sc;
  vN = normal;
  vSeed = aSeed;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;
const TOWER_FRAG = /* glsl */ `
varying vec3 vWP;
varying vec3 vLocal;
varying vec3 vN;
varying float vSeed;
uniform vec3 uSunDir, uSunCol, uSky, uFog, uGlow;
uniform float uNight, uFogK, uTime;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec3 N = normalize(vN);
  vec2 uv = abs(N.x) > 0.5 ? vec2(vLocal.z, vLocal.y) : vec2(vLocal.x, vLocal.y);
  vec2 q = uv / vec2(3.4, 4.4);
  vec2 cell = floor(q), f = fract(q);
  float frame = step(0.22, f.x) * step(f.x, 0.78) * step(0.28, f.y) * step(f.y, 0.72);
  float band = h21(vec2(cell.y, vSeed * 17.0 + N.x * 3.0 + N.z * 5.0));
  float on = step(0.9 - 0.12 * uNight, h21(cell + vSeed * 91.0 + N.x * 13.0 + N.z * 29.0)) * step(0.3, band);
  float aa = clamp(max(fwidth(q.x), fwidth(q.y)), 0.0, 1.0);
  float win = mix(frame * on, 0.03 + 0.02 * uNight, smoothstep(0.25, 0.9, aa));
  float glass = mix(frame, 0.55, smoothstep(0.3, 1.0, aa));
  vec3 wall = vSeed < 0.33 ? vec3(0.2, 0.22, 0.26) : vSeed < 0.7 ? vec3(0.45, 0.47, 0.51) : vec3(0.66, 0.6, 0.52);
  float ribs = 0.9 + 0.1 * step(0.5, fract(uv.x / 9.0));
  vec3 col = wall * ribs * (uSunCol * max(dot(N, uSunDir), 0.0) * 0.5 + uSky * 0.42);
  col = mix(col, uSky * 0.5 + uSunCol * 0.04, glass * 0.3 * (1.0 - uNight));
  vec3 warm = mix(vec3(1.0, 0.76, 0.46), vec3(0.62, 0.8, 1.0), step(0.82, vSeed));
  col *= 1.0 - 0.6 * uNight;
  col += warm * win * uNight * 1.25;
  if (N.y > 0.5) {
    col = wall * 0.25 * (uSky * 0.5 + uSunCol * 0.3);
    float blink = step(0.5, fract(uTime * 0.6 + vSeed * 5.0));
    col += vec3(1.0, 0.16, 0.1) * step(0.7, vSeed) * blink * uNight * 3.0 * (1.0 - smoothstep(1.0, 3.0, length(vLocal.xz)));
  }
  float dist = length(vWP - cameraPosition);
  float fog = 1.0 - exp(-pow(dist * uFogK, 2.0));
  float low = smoothstep(-30.0, -560.0, vWP.y);
  col = mix(col, uFog + uGlow * (0.4 + low), clamp(max(fog, low * 0.96), 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
}
`;

const LANE = /* glsl */ `
attribute vec4 aLane;    // kind (0 along z, 1 along x, 2 a ring), offset or radius, height, speed
attribute float aPhase;
uniform float uTime;
vec3 lanePos(out vec3 f){
  float s = aPhase * 4000.0 + uTime * aLane.w;
  float dir = sign(aLane.w);
  if (aLane.x < 0.5) { f = vec3(0.0, 0.0, dir); return vec3(aLane.y, aLane.z, mod(s, 4000.0) - 1600.0); }
  if (aLane.x < 1.5) { f = vec3(dir, 0.0, 0.0); return vec3(mod(s, 4000.0) - 2000.0, aLane.z, aLane.y); }
  float ang = s / aLane.y;
  f = vec3(-sin(ang), 0.0, cos(ang)) * dir;
  return vec3(cos(ang) * aLane.y, aLane.z, sin(ang) * aLane.y);
}
`;
const SPEEDER_VERT = /* glsl */ `
${LANE}
uniform vec3 uSunDir, uSunCol, uSky;
uniform float uNight, uFogK;
varying vec3 vCol;
varying float vFog;
void main(){
  vec3 f;
  vec3 base = lanePos(f);
  vec3 r = normalize(cross(f, vec3(0.0, 1.0, 0.0)));
  vec3 p = base + r * position.x + vec3(0.0, position.y, 0.0) + f * position.z;
  vec3 n = normalize(r * normal.x + vec3(0.0, normal.y, 0.0) + f * normal.z);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vec3 paint = mix(vec3(0.55, 0.56, 0.6), vec3(0.78, 0.6, 0.32), step(0.7, fract(aPhase * 7.3)));
  paint = mix(paint, vec3(0.62, 0.16, 0.12), step(0.9, fract(aPhase * 3.1)));
  vCol = paint * (uSunCol * max(dot(n, uSunDir), 0.0) * 0.6 + uSky * 0.4) * (1.0 - 0.8 * uNight);
  vCol += (position.z > 2.4 ? vec3(1.0, 0.92, 0.8) : position.z < -2.4 ? vec3(1.0, 0.2, 0.1) : vec3(0.0)) * uNight * 2.0;
  vFog = 1.0 - exp(-pow(length(mv.xyz) * uFogK, 2.0));
}
`;
const SPEEDER_FRAG = /* glsl */ `
uniform vec3 uFog;
varying vec3 vCol;
varying float vFog;
void main(){ gl_FragColor = vec4(mix(vCol, uFog, vFog), 1.0); }
`;
const TRAIL_VERT = /* glsl */ `
${LANE}
uniform float uNight, uFogK, uH;
varying vec3 vCol;
void main(){
  vec3 f;
  vec3 p = lanePos(f);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(16.0 * projectionMatrix[1][1] * uH / -mv.z, 1.0, 22.0);
  float fog = exp(-pow(length(mv.xyz) * uFogK, 2.0));
  vCol = mix(vec3(1.0, 0.86, 0.66), vec3(1.0, 0.3, 0.18), step(0.5, fract(aPhase * 11.0))) * uNight * fog * 1.3;
}
`;

const GLOW_VERT = /* glsl */ `
attribute float aIdx;
attribute float aKind;
attribute float aSize;
attribute vec3 aCol;
uniform float uLit[${FOUNDERS}];
uniform float uNight, uTime, uH, uDoor;
varying vec3 vCol;
void main(){
  float on;
  int i = int(aIdx + 0.5);
  if (aKind < 0.5) on = uLit[i] * (0.3 + 0.7 * uNight);
  else if (aKind < 1.5) on = uNight;
  else if (aKind < 2.5) on = uLit[i] * (0.75 + 0.25 * sin(uTime * 11.0 + aIdx * 5.0)) * (0.45 + 0.55 * uNight);
  else if (aKind < 3.5) on = uDoor;
  else on = uNight * step(0.55, fract(uTime * 0.55));
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = on > 0.001 ? clamp(aSize * projectionMatrix[1][1] * uH / -mv.z, 1.0, 256.0) : 0.0;
  vCol = aCol * on;
}
`;
const GLOW_FRAG = /* glsl */ `
varying vec3 vCol;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = 1.0 - smoothstep(0.0, 0.5, d);
  gl_FragColor = vec4(vCol * (a * a * 0.8 + pow(a, 8.0) * 1.5), 1.0);
}
`;

const BEAM_VERT = /* glsl */ `
attribute float aIdx;
uniform float uLit[${FOUNDERS}];
varying float vY;
varying float vLit;
varying float vFace;
void main(){
  vY = position.y;
  vLit = uLit[int(aIdx + 0.5)];
  mat4 m = modelMatrix * instanceMatrix;
  vec4 wp = m * vec4(position, 1.0);
  vec3 n = normalize(mat3(m) * normal);
  vFace = abs(dot(n, normalize(cameraPosition - wp.xyz)));
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;
const BEAM_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uAmt;
varying float vY;
varying float vLit;
varying float vFace;
void main(){
  float a = pow(1.0 - vY, 1.7) * smoothstep(0.0, 0.05, vY) * pow(vFace, 2.2) * vLit * uAmt;
  gl_FragColor = vec4(uColor * a, 1.0);
}
`;

const PLAQUE_VERT = /* glsl */ `
attribute float aIdx;
uniform float uLit[${FOUNDERS}];
varying vec2 vUv;
varying float vIdx;
varying float vLit;
void main(){
  vUv = uv; vIdx = aIdx; vLit = uLit[int(aIdx + 0.5)];
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
}
`;
const PLAQUE_FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec3 uStone, uGold, uLight;
uniform float uNight;
varying vec2 vUv;
varying float vIdx;
varying float vLit;
void main(){
  vec2 c = vec2(mod(vIdx, 8.0), floor(vIdx / 8.0));
  vec2 uv = vec2((c.x + vUv.x) / 8.0, 1.0 - (c.y + 1.0 - vUv.y) / 8.0);
  float m = texture2D(uAtlas, uv).r;
  vec3 col = mix(uStone * uLight, uGold * (uLight * 1.2 + 0.05), m);
  col += uGold * m * vLit * (0.5 + 2.2 * uNight);
  gl_FragColor = vec4(col, 1.0);
}
`;

const WATER_VERT = /* glsl */ `
varying vec3 vWP;
void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }
`;
const WATER_FRAG = /* glsl */ `
varying vec3 vWP;
uniform vec3 uZenith, uHorizon, uSunDir, uSunCol, uFog, uGlow;
uniform float uFogK, uTime, uNight;
void main(){
  vec3 V = normalize(vWP - cameraPosition);
  vec2 p = vWP.xz;
  vec3 N = normalize(vec3(sin(p.x * 0.9 + uTime * 1.3) * 0.02 + sin(p.y * 0.37 - uTime * 0.9) * 0.025, 1.0,
                          cos(p.y * 0.71 + uTime * 1.1) * 0.025 + sin((p.x + p.y) * 0.5 + uTime) * 0.015));
  vec3 R = reflect(V, N);
  float y = max(R.y, 0.0);
  vec3 sky = mix(uHorizon, uZenith, pow(y, 0.55)) + uGlow * exp(-y * 9.0);
  float fres = 0.05 + 0.95 * pow(1.0 - max(dot(-V, N), 0.0), 5.0);
  vec3 col = mix(vec3(0.012, 0.03, 0.036) * (1.0 - 0.85 * uNight), sky, fres);
  col += uSunCol * pow(max(dot(R, uSunDir), 0.0), 600.0) * 8.0 * (1.0 - uNight);
  col += uGlow * 0.5 * fres * uNight;
  float dist = length(vWP - cameraPosition);
  col = mix(col, uFog, 1.0 - exp(-pow(dist * uFogK, 2.0)));
  gl_FragColor = vec4(col, 1.0);
}
`;

const FOUNT_VERT = /* glsl */ `
attribute vec4 aJet;    // x, z, phase, angle
uniform float uTime, uH, uNight;
uniform vec3 uLight;
varying vec3 vCol;
void main(){
  float T = 2.8;
  float tt = fract(uTime / T + aJet.z) * T;
  float spread = 0.4 + 2.2 * fract(aJet.z * 13.7);
  vec3 v0 = vec3(cos(aJet.w) * spread, 13.5 + fract(aJet.z * 7.1) * 1.5, sin(aJet.w) * spread);
  vec3 p = vec3(aJet.x, 1.45, aJet.y) + v0 * tt + vec3(0.0, -5.0 * tt * tt, 0.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(0.55 * projectionMatrix[1][1] * uH / -mv.z, 1.0, 10.0);
  vCol = (uLight * 0.5 + vec3(1.0, 0.82, 0.55) * uNight * 0.1) * (1.0 - smoothstep(0.75, 1.0, tt / T));
}
`;
const FOUNT_FRAG = /* glsl */ `
varying vec3 vCol;
void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vCol * (1.0 - smoothstep(0.1, 0.5, d)), 1.0); }
`;

// ---------------------------------------------------------------- geometry helpers
function merge(list, id = -1) {
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  let vo = 0, io = 0;
  for (const g of list) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, vo * 3);
    nrm.set(g.attributes.normal.array, vo * 3);
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[io + k] = a[k] + vo; io += a.length; }
    else { for (let k = 0; k < n; k++) idx[io + k] = vo + k; io += n; }
    vo += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  if (id >= 0) out.setAttribute('aIdx', new THREE.BufferAttribute(new Float32Array(nv).fill(id), 1));
  return out;
}
const orient = (g, a, b) => {
  const d = b.clone().sub(a).normalize();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
};
function limb(a, b, r) {
  const len = a.distanceTo(b);
  const g = new THREE.CapsuleGeometry(r, Math.max(0.0001, len), 3, 10);
  orient(g, a, b);
  return g;
}
function tube(a, b, r0, r1, seg = 12, open = false) {
  const g = new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), seg, 1, open);
  orient(g, a, b);
  return g;
}
function ball(c, rx, ry = rx, rz = rx, seg = 14) {
  return new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7))).scale(rx, ry, rz).translate(c.x, c.y, c.z);
}
/** A draped surface of revolution with an oval section and vertical folds. prof rows: [y, radius, fold]. */
function shell(prof, { segs = 56, depth = 0.62, seed = 0, a0 = Math.PI, a1 = Math.PI * 3, wx = 1 } = {}) {
  const rows = prof.length, cols = segs + 1;
  const pos = new Float32Array(rows * cols * 3);
  let o = 0;
  for (const [y, r, f] of prof) {
    for (let j = 0; j < cols; j++) {
      const a = a0 + (a1 - a0) * (j / segs);
      const k = 1 + f * (0.62 * Math.sin(a * 9 + seed) + 0.38 * Math.sin(a * 16 + seed * 2.7));
      pos[o++] = Math.sin(a) * r * k * wx; pos[o++] = y; pos[o++] = Math.cos(a) * r * k * depth;
    }
  }
  const idx = [];
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < segs; j++) {
    const a = i * cols + j, b = a + cols;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- the founders themselves
const ROBE = [
  [0.0, 0.205, 0.1], [0.025, 0.207, 0.1], [0.07, 0.199, 0.09], [0.15, 0.186, 0.08], [0.25, 0.173, 0.066],
  [0.35, 0.161, 0.05], [0.44, 0.151, 0.036], [0.51, 0.142, 0.024], [0.565, 0.134, 0.014], [0.62, 0.139, 0.01],
  [0.68, 0.147, 0.009], [0.73, 0.151, 0.007], [0.765, 0.147, 0.004], [0.79, 0.132, 0.002], [0.81, 0.104, 0],
  [0.828, 0.066, 0], [0.845, 0.042, 0], [0.87, 0.036, 0], [0.885, 0.034, 0],
];
const MANTLE = [
  [0.0, 0.232, 0.15], [0.1, 0.222, 0.14], [0.3, 0.198, 0.11], [0.5, 0.181, 0.08], [0.65, 0.175, 0.05],
  [0.74, 0.172, 0.025], [0.785, 0.16, 0.01], [0.81, 0.13, 0], [0.826, 0.1, 0],
];
const CAPELET = [[0.655, 0.192, 0.07], [0.7, 0.181, 0.05], [0.75, 0.17, 0.02], [0.785, 0.155, 0.005], [0.81, 0.124, 0], [0.832, 0.082, 0]];
const POSES = ['staff', 'orb', 'sword', 'torch', 'tablet', 'folded', 'welcome', 'oath'];
const HATS = ['bare', 'hood', 'crown', 'mitre', 'rays', 'circlet'];

function buildStatue(i) {
  const rnd = mulberry32(911 + i * 131);
  const pose = POSES[i % POSES.length], hat = HATS[(i * 5 + 1) % HATS.length];
  const wx = 0.95 + rnd() * 0.12, seed = rnd() * 6.28, foldK = 0.75 + rnd() * 0.5;
  const P = (prof) => prof.map(([y, r, f]) => [y, r, f * foldK]);
  const parts = [shell(P(ROBE), { segs: 64, depth: 0.62, seed, wx })];
  if (i % 3 === 0) parts.push(shell(P(MANTLE), { segs: 40, depth: 0.68, seed: seed + 1, wx, a0: Math.PI - 1.35, a1: Math.PI + 1.35 }));
  if (i % 3 === 1) parts.push(shell(P(CAPELET), { segs: 48, depth: 0.66, seed: seed + 2, wx }));
  if (i % 2 === 0) parts.push(new THREE.TorusGeometry(1, 0.075, 6, 40).rotateX(Math.PI / 2).scale(0.137 * wx, 0.137, 0.137 * 0.63).translate(0, 0.565, 0));

  const hy = 0.912;
  parts.push(ball(V(0, hy, 0.002), 0.05, 0.066, 0.056, 18));
  parts.push(ball(V(0, hy - 0.006, 0.053), 0.011, 0.019, 0.013, 8));          // the nose, so the face reads
  parts.push(ball(V(0, hy - 0.052, 0.03), 0.03, 0.018, 0.02, 10));            // the chin and jaw

  const shR = V(0.128 * wx, 0.758, -0.004), shL = V(-0.128 * wx, 0.758, -0.004);
  const arm = (sh, el, ha, sleeve = true) => {
    parts.push(limb(sh, el, 0.032));
    if (sleeve) {
      parts.push(tube(el, el.clone().lerp(ha, 0.86), 0.036, 0.062, 14, true));
      parts.push(limb(el, ha, 0.023));
    } else parts.push(limb(el, ha, 0.026));
    parts.push(ball(ha, 0.026));
  };
  const down = (s) => [V(s * 0.172 * wx, 0.6, 0.012), V(s * 0.178 * wx, 0.452, 0.04)];
  let torch = null;
  switch (pose) {
    case 'staff':
      arm(shR, V(0.18 * wx, 0.62, 0.04), V(0.21, 0.6, 0.15));
      arm(shL, V(-0.17 * wx, 0.6, 0.05), V(-0.05, 0.69, 0.1));
      parts.push(limb(V(0.21, 0.02, 0.15), V(0.21, 1.15, 0.15), 0.011));
      parts.push(new THREE.TorusGeometry(0.04, 0.008, 6, 20).translate(0.21, 1.2, 0.15));
      parts.push(ball(V(0.21, 1.2, 0.15), 0.018));
      break;
    case 'orb':
      arm(shR, V(0.17 * wx, 0.6, 0.05), V(0.055, 0.64, 0.16));
      arm(shL, V(-0.17 * wx, 0.6, 0.05), V(-0.055, 0.64, 0.16));
      parts.push(ball(V(0, 0.68, 0.175), 0.055, 0.055, 0.055, 18));
      parts.push(new THREE.TorusGeometry(0.075, 0.006, 6, 32).rotateX(1.2).rotateZ(0.3).translate(0, 0.68, 0.175));
      break;
    case 'sword':
      arm(shR, V(0.165 * wx, 0.59, 0.05), V(0.022, 0.565, 0.17));
      arm(shL, V(-0.165 * wx, 0.59, 0.05), V(-0.022, 0.565, 0.17));
      parts.push(ball(V(0, 0.595, 0.175), 0.018));
      parts.push(limb(V(0, 0.58, 0.175), V(0, 0.525, 0.175), 0.01));
      parts.push(new THREE.BoxGeometry(0.15, 0.016, 0.03).translate(0, 0.518, 0.175));
      parts.push(new THREE.BoxGeometry(0.036, 0.44, 0.009).translate(0, 0.29, 0.175));
      parts.push(new THREE.ConeGeometry(0.0255, 0.06, 4).rotateZ(Math.PI).rotateY(Math.PI / 4).scale(1, 1, 0.25).translate(0, 0.04, 0.175));
      break;
    case 'torch': {
      arm(shR, V(0.19 * wx, 0.9, 0.02), V(0.16, 1.07, 0.04), false);
      arm(shL, ...down(-1));
      parts.push(limb(V(0.16, 1.03, 0.04), V(0.16, 1.15, 0.04), 0.012));
      parts.push(new THREE.CylinderGeometry(0.038, 0.013, 0.05, 14).translate(0.16, 1.17, 0.04));
      torch = V(0.16, 1.21, 0.04);
      break;
    }
    case 'tablet':
      arm(shR, ...down(1));
      arm(shL, V(-0.165 * wx, 0.6, 0.04), V(-0.075, 0.655, 0.125));
      parts.push(new THREE.BoxGeometry(0.12, 0.16, 0.014).rotateX(-0.22).rotateZ(0.18).translate(-0.055, 0.685, 0.14));
      break;
    case 'folded':
      arm(shR, V(0.175 * wx, 0.6, 0.05), V(-0.03, 0.6, 0.125));
      arm(shL, V(-0.175 * wx, 0.6, 0.05), V(0.03, 0.59, 0.13));
      break;
    case 'welcome':
      arm(shR, V(0.175 * wx, 0.6, 0.05), V(0.19, 0.6, 0.2));
      arm(shL, V(-0.175 * wx, 0.6, 0.05), V(-0.19, 0.6, 0.2));
      parts.push(ball(V(0.195, 0.606, 0.225), 0.03, 0.01, 0.04), ball(V(-0.195, 0.606, 0.225), 0.03, 0.01, 0.04));
      break;
    case 'oath':
      arm(shR, V(0.18 * wx, 0.64, 0.06), V(0.19, 0.83, 0.1));
      parts.push(ball(V(0.19, 0.865, 0.1), 0.026, 0.042, 0.012));
      arm(shL, V(-0.172 * wx, 0.6, 0.02), V(-0.18, 0.47, 0.06));
      parts.push(tube(V(-0.18, 0.47, -0.02), V(-0.18, 0.47, 0.14), 0.018, 0.018, 12));
      break;
  }

  switch (hat) {
    case 'bare':
      parts.push(ball(V(0, hy + 0.028, -0.01), 0.046, 0.05, 0.05, 14));
      break;
    case 'hood':
      parts.push(new THREE.SphereGeometry(1, 26, 14, Math.PI / 2 + 0.8, Math.PI * 2 - 1.6, 0, 2.3).scale(0.073, 0.09, 0.078).translate(0, hy + 0.006, -0.014));
      break;
    case 'crown':
      parts.push(new THREE.TorusGeometry(0.054, 0.009, 6, 28).rotateX(Math.PI / 2).scale(1, 1, 1.08).translate(0, hy + 0.038, 0.002));
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        parts.push(new THREE.ConeGeometry(0.009, 0.045, 6).translate(Math.sin(a) * 0.054, hy + 0.064, Math.cos(a) * 0.058));
      }
      break;
    case 'mitre':
      parts.push(new THREE.CylinderGeometry(0.026, 0.049, 0.13, 18).translate(0, hy + 0.1, -0.004));
      parts.push(new THREE.TorusGeometry(0.05, 0.007, 6, 28).rotateX(Math.PI / 2).translate(0, hy + 0.04, 0));
      break;
    case 'rays':
      parts.push(new THREE.TorusGeometry(0.052, 0.007, 6, 28).rotateX(Math.PI / 2).translate(0, hy + 0.03, 0));
      for (let k = 0; k < 9; k++) {
        const a = -1.35 + (k / 8) * 2.7, d = V(Math.sin(a), Math.cos(a), 0);
        const base = V(0, hy + 0.01, -0.035).addScaledVector(d, 0.07);
        parts.push(tube(base, base.clone().addScaledVector(d, 0.09), 0.007, 0.0015, 5));
      }
      break;
    case 'circlet':
      parts.push(ball(V(0, hy + 0.03, -0.012), 0.047, 0.055, 0.052, 14));
      parts.push(new THREE.TorusGeometry(0.051, 0.006, 6, 28).rotateX(Math.PI / 2).translate(0, hy + 0.026, 0));
      parts.push(ball(V(0, hy + 0.03, 0.054), 0.012, 0.014, 0.008, 8));
      break;
  }
  return { geo: merge(parts, i), torch };
}

function buildPedestal() {
  const box = (w, h, d, y) => new THREE.BoxGeometry(w, h, d).translate(0, y + h / 2, 0);
  const p = [box(21, 1.6, 21, 0), box(19, 1.4, 19, 1.6), box(16.5, 4, 16.5, 3), box(12.4, 18.4, 12.4, 7)];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(new THREE.BoxGeometry(2.2, 18.4, 2.2).translate(sx * 6.1, 16.2, sz * 6.1));
  p.push(box(17.5, 1.6, 17.5, 25.4), box(16, 1.2, 16, 27), new THREE.CylinderGeometry(8.7, 9.2, 1.8, 40).translate(0, 29.1, 0));
  return merge(p);
}

// ---------------------------------------------------------------- painted surfaces
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function texOf(c, { repeat = [1, 1], aniso = 1, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function speckle(g, w, h, n, rnd, a = 0.05) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}

function plazaCanvas(rnd) {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#857d71'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = `hsl(36, ${7 + rnd() * 6}%, ${64 + rnd() * 9}%)`;
    g.fillRect(x * 64 + 1, y * 64 + 1, 62, 62);
  }
  speckle(g, 512, 512, 9000, rnd, 0.06);
  g.fillStyle = '#6f675c'; g.fillRect(0, 0, 512, 4); g.fillRect(0, 0, 4, 512);
  return c;
}

/** The causeway, one 32-unit length of its full 128-unit width: a map and its gold inlay. */
function pavingCanvases(rnd) {
  const [c, g] = canvas(1024, 256), [e, ge] = canvas(1024, 256);
  const X = (u) => 512 + u * 8;
  g.fillStyle = '#8b8377'; g.fillRect(0, 0, 1024, 256);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, 1024, 256);
  // the walkway: square slabs in running bond
  for (let row = 0; row < 4; row++) {
    const off = row % 2 ? 32 : 0;
    for (let x = X(-40) - off; x < X(40); x += 64) {
      const x0 = Math.max(X(-40), x), x1 = Math.min(X(40), x + 64);
      g.fillStyle = `hsl(37, ${9 + rnd() * 6}%, ${71 + rnd() * 8}%)`;
      g.fillRect(x0 + 1, row * 64 + 1, x1 - x0 - 2, 62);
    }
  }
  // the outer bands, where the founders stand
  for (const s of [-1, 1]) {
    for (let row = 0; row < 2; row++) for (let k = 0; k < 2; k++) {
      const a = s < 0 ? X(-64) + k * 96 : X(40) + k * 96;
      g.fillStyle = `hsl(30, 6%, ${50 + rnd() * 6}%)`;
      g.fillRect(a + 1, row * 128 + 1, 94, 126);
    }
  }
  g.fillStyle = '#5f594f'; g.fillRect(0, 0, 14, 256); g.fillRect(1010, 0, 14, 256);
  // the dark centre band
  for (let row = 0; row < 2; row++) {
    g.fillStyle = `hsl(250, 6%, ${26 + rnd() * 4}%)`;
    g.fillRect(X(-6) + 1, row * 128 + 1, 94, 126);
  }
  speckle(g, 1024, 256, 12000, rnd, 0.05);
  // gold inlay, painted into both the map and the glow
  const gold = (x, w, y = 0, h = 256) => {
    g.fillStyle = '#c9a35c'; g.fillRect(x, y, w, h);
    ge.fillStyle = '#ffffff'; ge.fillRect(x, y, w, h);
  };
  for (const s of [-1, 1]) { gold(X(s * 6) - 2, 4); gold(X(s * 8.2) - 1, 2); gold(X(s * 40) - 2, 4); }
  for (const ctx of [g, ge]) {
    ctx.fillStyle = ctx === g ? '#c9a35c' : '#ffffff';
    ctx.beginPath(); ctx.moveTo(512, 96); ctx.lineTo(548, 128); ctx.lineTo(512, 160); ctx.lineTo(476, 128); ctx.closePath(); ctx.fill();
    ctx.fillStyle = ctx === g ? '#3d3a42' : '#000';
    ctx.beginPath(); ctx.moveTo(512, 110); ctx.lineTo(532, 128); ctx.lineTo(512, 146); ctx.lineTo(492, 128); ctx.closePath(); ctx.fill();
  }
  return [c, e];
}

function lawnCanvas(rnd) {
  const [c, g] = canvas(128, 128);
  g.fillStyle = '#4a733f'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#537d47'; g.fillRect(0, 0, 64, 128);
  speckle(g, 128, 128, 2500, rnd, 0.08);
  return c;
}

function panelCanvas() {
  const [c, g] = canvas(256, 256);
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, '#d3d9df'); grd.addColorStop(1, '#c2c9d1');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#9199a4'; g.fillRect(0, 0, 256, 5); g.fillRect(0, 0, 5, 256);
  g.fillStyle = '#b3bac3'; g.fillRect(0, 128, 256, 2);
  return c;
}

function windowCanvas(rnd) {
  const [c, g] = canvas(1024, 32);
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 32);
  for (let x = 0; x < 1024; x += 16) {
    if (rnd() < 0.12) continue;
    const b = 150 + rnd() * 105;
    g.fillStyle = `rgb(${b},${b * 0.9},${b * 0.75})`;
    g.fillRect(x + 3, 6, 10, 20);
  }
  return c;
}

function drawEmblem(g, cx, cy, R, rnd, color) {
  g.save();
  g.translate(cx, cy);
  g.strokeStyle = g.fillStyle = color;
  g.lineWidth = R * 0.08;
  g.beginPath(); g.arc(0, 0, R * 0.9, 0, Math.PI * 2); g.stroke();
  const n = 3 + Math.floor(rnd() * 7), rot = rnd() * Math.PI;
  const kind = Math.floor(rnd() * 8);
  g.rotate(rot);
  const disc = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  if (kind === 0) {                       // a sunburst
    disc(0, 0, R * 0.22);
    for (let k = 0; k < n * 2; k++) { g.rotate(Math.PI / n); g.beginPath(); g.moveTo(-R * 0.05, R * 0.3); g.lineTo(0, R * 0.74); g.lineTo(R * 0.05, R * 0.3); g.fill(); }
  } else if (kind === 1) {                // rings around a world
    g.lineWidth = R * 0.06;
    for (let k = 1; k <= 3; k++) { g.beginPath(); g.arc(0, 0, R * 0.2 * k, 0, Math.PI * 2); g.stroke(); }
    disc(0, 0, R * 0.1);
  } else if (kind === 2) {                // a star
    g.beginPath();
    for (let k = 0; k <= n * 2; k++) { const a = (k / (n * 2)) * Math.PI * 2, r = k % 2 ? R * 0.3 : R * 0.72; g.lineTo(Math.sin(a) * r, Math.cos(a) * r); }
    g.fill();
  } else if (kind === 3) {                // a crescent and a moon
    g.save();
    g.beginPath(); g.arc(0, 0, R * 0.55, 0, Math.PI * 2); g.clip();
    g.beginPath(); g.arc(0, 0, R * 0.55, 0, Math.PI * 2); g.arc(R * 0.22, -R * 0.1, R * 0.5, 0, Math.PI * 2); g.fill('evenodd');
    g.restore();
    disc(R * 0.38, -R * 0.05, R * 0.12);
  } else if (kind === 4) {                // a ringed planet
    disc(0, 0, R * 0.34);
    g.lineWidth = R * 0.07; g.beginPath(); g.ellipse(0, 0, R * 0.7, R * 0.2, 0, 0, Math.PI * 2); g.stroke();
  } else if (kind === 5) {                // worlds in orbit
    disc(0, 0, R * 0.18);
    g.lineWidth = R * 0.04; g.beginPath(); g.arc(0, 0, R * 0.52, 0, Math.PI * 2); g.stroke();
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; disc(Math.sin(a) * R * 0.52, Math.cos(a) * R * 0.52, R * 0.09); }
  } else if (kind === 6) {                // chevrons
    g.lineWidth = R * 0.11;
    for (let k = 0; k < 3; k++) { const y = R * (0.38 - k * 0.3); g.beginPath(); g.moveTo(-R * 0.45, y + R * 0.18); g.lineTo(0, y - R * 0.12); g.lineTo(R * 0.45, y + R * 0.18); g.stroke(); }
  } else {                                // a spoked wheel
    g.lineWidth = R * 0.07;
    g.beginPath(); g.arc(0, 0, R * 0.6, 0, Math.PI * 2); g.stroke();
    disc(0, 0, R * 0.16);
    for (let k = 0; k < n; k++) { g.rotate((Math.PI * 2) / n); g.fillRect(-R * 0.035, R * 0.16, R * 0.07, R * 0.44); }
  }
  g.restore();
}

function emblemAtlas() {
  const [c, g] = canvas(1024, 1024);
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
  const rnd = mulberry32(2207);
  for (let i = 0; i < 64; i++) drawEmblem(g, (i % 8) * 128 + 64, Math.floor(i / 8) * 128 + 64, 54, rnd, '#ffffff');
  return c;
}

/** A panel of the Thousand Worlds' emblems: a stone map with gold in it, and the gold alone for the glow. */
function emblemPanel(cols, rows, cell, seed) {
  const w = cols * cell, h = rows * cell;
  const [c, g] = canvas(w, h), [e, ge] = canvas(w, h);
  const rnd = mulberry32(seed);
  g.fillStyle = '#a3a6ac'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, w * h / 60, rnd, 0.05);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, w, h);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    g.fillStyle = '#8d9097'; g.fillRect(x * cell + 3, y * cell + 3, cell - 6, cell - 6);
    const s = rnd() * 1e6 | 0;
    drawEmblem(g, x * cell + cell / 2, y * cell + cell / 2, cell * 0.4, mulberry32(s), '#cfa860');
    drawEmblem(ge, x * cell + cell / 2, y * cell + cell / 2, cell * 0.4, mulberry32(s), '#ffffff');
  }
  return [c, e];
}

/** The Great Seal of the Republic, across both leaves of the door. */
function sealCanvases(rnd) {
  const S = 1024;
  const [c, g] = canvas(S, S), [e, ge] = canvas(S, S);
  g.fillStyle = '#3c4048'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + rnd() * 0.03})`; g.fillRect(0, rnd() * S, S, 1); }
  g.fillStyle = '#2a2d33'; g.fillRect(S / 2 - 3, 0, 6, S);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
  for (const [ctx, col] of [[g, '#d3ac62'], [ge, '#ffffff']]) {
    ctx.save(); ctx.translate(S / 2, S * 0.46);
    ctx.strokeStyle = ctx.fillStyle = col;
    ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(0, 0, 330, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, 372, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < 8; k++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath(); ctx.moveTo(-14, 100); ctx.lineTo(-46, 318); ctx.lineTo(46, 318); ctx.lineTo(14, 100); ctx.closePath(); ctx.fill();
    }
    for (let k = 0; k < 48; k++) { const a = (k / 48) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.sin(a) * 410, Math.cos(a) * 410, 7, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = col; ctx.fillRect(80, S - 90, S - 160, 10);
  }
  return [c, e];
}

// ---------------------------------------------------------------- material patches
/** Floodlights at the founders' feet, faked in the shader: brightest low and on the side facing the avenue. */
function patchUplight(mat, U, hScale, key) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uLit = U.lit; sh.uniforms.uUpGain = U.upGain; sh.uniforms.uUpCol = U.upCol;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aIdx;
uniform float uLit[${FOUNDERS}];
varying float vUpLit;
varying float vUpH;
varying vec3 vUpN;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vUpLit = uLit[int(aIdx + 0.5)];
vUpH = position.y * ${hScale.toFixed(5)};
vUpN = normal;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uUpGain;
uniform vec3 uUpCol;
varying float vUpLit;
varying float vUpH;
varying vec3 vUpN;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  vec3 un = normalize(vUpN);
  float face = max(dot(un, normalize(vec3(0.0, -0.55, 1.0))), 0.0) * 0.85 + max(-un.y, 0.0) * 0.3 + 0.1;
  float fall = 0.5 + 0.7 * (1.0 - smoothstep(0.0, 1.05, vUpH));
  totalEmissiveRadiance += uUpCol * diffuseColor.rgb * vUpLit * uUpGain * face * fall;
}`);
  };
  mat.customProgramCacheKey = () => key;
}

/** The gold inlay down the causeway: lights run along it toward the Senate. */
function patchRun(mat, U) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uRun: U.run, uRunGlow: U.runGlow, uRunHead: U.runHead, uRunBase: U.runBase, uTime: U.time });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRunW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvRunW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRunW;\nuniform float uRun, uRunGlow, uRunHead, uRunBase, uTime;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  float runLit = smoothstep(uRun - 4.0, uRun + 4.0, vRunW.z);
  float runHead = exp(-abs(vRunW.z - uRun) * 0.05) * uRunHead;
  float runFlow = 0.7 + 0.3 * sin(vRunW.z * 0.08 + uTime * 2.4);
  totalEmissiveRadiance *= uRunBase + uRunGlow * runLit * runFlow + runHead * 3.0;
}`);
  };
  mat.customProgramCacheKey = () => 'founders-run';
}

// ---------------------------------------------------------------- the scene
export function create(app) {
  const scene = new THREE.Scene();
  const renderer = app.renderer;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const rnd = mulberry32(5501);
  scene.fog = new THREE.FogExp2('#c3d5e6', 0.0003);

  const litArr = new Float32Array(FOUNDERS);
  const U = {
    lit: { value: litArr }, upGain: { value: 0 }, upCol: { value: new THREE.Color('#ffd6a0').multiplyScalar(2.1) },
    night: { value: 0 }, time: { value: 0 }, H: { value: 500 }, door: { value: 0 },
    sunDir: { value: V(0, 1, 0) }, skySun: { value: V(0, 1, 0) }, sunCol: { value: new THREE.Color() }, skySunCol: { value: new THREE.Color() },
    sky: { value: new THREE.Color() }, fog: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, fogK: { value: 0.0003 },
    zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, moon: { value: MOON.clone() }, sunVis: { value: 1 },
    run: { value: 1300 }, runGlow: { value: 0 }, runHead: { value: 0 }, runBase: { value: 0.06 },
    light: { value: new THREE.Color() },
  };

  // ================================================================ sky and light
  const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), new THREE.ShaderMaterial({
    vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthTest: false, depthWrite: false,
    uniforms: { uZenith: U.zen, uHorizon: U.hor, uGlow: U.glow, uSunDir: U.skySun, uSunCol: U.skySunCol, uMoonDir: U.moon, uNight: U.night, uSunVis: U.sunVis, uTime: U.time },
  }));
  sky.renderOrder = -100; sky.frustumCulled = false;
  scene.add(sky);

  const hemi = new THREE.HemisphereLight('#c0d6f0', '#8c7e6c', 1.1);
  const sun = new THREE.DirectionalLight('#fff0dc', 2.9);
  sun.castShadow = true;
  const SM = app.coarse ? 1024 : 2048;
  sun.shadow.mapSize.set(SM, SM);
  Object.assign(sun.shadow.camera, { left: -760, right: 760, top: 760, bottom: -760, near: 900, far: 2900 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0001;
  sun.shadow.normalBias = 0.4;
  sun.target.position.set(0, 0, 540);
  scene.add(hemi, sun, sun.target);
  const spots = [-1, 1].map((s) => {
    const l = new THREE.SpotLight('#ffe2bc', 0, 0, 0.42, 0.8, 0);
    l.position.set(s * 150, 3, 470);
    l.target.position.set(s * 40, 150, 0);
    scene.add(l, l.target);
    return l;
  });
  const doorLight = new THREE.PointLight('#ffc888', 0, 280, 0);
  doorLight.position.set(0, 24, 232);
  scene.add(doorLight);

  // ================================================================ the plaza
  const stone = new THREE.MeshStandardMaterial({ color: '#cbc4b7', roughness: 0.85 });
  const darkStone = new THREE.MeshStandardMaterial({ color: '#6c665e', roughness: 0.7 });
  const plazaMat = new THREE.MeshStandardMaterial({ map: texOf(plazaCanvas(rnd), { repeat: [PX0 * 2 / 64, PZ0 * 2 / 64], aniso }), roughness: 0.82 });
  const oval = (g) => g.scale(PX0 / PZ0, 1, 1).translate(0, 0, PZC);
  const plaza = new THREE.Mesh(oval(new THREE.CircleGeometry(PZ0, 160).rotateX(-Math.PI / 2)), plazaMat);
  plaza.receiveShadow = true;
  const rim = new THREE.Mesh(oval(new THREE.CylinderGeometry(PZ0, PZ0 * 0.97, 90, 160, 1, true).translate(0, -45, 0)), darkStone);
  const wall = new THREE.Mesh(oval(new THREE.CylinderGeometry(PZ0, PZ0, 2.4, 160, 1, true).translate(0, 1.2, 0)), stone);
  wall.material = stone.clone(); wall.material.side = THREE.DoubleSide;
  scene.add(plaza, rim, wall);

  // the causeway
  const causeLen = CZ1 - CZ0, causeMid = (CZ1 + CZ0) / 2;
  const [paveC, paveE] = pavingCanvases(rnd);
  const paveMat = new THREE.MeshStandardMaterial({
    map: texOf(paveC, { repeat: [1, causeLen / 32], aniso }), emissiveMap: texOf(paveE, { repeat: [1, causeLen / 32], aniso }),
    emissive: '#ffcf7a', roughness: 0.5, metalness: 0.05,
  });
  patchRun(paveMat, U);
  const cause = new THREE.Mesh(new THREE.PlaneGeometry(CW * 2, causeLen).rotateX(-Math.PI / 2).translate(0, CY, causeMid), paveMat);
  cause.receiveShadow = true;
  const causeSide = new THREE.Mesh(new THREE.BoxGeometry(CW * 2, CY - 0.05, causeLen).translate(0, (CY - 0.05) / 2, causeMid), darkStone);
  const steps = new THREE.Mesh(merge([
    new THREE.BoxGeometry(CW * 2, 1.0, 4).translate(0, 0.5, CZ1 + 2),
    new THREE.BoxGeometry(CW * 2, 0.5, 4).translate(0, 0.25, CZ1 + 6),
  ]), stone);
  steps.receiveShadow = true;
  scene.add(cause, causeSide, steps);

  // ================================================================ the Senate
  const senate = new THREE.Group();
  scene.add(senate);
  const terraceMat = new THREE.MeshStandardMaterial({ map: texOf(plazaCanvas(rnd), { repeat: [10, 10], aniso }), color: '#f2eee8', roughness: 0.8 });
  for (const [r, y0, y1] of [[302, 0, 2.6], [288, 2.6, 5.3], [274, 5.3, TERRACE]]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 160).translate(0, (y0 + y1) / 2, 0), terraceMat);
    m.receiveShadow = true;
    senate.add(m);
  }
  const stemMat = new THREE.MeshStandardMaterial({ color: '#8f959d', roughness: 0.6, metalness: 0.15 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(172, 176, 36, 128, 1, true).translate(0, TERRACE + 18, 0), stemMat);
  stem.castShadow = stem.receiveShadow = true;
  senate.add(stem);
  {
    const ang = [];
    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * Math.PI * 2, x = Math.sin(a) * 176, z = Math.cos(a) * 176;
      if (z > 0 && Math.abs(x) < 52) continue;
      ang.push(a);
    }
    const pil = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 36, 4).translate(0, 18, 0), new THREE.MeshStandardMaterial({ color: '#b4bac1', roughness: 0.55, metalness: 0.15 }), ang.length);
    const m4 = new THREE.Matrix4();
    ang.forEach((a, i) => pil.setMatrixAt(i, m4.makeRotationY(a).setPosition(Math.sin(a) * 176.5, TERRACE, Math.cos(a) * 176.5)));
    pil.castShadow = pil.receiveShadow = true;
    senate.add(pil);
  }
  // the dome: a broad, shallow cap that overhangs its drum
  const rAt = (y) => DOME_R * Math.sqrt(Math.max(0, 1 - ((y - DOME_C) / DOME_H) ** 2));
  const domePts = [];
  const th0 = -Math.acos(168 / DOME_R);
  for (let k = 0; k <= 60; k++) {
    const th = th0 + (Math.PI / 2 - th0) * (k / 60);
    domePts.push(new THREE.Vector2(Math.max(0.001, DOME_R * Math.cos(th)), DOME_C + DOME_H * Math.sin(th)));
  }
  const domeMat = new THREE.MeshStandardMaterial({ map: texOf(panelCanvas(), { repeat: [56, 9], aniso }), roughness: 0.4, metalness: 0.25 });
  const dome = new THREE.Mesh(new THREE.LatheGeometry(domePts, 160), domeMat);
  dome.castShadow = dome.receiveShadow = true;
  senate.add(dome);
  const winTex = texOf(windowCanvas(rnd), { repeat: [10, 1] });
  const bandMat = new THREE.MeshStandardMaterial({ color: '#202833', roughness: 0.25, metalness: 0.7, emissive: '#ffd6a2', emissiveMap: winTex, emissiveIntensity: 0.2 });
  for (const [y, h] of [[DOME_C, 5], [DOME_C - 24, 3.2], [DOME_C + 26, 3.2]]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(rAt(y + h / 2) + 0.7, rAt(y - h / 2) + 0.7, h, 160, 1, true).translate(0, y, 0), bandMat);
    senate.add(band);
  }
  const cap = new THREE.Mesh(merge([
    new THREE.CylinderGeometry(22, 30, 4, 48).translate(0, DOME_C + DOME_H + 1, 0),
    new THREE.TorusGeometry(38, 1.2, 8, 64).rotateX(Math.PI / 2).translate(0, DOME_C + DOME_H * Math.sqrt(1 - (38 / DOME_R) ** 2), 0),
  ]), stemMat);
  senate.add(cap);

  // the portal and the Great Door
  const portalMat = new THREE.MeshStandardMaterial({ color: '#aeb2b8', roughness: 0.6, metalness: 0.12 });
  const pz0 = 158, pz1 = DOOR_Z, ph = 50;
  const portal = new THREE.Mesh(merge([
    new THREE.BoxGeometry(20, ph, pz1 - pz0).translate(-DOOR_W - 10, TERRACE + ph / 2, (pz0 + pz1) / 2),
    new THREE.BoxGeometry(20, ph, pz1 - pz0).translate(DOOR_W + 10, TERRACE + ph / 2, (pz0 + pz1) / 2),
    new THREE.BoxGeometry(DOOR_W * 2, ph - DOOR_H, pz1 - pz0).translate(0, TERRACE + DOOR_H + (ph - DOOR_H) / 2, (pz0 + pz1) / 2),
    new THREE.BoxGeometry(92, 4, pz1 - pz0 + 6).translate(0, TERRACE + ph + 2, (pz0 + pz1) / 2 + 3),
    new THREE.BoxGeometry(88, 2.4, 8).translate(0, TERRACE + 1.2, pz1 + 4),
  ]), portalMat);
  portal.castShadow = portal.receiveShadow = true;
  senate.add(portal);
  {
    const [pc, pe] = emblemPanel(3, 7, 104, 77);
    const pm = new THREE.MeshStandardMaterial({ map: texOf(pc), emissiveMap: texOf(pe), emissive: '#ffcc7a', emissiveIntensity: 0.1, roughness: 0.55, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(18, ph - 4).translate(s * (DOOR_W + 10), TERRACE + ph / 2, pz1 + 0.06), pm);
      m.receiveShadow = true;
      senate.add(m);
    }
    const [lc, le] = emblemPanel(8, 2, 96, 91);
    const lm = pm.clone(); lm.map = texOf(lc); lm.emissiveMap = texOf(le);
    const l = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W * 2 - 2, ph - DOOR_H - 3).translate(0, TERRACE + DOOR_H + (ph - DOOR_H) / 2, pz1 + 0.06), lm);
    senate.add(l);
    senate.userData.panels = [pm, lm];
  }
  const [sc, se] = sealCanvases(rnd);
  const leaves = [-1, 1].map((s) => {
    const map = texOf(sc), em = texOf(se);
    for (const t of [map, em]) { t.repeat.set(0.5, 1); t.offset.set(s < 0 ? 0 : 0.5, 0); }
    const face = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: '#ffcf86', emissiveIntensity: 0.12, roughness: 0.35, metalness: 0.65 });
    const side = new THREE.MeshStandardMaterial({ color: '#3a3e46', roughness: 0.4, metalness: 0.6 });
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W, DOOR_H, 3), [side, side, side, side, face, side]);
    leaf.position.set(s * DOOR_W / 2, TERRACE + DOOR_H / 2, DOOR_Z - 12);
    leaf.userData.s = s;
    senate.add(leaf);
    return leaf;
  });
  const atrium = new THREE.Group();
  const atriumGlow = new THREE.MeshBasicMaterial({ color: '#ffd29a' });
  atrium.add(new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W * 2, DOOR_H).translate(0, TERRACE + DOOR_H / 2, pz0 + 2), atriumGlow));
  for (let k = -2; k <= 2; k++) atrium.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, DOOR_H, 2.6).translate(k * 8, TERRACE + DOOR_H / 2, pz0 + 14), darkStone));
  senate.add(atrium);

  // ================================================================ the founders, their pedestals and their lights
  const pedGeo = buildPedestal();
  pedGeo.setAttribute('aIdx', new THREE.InstancedBufferAttribute(new Float32Array(FOUNDERS).map((_, i) => i), 1));
  const pedMat = new THREE.MeshStandardMaterial({ color: '#5d5a58', roughness: 0.42, metalness: 0.12 });
  patchUplight(pedMat, U, 1 / PED, 'founders-ped');
  const peds = new THREE.InstancedMesh(pedGeo, pedMat, FOUNDERS);
  peds.castShadow = peds.receiveShadow = true;
  const goldMat = new THREE.MeshStandardMaterial({ color: '#c9a25a', roughness: 0.32, metalness: 0.55, emissive: '#5a3c10', emissiveIntensity: 0.2 });
  const bands = new THREE.InstancedMesh(new THREE.BoxGeometry(12.9, 0.8, 12.9).translate(0, 23.8, 0), goldMat, FOUNDERS);
  const plaqueGeo = new THREE.PlaneGeometry(7.6, 7.6);
  plaqueGeo.setAttribute('aIdx', new THREE.InstancedBufferAttribute(new Float32Array(FOUNDERS).map((_, i) => i), 1));
  const plaqueMat = new THREE.ShaderMaterial({
    vertexShader: PLAQUE_VERT, fragmentShader: PLAQUE_FRAG,
    uniforms: { uLit: U.lit, uNight: U.night, uLight: U.light, uAtlas: { value: texOf(emblemAtlas(), { srgb: false }) }, uStone: { value: new THREE.Color('#4a4744') }, uGold: { value: new THREE.Color('#d8b46a') } },
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const plaques = new THREE.InstancedMesh(plaqueGeo, plaqueMat, FOUNDERS);

  const statueMat = new THREE.MeshStandardMaterial({ color: '#d8d0c2', roughness: 0.74, metalness: 0.04, side: THREE.DoubleSide });
  patchUplight(statueMat, U, 1, 'founders-statue');
  const statues = [];
  const glowPts = [];   // x, y, z, idx, kind, size, r, g, b
  const glow = (p, idx, kind, size, col) => { const c = new THREE.Color(col); glowPts.push(p.x, p.y, p.z, idx, kind, size, c.r, c.g, c.b); };
  const beamGeo = new THREE.CylinderGeometry(9, 0.7, 1, 20, 1, true).translate(0, 0.5, 0);
  beamGeo.setAttribute('aIdx', new THREE.InstancedBufferAttribute(new Float32Array(FOUNDERS).map((_, i) => i), 1));
  const beamMat = new THREE.ShaderMaterial({
    vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uLit: U.lit, uColor: { value: new THREE.Color('#ffd9a6') }, uAmt: { value: 0 } },
  });
  const beams = new THREE.InstancedMesh(beamGeo, beamMat, FOUNDERS);
  beams.frustumCulled = false;
  {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), loc = new THREE.Matrix4();
    for (let i = 0; i < FOUNDERS; i++) {
      const s = i % 2 === 0 ? -1 : 1, k = i >> 1, z = pairZ(k);
      const yaw = s < 0 ? Math.PI / 2 : -Math.PI / 2;
      q.setFromAxisAngle(UP, yaw);
      const base = new THREE.Matrix4().compose(V(s * AX, CY, z), q, V(1, 1, 1));
      peds.setMatrixAt(i, base);
      bands.setMatrixAt(i, base);
      plaques.setMatrixAt(i, m4.copy(base).multiply(loc.makeTranslation(0, 15.6, 6.23)));
      const { geo, torch } = buildStatue(i);
      const st = new THREE.Mesh(geo, statueMat);
      const hs = 0.97 + rnd() * 0.06;
      st.position.set(s * AX, CY + PED, z);
      st.rotation.y = yaw;
      st.scale.setScalar(STAT * hs);
      st.castShadow = st.receiveShadow = true;
      st.userData.idx = i;
      st.updateMatrixWorld();
      statues.push(st);
      scene.add(st);
      if (torch) glow(torch.applyMatrix4(st.matrixWorld), i, 2, 7, '#ffb25a');
      const fix = V(s * (AX - 16), CY + 0.4, z);
      glow(fix, i, 0, 9, '#ffd9a6');
      const aim = V(s * (AX - 1), CY + PED + STAT * 0.55, z);
      const dir = aim.clone().sub(fix), len = dir.length() * 1.3;
      beams.setMatrixAt(i, m4.compose(fix, new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()), V(1, len, 1)));
    }
  }
  scene.add(peds, bands, plaques, beams);

  // night lamps: the causeway's edges, the terrace ring, the plaza rim; the door's glow; the dome's beacon
  for (let z = CZ0 + 64; z <= CZ1; z += 17) for (const s of [-1, 1]) glow(V(s * (CW - 1.2), CY + 0.6, z), 0, 1, 3.2, '#ffc98a');
  for (let k = 0; k < 150; k++) { const a = (k / 150) * Math.PI * 2; if (Math.cos(a) > 0.97) continue; glow(V(Math.sin(a) * 301, 3.2, Math.cos(a) * 301), 0, 1, 3, '#d6e6ff'); }
  for (let k = 0; k < 200; k++) { const a = (k / 200) * Math.PI * 2; glow(V(Math.sin(a) * (PX0 - 3), 4, PZC + Math.cos(a) * (PZ0 - 3)), 0, 1, 6, '#ffe1b4'); }
  glow(V(0, TERRACE + DOOR_H * 0.55, DOOR_Z - 6), 0, 3, 80, '#ffcf8f');
  glow(V(0, DOME_C + DOME_H + 6, 0), 0, 4, 14, '#ff3a24');
  const glowGeo = new THREE.BufferGeometry();
  {
    const n = glowPts.length / 9, P = new Float32Array(n * 3), I = new Float32Array(n), K = new Float32Array(n), S = new Float32Array(n), C = new Float32Array(n * 3);
    for (let j = 0; j < n; j++) {
      const o = j * 9;
      P.set(glowPts.slice(o, o + 3), j * 3); I[j] = glowPts[o + 3]; K[j] = glowPts[o + 4]; S[j] = glowPts[o + 5]; C.set(glowPts.slice(o + 6, o + 9), j * 3);
    }
    glowGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    glowGeo.setAttribute('aIdx', new THREE.BufferAttribute(I, 1));
    glowGeo.setAttribute('aKind', new THREE.BufferAttribute(K, 1));
    glowGeo.setAttribute('aSize', new THREE.BufferAttribute(S, 1));
    glowGeo.setAttribute('aCol', new THREE.BufferAttribute(C, 3));
  }
  const glows = new THREE.Points(glowGeo, new THREE.ShaderMaterial({
    vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uLit: U.lit, uNight: U.night, uTime: U.time, uH: U.H, uDoor: U.door },
  }));
  glows.frustumCulled = false;
  scene.add(glows);

  // ================================================================ the Garden of Justice and the Garden of Equality
  {
    const lawnTex = texOf(lawnCanvas(rnd), { repeat: [16, 1], aniso });
    const lawnMat = new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.95 });
    const gz0 = 290, gz1 = 1070, gLen = gz1 - gz0, gMid = (gz0 + gz1) / 2;
    const hedgeList = [], bedList = [], coneList = [], treeList = [];
    for (const s of [-1, 1]) {
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(256, 1, gLen).translate(s * GX, 0.5, gMid), lawnMat);
      lawn.receiveShadow = true;
      scene.add(lawn);
      const rimG = merge([
        new THREE.BoxGeometry(2.4, 0.8, 708).translate(s * (GX - POOL - 1.2), 1.4, 680),
        new THREE.BoxGeometry(2.4, 0.8, 708).translate(s * (GX + POOL + 1.2), 1.4, 680),
        new THREE.BoxGeometry(POOL * 2 + 4.8, 0.8, 2.4).translate(s * GX, 1.4, 325),
        new THREE.BoxGeometry(POOL * 2 + 4.8, 0.8, 2.4).translate(s * GX, 1.4, 1035),
      ]);
      const r = new THREE.Mesh(rimG, stone); r.receiveShadow = true; scene.add(r);
      // compartments between each pair of founders, either side of the pool
      for (let k = 0; k < PAIRS; k++) {
        const zc = pairZ(k), hz = DZ / 2 - 4;
        for (const [xa, xb] of [[96, 180], [232, 316]]) {
          const x0 = s * xa, x1 = s * xb, xc = (x0 + x1) / 2, w = Math.abs(x1 - x0);
          hedgeList.push([xc, zc - hz, w, 0], [xc, zc + hz, w, 0], [x0, zc, hz * 2, Math.PI / 2], [x1, zc, hz * 2, Math.PI / 2]);
          bedList.push([xc, zc, w * 0.42, hz * 0.78, s, k + (xa > 100 ? 1 : 0)]);
          for (const cx of [-1, 1]) for (const cz of [-1, 1]) coneList.push([xc + cx * (w / 2 - 6), zc + cz * (hz - 6), 0.42]);
        }
      }
      for (let z = 300; z <= 1062; z += 17) coneList.push([s * 88, z, 1]);
      for (let k = 0; k <= PAIRS; k++) for (const x of [GX - POOL - 7, GX + POOL + 7]) coneList.push([s * x, pairZ(k) + DZ / 2, 0.85]);
      for (let z = 300; z <= 1062; z += 19) treeList.push([s * 326, z]);
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    const hedges = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#2b4d2a', roughness: 0.95 }), hedgeList.length);
    hedgeList.forEach(([x, z, len, a], i) => hedges.setMatrixAt(i, m4.compose(V(x, 1, z), q.setFromAxisAngle(UP, a), V(len, 1.5, 1.7))));
    hedges.receiveShadow = true;
    const beds = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 32).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.95 }), bedList.length);
    const JUSTICE = ['#7c3030', '#94603a', '#a48a48'], EQUALITY = ['#4c5080', '#62507c', '#a8a2b4'];
    bedList.forEach(([x, z, w, d, s, k], i) => {
      beds.setMatrixAt(i, m4.compose(V(x, 1, z), q.identity(), V(w, 0.55, d)));
      beds.setColorAt(i, c.set((s < 0 ? JUSTICE : EQUALITY)[k % 3]));
    });
    beds.receiveShadow = true;
    const coneGeo = merge([new THREE.CylinderGeometry(0.35, 0.45, 2, 6).translate(0, 1, 0), new THREE.ConeGeometry(2.7, 9, 10).translate(0, 6.5, 0)]);
    const cones = new THREE.InstancedMesh(coneGeo, new THREE.MeshStandardMaterial({ color: '#2d5631', roughness: 0.9, flatShading: true }), coneList.length);
    coneList.forEach(([x, z, sc], i) => cones.setMatrixAt(i, m4.compose(V(x, 1, z), q.identity(), V(sc, sc, sc))));
    const treeGeo = merge([new THREE.CylinderGeometry(0.5, 0.7, 4, 6).translate(0, 2, 0), new THREE.IcosahedronGeometry(4.6, 1).scale(1, 0.9, 1).translate(0, 7.2, 0)]);
    const trees = new THREE.InstancedMesh(treeGeo, new THREE.MeshStandardMaterial({ color: '#3d6a34', roughness: 0.9, flatShading: true }), treeList.length);
    treeList.forEach(([x, z], i) => trees.setMatrixAt(i, m4.compose(V(x, 1, z), q.setFromAxisAngle(UP, rnd() * 6), V(1, 0.9 + rnd() * 0.3, 1))));
    for (const m of [cones, trees]) { m.castShadow = true; m.receiveShadow = true; }
    scene.add(hedges, beds, cones, trees);
  }
  const waterMat = new THREE.ShaderMaterial({
    vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    uniforms: { uZenith: U.zen, uHorizon: U.hor, uSunDir: U.sunDir, uSunCol: U.sunCol, uFog: U.fog, uGlow: U.glow, uFogK: U.fogK, uTime: U.time, uNight: U.night },
  });
  for (const s of [-1, 1]) scene.add(new THREE.Mesh(new THREE.PlaneGeometry(POOL * 2, 708).rotateX(-Math.PI / 2).translate(s * GX, 1.42, 680), waterMat));
  {
    const jets = [];
    for (const s of [-1, 1]) for (const z of [470, 680, 890]) jets.push([s * GX, z]);
    const per = 240, n = jets.length * per;
    const J = new Float32Array(n * 4);
    jets.forEach(([x, z], j) => { for (let k = 0; k < per; k++) J.set([x, z, Math.random(), Math.random() * Math.PI * 2], (j * per + k) * 4); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aJet', new THREE.BufferAttribute(J, 4));
    const f = new THREE.Points(g, new THREE.ShaderMaterial({
      vertexShader: FOUNT_VERT, fragmentShader: FOUNT_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: U.time, uH: U.H, uNight: U.night, uLight: U.light },
    }));
    f.frustumCulled = false;
    scene.add(f);
  }

  // ================================================================ people
  const personGeo = merge([new THREE.CylinderGeometry(0.17, 0.3, 1.42, 7).translate(0, 0.71, 0), ball(V(0, 1.56, 0), 0.115, 0.115, 0.115, 8)]);
  const ROBES = ['#ddd2bb', '#8c2f39', '#c48a3a', '#4a5a7a', '#2f6b6a', '#6b4a7a', '#eee8dc', '#3a3a42', '#a65a2a', '#7a8a96'];
  const walkers = [];
  for (let i = 0; i < 260; i++) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    walkers.push({ x: (Math.random() * 2 - 1) * 34, z: Math.random(), v: dir * (1.1 + Math.random() * 0.6), q: new THREE.Quaternion().setFromAxisAngle(UP, dir > 0 ? 0 : Math.PI) });
  }
  const standers = [];
  const group = (cx, cz, n) => { for (let k = 0; k < n; k++) standers.push([cx + (Math.random() - 0.5) * 6, cz + (Math.random() - 0.5) * 6, Math.random() * 6.28]); };
  for (let k = 0; k < 14; k++) group((Math.random() * 2 - 1) * 70, 236 + Math.random() * 30, 2 + (Math.random() * 5 | 0));
  for (let k = 0; k < 30; k++) { const s = Math.random() < 0.5 ? -1 : 1, x = s * (360 + Math.random() * 260), z = 120 + Math.random() * 900; if (inPlaza(x, z, 0.96)) group(x, z, 2 + (Math.random() * 4 | 0)); }
  for (let k = 0; k < 16; k++) { const a = Math.random() * 6.28; if (Math.cos(a) > 0.6) continue; group(Math.sin(a) * (320 + Math.random() * 160), Math.cos(a) * (320 + Math.random() * 160), 2 + (Math.random() * 4 | 0)); }
  const people = new THREE.InstancedMesh(personGeo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), walkers.length + standers.length);
  {
    const m4 = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion();
    for (let i = 0; i < people.count; i++) people.setColorAt(i, c.set(ROBES[(Math.random() * ROBES.length) | 0]));
    standers.forEach(([x, z, a], j) => {
      const y = Math.hypot(x, z) < 274 ? TERRACE : Math.abs(x) < CW && z > CZ0 ? CY : 0;
      people.setMatrixAt(walkers.length + j, m4.compose(V(x, y, z), q.setFromAxisAngle(UP, a), V(1, 0.94 + Math.random() * 0.12, 1)));
    });
  }
  people.frustumCulled = false;
  const guardGeo = merge([
    new THREE.CylinderGeometry(0.19, 0.33, 1.52, 8).translate(0, 0.76, 0), ball(V(0, 1.64, 0), 0.12, 0.12, 0.12, 8),
    new THREE.CylinderGeometry(0.035, 0.15, 0.55, 8).translate(0, 1.95, 0),
  ]);
  const guardSpots = [];
  for (const s of [-1, 1]) {
    for (const x of [27, 34, 41]) guardSpots.push([s * x, TERRACE, DOOR_Z + 14]);
    for (const x of [9, 15]) guardSpots.push([s * x, CY, CZ1 - 6]);
  }
  const guards = new THREE.InstancedMesh(guardGeo, new THREE.MeshStandardMaterial({ color: '#2b4cae', roughness: 0.6, metalness: 0.1 }), guardSpots.length);
  guardSpots.forEach(([x, y, z], i) => guards.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z)));
  scene.add(people, guards);

  // ================================================================ the city around the plaza
  const towerList = [];
  const laneX = [560, 600, 700], laneZ = [-840, 1900];
  for (let i = 0; i < 620; i++) {
    const a = rnd() * Math.PI * 2, r = 1.1 + Math.pow(rnd(), 0.9) * 2.5;
    const x = Math.cos(a) * PX0 * r, z = PZC + Math.sin(a) * PZ0 * r;
    if (inPlaza(x, z, 1.2) || inVista(x, z) || Math.hypot(x, z) > 3300) continue;
    if (laneX.some((lx) => Math.abs(Math.abs(x) - lx) < 55) || laneZ.some((lz) => Math.abs(z - lz) < 55)) continue;
    if (Math.abs(Math.hypot(x, z) - 910) < 80) continue;
    if (Math.hypot(x + 1500, z + 1350) < 260) continue;   // room for the Jedi Temple
    const w = 50 + rnd() * 110, d = 50 + rnd() * 110, far = clamp((r - 1.2) / 1.4, 0, 1);
    let top = 40 + Math.pow(rnd(), 2) * (260 + 620 * far) + (rnd() < 0.07 + 0.08 * far ? 520 : 0);
    towerList.push([x, z, w, -720, top, d]);
    // setbacks: most towers step in once or twice on the way up
    let tw = w, td = d;
    for (let k = 0; k < 2 && rnd() < 0.55; k++) {
      tw *= 0.55 + rnd() * 0.25; td *= 0.55 + rnd() * 0.25;
      const h = 30 + rnd() * 200;
      towerList.push([x, z, tw, top, top + h, td]);
      top += h;
    }
    if (rnd() < 0.18) towerList.push([x, z, 4 + rnd() * 4, top, top + 40 + rnd() * 90, 4 + rnd() * 4]);
  }
  // the Jedi Temple: a stepped ziggurat crowned with five spires
  const TX = -1500, TZ = -1350;
  [[330, -720, 70], [280, 70, 140], [230, 140, 205], [180, 205, 262]].forEach(([w, y0, y1]) => towerList.push([TX, TZ, w, y0, y1, w]));
  towerList.push([TX, TZ, 30, 262, 620, 30], [TX, TZ, 9, 620, 690, 9]);
  for (const ox of [-62, 62]) for (const oz of [-62, 62]) towerList.push([TX + ox, TZ + oz, 18, 262, 470, 18], [TX + ox, TZ + oz, 6, 470, 520, 6]);
  const towerGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const seeds = new Float32Array(towerList.length);
  towerGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
  const towers = new THREE.InstancedMesh(towerGeo, new THREE.ShaderMaterial({
    vertexShader: TOWER_VERT, fragmentShader: TOWER_FRAG,
    uniforms: { uSunDir: U.sunDir, uSunCol: U.sunCol, uSky: U.sky, uFog: U.fog, uGlow: U.glow, uNight: U.night, uFogK: U.fogK, uTime: U.time },
  }), towerList.length);
  {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    towerList.forEach(([x, z, w, y0, y1, d], i) => { towers.setMatrixAt(i, m4.compose(V(x, y0, z), q, V(w, y1 - y0, d))); seeds[i] = rnd(); });
  }
  towers.frustumCulled = false;
  scene.add(towers);

  // skylanes: past the plaza, around the Senate, never over the avenue
  const lanes = [];
  for (const s of [-1, 1]) lanes.push([0, s * 560, 230, s * 44], [0, s * 600, 252, -s * 40], [0, s * 700, 330, s * 56]);
  lanes.push([1, -840, 290, 50], [1, -840, 312, -46], [1, 1900, 262, 44], [1, 1900, 284, -50], [2, 880, 400, 40], [2, 940, 420, -42]);
  const PER = 36, NS = lanes.length * PER;
  const laneA = new Float32Array(NS * 4), phaseA = new Float32Array(NS);
  lanes.forEach((l, i) => { for (let k = 0; k < PER; k++) { laneA.set([l[0], l[1] + (Math.random() - 0.5) * 6, l[2] + (Math.random() - 0.5) * 5, l[3] * (0.9 + Math.random() * 0.2)], (i * PER + k) * 4); phaseA[i * PER + k] = Math.random(); } });
  const spGeo = merge([new THREE.BoxGeometry(2.2, 1, 5.4).translate(0, 0, 0), new THREE.BoxGeometry(1.4, 0.6, 1.8).translate(0, 0.7, 0.5), new THREE.BoxGeometry(4.6, 0.2, 1.4).translate(0, 0, -1.8)]);
  spGeo.setAttribute('aLane', new THREE.InstancedBufferAttribute(laneA, 4));
  spGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phaseA, 1));
  const speeders = new THREE.InstancedMesh(spGeo, new THREE.ShaderMaterial({
    vertexShader: SPEEDER_VERT, fragmentShader: SPEEDER_FRAG,
    uniforms: { uTime: U.time, uSunDir: U.sunDir, uSunCol: U.sunCol, uSky: U.sky, uNight: U.night, uFogK: U.fogK, uFog: U.fog },
  }), NS);
  speeders.frustumCulled = false;
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NS * 3), 3));
  trailGeo.setAttribute('aLane', new THREE.BufferAttribute(laneA, 4));
  trailGeo.setAttribute('aPhase', new THREE.BufferAttribute(phaseA, 1));
  const trails = new THREE.Points(trailGeo, new THREE.ShaderMaterial({
    vertexShader: TRAIL_VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.time, uNight: U.night, uFogK: U.fogK, uH: U.H },
  }));
  trails.frustumCulled = false;
  scene.add(speeders, trails);

  // ================================================================ state
  const lit = new Float32Array(FOUNDERS), litGoal = new Float32Array(FOUNDERS), pulse = new Float32Array(FOUNDERS);
  let hour = 0, hourGoal = 0, hourRate = 0.32;
  let runZ = 1300, runGoal = 1300, runGlow = 0, head = 0, finale = 0, finaleGoal = 0;
  let lighting = false, lightTok = 0;
  let door = 0, doorGoal = 0, doorCloseAt = Infinity;
  let walk = null, yawOff = 0, pitchOff = 0, lastLook = -10;
  const lastL = V(0, 1, 0);
  const env = { el: 0, az: 0, zen: new THREE.Color(), hor: new THREE.Color(), sun: new THREE.Color(), sky: new THREE.Color(), gnd: new THREE.Color(), glow: new THREE.Color(), sunI: 0, hemi: 0, fogD: 0, night: 0, exp: 1 };
  const tmpA = V(0, 0, 0), tmpB = V(0, 0, 0), look = V(0, 0, 0), S1 = V(1, 1, 1), M4 = new THREE.Matrix4();
  const tmpC = new THREE.Color();
  let kicked = false;

  function evalHour(h) {
    let a = HOURS[0], b = HOURS[HOURS.length - 1];
    for (let i = 0; i < HOURS.length - 1; i++) if (h >= HOURS[i].h && h <= HOURS[i + 1].h) { a = HOURS[i]; b = HOURS[i + 1]; break; }
    const k = b.h > a.h ? clamp((h - a.h) / (b.h - a.h), 0, 1) : 0;
    for (const n of ['el', 'az', 'sunI', 'hemi', 'fogD', 'night', 'exp']) env[n] = lerp(a[n], b[n], k);
    for (const n of ['zen', 'hor', 'sun', 'sky', 'gnd', 'glow']) env[n].copy(a[n]).lerp(b[n], k);
  }
  const dirOf = (el, az, out) => {
    const e = THREE.MathUtils.degToRad(el);
    return out.set(Math.cos(e) * Math.sin(az), Math.sin(e), Math.cos(e) * Math.cos(az));
  };

  const litCount = () => { let n = 0; for (let i = 0; i < FOUNDERS; i++) n += litGoal[i] > 0.5 ? 1 : 0; return n; };
  const hourName = () => HOUR_NAMES[hourGoal];
  function readout() {
    if (walk) return;
    const n = litCount();
    app.readout(`${n ? `${n} of 22 founders lit` : 'Twenty-two founders, eleven a side'} · ${hourName()}`);
  }

  function setLit(i, on, chime = true) {
    litGoal[i] = on ? 1 : 0;
    if (on) pulse[i] = 1;
    if (chime) app.sound.chime(i >> 1, on ? 196 : 98, 0.1);
  }

  async function lightAll() {
    if (lighting) return;
    if (litCount() === FOUNDERS) {                       // all lit: put them out, from the Senate back to the entrance
      const tok = ++lightTok;
      lighting = true;
      finaleGoal = 0; runGoal = 1300; head = 0;
      for (let k = PAIRS - 1; k >= 0 && tok === lightTok; k--) { setLit(2 * k, false, false); setLit(2 * k + 1, false, false); await app.wait(0.07); }
      app.sound.tone({ freq: 196, to: 98, dur: 1.2, gain: 0.06, type: 'triangle', wet: 0.4 });
      lighting = false;
      app.action('light', { verb: 'Light the founders' });
      readout();
      return;
    }
    const tok = ++lightTok;
    lighting = true;
    app.action('light', { verb: 'Lighting…' });
    if (hour < 1.75) {
      setHour(2, 0.55);
      app.toast('Night falls over the Senate District.', 2.6);
      while (hour < 1.72 && hourGoal === 2 && tok === lightTok) await app.wait(0.05);
    }
    if (tok !== lightTok) return;
    runZ = runGoal = CZ1 + 20; runGlow = 1; head = 1;
    for (let k = 0; k < PAIRS; k++) {
      if (tok !== lightTok) return;
      setLit(2 * k, true, false); setLit(2 * k + 1, true, false);
      app.sound.chime(k, 196, 0.12);
      runGoal = pairZ(k) - DZ * 0.5;
      app.readout(`Founders ${2 * k + 1} and ${2 * k + 2} of 22`);
      await app.wait(0.48);
    }
    if (tok !== lightTok) return;
    runGoal = DOOR_Z - 10;
    await app.wait(0.5);
    if (tok !== lightTok) return;
    head = 0; finaleGoal = 1;
    app.bloomKick = 0.35;
    app.tween(1.6, (k) => { app.bloomKick = 0.35 * (1 - k); });
    for (const [i, d] of [[0, 0], [2, 0.12], [4, 0.24], [7, 0.36]]) app.sound.chime(i, 98, 0.13, d);
    app.sound.pipe(98, { dur: 4.5, gain: 0.08 });
    app.sound.pipe(146.8, { dur: 4.2, gain: 0.05, delay: 0.2 });
    app.toast('The Senate answers.', 2.4);
    lighting = false;
    app.action('light', { verb: 'Dim the founders' });
    readout();
  }

  function setHour(goal, rate = 0.32) { hourGoal = goal; hourRate = rate; }
  function cycleHour() {
    setHour((hourGoal + 1) % 3, 0.32);
    app.sound.chime(hourGoal === 2 ? 0 : hourGoal === 1 ? 2 : 4, 220, 0.1);
    app.toast(['Afternoon. The sun stands high over the Senate District.', 'Sunset. The founders throw their shadows down the avenue.', 'Night. The city never goes dark.'][hourGoal], 2.6);
    readout();
  }

  function openDoor(open) {
    if ((doorGoal === 1) === open) return;
    doorGoal = open ? 1 : 0;
    app.sound.noise({ dur: 3.4, gain: 0.22, from: 260, to: 70, type: 'lowpass', q: 0.4, attack: 0.5 });
    app.sound.tone({ freq: 55, to: 41, dur: 3.6, gain: 0.16, type: 'triangle', attack: 0.4 });
    if (open) app.sound.chime(4, 196, 0.1, 2.4);
  }

  // ---------------------------------------------------------------- cameras
  function orbitView(snap) {
    app.rig.enabled = true;
    app.rig.set({
      target: VIEW.target, theta: VIEW.theta, phi: VIEW.phi, radius: VIEW.radius, snap,
      auto: 0, minPhi: 0.35, maxPhi: 1.52, minRadius: 90, maxRadius: 1200, damping: 3, minY: 3,
    });
    fitView();
  }
  // tall screens need some extra distance, but not so much that the camera backs into the city
  function fitView() { app.rig.fit = Math.min(app.rig.fit, app.camera.aspect < 1 ? 1.3 : 1); }
  // the orbit view stays on the avenue's side of the Senate, sways gently when left alone, and stops short of the towers
  function holdOrbit(t, dt) {
    const rig = app.rig;
    if (rig.idle > 4 && !app.reduced) rig.goalTheta += (0.3 * Math.sin(t * 0.045) - rig.goalTheta) * (1 - Math.exp(-dt * 0.08));
    rig.goalTheta = clamp(rig.goalTheta, -1.15, 1.15);
    const c = app.camera.position, T = rig.target;
    let k = 1;
    for (let i = 0; i < 24 && !camClear(T.x + (c.x - T.x) * k, T.z + (c.z - T.z) * k); i++) k *= 0.94;
    if (k < 1) c.set(T.x + (c.x - T.x) * k, T.y + (c.y - T.y) * k, T.z + (c.z - T.z) * k);
  }
  function orbitPos(out) {
    const r = VIEW.radius * app.rig.fit, sp = Math.sin(VIEW.phi);
    return out.set(VIEW.target.x + r * sp * Math.sin(VIEW.theta), VIEW.target.y + r * Math.cos(VIEW.phi), VIEW.target.z + r * sp * Math.cos(VIEW.theta));
  }

  function startWalk() {
    if (walk) return;
    walk = { phase: 'glide', t: 0, passed: -1 };
    yawOff = pitchOff = 0;
    app.rig.enabled = false;
    app.action('walk', { verb: 'Stop' });
    app.fold();
    app.sound.whoosh(1.2, true);
    if (doorGoal) openDoor(false);
    app.readout('The Avenue of the Core Founders');
  }
  function stopWalk() {
    if (!walk) return;
    walk = null;
    // hand the camera back to the orbit rig from wherever it is, then let it glide home
    const cam = app.camera.position, fwd = app.camera.getWorldDirection(tmpA);
    const target = tmpB.copy(cam).addScaledVector(fwd, 160);
    const off = cam.clone().sub(target), r = off.length();
    app.rig.enabled = true;
    app.rig.set({ target, theta: Math.atan2(off.x, off.z), phi: Math.acos(clamp(off.y / r, -1, 1)), radius: r / app.rig.fit, snap: true });
    orbitView(false);
    app.action('walk', { verb: 'Approach the Senate' });
    readout();
  }
  function finishWalk() {
    walk = null;
    orbitView(true);
    app.action('walk', { verb: 'Approach the Senate' });
    doorCloseAt = app.time + 9;
    readout();
  }

  function walkCamera(dt) {
    const cam = app.camera;
    walk.t += dt;
    if (app.time - lastLook > 2.5) { yawOff *= Math.exp(-dt * 1.2); pitchOff *= Math.exp(-dt * 1.2); }
    let y, z, pitch;
    if (walk.phase === 'glide') {
      const k = clamp(walk.t / GLIDE, 0, 1), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      z = lerp(START_Z, STOP_Z, e);
      y = lerp(CY + 4, TERRACE + 4.5, smooth(335, 285, z));
      pitch = lerp(0.12, Math.atan2(TERRACE + DOOR_H * 0.5 - y, z - DOOR_Z), smooth(560, STOP_Z, z));
      // which pair have we just walked between?
      for (let p = walk.passed + 1; p < PAIRS; p++) {
        if (z < pairZ(p)) {
          walk.passed = p;
          app.readout(`Founders ${2 * p + 1} and ${2 * p + 2} of 22 · ${Math.round(z - DOOR_Z)} m to the Great Door`);
          app.sound.pipe(130.8 * Math.pow(2, SCALE[p % SCALE.length] / 12), { dur: 2.6, gain: 0.05 });
          if (litGoal[2 * p] > 0.5) { pulse[2 * p] = 0.6; pulse[2 * p + 1] = 0.6; }
        } else break;
      }
      if (k >= 1) { walk.phase = 'door'; walk.t = 0; openDoor(true); app.readout('The Great Door of the Senate'); }
    } else if (walk.phase === 'door') {
      const k = clamp(walk.t / 4.2, 0, 1);
      z = lerp(STOP_Z, STOP_Z - 14, 1 - Math.pow(1 - k, 3));
      y = TERRACE + 4.5;
      pitch = Math.atan2(TERRACE + DOOR_H * 0.5 - y, z - DOOR_Z);
      if (k >= 1) {
        walk.phase = 'crane'; walk.t = 0;
        walk.from = cam.position.clone(); walk.to = orbitPos(V(0, 0, 0));
        walk.lookFrom = cam.position.clone().add(cam.getWorldDirection(tmpA).multiplyScalar(60));
        app.readout('Looking back down the avenue');
      }
    }
    if (walk.phase === 'crane') {
      const k = clamp(walk.t / CRANE, 0, 1), e = k * k * (3 - 2 * k);
      const ctrl = V(0, 150, 330);
      const a = 1 - e;
      cam.position.set(0, 0, 0).addScaledVector(walk.from, a * a).addScaledVector(ctrl, 2 * a * e).addScaledVector(walk.to, e * e);
      look.copy(walk.lookFrom).lerp(VIEW.target, smooth(0, 0.8, e));
      cam.lookAt(look);
      if (k >= 1) finishWalk();
      return;
    }
    cam.position.set(0, y, z);
    const yaw = yawOff, p = pitch + pitchOff;
    look.set(Math.sin(yaw) * -Math.cos(p), Math.sin(p), -Math.cos(yaw) * Math.cos(p)).add(cam.position);
    cam.lookAt(look);
  }

  // ---------------------------------------------------------------- actions
  const actions = [
    { id: 'light', verb: 'Light the founders', how: 'Tap · Space', kind: 'tap', key: ' ', down() { lightAll(); } },
    { id: 'walk', verb: 'Approach the Senate', how: 'Tap · W', kind: 'tap', key: 'w', down() { walk ? stopWalk() : startWalk(); } },
    { id: 'hour', verb: 'Change the hour', how: 'Tap · H', kind: 'tap', key: 'h', down() { cycleHour(); } },
  ];

  let shadowDirty = true;
  return {
    scene,
    actions,
    enter() {
      app.camera.near = 0.5; app.camera.far = 9000; app.camera.updateProjectionMatrix();
      renderer.shadowMap.autoUpdate = false;
      shadowDirty = true;
      walk = null;
      orbitView(true);
      app.action('light', { verb: litCount() === FOUNDERS ? 'Dim the founders' : 'Light the founders' });
      readout();
    },
    leave() {
      lightTok++; lighting = false; walk = null;
      app.camera.near = 0.1; app.camera.far = 3000; app.camera.updateProjectionMatrix();
      renderer.shadowMap.autoUpdate = true;
      app.rig.enabled = true; app.bloomKick = 0;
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
      const hit = app.pick(ndc, statues)[0];
      if (!hit) return;
      const i = hit.object.userData.idx, on = litGoal[i] < 0.5;
      setLit(i, on);
      app.readout(`Founder ${i + 1} of 22 · ${on ? 'lit' : 'dark'}`);
      if (on && hour < 1.2 && !this._told) { this._told = true; app.toast('Floodlights show best after dark. Change the hour to see.', 3); }
      app.action('light', { verb: litCount() === FOUNDERS ? 'Dim the founders' : 'Light the founders' });
    },
    async demo(cue) {
      cue.say('Twenty-two worlds founded the Republic. Each one has a colossus here.', 3.6);
      if (!(await cue.wait(3.8))) return;
      if (litCount() === FOUNDERS) { cue.press('light'); if (!(await cue.until(() => !lighting, 6))) return; }
      cue.press('light');
      if (!(await cue.until(() => !lighting && litCount() === FOUNDERS, 16))) return;
      if (!(await cue.wait(2.2))) return;
      cue.press('walk');
      await cue.until(() => !walk, 30);
    },

    update(dt, t) {
      U.time.value = t;
      U.H.value = app.height * app.px * 0.5;

      // the hour
      if (hour !== hourGoal) {
        const d = hourGoal - hour, step = hourRate * dt;
        hour = Math.abs(d) <= step ? hourGoal : hour + Math.sign(d) * step;
        if (!lighting && Math.floor(t * 2) !== Math.floor((t - dt) * 2)) readout();
      }
      evalHour(hour);
      dirOf(env.el, env.az, U.skySun.value);
      U.sunVis.value = smooth(-2, 1, env.el);
      U.skySunCol.value.copy(env.sun).multiplyScalar(smooth(-14, 0, env.el));
      const toMoon = smooth(1.42, 1.72, hour);
      dirOf(Math.max(env.el, 3), env.az, tmpA).lerp(MOON, toMoon).normalize();
      if (tmpA.distanceToSquared(lastL) > 1e-8) { lastL.copy(tmpA); shadowDirty = true; }
      U.sunDir.value.copy(tmpA);
      U.zen.value.copy(env.zen); U.hor.value.copy(env.hor); U.glow.value.copy(env.glow);
      U.fog.value.copy(env.hor); U.fogK.value = env.fogD;
      U.sky.value.copy(env.sky).multiplyScalar(env.hemi);
      U.sunCol.value.copy(env.sun).multiplyScalar(env.sunI * 0.45);
      U.night.value = env.night;
      U.upGain.value = 0.12 + 0.88 * env.night;
      U.light.value.copy(env.sky).multiplyScalar(env.hemi * 0.35).add(tmpC.copy(env.sun).multiplyScalar(env.sunI * 0.16));
      scene.fog.color.copy(env.hor); scene.fog.density = env.fogD;
      sun.color.copy(env.sun); sun.intensity = env.sunI;
      sun.position.copy(sun.target.position).addScaledVector(tmpA, 1800);
      hemi.color.copy(env.sky); hemi.groundColor.copy(env.gnd); hemi.intensity = env.hemi;
      renderer.toneMappingExposure = env.exp;
      if (shadowDirty) { renderer.shadowMap.needsUpdate = true; shadowDirty = false; }

      // the founders' lights
      let any = 0;
      for (let i = 0; i < FOUNDERS; i++) {
        lit[i] += (litGoal[i] - lit[i]) * (1 - Math.exp(-dt * (litGoal[i] > lit[i] ? 5 : 3)));
        pulse[i] *= Math.exp(-dt * 2.2);
        litArr[i] = lit[i] + pulse[i] * 0.9;
        any = Math.max(any, lit[i]);
      }
      beamMat.uniforms.uAmt.value = 0.05 + 0.2 * env.night;
      beams.visible = any > 0.002;
      runZ += (runGoal - runZ) * (1 - Math.exp(-dt * 3.5));
      U.run.value = runZ;
      runGlow += ((runGoal < CZ1 ? 1 : 0) - runGlow) * (1 - Math.exp(-dt * 3));
      U.runGlow.value = runGlow * (0.6 + 1.6 * env.night);
      U.runHead.value += (head - U.runHead.value) * (1 - Math.exp(-dt * 4));
      U.runBase.value = 0.03 + 0.05 * env.night;
      finale += (finaleGoal - finale) * (1 - Math.exp(-dt * 1.6));
      bandMat.emissiveIntensity = 0.12 + env.night * 0.7 + finale * (0.6 + 1.6 * env.night);
      for (const l of spots) l.intensity = env.night * (0.5 + 1.3 * finale);
      goldMat.emissiveIntensity = 0.15 + finale * env.night * 1.2;
      for (const m of senate.userData.panels) m.emissiveIntensity = 0.06 + env.night * 0.25 + finale * env.night * 0.9;

      // the Great Door
      if (doorGoal && t > doorCloseAt && !walk) { doorCloseAt = Infinity; openDoor(false); }
      door = clamp(door + (doorGoal ? 1 : -1) * dt / 3.2, 0, 1);
      const dk = smooth(0, 1, door);
      for (const l of leaves) {
        l.position.x = l.userData.s * (DOOR_W / 2 + DOOR_W * 0.9 * dk);
        l.material[4].emissiveIntensity = 0.1 + env.night * 0.22 + finale * env.night * 0.9 * (1 - 0.6 * dk);
      }
      atrium.visible = door > 0.001;
      atriumGlow.color.setRGB(1, 0.8, 0.56).multiplyScalar(1.1 + 1.2 * dk);
      U.door.value = dk * (0.25 + 0.3 * env.night);
      doorLight.intensity = dk * (0.35 + 0.55 * env.night);

      // people walking the avenue
      {
        const m4 = M4, p = tmpB, s = S1;
        const zA = CZ0 + 22, L = CZ1 - zA - 6;
        for (let i = 0; i < walkers.length; i++) {
          const w = walkers[i];
          const zz = zA + (((w.z * L + t * w.v) % L) + L) % L;
          const k = Math.min(1, (zz - zA) / 6, (zA + L - zz) / 6);
          s.setScalar(Math.max(0.001, k));
          people.setMatrixAt(i, m4.compose(p.set(w.x, CY, zz), w.q, s));
        }
        people.instanceMatrix.needsUpdate = true;
      }

      if (walk) walkCamera(dt);
      else if (app.rig.enabled) holdOrbit(t, dt);
      // a gentle widening of the view mid-glide (left alone otherwise: the hyperspace hop uses it too)
      if (walk && walk.phase === 'glide') { app.fovKick = 4 * Math.sin(clamp(walk.t / GLIDE, 0, 1) * Math.PI); kicked = true; }
      else if (kicked) { app.fovKick = 0; kicked = false; }

      if (!app.sound.windNodes && app.sound.ready) app.sound.startWind();
      app.sound.setWind(0.06 + (walk && walk.phase === 'glide' ? 0.14 : 0));

      sky.position.copy(app.camera.position);
    },
  };
}
