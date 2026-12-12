// Every region the atlas draws, in the order their ground is laid down: a later region's
// terrain operations of the same stage are applied after an earlier one's, so put the land
// a map is about last. To add a region, write a file like mordor.js and list it here.
import approaches from './approaches.js';
import mordor from './mordor.js';

export const REGIONS = [approaches, mordor];

/** The region this map is about: its home view opens the map, and every other region is "outside". */
export const FOCUS = 'mordor';

/** The smallest box holding every region's bounds. */
export function unionBounds(regions = REGIONS) {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const r of regions) {
    b.x0 = Math.min(b.x0, r.bounds.x0); b.y0 = Math.min(b.y0, r.bounds.y0);
    b.x1 = Math.max(b.x1, r.bounds.x1); b.y1 = Math.max(b.y1, r.bounds.y1);
  }
  return b;
}
