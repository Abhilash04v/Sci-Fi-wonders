// Every region the atlas draws, and where its ground is drawn in detail.
//
// Regions are laid down in this order: a later region's terrain operations of the same stage are
// applied after an earlier one's, so the sketch of the wide world comes first and the places the
// story visits after it. To add a region, write a file like shire.js, list it here, and give it a
// patch of finer ground below if it needs one.
import wideWorld from './wide-world.js';
import shire from './shire.js';
import theRoad from './the-road.js';
import mistyMountains from './misty-mountains.js';
import greatRiver from './great-river.js';
import rohan from './rohan.js';
import emynMuil from './emyn-muil.js';
import approaches from './approaches.js';
import mordor from './mordor.js';

export const REGIONS = [wideWorld, shire, theRoad, mistyMountains, greatRiver, rohan, emynMuil, approaches, mordor];

/** The whole map, drawn coarse (one sample every `step` miles) and hazy. */
export const WORLD = { bounds: wideWorld.bounds, step: 4, blur: 0.85, blurReach: 80 };

/**
 * Boxes of finer ground, where the story goes. Finer patches may sit inside coarser ones (Weathertop
 * inside the Road); patches of the same fineness must not overlap. `step` is miles between samples.
 */
export const PATCHES = [
  { id: 'shire', name: 'the Shire', bounds: shire.bounds, step: 0.4 },
  { id: 'road', name: 'the Road to Rivendell', bounds: theRoad.bounds, step: 1 },
  { id: 'weathertop', name: 'Weathertop', bounds: { x0: -692, y0: -614, x1: -674, y1: -597 }, step: 0.25, blend: 2.5 },
  { id: 'rivendell', name: 'Rivendell', bounds: { x0: -482, y0: -613, x1: -460, y1: -592 }, step: 0.25, blend: 2.5 },
  { id: 'moria', name: 'Hollin, Moria and Lórien', bounds: mistyMountains.bounds, step: 0.5 },
  { id: 'dimrill', name: 'the Dimrill Dale', bounds: { x0: -451, y0: -456, x1: -429, y1: -439 }, step: 0.25, blend: 2.5 },
  { id: 'river', name: 'the Great River', bounds: greatRiver.bounds, step: 1.5 },
  // Rohan north of y −175 lies inside the Great River's patch already; these cover the rest of it
  { id: 'rohan', name: 'Rohan', bounds: { x0: -440, y0: -175, x1: -100, y1: -40 }, step: 1 },
  { id: 'fangorn-west', name: 'western Fangorn', bounds: { x0: -440, y0: -282, x1: -400, y1: -175 }, step: 1 },
  { id: 'isengard', name: 'Isengard', bounds: { x0: -421, y0: -161, x1: -400, y1: -128 }, step: 0.25, blend: 2.5 },
  { id: 'helms-deep', name: 'Helm’s Deep', bounds: { x0: -393, y0: -128, x1: -378, y1: -100 }, step: 0.25, blend: 2.5 },
  { id: 'edoras', name: 'Edoras and Harrowdale', bounds: { x0: -301, y0: -86, x1: -284, y1: -57 }, step: 0.4, blend: 2.5 },
  { id: 'emyn-muil-east', name: 'the eastern Emyn Muil', bounds: emynMuil.bounds, step: 1 },
  { id: 'nen-hithoel', name: 'Nen Hithoel', bounds: { x0: -97, y0: -282, x1: -52, y1: -226 }, step: 0.4, blend: 3 },
  { id: 'mordor', name: 'Mordor', bounds: { x0: -30, y0: -175, x1: 466, y1: 170 }, step: 1 },
];

/** The smallest box holding every region's bounds. */
export function unionBounds(regions = REGIONS) {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const r of regions) {
    b.x0 = Math.min(b.x0, r.bounds.x0); b.y0 = Math.min(b.y0, r.bounds.y0);
    b.x1 = Math.max(b.x1, r.bounds.x1); b.y1 = Math.max(b.y1, r.bounds.y1);
  }
  return b;
}
