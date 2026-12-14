// Lines laid over the land: rivers, roads, borders, journeys and the measuring tape.
// Each is a ribbon draped on the terrain whose width is kept in screen pixels, like ink on a map,
// so a road stays a crisp line whether you are looking at all of Mordor or a single valley.
import * as THREE from 'three';
import { resample, smooth, cumulative } from './geom.js';

const VERT = /* glsl */ `
attribute vec2 aPerp;
attribute float aSide;
attribute float aDist;
uniform float uWidthPx, uLiftPx, uPxScale;
varying float vDist, vSide, vPerPx;
void main(){
  vec4 mvc = modelViewMatrix * vec4(position, 1.0);
  float perPx = max(-mvc.z, 0.01) * uPxScale;          // miles per screen pixel at this depth
  vec3 p = position + vec3(aPerp.x, 0.0, aPerp.y) * aSide * uWidthPx * 0.5 * perPx;
  p.y += uLiftPx * perPx;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  vDist = aDist; vSide = aSide; vPerPx = perPx;
}
`;
const FRAG = /* glsl */ `
uniform vec3 uColor, uInkColor;
uniform float uOpacity, uDashPx, uGapPx, uProgress, uFrom, uTime, uFlow, uStyle, uSoft, uHeadGlow;
varying float vDist, vSide, vPerPx;
void main(){
  if (vDist > uProgress || vDist < uFrom) discard;
  float a = uOpacity * (1.0 - smoothstep(1.0 - uSoft, 1.0, abs(vSide)));
  if (uDashPx > 0.0) {
    float m = mod(vDist / vPerPx - uTime * uFlow, uDashPx + uGapPx);
    a *= smoothstep(0.0, 1.0, m) * (1.0 - smoothstep(uDashPx - 1.0, uDashPx, m));
  }
  vec3 c = mix(uColor, uInkColor, uStyle);
  // the leading end of a journey burns brighter
  float head = uHeadGlow * exp(-max(0.0, uProgress - vDist) / 6.0);
  c += vec3(1.0, 0.85, 0.6) * head;
  gl_FragColor = vec4(c, a);
}
`;

export class Lines {
  /** `shared` holds uTime, uStyle and uPxScale (miles per pixel at unit depth), kept up to date by the atlas. */
  constructor(terrain, shared) {
    this.terrain = terrain;
    this.shared = shared;
    this.group = new THREE.Group();
    this.group.name = 'lines';
  }

  /**
   * Drape a path. Options:
   *   width (px), color, ink (colour in parchment style), opacity, dash/gap (px), flow (px per second),
   *   lift (px above the ground), closed, soft (0..1 edge softness), order (draw order), onTop (ignore hills),
   *   additive (for glows), smoothing (corner-rounding passes), step (miles between samples)
   */
  add(path, o = {}) {
    let pts = path;
    if (o.closed) pts = [...pts, pts[0]];
    if (o.smoothing ?? 2) pts = smooth(pts, o.smoothing ?? 2, false);
    pts = resample(pts, o.step ?? 0.35);
    const cum = cumulative(pts);
    const n = pts.length;
    const pos = new Float32Array(n * 2 * 3), perp = new Float32Array(n * 2 * 2), side = new Float32Array(n * 2), dist = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1];
      const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const [x, y] = pts[i];
      // never dip below the ground between samples: take the highest of a few nearby heights
      const h = Math.max(this.terrain.yAt(x, y), this.terrain.yAt(x + tx * 0.2, y + ty * 0.2), this.terrain.yAt(x - tx * 0.2, y - ty * 0.2));
      for (let s = 0; s < 2; s++) {
        const v = i * 2 + s;
        pos[v * 3] = x; pos[v * 3 + 1] = h; pos[v * 3 + 2] = y;
        perp[v * 2] = -ty; perp[v * 2 + 1] = tx;
        side[v] = s ? 1 : -1;
        dist[v] = cum[i];
      }
    }
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPerp', new THREE.BufferAttribute(perp, 2));
    geo.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
    geo.setAttribute('aDist', new THREE.BufferAttribute(dist, 1));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    const length = cum[n - 1];
    const uniforms = {
      uTime: this.shared.uTime, uStyle: this.shared.uStyle, uPxScale: this.shared.uPxScale,
      uWidthPx: { value: o.width ?? 2 },
      uLiftPx: { value: o.lift ?? 1.5 },
      uColor: { value: new THREE.Color(o.color ?? '#e8d9b5') },
      uInkColor: { value: new THREE.Color(o.ink ?? o.color ?? '#3b2a1a') },
      uOpacity: { value: o.opacity ?? 1 },
      uDashPx: { value: o.dash ?? 0 },
      uGapPx: { value: o.gap ?? 0 },
      uFlow: { value: o.flow ?? 0 },
      uProgress: { value: o.progress ?? length + 1 },
      uFrom: { value: -1 },
      uSoft: { value: o.soft ?? 0.45 },
      uHeadGlow: { value: 0 },
    };
    const mtl = new THREE.ShaderMaterial({
      uniforms, vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, depthTest: !o.onTop,
      blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const mesh = new THREE.Mesh(geo, mtl);
    mesh.renderOrder = o.order ?? 10;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    const line = {
      mesh, length, uniforms, points: pts, cum,
      setProgress: (miles) => { uniforms.uProgress.value = miles; },
      setFrom: (miles) => { uniforms.uFrom.value = miles; },
      set visible(v) { mesh.visible = v; },
      get visible() { return mesh.visible; },
      dispose: () => { this.group.remove(mesh); geo.dispose(); mtl.dispose(); },
    };
    return line;
  }
}
