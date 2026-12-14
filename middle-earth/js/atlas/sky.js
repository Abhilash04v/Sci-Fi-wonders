// Sky and cloud: a dome that is only seen when the map is tilted, and a drifting layer of reek.
import * as THREE from 'three';
import { NOISE } from '../../../js/core/glsl.js';

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }
`;
const SKY_FRAG = /* glsl */ `
uniform vec3 uHorizon, uZenith, uPaper;
uniform float uStyle, uDark;
varying vec3 vDir;
void main(){
  float h = clamp(vDir.y, 0.0, 1.0);
  vec3 c = mix(uHorizon, uZenith, pow(h, 0.45));
  c *= 1.0 - 0.45 * uDark;
  gl_FragColor = vec4(mix(c, uPaper * 0.97, uStyle), 1.0);
}
`;

const CLOUD_VERT = /* glsl */ `
varying vec3 vWorld;
varying vec2 vUv;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const CLOUD_FRAG = /* glsl */ `
uniform float uTime, uAmount, uStyle, uDark, uFade;
uniform vec2 uWind;
uniform vec3 uGlowAt;
varying vec3 vWorld;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 p = vWorld.xz * 0.012 + uWind * uTime * 0.004;
  float n = fbm3(vec3(p, uTime * 0.004)) * 0.5 + 0.5;
  float a = smoothstep(0.42 - 0.2 * uDark, 0.85, n) * uAmount;
  vec3 c = mix(vec3(0.18, 0.14, 0.12), vec3(0.08, 0.06, 0.05), uDark);
  // the underside of the cloud lit red by the Mountain's fire
  float g = exp(-distance(vWorld.xz, uGlowAt.xy) / max(uGlowAt.z, 1.0));
  c += vec3(0.55, 0.14, 0.03) * g;
  // fade near the camera so we can see through it when we fly low
  float near = smoothstep(4.0, 30.0, distance(vWorld, cameraPosition));
  // the reek is Mordor's own: it thins out towards the edges of its sheet
  vec2 e = abs(vUv - 0.5);
  float edge = 1.0 - smoothstep(0.3, 0.5, max(e.x, e.y));
  gl_FragColor = vec4(c, a * near * uFade * edge * (1.0 - uStyle));
}
`;

/** `bounds`: the box of land the reek and cloud hang over (null for none). */
export function makeSky(shared, bounds) {
  const group = new THREE.Group();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: { uHorizon: { value: new THREE.Color('#4a2a1c') }, uZenith: { value: new THREE.Color('#0d0a0a') }, uPaper: shared.uPaper, uStyle: shared.uStyle, uDark: shared.uDark },
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false,
    }),
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  group.add(sky);

  bounds ??= { x0: 0, y0: 0, x1: 1, y1: 1 };
  const w = bounds.x1 - bounds.x0, h = bounds.y1 - bounds.y0;
  const cloudU = {
    uTime: shared.uTime, uStyle: shared.uStyle, uDark: shared.uDark,
    uAmount: { value: 0.5 }, uFade: { value: 0 }, uWind: { value: new THREE.Vector2(-1, 0.2) }, uGlowAt: { value: new THREE.Vector3(0, 0, 30) },
  };
  const cloud = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.5, h * 1.5, 1, 1).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({ uniforms: cloudU, vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
  );
  cloud.position.set((bounds.x0 + bounds.x1) / 2, 11, (bounds.y0 + bounds.y1) / 2);
  cloud.renderOrder = 40;
  group.add(cloud);

  return {
    group, cloud, uniforms: cloudU,
    update(camera, tilt) {
      sky.position.copy(camera.position);
      sky.scale.setScalar(camera.far * 0.9);
      // seen from straight above the reek would hide the map, so it gathers as the view tilts
      const k = Math.min(1, Math.max(0, (tilt - 0.15) / 0.5));
      cloudU.uFade.value = k * k * (3 - 2 * k);
      cloud.visible = k > 0 && cloudU.uAmount.value > 0.01;
    },
  };
}
