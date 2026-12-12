// The atlas's frame of reference, shared by every region.
//
// Everything is measured in miles on a flat map with north at the top:
//   x runs east, y runs south, and the origin is the White Tower of Minas Tirith.
// Minas Tirith is the hinge of the War of the Ring and sits between the lands a later
// region is most likely to add (Gondor, Ithilien, Rohan, Rhovanion), so every region can be
// laid down in the same frame without moving anything that is already drawn.
//
// In the 3D scene one unit is one mile across the ground. Heights are kept in feet and drawn
// with a vertical exaggeration, as relief maps usually are, or the mountains would barely show.

export const LEAGUE = 3;             // miles in a league, as the Shire and Gondor reckoned it
export const FEET_PER_MILE = 5280;
export const VEX = 3;                // vertical exaggeration of the relief

/** Feet above the sea, to a height in the scene. */
export const sceneY = (feet) => (feet / FEET_PER_MILE) * VEX;
/** A height in the scene, back to feet. */
export const feetOf = (y) => (y / VEX) * FEET_PER_MILE;

/** Straight-line distance in miles between two [x, y] points. */
export const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

const POINTS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const SHORT = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
/** Compass bearing from a to b (y runs south, so north is -y). */
export function bearing(a, b, short = false) {
  const ang = Math.atan2(b[0] - a[0], -(b[1] - a[1]));            // 0 = north, clockwise
  const i = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
  return (short ? SHORT : POINTS)[i];
}

const round = (v, step) => Math.round(v / step) * step;
/** "41 miles", or "about 41 miles" when the figure is a mapmaker's estimate. */
export function fmtMiles(m, { about = false, leagues = false } = {}) {
  const v = m < 10 ? round(m, 0.5) : m < 100 ? Math.round(m) : round(m, 5);
  let s = `${about ? 'about ' : ''}${v.toLocaleString('en-GB')} ${v === 1 ? 'mile' : 'miles'}`;
  if (leagues) {
    const l = m / LEAGUE;
    const lv = l < 10 ? round(l, 0.5) : Math.round(l);
    s += ` (${lv.toLocaleString('en-GB')} ${lv === 1 ? 'league' : 'leagues'})`;
  }
  return s;
}
export function fmtFeet(f) {
  const v = Math.abs(f) < 1000 ? round(f, 50) : round(f, 100);
  return `${v.toLocaleString('en-GB')} ft`;
}
