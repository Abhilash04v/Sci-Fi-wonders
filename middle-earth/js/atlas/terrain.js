// The land as a 3D relief: one mesh drawn from the height field, plus the still waters.
// Two looks share the same mesh: "relief" (ash, rock and fire) and "parchment" (an inked paper map
// with contour lines). `uStyle` blends between them, so switching is a smooth fade.
import * as THREE from 'three';
import { NOISE } from '../../../js/core/glsl.js';
import { CHANNELS, sampleFeet } from './heightfield.js';
import { sceneY, feetOf, FEET_PER_MILE, VEX } from './world.js';
import { smooth } from './geom.js';

export const MAX_GLOWS = 8;
/** How many finer patches one layer of land can leave holes for. */
export const MAX_HOLES = 12;

// Uniforms every map shader shares (terrain, water, lines), so style, fog and time stay in step.
export function makeShared() {
  return {
    uTime: { value: 0 },
    uStyle: { value: 0 },                                  // 0 relief, 1 parchment
    uFogColor: { value: new THREE.Color('#2a1f1a') },
    uFogDensity: { value: 0.004 },
    uFogStart: { value: 200 },
    uDark: { value: 0 },                                   // 0 ordinary day under Mordor's reek, 1 the Great Darkness
    uReek: { value: 1 },                                   // drifting shadows of smoke and cloud
    uPaper: { value: new THREE.Color('#eadcbc') },
    uInk: { value: new THREE.Color('#3b2a1a') },
  };
}

const FOG = /* glsl */ `
float fogAmount(vec3 world){
  float d = max(0.0, distance(world, cameraPosition) - uFogStart);
  return 1.0 - exp(-uFogDensity * d);
}
`;

const VERT = /* glsl */ `
attribute vec4 aMat1;
attribute vec4 aMat2;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vM1;
varying vec4 vM2;
varying float vFeet;
uniform float uFeetPerUnit;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vM1 = aMat1; vM2 = aMat2;
  vFeet = position.y * uFeetPerUnit;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const FRAG = /* glsl */ `
uniform float uTime, uStyle, uFogDensity, uFogStart, uDark, uReek, uHeat, uGrid, uGridStep, uContour;
uniform vec4 uHoles[${MAX_HOLES}];
uniform vec4 uPatches[${MAX_HOLES}];
uniform float uBlurMax, uBlurReach;
uniform vec3 uFogColor, uPaper, uInk, uSun;
uniform vec3 uGlowPos[${MAX_GLOWS}];
uniform vec3 uGlowCol[${MAX_GLOWS}];
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vM1;
varying vec4 vM2;
varying float vFeet;
${NOISE}
${FOG}
vec2 hash2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
// distance to the nearest scattered point, and a random number belonging to that point
vec2 cells(vec2 p){
  vec2 i = floor(p), f = fract(p); float d = 8.0, h = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)); vec2 o = hash2(i + g); vec2 r = g + o - f; float dd = dot(r, r);
    if (dd < d) { d = dd; h = fract(o.x * 17.13 + o.y * 3.71); }
  }
  return vec2(sqrt(d), h);
}
float gridLine(vec2 p, float stepSize){
  vec2 q = p / stepSize;
  vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q);
  return 1.0 - min(min(g.x, g.y), 1.0);
}

void main(){
  // a finer patch of land is drawn here instead
  for (int i = 0; i < ${MAX_HOLES}; i++) {
    vec4 h = uHoles[i];
    if (vWorld.x > h.x && vWorld.x < h.z && vWorld.z > h.y && vWorld.z < h.w) discard;
  }
  // how hazy: not at all on the detailed ground, more and more the further the land lies from it
  float away = 1e6;
  for (int i = 0; i < ${MAX_HOLES}; i++) {
    vec4 r = uPatches[i];
    vec2 q = max(max(r.xy - vWorld.xz, vWorld.xz - r.zw), vec2(0.0));
    away = min(away, length(q));
  }
  float blur = uBlurMax * smoothstep(0.0, uBlurReach, away);
  vec3 n = normalize(vNormal);
  float ash = vM1.r, grow = vM1.g, fields = vM1.b, heat = vM1.a;
  float pits = vM2.r, marsh = vM2.g, scree = vM2.b, pale = vM2.a;
  vec2 xz = vWorld.xz;
  float slope = 1.0 - n.y;
  float hk = clamp(vFeet / 9000.0, 0.0, 1.0);
  float d1 = snoise(vec3(xz * 0.35, 1.7)), d2 = snoise(vec3(xz * 1.6, 4.1)), d3 = snoise(vec3(xz * 6.0, 9.3));
  float detail = d1 * 0.5 + d2 * 0.3 + d3 * 0.2;
  // fine relief the one-mile grid cannot hold: rock, gullies and rubble, strongest on steep ground and close up
  float closeK = (1.0 - smoothstep(0.03, 0.25, fwidth(xz.x))) * (1.0 - blur);
  if (closeK > 0.0) {
    const float e = 0.08;
    float bx = snoise(vec3((xz + vec2(e, 0.0)) * 1.6, 4.1)), bz = snoise(vec3((xz + vec2(0.0, e)) * 1.6, 4.1));
    float cx = snoise(vec3((xz + vec2(e, 0.0)) * 6.0, 9.3)), cz = snoise(vec3((xz + vec2(0.0, e)) * 6.0, 9.3));
    vec3 g = vec3(d2 - bx, 0.0, d2 - bz) / e * 0.6 + vec3(d3 - cx, 0.0, d3 - cz) / e * 0.2;
    n = normalize(n + g * (0.02 + 0.5 * smoothstep(0.04, 0.35, slope)) * closeK);
  }

  // ---------- relief: what the ground is made of ----------
  vec3 land  = mix(vec3(0.30, 0.29, 0.21), vec3(0.40, 0.38, 0.32), hk);         // the lands outside
  vec3 green = mix(vec3(0.17, 0.24, 0.11), vec3(0.26, 0.31, 0.17), hk);
  vec3 field = mix(vec3(0.33, 0.27, 0.17), vec3(0.30, 0.28, 0.20), d1 * 0.5 + 0.5);
  vec3 ashC  = mix(vec3(0.13, 0.115, 0.105), vec3(0.27, 0.25, 0.23), smoothstep(0.12, 0.85, hk));
  vec3 rock  = mix(vec3(0.17, 0.155, 0.15), vec3(0.34, 0.32, 0.30), hk);
  vec3 marshC = vec3(0.19, 0.21, 0.15);
  vec3 col = land;
  col = mix(col, green, grow * (0.75 + 0.25 * d2));
  col = mix(col, field, fields);
  col = mix(col, marshC, marsh);
  col = mix(col, ashC, ash);
  col = mix(col, rock * (0.9 + 0.2 * d3), max(smoothstep(0.22, 0.55, slope) * (0.55 + 0.45 * ash), scree * 0.8));
  col = mix(col, vec3(0.42, 0.44, 0.38), pale * 0.35);
  // snow on the high peaks (never on Mordor's ash)
  float snow = smoothstep(8600.0, 11000.0, vFeet + d1 * 900.0) * smoothstep(0.6, 0.25, slope) * (1.0 - ash);
  col = mix(col, vec3(0.80, 0.80, 0.84), snow * 0.9);
  // marsh pools glint
  float pool = smoothstep(0.55, 0.75, snoise(vec3(xz * 0.9, 2.0))) * marsh;
  col = mix(col, vec3(0.10, 0.12, 0.10), pool * 0.8);
  // the pocked plain: thousands of pits, dark bowls with paler rims, of every size and not in rows
  vec2 pq = xz * 1.3 + vec2(snoise(vec3(xz * 0.2, 2.0)), snoise(vec3(xz * 0.2, 5.0))) * 0.6;
  vec2 cc = cells(pq);
  float present = step(0.3, cc.y) * smoothstep(-0.3, 0.3, snoise(vec3(xz * 0.12, 11.0)) + 0.15);
  float pr = mix(0.1, 0.36, cc.y * cc.y);
  float pit = (1.0 - smoothstep(pr * 0.5, pr, cc.x)) * present;
  float rim = smoothstep(pr * 0.95, pr * 1.1, cc.x) * (1.0 - smoothstep(pr * 1.1, pr * 1.45, cc.x)) * present;
  float near = (1.0 - smoothstep(0.18, 0.5, fwidth(pq.x))) * (1.0 - blur);   // too small to see: just darken the ground a little
  col *= 1.0 - pits * mix(0.12, pit * 0.5 - rim * 0.16, near);
  col *= 1.0 + detail * 0.13 * (1.0 - 0.7 * blur);

  // light: a low sun from the north-west, as map-makers draw it, plus the glow of fires
  vec3 L = normalize(uSun);
  float diff = max(dot(n, L), 0.0);
  // a map-maker's hillshade: slopes facing the light brighten, slopes turned away darken, flat ground stays as it is
  float flatLit = L.y;
  float shade = clamp((dot(n, L) - flatLit) * 2.2, -0.75, 0.9);
  float amb = 0.30 + 0.2 * n.y;
  // the Darkness dims and reddens the light, but the map stays readable
  vec3 skyTint = mix(vec3(1.0, 0.93, 0.85), vec3(0.95, 0.74, 0.62), uDark);
  vec3 lit = col * (amb * (1.0 + 0.1 * uDark) + diff * 0.95 * (1.0 - 0.32 * uDark)) * (1.0 + shade * 0.85) * skyTint;
  for (int i = 0; i < ${MAX_GLOWS}; i++) {
    vec2 dd = xz - uGlowPos[i].xy;
    float r = max(uGlowPos[i].z, 0.001);
    lit += col * uGlowCol[i] * exp(-dot(dd, dd) / (r * r)) * (0.6 + 0.4 * n.y);
  }
  // lava: rivers of fire on the Mountain, breathing slowly
  // thin braided runnels inside the painted hot ground, not a flood
  float flow = snoise(vec3(xz * 0.8 + vec2(0.0, uTime * 0.12), uTime * 0.05)) * 0.5 + 0.5;
  float v1 = 1.0 - abs(snoise(vec3(xz * 1.4, 5.0))), v2 = 1.0 - abs(snoise(vec3(xz * 3.3, 8.0)));
  float vein = max(smoothstep(0.84, 0.97, v1), smoothstep(0.88, 0.985, v2) * 0.7);
  vein = mix(0.35, vein, 1.0 - smoothstep(0.3, 0.9, fwidth(xz.x * 3.3)));   // far off, a glow rather than lines
  float lava = heat * min(uHeat, 1.0) * (0.06 + 0.9 * vein * smoothstep(0.25, 0.7, heat)) * (0.6 + 0.4 * flow);
  // shadows of the reek drifting west over the land
  // (only over the ash: the reek is Mordor's own)
  float sh = smoothstep(-0.1, 0.9, snoise(vec3(xz * 0.022 + uTime * vec2(-0.010, 0.002), uTime * 0.005)));
  lit *= 1.0 - sh * uReek * (0.12 + 0.22 * uDark) * smoothstep(0.2, 0.8, ash);
  vec3 relief = lit + vec3(1.0, 0.32, 0.06) * lava * 1.3 + vec3(1.0, 0.75, 0.3) * pow(lava, 3.0) * 0.7;

  // ---------- parchment: ink on old paper ----------
  float paperN = snoise(vec3(xz * 0.08, 3.0)) * 0.5 + snoise(vec3(xz * 0.9, 7.0)) * 0.15;
  vec3 paper = uPaper * (0.96 + 0.05 * paperN);
  vec3 pc = mix(paper, paper * vec3(0.86, 0.79, 0.66), smoothstep(1500.0, 8500.0, vFeet));
  pc = mix(pc, paper * vec3(0.86, 0.88, 0.74), grow * 0.6);
  pc = mix(pc, paper * vec3(0.90, 0.85, 0.75), fields * 0.5);
  pc *= mix(0.70, 1.07, clamp(diff * 0.95 + 0.25, 0.0, 1.0));
  float cv = vFeet / 500.0;
  float cw = fwidth(cv);
  float contour = (1.0 - smoothstep(0.0, cw * 1.3, abs(fract(cv - 0.5) - 0.5))) * (1.0 - smoothstep(0.35, 0.8, cw));
  float index = (1.0 - smoothstep(0.0, cw * 1.6, abs(fract(cv / 5.0 - 0.5) - 0.5) * 5.0)) * (1.0 - smoothstep(0.35, 0.8, cw * 5.0));
  pc = mix(pc, paper * vec3(0.97, 0.97, 1.0), snow * 0.6);
  pc = mix(pc, uInk, uContour * max(contour * 0.22, index * 0.4) * (1.0 - 0.65 * blur));
  pc = mix(pc, uInk, pits * mix(0.05, pit * 0.22, near));
  pc = mix(pc, vec3(0.62, 0.14, 0.06), clamp(heat * (0.15 + 0.75 * vein * smoothstep(0.25, 0.7, heat)), 0.0, 0.85));
  pc = mix(pc, vec3(0.45, 0.5, 0.36), marsh * 0.25 + pool * 0.3);

  vec3 color = mix(relief, pc, uStyle);
  // the blurred world: paler, greyer, softer
  vec3 haze = mix(vec3(0.30, 0.26, 0.22), uPaper * 0.93, uStyle);
  color = mix(color, vec3(dot(color, vec3(0.3, 0.59, 0.11))), 0.45 * blur);
  color = mix(color, haze, 0.35 * blur);

  // the 50-mile grid
  float gl = gridLine(xz, uGridStep) * uGrid;
  color = mix(color, mix(vec3(0.95, 0.75, 0.42), uInk, uStyle), gl * mix(0.35, 0.45, uStyle));

  float f = fogAmount(vWorld);
  color = mix(color, mix(uFogColor, uPaper, uStyle), f);
  gl_FragColor = vec4(color, 1.0);
}
`;

const WATER_FRAG = /* glsl */ `
uniform float uTime, uStyle, uFogDensity, uFogStart, uDark;
uniform vec3 uFogColor, uPaper, uInk, uSun;
uniform vec3 uTint;
varying vec3 vWorld;
${NOISE}
${FOG}
void main(){
  vec2 xz = vWorld.xz;
  float w = snoise(vec3(xz * 0.25, uTime * 0.05)) * 0.5 + snoise(vec3(xz * 1.3, uTime * 0.12)) * 0.25;
  vec3 deep = uTint * (0.95 + 0.3 * w);
  vec3 V = normalize(cameraPosition - vWorld);
  float fres = pow(1.0 - max(V.y, 0.0), 3.0);
  vec3 relief = mix(deep, vec3(0.42, 0.30, 0.24) * (1.0 - 0.5 * uDark), fres * 0.6);
  // a dull sheen where the light catches the ripples
  vec3 H = normalize(normalize(uSun) + V);
  vec3 nrm = normalize(vec3(snoise(vec3(xz * 2.2, uTime * 0.2)) * 0.12, 1.0, snoise(vec3(xz * 2.2 + 7.0, uTime * 0.2)) * 0.12));
  relief += vec3(0.9, 0.75, 0.6) * pow(max(dot(nrm, H), 0.0), 60.0) * 0.35 * (1.0 - 0.7 * uDark);
  relief += vec3(1.0, 0.8, 0.6) * pow(max(0.0, w), 6.0) * 0.12;
  // parchment water: pale blue-grey with fine hatching parallel to the shore
  float hatch = smoothstep(0.35, 0.5, abs(fract((xz.x + xz.y * 0.35) * 0.9) - 0.5));
  vec3 pc = mix(vec3(0.70, 0.74, 0.70), vec3(0.58, 0.64, 0.62), hatch * 0.6) * (uPaper / vec3(0.92, 0.86, 0.74));
  vec3 color = mix(relief, pc, uStyle);
  float f = fogAmount(vWorld);
  color = mix(color, mix(uFogColor, uPaper, uStyle), f);
  gl_FragColor = vec4(color, 1.0);
}
`;
const WATER_VERT = /* glsl */ `
varying vec3 vWorld;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;

/**
 * The land, drawn at several levels of detail. `layers` runs coarsest first: [{ field, blur, blurReach }].
 * The first covers the whole map; each later one is a patch of finer ground drawn over the coarser
 * layers, which leave a hole where it lies. Land outside every patch is drawn hazy, up to `blur`
 * (0..1, from the first layer) at `blurReach` miles from the nearest patch, so the eye goes to the
 * places the story actually visits.
 */
export class Terrain {
  constructor(layers, shared) {
    this.layers = layers;
    this.fields = layers.map((l) => l.field);
    this.field = this.fields[0];
    this.bounds = this.field.bounds;
    this.max = Math.max(...this.fields.map((f) => f.max));
    this.shared = shared;
    this.group = new THREE.Group();
    this.uniforms = {
      ...shared,
      uFeetPerUnit: { value: FEET_PER_MILE / VEX },
      uSun: { value: new THREE.Vector3(-0.55, 0.62, -0.55).normalize() },
      uHeat: { value: 1 },
      uGrid: { value: 0 },
      uGridStep: { value: 50 },
      uContour: { value: 1 },
      uGlowPos: { value: Array.from({ length: MAX_GLOWS }, () => new THREE.Vector3(0, 0, 0)) },
      uGlowCol: { value: Array.from({ length: MAX_GLOWS }, () => new THREE.Vector3(0, 0, 0)) },
      // every patch of detail, for the haze that grows with distance from them
      uPatches: { value: Array.from({ length: MAX_HOLES }, (_, i) => {
        const b = layers[i + 1]?.field.bounds;
        return b ? new THREE.Vector4(b.x0, b.y0, b.x1, b.y1) : new THREE.Vector4(1e7, 1e7, 1e7, 1e7);
      }) },
      uBlurMax: { value: layers.length > 1 ? (layers[0].blur ?? 1) : 0 },
      uBlurReach: { value: layers[0].blurReach ?? 40 },
    };
    this.meshes = layers.map((L, i) => this.#buildMesh(L, i));
    for (const m of this.meshes) this.group.add(m);
    this.mesh = this.meshes[0];
    // still water, once per lake, from the finest layer that holds it
    const seen = new Set();
    this.waters = [];
    for (let i = this.fields.length - 1; i >= 0; i--) for (const lake of this.fields[i].lakes) {
      if (seen.has(lake.id)) continue;
      seen.add(lake.id);
      const w = this.#buildWater(lake);
      this.waters.push(w);
      this.group.add(w);
    }
  }

  #buildMesh(L, li) {
    const { nx, ny, step, bounds, feet, mat } = L.field;
    const N = nx * ny;
    const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3);
    const m1 = new Uint8Array(N * 4), m2 = new Uint8Array(N * 4);
    const C = CHANNELS.length;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      pos[k * 3] = bounds.x0 + i * step;
      pos[k * 3 + 1] = sceneY(feet[k]);
      pos[k * 3 + 2] = bounds.y0 + j * step;
      // normal from the slopes either side
      const hl = sceneY(feet[j * nx + Math.max(0, i - 1)]), hr = sceneY(feet[j * nx + Math.min(nx - 1, i + 1)]);
      const hu = sceneY(feet[Math.max(0, j - 1) * nx + i]), hd = sceneY(feet[Math.min(ny - 1, j + 1) * nx + i]);
      const sx = (i > 0 && i < nx - 1 ? 2 : 1) * step, sz = (j > 0 && j < ny - 1 ? 2 : 1) * step;
      let a = -(hr - hl) / sx, b = 1, c = -(hd - hu) / sz;
      const l = Math.hypot(a, b, c); a /= l; b /= l; c /= l;
      nor[k * 3] = a; nor[k * 3 + 1] = b; nor[k * 3 + 2] = c;
      for (let q = 0; q < 4; q++) { m1[k * 4 + q] = mat[k * C + q]; m2[k * 4 + q] = mat[k * C + 4 + q]; }
    }
    const idx = new Uint32Array((nx - 1) * (ny - 1) * 6);
    let t = 0;
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      idx[t++] = a; idx[t++] = c; idx[t++] = b;
      idx[t++] = b; idx[t++] = c; idx[t++] = d;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('aMat1', new THREE.BufferAttribute(m1, 4, true));
    geo.setAttribute('aMat2', new THREE.BufferAttribute(m2, 4, true));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingSphere();
    // holes where finer layers lie, shrunk by a cell so the two overlap a little and no crack shows
    const holes = Array.from({ length: MAX_HOLES }, () => new THREE.Vector4(1e9, 1e9, -1e9, -1e9));
    let h = 0;
    for (let j = li + 1; j < this.layers.length && h < MAX_HOLES; j++) {
      const b = this.layers[j].field.bounds;
      if (b.x1 < bounds.x0 || b.x0 > bounds.x1 || b.y1 < bounds.y0 || b.y0 > bounds.y1) continue;
      holes[h++].set(b.x0 + step, b.y0 + step, b.x1 - step, b.y1 - step);
    }
    const uniforms = { ...this.uniforms, uHoles: { value: holes } };
    const back = this.layers.length - 1 - li;          // coarser layers sit a hair behind finer ones
    const mtl = new THREE.ShaderMaterial({
      uniforms, vertexShader: VERT, fragmentShader: FRAG,
      polygonOffset: back > 0, polygonOffsetFactor: back, polygonOffsetUnits: back * 2,
    });
    const mesh = new THREE.Mesh(geo, mtl);
    mesh.name = li ? `terrain:${L.id ?? li}` : 'terrain';
    return mesh;
  }

  #buildWater(lake) {
    const shape = new THREE.Shape(smooth(lake.poly, 3, true).map(([x, y]) => new THREE.Vector2(x, -y)));
    const geo = new THREE.ShapeGeometry(shape, 24);
    geo.rotateX(-Math.PI / 2);                        // shape's y (= -map y) becomes +z = map y
    const mtl = new THREE.ShaderMaterial({
      uniforms: { ...this.shared, uSun: this.uniforms.uSun, uTint: { value: new THREE.Color(lake.tint ?? '#1d1a16') } },
      vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mtl);
    mesh.position.y = sceneY(lake.level);
    mesh.name = `water:${lake.id ?? ''}`;
    return mesh;
  }

  /** Light the land around a point: a fire, a pale city. `color` is pre-multiplied by brightness. */
  setGlow(i, x, y, radius, r, g, b) {
    if (i >= MAX_GLOWS) return;
    this.uniforms.uGlowPos.value[i].set(x, y, radius);
    this.uniforms.uGlowCol.value[i].set(r, g, b);
  }

  /** Height in feet: from the finest layer that covers the point. */
  feetAt(x, y) {
    for (let i = this.fields.length - 1; i > 0; i--) {
      const b = this.fields[i].bounds;
      if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return sampleFeet(this.fields[i], x, y);
    }
    return sampleFeet(this.field, x, y);
  }
  yAt(x, y) { return sceneY(this.feetAt(x, y)); }
  contains(x, y) { const b = this.bounds; return x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1; }

  /** Where a ray from the camera first meets the ground, or null. Works on the height field, not the mesh. */
  raycast(ray, maxDist = 4000) {
    const o = ray.origin, d = ray.direction, b = this.bounds;
    let t = 0, prev = 0;
    // start where the ray enters the map's box, if it starts outside it
    const top = sceneY(this.max) + 1;
    if (o.y > top) { if (d.y >= 0) return null; t = (o.y - top) / -d.y; }
    for (let n = 0; n < 1500 && t < maxDist; n++) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      if (x < b.x0 - 50 || x > b.x1 + 50 || z < b.y0 - 50 || z > b.y1 + 50) { if (t > 50) return null; }
      const h = this.yAt(x, z);
      const gap = y - h;
      if (gap <= 0) {
        let lo = prev, hi = t;                         // close in on the crossing
        for (let k = 0; k < 18; k++) {
          const mid = (lo + hi) / 2;
          const yy = o.y + d.y * mid, hh = this.yAt(o.x + d.x * mid, o.z + d.z * mid);
          if (yy > hh) lo = mid; else hi = mid;
        }
        const px = o.x + d.x * hi, pz = o.z + d.z * hi;
        if (!this.contains(px, pz)) return null;
        return { x: px, y: pz, sceneY: o.y + d.y * hi, feet: feetOf(o.y + d.y * hi) };
      }
      prev = t;
      t += Math.max(0.08, gap * 0.45);
    }
    return null;
  }
}
