// A journey is a list of dated stops; between them the traveller follows the stops' `via` points.
//
//   { id, name, who, color, stops: [
//       { place: 'cross-roads', date: 'TA 3019-03-10', title: 'The Cross-roads', text: '...' },
//       { at: [66, -20], date: 'TA 3019-03-15', via: [[64, -14]], title: ..., text: ..., certainty: 'conjecture' },
//   ] }
//
// Playback runs on a 0..1 dial. Each leg gets a share of the dial that grows with both its length and
// the time it took, so a seven-year siege does not freeze the playback and a dash across a plain is not a blur.
import { cumulative, along } from './geom.js';
import { reckon, format, DAYS_PER_YEAR } from './reckoning.js';

export class Journey {
  constructor(spec, placeAt) {
    Object.assign(this, spec);
    this.stops = spec.stops.map((s) => ({ ...s, at: s.at ?? placeAt(s.place), t: reckon(s.date) }));
    // the whole route as one path, remembering where each stop falls along it
    const path = [];
    this.stops.forEach((s, i) => {
      if (i) for (const v of s.via ?? []) path.push(v);
      if (!path.length || path[path.length - 1][0] !== s.at[0] || path[path.length - 1][1] !== s.at[1]) path.push(s.at);
      s.pathIndex = path.length - 1;
    });
    if (path.length === 1) path.push([path[0][0] + 0.01, path[0][1]]);
    this.path = path;
    this.cum = cumulative(path);
    this.length = this.cum[this.cum.length - 1];
    for (const s of this.stops) s.s = this.cum[s.pathIndex];
    // share of the playback dial for each leg
    const w = [];
    for (let i = 1; i < this.stops.length; i++) {
      const a = this.stops[i - 1], b = this.stops[i];
      const days = Math.max(0, (b.t - a.t) * DAYS_PER_YEAR);
      w.push(0.6 + Math.log1p(days) * 0.55 + (b.s - a.s) / 45);
    }
    const total = w.reduce((x, y) => x + y, 0) || 1;
    this.dial = [0];
    for (const x of w) this.dial.push(this.dial[this.dial.length - 1] + x / total);
    this.span = this.stops[this.stops.length - 1].t - this.stops[0].t;
    this.start = this.stops[0].t; this.end = this.stops[this.stops.length - 1].t;
  }

  /** Where the travellers are at dial position u (0..1): map point, distance along, date, and the last stop passed. */
  at(u) {
    u = Math.min(1, Math.max(0, u));
    let i = 0;
    while (i < this.dial.length - 2 && this.dial[i + 1] <= u) i++;
    const a = this.stops[i], b = this.stops[Math.min(i + 1, this.stops.length - 1)];
    const k = b === a ? 1 : (u - this.dial[i]) / (this.dial[i + 1] - this.dial[i] || 1);
    const s = a.s + (b.s - a.s) * k;
    const p = along(this.path, this.cum, s);
    const t = a.t + (b.t - a.t) * k;
    const stop = k >= 0.999 && i + 1 < this.stops.length ? i + 1 : i;
    return { x: p.x, y: p.y, s, t, stop, leg: i, k };
  }

  /** The dial position at which stop i is reached. */
  dialAt(i) { return this.dial[Math.min(i, this.dial.length - 1)]; }

  /** Date text for the playback: days if the journey is short, years if it is long. */
  dateText(t) {
    return this.span < 2 ? format(t) : format(t).replace(/,.*$/, '');
  }
}
