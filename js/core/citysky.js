// Coruscant from street level: its sky through the day, the skyline around a scene, the skylanes of traffic
// and points of light. Shared by the scenes set on the planet's surface.
import * as THREE from 'three';
import { NOISE } from './glsl.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- the light through the day
// Keyed by "hour": 0 afternoon, 1 sunset, 1.5 dusk, 2 night. el/az place the sun in degrees and radians.
export const HOURS = [
  { h: 0, el: 34, az: -2.15, zen: '#2a62bc', hor: '#b2cbe4', sun: '#fff0dc', sunI: 2.9, sky: '#c0d6f0', gnd: '#8c7e6c', hemi: 1.1, fogD: 0.00024, glow: '#000000', night: 0, exp: 1.0 },
  { h: 1, el: 3.2, az: -2.62, zen: '#283f7c', hor: '#ffae6e', sun: '#ff9c4c', sunI: 2.5, sky: '#ffc49c', gnd: '#6e4c3a', hemi: 0.85, fogD: 0.0003, glow: '#000000', night: 0.12, exp: 1.06 },
  { h: 1.5, el: -6, az: -2.75, zen: '#131a46', hor: '#8e5272', sun: '#ff5a3a', sunI: 0.55, sky: '#6a5c94', gnd: '#3e2a36', hemi: 0.7, fogD: 0.00038, glow: '#2a141c', night: 0.7, exp: 1.18 },
  { h: 2, el: -24, az: -2.75, zen: '#03061a', hor: '#191a36', sun: '#8a9cd0', sunI: 0.4, sky: '#26305a', gnd: '#3a2018', hemi: 0.55, fogD: 0.00034, glow: '#46281a', night: 1, exp: 1.3 },
].map((k) => {
  const o = { ...k };
  for (const n of ['zen', 'hor', 'sun', 'sky', 'gnd', 'glow']) o[n] = new THREE.Color(k[n]);
  return o;
});
export const HOUR_NAMES = ['Afternoon', 'Sunset', 'Night'];
export const MOON = new THREE.Vector3(0.42, 0.62, 0.66).normalize();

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

const glowVert = (count) => /* glsl */ `
attribute float aIdx;
attribute float aKind;
attribute float aSize;
attribute vec3 aCol;
uniform float uLit[${count}];
uniform float uNight, uTime, uH, uFx, uFire;
varying vec3 vCol;
void main(){
  float on;
  int i = int(aIdx + 0.5);
  if (aKind < 0.5) on = uLit[i] * (0.3 + 0.7 * uNight);
  else if (aKind < 1.5) on = uNight;
  else if (aKind < 2.5) on = uLit[i] * (0.75 + 0.25 * sin(uTime * 11.0 + aIdx * 5.0)) * (0.45 + 0.55 * uNight);
  else if (aKind < 3.5) on = uFx;
  else if (aKind < 4.5) on = uNight * step(0.55, fract(uTime * 0.55));
  else on = uFire * (0.6 + 0.25 * sin(uTime * 9.0 + aIdx * 3.7) + 0.15 * sin(uTime * 23.0 + aIdx));
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = on > 0.001 ? clamp(aSize * projectionMatrix[1][1] * uH / -mv.z, 1.0, 256.0) : 0.0;
  vCol = aCol * on;
}
`;
const beamVert = (count) => /* glsl */ `
attribute float aIdx;
uniform float uLit[${count}];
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

export const GLOW_FRAG = /* glsl */ `
varying vec3 vCol;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = 1.0 - smoothstep(0.0, 0.5, d);
  gl_FragColor = vec4(vCol * (a * a * 0.8 + pow(a, 8.0) * 1.5), 1.0);
}
`;

/** The uniforms every city piece reads. `count` sizes U.lit, the floodlight levels the scene drives. */
export function cityUniforms(count) {
  return {
    lit: { value: new Float32Array(count) }, night: { value: 0 }, time: { value: 0 }, H: { value: 500 },
    fx: { value: 0 }, fire: { value: 0 },
    sunDir: { value: V(0, 1, 0) }, skySun: { value: V(0, 1, 0) }, sunCol: { value: new THREE.Color() }, skySunCol: { value: new THREE.Color() },
    sky: { value: new THREE.Color() }, fog: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, fogK: { value: 0.0003 },
    zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, moon: { value: MOON.clone() }, sunVis: { value: 1 },
    light: { value: new THREE.Color() },
  };
}

/** The sky dome: blue haze by day, a burning horizon at sunset, stars, moon and city-lit cloud at night. */
export function makeSkyDome(U) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), new THREE.ShaderMaterial({
    vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthTest: false, depthWrite: false,
    uniforms: { uZenith: U.zen, uHorizon: U.hor, uGlow: U.glow, uSunDir: U.skySun, uSunCol: U.skySunCol, uMoonDir: U.moon, uNight: U.night, uSunVis: U.sunVis, uTime: U.time },
  }));
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  return sky;
}

/**
 * The hour of the day. set() picks 0 afternoon, 1 sunset or 2 night; update(dt) eases toward it and pushes the
 * light into the uniforms, the scene's fog, the sun and sky lights and the exposure. update() returns true when
 * the light's direction moved, so the scene knows its shadows need redrawing. `turn` swings the sun's
 * path around the sky (radians), for scenes that face a different way.
 */
export function makeDayCycle({ scene, renderer, U, sun, hemi, sunReach = 1800, turn = 0 }) {
  const env = { el: 0, az: 0, zen: new THREE.Color(), hor: new THREE.Color(), sun: new THREE.Color(), sky: new THREE.Color(), gnd: new THREE.Color(), glow: new THREE.Color(), sunI: 0, hemi: 0, fogD: 0, night: 0, exp: 1 };
  const st = { hour: 0, goal: 0, rate: 0.32 };
  const L = V(0, 1, 0), lastL = V(0, 1, 0), c = new THREE.Color();
  const dirOf = (el, az, out) => {
    const e = THREE.MathUtils.degToRad(el);
    return out.set(Math.cos(e) * Math.sin(az), Math.sin(e), Math.cos(e) * Math.cos(az));
  };
  function evalHour(h) {
    let a = HOURS[0], b = HOURS[HOURS.length - 1];
    for (let i = 0; i < HOURS.length - 1; i++) if (h >= HOURS[i].h && h <= HOURS[i + 1].h) { a = HOURS[i]; b = HOURS[i + 1]; break; }
    const k = b.h > a.h ? clamp((h - a.h) / (b.h - a.h), 0, 1) : 0;
    for (const n of ['el', 'az', 'sunI', 'hemi', 'fogD', 'night', 'exp']) env[n] = lerp(a[n], b[n], k);
    for (const n of ['zen', 'hor', 'sun', 'sky', 'gnd', 'glow']) env[n].copy(a[n]).lerp(b[n], k);
  }
  return {
    env,
    get hour() { return st.hour; },
    get goal() { return st.goal; },
    get changing() { return st.hour !== st.goal; },
    set(goal, rate = 0.32) { st.goal = goal; st.rate = rate; },
    /** Go straight to an hour, with no easing. */
    jump(goal) { st.goal = st.hour = goal; },
    name() { return HOUR_NAMES[st.goal]; },
    update(dt) {
      if (st.hour !== st.goal) {
        const d = st.goal - st.hour, step = st.rate * dt;
        st.hour = Math.abs(d) <= step ? st.goal : st.hour + Math.sign(d) * step;
      }
      evalHour(st.hour);
      dirOf(env.el, env.az + turn, U.skySun.value);
      U.sunVis.value = smooth(-2, 1, env.el);
      U.skySunCol.value.copy(env.sun).multiplyScalar(smooth(-14, 0, env.el));
      // the sun lights the city until dusk, then the moon takes over
      dirOf(Math.max(env.el, 3), env.az + turn, L).lerp(MOON, smooth(1.42, 1.72, st.hour)).normalize();
      const moved = L.distanceToSquared(lastL) > 1e-8;
      lastL.copy(L);
      U.sunDir.value.copy(L);
      U.zen.value.copy(env.zen); U.hor.value.copy(env.hor); U.glow.value.copy(env.glow);
      U.fog.value.copy(env.hor); U.fogK.value = env.fogD;
      U.sky.value.copy(env.sky).multiplyScalar(env.hemi);
      U.sunCol.value.copy(env.sun).multiplyScalar(env.sunI * 0.45);
      U.night.value = env.night;
      U.light.value.copy(env.sky).multiplyScalar(env.hemi * 0.35).add(c.copy(env.sun).multiplyScalar(env.sunI * 0.16));
      scene.fog.color.copy(env.hor); scene.fog.density = env.fogD;
      sun.color.copy(env.sun); sun.intensity = env.sunI;
      sun.position.copy(sun.target.position).addScaledVector(L, sunReach);
      hemi.color.copy(env.sky); hemi.groundColor.copy(env.gnd); hemi.intensity = env.hemi;
      renderer.toneMappingExposure = env.exp;
      return moved;
    },
  };
}

/** One skyscraper as stacked boxes [x, z, width, bottom, top, depth]: a shaft, a setback or two, perhaps a mast. far (0..1) lets it grow taller. */
export function pushTower(out, rnd, x, z, far) {
  const w = 50 + rnd() * 110, d = 50 + rnd() * 110;
  let top = 40 + Math.pow(rnd(), 2) * (260 + 620 * far) + (rnd() < 0.07 + 0.08 * far ? 520 : 0);
  out.push([x, z, w, -720, top, d]);
  let tw = w, td = d;
  for (let k = 0; k < 2 && rnd() < 0.55; k++) {
    tw *= 0.55 + rnd() * 0.25; td *= 0.55 + rnd() * 0.25;
    const h = 30 + rnd() * 200;
    out.push([x, z, tw, top, top + h, td]);
    top += h;
  }
  if (rnd() < 0.18) out.push([x, z, 4 + rnd() * 4, top, top + 40 + rnd() * 90, 4 + rnd() * 4]);
}

/** The Jedi Temple as a distant skyline sees it: a stepped ziggurat crowned with five spires. */
export function pushJediTemple(out, x, z) {
  [[330, -720, 70], [280, 70, 140], [230, 140, 205], [180, 205, 262]].forEach(([w, y0, y1]) => out.push([x, z, w, y0, y1, w]));
  out.push([x, z, 30, 262, 620, 30], [x, z, 9, 620, 690, 9]);
  for (const ox of [-62, 62]) for (const oz of [-62, 62]) out.push([x + ox, z + oz, 18, 262, 470, 18], [x + ox, z + oz, 6, 470, 520, 6]);
}

/** Every tower in one draw: windows on every floor, lit at night, fading into the haze and the glow below. */
export function makeSkyline(U, list, rnd) {
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const seeds = new Float32Array(list.length);
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
  const towers = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
    vertexShader: TOWER_VERT, fragmentShader: TOWER_FRAG,
    uniforms: { uSunDir: U.sunDir, uSunCol: U.sunCol, uSky: U.sky, uFog: U.fog, uGlow: U.glow, uNight: U.night, uFogK: U.fogK, uTime: U.time },
  }), list.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  list.forEach(([x, z, w, y0, y1, d], i) => { towers.setMatrixAt(i, m4.compose(V(x, y0, z), q, V(w, y1 - y0, d))); seeds[i] = rnd(); });
  towers.frustumCulled = false;
  return towers;
}

/**
 * Traffic on fixed skylanes, all moved by the GPU. Each lane is [kind, offset, height, speed]:
 * kind 0 runs along z at x = offset, kind 1 along x at z = offset, kind 2 circles the origin at radius offset.
 * Returns the speeders and the lights they show at night.
 */
export function makeSkylanes(U, lanes, per = 36) {
  const n = lanes.length * per;
  const laneA = new Float32Array(n * 4), phaseA = new Float32Array(n);
  lanes.forEach((l, i) => {
    for (let k = 0; k < per; k++) {
      laneA.set([l[0], l[1] + (Math.random() - 0.5) * 6, l[2] + (Math.random() - 0.5) * 5, l[3] * (0.9 + Math.random() * 0.2)], (i * per + k) * 4);
      phaseA[i * per + k] = Math.random();
    }
  });
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const parts = [box(2.2, 1, 5.4, 0, 0, 0), box(1.4, 0.6, 1.8, 0, 0.7, 0.5), box(4.6, 0.2, 1.4, 0, 0, -1.8)];
  const geo = new THREE.BufferGeometry();
  {
    // a small merge, so this module needs nothing from the sculpture kit
    const pos = [], nrm = [], idx = [];
    let vo = 0;
    for (const g of parts) {
      pos.push(...g.attributes.position.array); nrm.push(...g.attributes.normal.array);
      for (const k of g.index.array) idx.push(k + vo);
      vo += g.attributes.position.count;
      g.dispose();
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.setIndex(idx);
  }
  geo.setAttribute('aLane', new THREE.InstancedBufferAttribute(laneA, 4));
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phaseA, 1));
  const speeders = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
    vertexShader: SPEEDER_VERT, fragmentShader: SPEEDER_FRAG,
    uniforms: { uTime: U.time, uSunDir: U.sunDir, uSunCol: U.sunCol, uSky: U.sky, uNight: U.night, uFogK: U.fogK, uFog: U.fog },
  }), n);
  speeders.frustumCulled = false;
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  tg.setAttribute('aLane', new THREE.BufferAttribute(laneA, 4));
  tg.setAttribute('aPhase', new THREE.BufferAttribute(phaseA, 1));
  const trails = new THREE.Points(tg, new THREE.ShaderMaterial({
    vertexShader: TRAIL_VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.time, uNight: U.night, uFogK: U.fogK, uH: U.H },
  }));
  trails.frustumCulled = false;
  return { speeders, trails };
}

/**
 * Points of light, sized in world units. pts is a flat list of [x, y, z, index, kind, size, r, g, b].
 * Kinds: 0 a floodlight (brightness U.lit[index]), 1 a lamp that comes on at night, 2 a flame held by a statue
 * (U.lit[index]), 3 an effect the scene drives (U.fx), 4 a blinking beacon, 5 a fire (U.fire).
 */
export function makeGlowPoints(U, pts, count) {
  const n = pts.length / 9, P = new Float32Array(n * 3), I = new Float32Array(n), K = new Float32Array(n), S = new Float32Array(n), C = new Float32Array(n * 3);
  for (let j = 0; j < n; j++) {
    const o = j * 9;
    P.set(pts.slice(o, o + 3), j * 3); I[j] = pts[o + 3]; K[j] = pts[o + 4]; S[j] = pts[o + 5]; C.set(pts.slice(o + 6, o + 9), j * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('aIdx', new THREE.BufferAttribute(I, 1));
  geo.setAttribute('aKind', new THREE.BufferAttribute(K, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(S, 1));
  geo.setAttribute('aCol', new THREE.BufferAttribute(C, 3));
  const glows = new THREE.Points(geo, new THREE.ShaderMaterial({
    vertexShader: glowVert(count), fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uLit: U.lit, uNight: U.night, uTime: U.time, uH: U.H, uFx: U.fx, uFire: U.fire },
  }));
  glows.frustumCulled = false;
  return glows;
}

const POOL_VERT = (count) => /* glsl */ `
attribute float aIdx;
uniform float uLit[${count}];
varying vec2 vUv;
varying float vLit;
void main(){
  vUv = uv; vLit = uLit[int(aIdx + 0.5)];
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
}
`;
const POOL_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uAmt;
varying vec2 vUv;
varying float vLit;
void main(){
  float d = length(vUv - 0.5) * 2.0;
  float a = pow(max(1.0 - d, 0.0), 2.2) * vLit * uAmt;
  gl_FragColor = vec4(uColor * a, 1.0);
}
`;

/** Pools of light on the ground where floodlights stand. Each is { x, y, z, r, idx }; set material.uniforms.uAmt. */
export function makeLightPools(U, list, count, color = '#ffcf96') {
  const geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  geo.setAttribute('aIdx', new THREE.InstancedBufferAttribute(new Float32Array(list.map((p) => p.idx)), 1));
  const pools = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
    vertexShader: POOL_VERT(count), fragmentShader: POOL_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    uniforms: { uLit: U.lit, uColor: { value: new THREE.Color(color) }, uAmt: { value: 0 } },
  }), list.length);
  const m4 = new THREE.Matrix4();
  list.forEach((p, i) => pools.setMatrixAt(i, m4.makeScale(p.r, 1, p.r).setPosition(p.x, p.y + 0.06, p.z)));
  pools.frustumCulled = false;
  return pools;
}

/**
 * Shafts of light from floodlights at the feet of statues, drawn as soft additive cones.
 * Each beam is { from, to, idx, s }: it runs from its fixture to `to`, widens to 9 * s, and shines at U.lit[idx].
 * Set the returned mesh's material.uniforms.uAmt to fade them all (more after dark).
 */
export function makeUplightBeams(U, list, count, color = '#ffd9a6') {
  const geo = new THREE.CylinderGeometry(9, 0.7, 1, 20, 1, true).translate(0, 0.5, 0);
  geo.setAttribute('aIdx', new THREE.InstancedBufferAttribute(new Float32Array(list.map((b) => b.idx)), 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: beamVert(count), fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uLit: U.lit, uColor: { value: new THREE.Color(color) }, uAmt: { value: 0 } },
  });
  const beams = new THREE.InstancedMesh(geo, mat, list.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), d = V(0, 0, 0), UPV = V(0, 1, 0);
  list.forEach((b, i) => {
    d.subVectors(b.to, b.from);
    const len = d.length(), k = b.s ?? 1;
    beams.setMatrixAt(i, m4.compose(b.from, q.setFromUnitVectors(UPV, d.normalize()), V(k, len, k)));
  });
  beams.frustumCulled = false;
  return beams;
}
