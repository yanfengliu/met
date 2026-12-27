/**
 * The six portraits of old masters beside the arches, by Karl Bitter: each a bust in a sunk field, within a string of beads, a ring of heart-shaped leaves and a
 * flat rim. The outer edge is 1.91 m across. A slim dark crescent separates the breast from the beads below it.
 * Epicgenius 2023 (exterior-images.md #11, #84 and #85) shows the ring of 28 leaves and 58 beads, the heads and the lettering. Part of Michelangelo's name is inferred.
 * From south to north: Raphael in a cap, his hair on his shoulder, half turned north; Michelangelo in profile to the south, short
 * hair and a short beard; Dürer full face, his long hair parted; Rembrandt full face under bushy curls; Bramante turned north, bare-headed, thick hair at
 * the nape; Velázquez turned south, his hair rolled under at the neck over a stiff collar. Each bust ends below in a curved cut that stands out over the beads.
 * Frame: each about its own middle on the wall's face, +Z out.
 */
import * as THREE from 'three';

import { cached } from '../lib/cache.js';
import { seededRandom } from '../lib/organic.js';
import { against } from '../lib/shown.js';
import { CarvedBuilder } from './carve.js';
import { PORTRAIT } from './dims.js';
import { CUT, nameInto } from './names.js';
import { portraitInto, PORTRAITS, type Portrait } from './portraits.js';
import { stainedGridInto, type Vec2 } from './relief.js';

const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const polar = (r: number, a: number, z: number): THREE.Vector3 => v3(r * Math.cos(a), r * Math.sin(a), z);

/**
 * The ring from its side to the sunk field, as bands that meet in sharp edges: radius, height over the wall, and soot. From a groove inside the flat rim a band swells out
 * toward the string of beads, which stands furthest out: so its hearts look taller over the portrait than under it. The finish cuts both (../finish-carving.ts).
 */
type Station = readonly [r: number, z: number, soot: number];
/**
 * The field's height over the wall, and that of the ring's foot round it: the letters lie between the two, inside the stone as the ring bounds it, so they need no backs of their
 * own (src/model/closure.test.ts).
 */
const FIELD = 0.06;
const FRONT = FIELD + 1.4 * CUT;
const [POINT, RIM] = PORTRAIT.ring;
const [EDGE, BEAD] = [0.955, 0.033];
const BANDS: readonly (readonly Station[])[] = [
  [[EDGE, 0, 0.4], [EDGE, 0.054, 0.1]],
  [[EDGE, 0.054, 0.1], [EDGE - 0.012, 0.068, 0.04], [RIM + 0.004, 0.068, 0.06]],
  [[RIM + 0.004, 0.068, 0.3], [RIM, 0.056, 0.4], [RIM - 0.006, 0.06, 0.2], [RIM - 0.045, 0.1, 0.04], [RIM - 0.09, 0.126, 0.03], [POINT, 0.132, 0.03]],
  [[POINT, 0.132, 0.03], [PORTRAIT.string + BEAD, 0.126, 0.1], [PORTRAIT.string + 0.6 * BEAD, 0.149, 0], [PORTRAIT.string, 0.158, 0], [PORTRAIT.string - 0.6 * BEAD, 0.149, 0], [PORTRAIT.string - BEAD, 0.12, 0.1], [PORTRAIT.string - BEAD - 0.004, FRONT, 0.4]],
];
/** At the middles of its chords the ring lies less than 4 mm inside the true circle. */
const SIDES = 36;

/** How deep the edges of what lies on the field are let into it. */
const LET_IN = 0.012;

function rim(): THREE.BufferGeometry {
  const b = new CarvedBuilder();
  [b.grime, b.under] = [0.08, 0.3];
  b.joints = 'run';
  for (const band of BANDS) {
    const rows = band.map(([r, z]) => Array.from({ length: SIDES }, (_, k) => polar(r, (2 * Math.PI * k) / SIDES, z)));
    stainedGridInto(b, rows, (_i, j) => band[j]?.[2] ?? 0, { wrapU: true });
  }
  // On the field it draws the black under the bust.
  b.soot = 0.04;
  b.polygon(Array.from({ length: SIDES }, (_, k) => polar(PORTRAIT.string - BEAD - 0.004, (2 * Math.PI * k) / SIDES, FIELD)));
  return b.build();
}

/** From south to north: each one's name, and how far to either side of the top its first and last signs stand, in degrees. */
const NAMES: readonly (readonly [name: string, half: number])[] = [
  ['RAFFAELLO·SANZIO', 60], ['MICHAELANGELO·BVON·', 107], ['ALBERTVS·DVRER·', 80], ['REMBRANDT·HARMENSZ·VAN·RYN·', 94], ['DONATO·BRAMANTE·', 69], ['DIEGO·VELASQVEZ', 54],
];

/** One portrait on its own. Keep the few surfaces that give its profile, locks and the folds of its coat. */
function bust(portrait: Portrait, seed: number): THREE.BufferGeometry {
  const b = new CarvedBuilder();
  b.joints = 'none';
  [b.grime, b.under] = [0.08, 0.3];
  portraitInto(b, portrait, seededRandom(seed), -LET_IN);
  b.transform(0, new THREE.Matrix4().makeTranslation(0, 0, FIELD));
  return b.build();
}

/** All six medallions, each at its place (x along the wall, y up), their backs on it: one geometry, so one mesh. */
export function medallions(places: readonly Vec2[]): THREE.BufferGeometry {
  return cached('hunt-medallions', { places }, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [0.08, 0.3];
    const surround = rim();
    places.forEach(([x, y], i) => {
      const mark = b.vertexCount;
      b.include(surround);
      const [portrait, [name, half] = ['', 0]] = [PORTRAITS[i % PORTRAITS.length], NAMES[i % NAMES.length]];
      if (portrait !== undefined) b.include(bust(portrait, 1480 + i));
      nameInto(b, name, half, FIELD);
      b.transform(mark, new THREE.Matrix4().makeTranslation(x, y, 0));
    });
    return against(b.build(), ['-z', 0]);
  });
}
