// 2D simplex noise for building terrain on the CPU (the shaders use js/core/glsl.js).
// Stefan Gustavson's algorithm, with a seeded permutation so every visit draws the same land.

const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
const GRAD = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];

export function makeNoise(seed = 1) {
  const perm = new Uint8Array(512);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  let s = (seed * 2654435761) >>> 0 || 1;
  for (let i = 255; i > 0; i--) {
    s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0;
    const j = s % (i + 1);
    const t = p[i]; p[i] = p[j]; p[j] = t;
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

  /** Simplex noise in roughly -1..1. */
  function n2(xin, yin) {
    const s0 = (xin + yin) * F2;
    const i = Math.floor(xin + s0), j = Math.floor(yin + s0);
    const t = (i + j) * G2;
    const x0 = xin - (i - t), y0 = yin - (j - t);
    const i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1;
    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2;
    const x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
    const ii = i & 255, jj = j & 255;
    let n = 0;
    let t0 = 0.5 - x0 * x0 - y0 * y0;
    if (t0 > 0) { const g = GRAD[perm[ii + perm[jj]] & 7]; t0 *= t0; n += t0 * t0 * (g[0] * x0 + g[1] * y0); }
    let t1 = 0.5 - x1 * x1 - y1 * y1;
    if (t1 > 0) { const g = GRAD[perm[ii + i1 + perm[jj + j1]] & 7]; t1 *= t1; n += t1 * t1 * (g[0] * x1 + g[1] * y1); }
    let t2 = 0.5 - x2 * x2 - y2 * y2;
    if (t2 > 0) { const g = GRAD[perm[ii + 1 + perm[jj + 1]] & 7]; t2 *= t2; n += t2 * t2 * (g[0] * x2 + g[1] * y2); }
    return 70 * n;
  }

  /** Layered noise, roughly -1..1. */
  function fbm(x, y, octaves = 5, gain = 0.5) {
    let a = 0.5, f = 1, sum = 0, norm = 0;
    for (let o = 0; o < octaves; o++) { sum += a * n2(x * f + o * 17.1, y * f - o * 9.7); norm += a; a *= gain; f *= 2.03; }
    return sum / norm;
  }

  /** Ridged noise, 0..1: sharp crests along the zero lines of the noise, like ranges of peaks and spurs. */
  function ridged(x, y, octaves = 5, gain = 0.5) {
    let a = 0.5, f = 1, sum = 0, norm = 0, w = 1;
    for (let o = 0; o < octaves; o++) {
      let v = 1 - Math.abs(n2(x * f + o * 31.7, y * f + o * 11.3));
      v *= v;
      sum += a * v * w; norm += a;
      w = Math.min(1, v * 1.4);       // detail grows on the crests, not in the valleys
      a *= gain; f *= 2.1;
    }
    return sum / norm;
  }

  return { n2, fbm, ridged };
}
