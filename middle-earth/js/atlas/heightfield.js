// Builds the land from a list of plain-data operations, so a region describes its ground
// ("a ridge along this line, 7,000 feet high"; "a bitter lake inside this shore") instead of
// shipping a height map. Pure computation, no three.js: it could move to a worker unchanged.
//
// Heights are in feet. The grid covers `bounds` (miles) with one sample every `step` miles.
//
// Operations, in the order they take effect (each region's list is merged, then sorted by stage):
//   ground  base   { feet }                                  the whole map
//           area   { poly, feet, edge, mode, noise, warp }    raise, lower or level a district (mode: set | add | max | min)
//                  (every op with a poly takes `warp`: how many miles its border may wander; default half of `edge`, at most 6)
//           ramp   { poly, edge, from:[x,y,ft], to:[x,y,ft] } a district that slopes evenly from one point to another
//           hills  { poly, feet, scale, edge, ridged }        broken, hilly ground
//   relief ridge  { path, feet, width, rough, asym, profile, taper, freq }  a mountain range along a line
//           cone   { at, base:{radius,feet}, cone:{radius,feet}, crater:{radius,depth} }  a volcano, or a hill (any part may be left out)
//           ranges and cones are merged by taking the higher, so where two ranges meet they join, not stack
//   finish carve  { path, width, floor }                     a valley, pass or river bed cut down to `floor` feet
//           lake   { poly, level, depth, shore }             still water: the ground is pressed below `level`
//           pits   { poly, count, radius:[a,b], depth }      scattered craters
//           noise  { feet, scale, poly, edge }               fine roughness
//   colour paint  { poly | path+width, channel, value, edge, noise }  what the ground is made of (see CHANNELS)

import { makeNoise } from './noise.js';
import { smooth, cumulative, segDist, polyDist, bbox, clamp, smoothstep, lerp, rng } from './geom.js';

/** What the ground is made of. Each is a 0..1 weight per sample, packed into two RGBA vertex attributes. */
export const CHANNELS = ['ash', 'growth', 'fields', 'heat', 'pits', 'marsh', 'scree', 'pale'];

const STAGE = { base: -1, area: 0, ramp: 0, hills: 0, ridge: 1, cone: 1, carve: 2, lake: 2, pits: 2, noise: 2, paint: 3 };

export function buildHeightfield({ bounds, step = 1, ops = [], seed = 7 }) {
  const nx = Math.floor((bounds.x1 - bounds.x0) / step) + 1;
  const ny = Math.floor((bounds.y1 - bounds.y0) / step) + 1;
  const N = nx * ny;
  const ground = new Float32Array(N);
  const relief = new Float32Array(N);
  const mat = new Uint8Array(N * CHANNELS.length);
  const lakes = [];
  const noise = makeNoise(seed);
  const X = (i) => bounds.x0 + i * step, Y = (j) => bounds.y0 + j * step;

  // Visit every sample inside a box (in miles), clipped to the grid.
  function each(box, fn) {
    if (box.x1 < bounds.x0 || box.x0 > bounds.x1 || box.y1 < bounds.y0 || box.y0 > bounds.y1) return;   // nothing of it here
    const i0 = clamp(Math.floor((box.x0 - bounds.x0) / step), 0, nx - 1), i1 = clamp(Math.ceil((box.x1 - bounds.x0) / step), 0, nx - 1);
    const j0 = clamp(Math.floor((box.y0 - bounds.y0) / step), 0, ny - 1), j1 = clamp(Math.ceil((box.y1 - bounds.y0) / step), 0, ny - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * nx + i, X(i), Y(j));
  }
  const all = { x0: bounds.x0, y0: bounds.y0, x1: bounds.x1, y1: bounds.y1 };

  // Weight 1 well inside a polygon, 0 well outside, easing across `edge` miles either side of the line.
  // The line itself is warped a little (`warp` miles) so no district has ruler-straight borders.
  const inside = (poly, edge, warp = Math.min(6, edge * 0.5)) => (x, y) => {
    const wx = warp ? warp * noise.fbm(x / 18 + 31.7, y / 18 - 5.3, 3) : 0, wy = warp ? warp * noise.fbm(x / 18 - 12.9, y / 18 + 44.1, 3) : 0;
    const d = polyDist(poly, x + wx, y + wy);
    return edge > 0 ? smoothstep(edge, -edge, d) : d <= 0 ? 1 : 0;
  };

  // Nearest point of a path for every sample within `reach` miles of it, found segment by segment.
  const scratchD = new Float32Array(N), scratchS = new Float32Array(N), scratchSide = new Int8Array(N);
  const touched = new Int32Array(N), mark = new Uint8Array(N);
  function nearPath(path, reach) {
    const cum = cumulative(path);
    let count = 0;
    for (let s = 0; s < path.length - 1; s++) {
      const a = path[s], b = path[s + 1];
      const box = bbox([a, b], reach);
      const len = cum[s + 1] - cum[s];
      each(box, (k, x, y) => {
        const r = segDist(x, y, a[0], a[1], b[0], b[1]);
        if (r.d > reach) return;
        if (!mark[k]) { mark[k] = 1; touched[count++] = k; scratchD[k] = Infinity; }
        if (r.d < scratchD[k]) { scratchD[k] = r.d; scratchS[k] = cum[s] + r.t * len; scratchSide[k] = r.cross >= 0 ? 1 : -1; }
      });
    }
    for (let c = 0; c < count; c++) mark[touched[c]] = 0;
    return { count, length: cum[cum.length - 1] };
  }
  const profileAt = (profile, k) => {
    if (!profile?.length) return 1;
    if (profile.length === 1) return profile[0];
    const f = clamp(k, 0, 1) * (profile.length - 1), i = Math.min(profile.length - 2, Math.floor(f));
    return lerp(profile[i], profile[i + 1], f - i);
  };

  const OPS = {
    base(op) { ground.fill(op.feet); },

    area(op) {
      const w = inside(op.poly, op.edge ?? 4, op.warp), mode = op.mode ?? 'set';
      each(bbox(op.poly, (op.edge ?? 4) + step), (k, x, y) => {
        const a = w(x, y); if (a <= 0) return;
        let v = op.feet;
        if (op.noise) v += op.noise.feet * noise.fbm(x / op.noise.scale + 3.1, y / op.noise.scale - 7.7, 4);
        if (mode === 'set') ground[k] = lerp(ground[k], v, a);
        else if (mode === 'add') ground[k] += v * a;
        else if (mode === 'max') ground[k] = Math.max(ground[k], lerp(ground[k], v, a));
        else if (mode === 'min') ground[k] = Math.min(ground[k], lerp(ground[k], v, a));
      });
    },

    ramp(op) {
      const w = inside(op.poly, op.edge ?? 4, op.warp);
      const [ax, ay, af] = op.from, [bx, by, bf] = op.to;
      const vx = bx - ax, vy = by - ay, len2 = vx * vx + vy * vy;
      each(bbox(op.poly, (op.edge ?? 4) + step), (k, x, y) => {
        const a = w(x, y); if (a <= 0) return;
        const t = clamp(((x - ax) * vx + (y - ay) * vy) / len2, 0, 1);
        ground[k] = lerp(ground[k], lerp(af, bf, smoothstep(0, 1, t)), a);
      });
    },

    hills(op) {
      const w = inside(op.poly, op.edge ?? 6, op.warp), sc = op.scale ?? 12;
      each(bbox(op.poly, (op.edge ?? 6) + step), (k, x, y) => {
        const a = w(x, y); if (a <= 0) return;
        const v = op.ridged ? noise.ridged(x / sc + 5.3, y / sc + 1.9, 4) : Math.max(0, noise.fbm(x / sc + 5.3, y / sc + 1.9, 4) * 0.5 + 0.5);
        ground[k] += op.feet * v * a;
      });
    },

    ridge(op) {
      const path = smooth(op.path, 2);
      const W = op.width ?? 10, asym = op.asym ?? 0, rough = op.rough ?? 0.7, freq = op.freq ?? 0.09;
      const taper = op.taper ?? W, off = (op.seed ?? 0) * 13.37;
      const reach = W * (1 + Math.abs(asym)) * 1.4 + step;
      const { count, length: L } = nearPath(path, reach);
      for (let c = 0; c < count; c++) {
        const k = touched[c], i = k % nx, j = (k / nx) | 0, x = X(i), y = Y(j);
        const s = scratchS[k], side = scratchSide[k];
        // wander the distance a little so the crest and the foothills are not ruler-straight
        const d = Math.max(0, scratchD[k] + noise.fbm(x * 0.045 + off, y * 0.045 - off, 3) * W * 0.38);
        const Wside = W * (1 + asym * side);
        const u = d / Wside; if (u >= 1) continue;
        const cc = 1 - u, shape = cc * cc * (3 - 2 * cc);
        const ends = smoothstep(0, taper, s) * smoothstep(0, taper, L - s);
        const peaks = 0.82 + 0.36 * (noise.fbm(s * 0.035 + off, 4.2, 3) * 0.5 + 0.5);
        const r = noise.ridged(x * freq + off, y * freq - off, 5);
        const m = op.feet * profileAt(op.profile, s / L) * ends * peaks * shape * (1 - rough + rough * (0.3 + 0.95 * r));
        if (m > relief[k]) relief[k] = m;
      }
    },

    cone(op) {
      const [cx, cy] = op.at, B = op.base, C = op.cone, K = op.crater;
      const R = Math.max(B?.radius ?? 0, C?.radius ?? 0);
      each({ x0: cx - R, y0: cy - R, x1: cx + R, y1: cy + R }, (k, x, y) => {
        const d = Math.hypot(x - cx, y - cy);
        const ang = Math.atan2(y - cy, x - cx);
        const gully = 1 + 0.1 * noise.n2(Math.cos(ang) * 3 + 9, Math.sin(ang) * 3 + d * 0.35);   // lava gullies down the flanks
        let h = 0;
        if (B && d < B.radius) { const s = 1 - d / B.radius; h += B.feet * s * s * (3 - 2 * s) * gully; }   // the broad base
        if (C && d < C.radius) { const u = d / C.radius; h += C.feet * Math.pow(1 - u, 1.45) * gully; }
        if (K && d < K.radius) h -= K.depth * (1 - (d / K.radius) ** 2);
        if (h > relief[k]) relief[k] = h;
      });
    },

    carve(op, H) {
      const path = smooth(op.path, op.smooth ?? 2);
      const W = op.width ?? 2;
      const { count, length: L } = nearPath(path, W + step);
      const floors = Array.isArray(op.floor) ? op.floor : [op.floor];
      for (let c = 0; c < count; c++) {
        const k = touched[c];
        const d = scratchD[k]; if (d > W) continue;
        const w = smoothstep(W, W * 0.3, d);
        const target = profileAt(floors, scratchS[k] / L) + (op.bank ?? 0) * (d / W) ** 2;
        H[k] = Math.min(H[k], lerp(H[k], target, w));
      }
    },

    lake(op, H) {
      const shore = op.shore ?? 3, depth = op.depth ?? 120;
      each(bbox(op.poly, shore + step), (k, x, y) => {
        const d = polyDist(op.poly, x, y);
        if (d <= 0) H[k] = Math.min(H[k], op.level - depth * smoothstep(0, shore * 2, -d));
        else if (d < shore && H[k] > op.level) H[k] = lerp(op.level + 15, H[k], smoothstep(0, shore, d));
      });
      lakes.push({ id: op.id, poly: op.poly, level: op.level, tint: op.tint });
    },

    pits(op, H) {
      const r = rng(op.seed ?? 99), box = bbox(op.poly);
      const [rmin, rmax] = op.radius ?? [1, 3];
      for (let n = 0; n < (op.count ?? 60); n++) {
        const px = lerp(box.x0, box.x1, r()), py = lerp(box.y0, box.y1, r());
        if (polyDist(op.poly, px, py) > 0) continue;
        const rad = lerp(rmin, rmax, r() * r()), dep = (op.depth ?? 120) * (0.5 + r());
        each({ x0: px - rad * 1.4, y0: py - rad * 1.4, x1: px + rad * 1.4, y1: py + rad * 1.4 }, (k, x, y) => {
          const u = Math.hypot(x - px, y - py) / rad;
          if (u < 1) H[k] -= dep * (1 - u * u);
          else if (u < 1.4) H[k] += dep * 0.25 * Math.sin(((u - 1) / 0.4) * Math.PI);   // a low rim of thrown-up earth
        });
      }
    },

    noise(op, H) {
      const sc = op.scale ?? 4;
      const w = op.poly ? inside(op.poly, op.edge ?? 4, op.warp) : () => 1;
      each(op.poly ? bbox(op.poly, (op.edge ?? 4) + step) : all, (k, x, y) => {
        const a = w(x, y); if (a <= 0) return;
        H[k] += op.feet * noise.fbm(x / sc - 11.1, y / sc + 2.2, 3) * a;
      });
    },

    paint(op) {
      const ch = CHANNELS.indexOf(op.channel);
      if (ch < 0) throw new Error(`Unknown ground channel: ${op.channel}`);
      const value = op.value ?? 1, edge = op.edge ?? 3, nz = op.noise ?? 0;
      const write = (k, x, y, a) => {
        if (a <= 0) return;
        let v = value * a;
        if (nz) v *= clamp(1 - nz + nz * (noise.fbm(x / 6 + ch * 7, y / 6, 3) + 0.6), 0, 1);
        const at = k * CHANNELS.length + ch, byte = Math.round(clamp(v, 0, 1) * 255);
        mat[at] = op.mode === 'set' ? byte : Math.max(mat[at], byte);
      };
      if (op.path) {
        const path = smooth(op.path, 2), W = op.width ?? 2;
        const { count } = nearPath(path, W + edge + step);
        for (let c = 0; c < count; c++) {
          const k = touched[c], x = X(k % nx), y = Y((k / nx) | 0);
          write(k, x, y, smoothstep(W + edge, W, scratchD[k]));
        }
      } else if (op.poly) {
        const w = inside(op.poly, edge, op.warp);
        each(bbox(op.poly, edge + step), (k, x, y) => write(k, x, y, w(x, y)));
      } else {
        each(all, (k, x, y) => write(k, x, y, 1));
      }
    },
  };

  const ordered = ops.map((op, i) => ({ op, i })).sort((a, b) => (STAGE[a.op.op] - STAGE[b.op.op]) || a.i - b.i);
  let H = null;
  for (const { op } of ordered) {
    const fn = OPS[op.op];
    if (!fn) throw new Error(`Unknown terrain operation: ${op.op}`);
    if (STAGE[op.op] >= 2 && !H) {            // ranges are done: lay them on the ground
      H = ground;
      for (let k = 0; k < N; k++) H[k] += relief[k];
    }
    fn(op, H);
  }
  if (!H) { H = ground; for (let k = 0; k < N; k++) H[k] += relief[k]; }

  let min = Infinity, max = -Infinity;
  for (let k = 0; k < N; k++) { if (H[k] < min) min = H[k]; if (H[k] > max) max = H[k]; }
  return { bounds, step, nx, ny, feet: H, mat, lakes, min, max };
}

/** Height in feet at any point of the map, smoothly between samples. */
export function sampleFeet(field, x, y) {
  const { bounds, step, nx, ny, feet } = field;
  const fx = clamp((x - bounds.x0) / step, 0, nx - 1.0001), fy = clamp((y - bounds.y0) / step, 0, ny - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
  const k = j * nx + i;
  return lerp(lerp(feet[k], feet[k + 1], u), lerp(feet[k + nx], feet[k + nx + 1], u), v);
}

/** The ground channels (ash, growth...) at a point, nearest sample. */
export function sampleGround(field, x, y) {
  const { bounds, step, nx, ny, mat } = field;
  const i = clamp(Math.round((x - bounds.x0) / step), 0, nx - 1), j = clamp(Math.round((y - bounds.y0) / step), 0, ny - 1);
  const k = (j * nx + i) * CHANNELS.length, out = {};
  CHANNELS.forEach((c, n) => { out[c] = mat[k + n] / 255; });
  return out;
}
