// Sculpture and stonework: robed figures, small geometry helpers, painted canvas surfaces,
// world emblems, and a shader patch that floodlights statues from below.
import * as THREE from 'three';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const UP = V(0, 1, 0);
/** A small seeded random generator, so a scene's details come out the same every visit. */
export function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- geometry helpers
export function merge(list, id = -1, colors = null) {
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  const col = colors ? new Float32Array(nv * 3) : null;
  let vo = 0, io = 0, part = 0;
  for (const g of list) {
    if (col) { const c = colors[part] ?? colors[colors.length - 1]; for (let k = 0; k < g.attributes.position.count; k++) col.set([c.r, c.g, c.b], (vo + k) * 3); }
    part++;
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
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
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
export function limb(a, b, r) {
  const len = a.distanceTo(b);
  const g = new THREE.CapsuleGeometry(r, Math.max(0.0001, len), 3, 10);
  orient(g, a, b);
  return g;
}
export function tube(a, b, r0, r1, seg = 12, open = false) {
  const g = new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), seg, 1, open);
  orient(g, a, b);
  return g;
}
export function ball(c, rx, ry = rx, rz = rx, seg = 14) {
  return new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7))).scale(rx, ry, rz).translate(c.x, c.y, c.z);
}
/** A draped surface of revolution with an oval section and vertical folds. prof rows: [y, radius, fold]. */
export function shell(prof, { segs = 56, depth = 0.62, seed = 0, a0 = Math.PI, a1 = Math.PI * 3, wx = 1 } = {}) {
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

// ---------------------------------------------------------------- robed figures
export const ROBE = [
  [0.0, 0.205, 0.1], [0.025, 0.207, 0.1], [0.07, 0.199, 0.09], [0.15, 0.186, 0.08], [0.25, 0.173, 0.066],
  [0.35, 0.161, 0.05], [0.44, 0.151, 0.036], [0.51, 0.142, 0.024], [0.565, 0.134, 0.014], [0.62, 0.139, 0.01],
  [0.68, 0.147, 0.009], [0.73, 0.151, 0.007], [0.765, 0.147, 0.004], [0.79, 0.132, 0.002], [0.81, 0.104, 0],
  [0.828, 0.066, 0], [0.845, 0.042, 0], [0.87, 0.036, 0], [0.885, 0.034, 0],
];
export const MANTLE = [
  [0.0, 0.232, 0.15], [0.1, 0.222, 0.14], [0.3, 0.198, 0.11], [0.5, 0.181, 0.08], [0.65, 0.175, 0.05],
  [0.74, 0.172, 0.025], [0.785, 0.16, 0.01], [0.81, 0.13, 0], [0.826, 0.1, 0],
];
export const CAPELET = [[0.655, 0.192, 0.07], [0.7, 0.181, 0.05], [0.75, 0.17, 0.02], [0.785, 0.155, 0.005], [0.81, 0.124, 0], [0.832, 0.082, 0]];
export const POSES = ['staff', 'orb', 'sword', 'torch', 'tablet', 'folded', 'welcome', 'oath'];   // the founders cycle through these
export const HATS = ['bare', 'hood', 'crown', 'mitre', 'rays', 'circlet'];
// also available: poses 'saber', 'salute', 'holocron'; hat 'hoodDown'

/**
 * A robed figure one unit tall, facing +z, standing on y = 0.
 * pose: what the hands do; hat: what crowns the head; drape: 'mantle', 'capelet' or none.
 * Returns the merged geometry and, for a raised torch, where its flame sits.
 */
export function buildFigure({ id = -1, seed: s0 = 1, pose = 'folded', hat = 'bare', drape = null, belt = false, detail = 1 } = {}) {
  const D = (n) => Math.max(8, Math.round(n * detail));
  const rnd = mulberry32(s0);
  const wx = 0.95 + rnd() * 0.12, seed = rnd() * 6.28, foldK = 0.75 + rnd() * 0.5;
  const P = (prof) => prof.map(([y, r, f]) => [y, r, f * foldK]);
  const parts = [shell(P(ROBE), { segs: D(64), depth: 0.62, seed, wx })];
  if (drape === 'mantle') parts.push(shell(P(MANTLE), { segs: D(40), depth: 0.68, seed: seed + 1, wx, a0: Math.PI - 1.35, a1: Math.PI + 1.35 }));
  if (drape === 'capelet') parts.push(shell(P(CAPELET), { segs: D(48), depth: 0.66, seed: seed + 2, wx }));
  if (belt) parts.push(new THREE.TorusGeometry(1, 0.075, 6, 40).rotateX(Math.PI / 2).scale(0.137 * wx, 0.137, 0.137 * 0.63).translate(0, 0.565, 0));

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
    case 'saber':                        // a lightsaber held point-down, both hands on the hilt
      arm(shR, V(0.165 * wx, 0.59, 0.05), V(0.02, 0.575, 0.17));
      arm(shL, V(-0.165 * wx, 0.59, 0.05), V(-0.02, 0.545, 0.17));
      parts.push(tube(V(0, 0.625, 0.175), V(0, 0.5, 0.175), 0.015, 0.015, 12));
      parts.push(new THREE.TorusGeometry(0.018, 0.005, 6, 16).rotateX(Math.PI / 2).translate(0, 0.505, 0.175));
      parts.push(tube(V(0, 0.5, 0.175), V(0, 0.05, 0.175), 0.012, 0.012, 10), ball(V(0, 0.05, 0.175), 0.012));
      break;
    case 'salute':                       // the hilt upright before the face, the blade raised
      arm(shR, V(0.16 * wx, 0.6, 0.07), V(0.012, 0.6, 0.155));
      arm(shL, V(-0.16 * wx, 0.62, 0.07), V(-0.012, 0.655, 0.155));
      parts.push(tube(V(0, 0.565, 0.165), V(0, 0.705, 0.165), 0.015, 0.015, 12));
      parts.push(new THREE.TorusGeometry(0.018, 0.005, 6, 16).rotateX(Math.PI / 2).translate(0, 0.7, 0.165));
      parts.push(tube(V(0, 0.705, 0.17), V(0, 1.16, 0.17), 0.011, 0.011, 10), ball(V(0, 1.16, 0.17), 0.011));
      break;
    case 'holocron':                     // a holocron held in both hands
      arm(shR, V(0.17 * wx, 0.6, 0.05), V(0.048, 0.655, 0.15));
      arm(shL, V(-0.17 * wx, 0.6, 0.05), V(-0.048, 0.655, 0.15));
      parts.push(new THREE.BoxGeometry(0.07, 0.07, 0.07).rotateY(Math.PI / 4).rotateX(0.5).translate(0, 0.7, 0.165));
      break;
    case 'oath':
      arm(shR, V(0.18 * wx, 0.64, 0.06), V(0.19, 0.83, 0.1));
      parts.push(ball(V(0.19, 0.865, 0.1), 0.026, 0.042, 0.012));
      arm(shL, V(-0.172 * wx, 0.6, 0.02), V(-0.18, 0.47, 0.06));
      parts.push(tube(V(-0.18, 0.47, -0.02), V(-0.18, 0.47, 0.14), 0.018, 0.018, 12));
      break;
  }

  switch (hat) {
    case 'hoodDown':                     // a hood lowered onto the shoulders
      parts.push(new THREE.TorusGeometry(0.072, 0.032, 10, 28).rotateX(Math.PI / 2 - 0.35).scale(1.05, 1, 0.9).translate(0, 0.835, -0.022));
      parts.push(ball(V(0, hy + 0.024, -0.008), 0.047, 0.05, 0.052, 14));
      break;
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
  return { geo: merge(parts, id), torch };
}

// ---------------------------------------------------------------- painted surfaces
// ---------------------------------------------------------------- painted surfaces
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
export function texOf(c, { repeat = [1, 1], aniso = 1, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function speckle(g, w, h, n, rnd, a = 0.05) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}

/** Square stone slabs, 8 to a side, with a heavier joint every 64 units. */
export function plazaCanvas(rnd) {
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

/** Mown grass in two-tone stripes. */
export function lawnCanvas(rnd) {
  const [c, g] = canvas(128, 128);
  g.fillStyle = '#4a733f'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#537d47'; g.fillRect(0, 0, 64, 128);
  speckle(g, 128, 128, 2500, rnd, 0.08);
  return c;
}

/** One of many procedural world emblems: a ring around a sunburst, star, crescent, ringed planet, orbits, chevrons or a wheel. */
export function drawEmblem(g, cx, cy, R, rnd, color) {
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

// ---------------------------------------------------------------- material patches
// ---------------------------------------------------------------- material patches
/**
 * Floodlights at a statue's feet, faked in the shader: brightest low down and on the side facing +z.
 * Needs an aIdx attribute (per vertex or per instance) indexing U.lit, an array of `count` floats.
 * `top` and `foot` set how bright the light is at the head and at the feet.
 */
export function patchUplight(mat, U, hScale, key, count, { top = 0.5, foot = 1.2 } = {}) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uLit = U.lit; sh.uniforms.uUpGain = U.upGain; sh.uniforms.uUpCol = U.upCol;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aIdx;
uniform float uLit[${count}];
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
  float fall = ${top.toFixed(3)} + ${(foot - top).toFixed(3)} * pow(1.0 - smoothstep(0.0, 1.05, vUpH), 1.6);
  totalEmissiveRadiance += uUpCol * diffuseColor.rgb * vUpLit * uUpGain * face * fall;
}`);
  };
  mat.customProgramCacheKey = () => key;
}
