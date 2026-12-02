// The Avenue of the Core Founders: the processional way across Coruscant's Senate Plaza.
// Twenty-two colossi, one for each world that founded the Republic, line the road to the Great Door of the Senate.
import * as THREE from 'three';
import { V, UP, mulberry32, merge, ball, buildFigure, POSES, HATS, canvas, texOf, speckle, plazaCanvas, lawnCanvas, drawEmblem, patchUplight } from '../core/sculpt.js';
import { cityUniforms, makeSkyDome, makeDayCycle, pushTower, pushJediTemple, makeSkyline, makeSkylanes, makeGlowPoints } from '../core/citysky.js';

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
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const buildStatue = (i) => buildFigure({
  id: i, seed: 911 + i * 131, pose: POSES[i % POSES.length], hat: HATS[(i * 5 + 1) % HATS.length],
  drape: ['mantle', 'capelet', null][i % 3], belt: i % 2 === 0,
});

// ---------------------------------------------------------------- shaders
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

function buildPedestal() {
  const box = (w, h, d, y) => new THREE.BoxGeometry(w, h, d).translate(0, y + h / 2, 0);
  const p = [box(21, 1.6, 21, 0), box(19, 1.4, 19, 1.6), box(16.5, 4, 16.5, 3), box(12.4, 18.4, 12.4, 7)];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(new THREE.BoxGeometry(2.2, 18.4, 2.2).translate(sx * 6.1, 16.2, sz * 6.1));
  p.push(box(17.5, 1.6, 17.5, 25.4), box(16, 1.2, 16, 27), new THREE.CylinderGeometry(8.7, 9.2, 1.8, 40).translate(0, 29.1, 0));
  return merge(p);
}

// ---------------------------------------------------------------- painted surfaces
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

  const U = Object.assign(cityUniforms(FOUNDERS), {
    upGain: { value: 0 }, upCol: { value: new THREE.Color('#ffd6a0').multiplyScalar(2.1) },
    run: { value: 1300 }, runGlow: { value: 0 }, runHead: { value: 0 }, runBase: { value: 0.06 },
  });
  const litArr = U.lit.value;

  // ================================================================ sky and light
  const sky = makeSkyDome(U);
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
  patchUplight(pedMat, U, 1 / PED, 'founders-ped', FOUNDERS);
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
  patchUplight(statueMat, U, 1, 'founders-statue', FOUNDERS);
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
  const glows = makeGlowPoints(U, glowPts, FOUNDERS);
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
    pushTower(towerList, rnd, x, z, clamp((r - 1.2) / 1.4, 0, 1));
  }
  pushJediTemple(towerList, -1500, -1350);
  const towers = makeSkyline(U, towerList, rnd);
  scene.add(towers);

  // skylanes: past the plaza, around the Senate, never over the avenue
  const lanes = [];
  for (const s of [-1, 1]) lanes.push([0, s * 560, 230, s * 44], [0, s * 600, 252, -s * 40], [0, s * 700, 330, s * 56]);
  lanes.push([1, -840, 290, 50], [1, -840, 312, -46], [1, 1900, 262, 44], [1, 1900, 284, -50], [2, 880, 400, 40], [2, 940, 420, -42]);
  const { speeders, trails } = makeSkylanes(U, lanes);
  scene.add(speeders, trails);

  // ================================================================ state
  const lit = new Float32Array(FOUNDERS), litGoal = new Float32Array(FOUNDERS), pulse = new Float32Array(FOUNDERS);
  let runZ = 1300, runGoal = 1300, runGlow = 0, head = 0, finale = 0, finaleGoal = 0;
  let lighting = false, lightTok = 0;
  let door = 0, doorGoal = 0, doorCloseAt = Infinity;
  let walk = null, yawOff = 0, pitchOff = 0, lastLook = -10;
  const day = makeDayCycle({ scene, renderer, U, sun, hemi });
  const env = day.env;
  const tmpA = V(0, 0, 0), tmpB = V(0, 0, 0), look = V(0, 0, 0), S1 = V(1, 1, 1), M4 = new THREE.Matrix4();
  let kicked = false;

  const litCount = () => { let n = 0; for (let i = 0; i < FOUNDERS; i++) n += litGoal[i] > 0.5 ? 1 : 0; return n; };
  function readout() {
    if (walk) return;
    const n = litCount();
    app.readout(`${n ? `${n} of 22 founders lit` : 'Twenty-two founders, eleven a side'} · ${day.name()}`);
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
    if (day.hour < 1.75) {
      day.set(2, 0.55);
      app.toast('Night falls over the Senate District.', 2.6);
      while (day.hour < 1.72 && day.goal === 2 && tok === lightTok) await app.wait(0.05);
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

  function cycleHour() {
    day.set((day.goal + 1) % 3);
    app.sound.chime(day.goal === 2 ? 0 : day.goal === 1 ? 2 : 4, 220, 0.1);
    app.toast(['Afternoon. The sun stands high over the Senate District.', 'Sunset. The founders throw their shadows down the avenue.', 'Night. The city never goes dark.'][day.goal], 2.6);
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
      if (on && day.hour < 1.2 && !this._told) { this._told = true; app.toast('Floodlights show best after dark. Change the hour to see.', 3); }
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
      if (day.changing && !lighting && Math.floor(t * 2) !== Math.floor((t - dt) * 2)) readout();
      if (day.update(dt)) shadowDirty = true;
      U.upGain.value = 0.12 + 0.88 * env.night;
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
      U.fx.value = dk * (0.25 + 0.3 * env.night);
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
