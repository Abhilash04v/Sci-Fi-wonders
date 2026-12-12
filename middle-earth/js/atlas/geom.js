// Flat geometry on the map: paths (lists of [x, y] points) and polygons (closed paths).

export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smoothstep = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

/** Running length along a path: cum[i] is the distance from the start to point i. */
export function cumulative(path) {
  const cum = new Float64Array(path.length);
  for (let i = 1; i < path.length; i++) cum[i] = cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return cum;
}
export const pathLength = (path) => { const c = cumulative(path); return c[c.length - 1] ?? 0; };

/** The point at distance s along a path, and the direction of travel there. */
export function along(path, cum, s) {
  const n = path.length;
  if (n === 1) return { x: path[0][0], y: path[0][1], dx: 1, dy: 0, i: 0 };
  s = clamp(s, 0, cum[n - 1]);
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; }
  const seg = cum[hi] - cum[lo] || 1;
  const k = (s - cum[lo]) / seg;
  const a = path[lo], b = path[hi];
  const dx = (b[0] - a[0]) / seg, dy = (b[1] - a[1]) / seg;
  return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), dx, dy, i: lo };
}

/** Evenly spaced points every `step` miles (the last point is always kept). */
export function resample(path, step) {
  const cum = cumulative(path), L = cum[cum.length - 1];
  if (!(L > 0)) return path.map((p) => [p[0], p[1]]);
  const n = Math.max(1, Math.ceil(L / step));
  const out = [];
  for (let i = 0; i <= n; i++) { const p = along(path, cum, (L * i) / n); out.push([p.x, p.y]); }
  return out;
}

/** Round the corners of a hand-placed path (Chaikin's method). Ends stay put unless closed. */
export function smooth(path, passes = 2, closed = false) {
  let pts = path;
  for (let p = 0; p < passes; p++) {
    const out = closed ? [] : [pts[0]];
    const n = pts.length, last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      out.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
      out.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    if (!closed) out.push(pts[n - 1]);
    pts = out;
  }
  return pts;
}

/** Distance from p to segment ab, and how far along ab (0..1) the nearest point lies. */
export function segDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const len2 = vx * vx + vy * vy || 1e-9;
  const t = clamp(((px - ax) * vx + (py - ay) * vy) / len2, 0, 1);
  const qx = ax + vx * t, qy = ay + vy * t;
  return { d: Math.hypot(px - qx, py - qy), t, cross: vx * (py - ay) - vy * (px - ax) };
}

/** Nearest point of a path to p: distance, arc length s, and which side (+1 right, -1 left, facing along). */
export function nearestOnPath(path, p, cum = cumulative(path)) {
  let best = { d: Infinity, s: 0, side: 1, x: path[0][0], y: path[0][1] };
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    const r = segDist(p[0], p[1], a[0], a[1], b[0], b[1]);
    if (r.d < best.d) {
      best = { d: r.d, s: cum[i] + r.t * (cum[i + 1] - cum[i]), side: r.cross >= 0 ? 1 : -1, x: lerp(a[0], b[0], r.t), y: lerp(a[1], b[1], r.t) };
    }
  }
  return best;
}

export function pointInPoly(poly, x, y) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Signed distance to a polygon's edge: negative inside, positive outside. */
export function polyDist(poly, x, y) {
  let d = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    d = Math.min(d, segDist(x, y, poly[j][0], poly[j][1], poly[i][0], poly[i][1]).d);
  }
  return pointInPoly(poly, x, y) ? -d : d;
}

export function polyArea(poly) {
  let a = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) a += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
  return a / 2;
}

/** The balance point of a polygon (where a single label for it should go). */
export function centroid(poly) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const f = poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
    a += f; cx += (poly[j][0] + poly[i][0]) * f; cy += (poly[j][1] + poly[i][1]) * f;
  }
  if (Math.abs(a) < 1e-9) return [poly[0][0], poly[0][1]];
  return [cx / (3 * a), cy / (3 * a)];
}

export function bbox(points, pad = 0) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of points) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
}

/** Small seeded random numbers, so a region looks the same on every visit. */
export function rng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
