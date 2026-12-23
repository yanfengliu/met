/**
 * The Egyptian galleries' own lamps, for the traced light (src/model/lamps.ts) and, from the same list, the fittings one sees. Gallery 100 is dim and warm:
 * a strip of lamps hidden behind the walls' tops lights the cove over the tomb's court, spots behind the soffit's edge light the tomb's front, and small
 * recessed downlights in the soffit pick out the works (docs/research/interior-images.md #131). Galleries 101 and 138, open to it, have a few spots each,
 * the chapel of Raemkai its slots of light; those of the rooms beyond are in ./tracks.ts.
 * Lumens and beams are those of ordinary museum spots; where each one points is a choice.
 */
import { Matrix4, Quaternion, Vector3 } from 'three';

import type { Kit } from '../../build/types.js';
import type { Lamp } from '../lamps.js';
import { UNIT_BOX } from '../mmw/shapes.js';
import { FLOOR, FRONT, ROOM, SOFFIT } from './dims.js';
import { FABRIC, fabric, type Fabric } from './fabric.js';

const WARM = '#ffd9a3';
const degrees = (d: number): number => (d * Math.PI) / 180;
type Place = readonly [number, number, number];

/** A spot at a place, looking at another, with half its beam's angle in degrees. */
export const spot = ([x, y, z]: Place, aim: Place, lumens: number, half: number): Lamp => ({ x, y, z, colour: WARM, lumens, radius: 0.035, aim, angle: degrees(half) });

/** The strips behind the tops of the tomb's front and of the court's side walls, as lamps a metre or so apart. */
const COVE_LAMPS: readonly Lamp[] = [
  ...Array.from({ length: 7 }, (_, i): Lamp => ({ x: FRONT.x + 0.3, y: FLOOR + FRONT.height + 0.12, z: FRONT.z0 + 0.4 + (i * (FRONT.z1 - FRONT.z0 - 0.8)) / 6, colour: '#ffe3b4', lumens: 700, radius: 0.04 })),
  ...[FRONT.z0 - 0.28, FRONT.z1 + 0.28].flatMap((z) => [40.4, 41.6].map((x): Lamp => ({ x, y: FLOOR + FRONT.height + 0.12, z, colour: '#ffe3b4', lumens: 600, radius: 0.04 }))),
];

/** Behind the soffit's edge, out of sight, on to the tomb's front. */
const COURT_SPOTS: readonly Lamp[] = [
  spot([SOFFIT.x1 + 0.25, 10.2, -21.2], [42.9, 7.2, -20.6], 1500, 24),
  spot([SOFFIT.x1 + 0.25, 10.2, -19.2], [43.2, 6.3, -18.9], 1500, 20),
  spot([SOFFIT.x1 + 0.25, 10.2, -17.4], [43.2, 6.3, -17.8], 1500, 20),
  spot([SOFFIT.x1 + 0.25, 10.2, -15.6], [42.9, 7.2, -16.1], 1500, 24),
];

/** The small room behind the tomb's door. */
const VESTIBULE: readonly Lamp[] = [spot([45.75, 7.35, -18.3], [46.3, 5.4, -18.35], 700, 38)];

/** The soffit's recessed downlights: the row over the screen's foot is where the photograph shows it, the one by the hall is an estimate. */
export const DOWNLIGHTS: readonly Lamp[] = [
  spot([38.6, SOFFIT.y - 0.02, -23.7], [38.4, FLOOR, -23], 500, 24),
  spot([38.6, SOFFIT.y - 0.02, -20.8], [37.5, FLOOR + 1.3, -22.1], 900, 14),
  spot([38.6, SOFFIT.y - 0.02, -15.85], [36.9, FLOOR + 1, -15.1], 900, 16),
  spot([38.6, SOFFIT.y - 0.02, -12.9], [36.8, FLOOR + 1, -14], 900, 16),
  spot([34.4, SOFFIT.y - 0.02, -22.9], [37.2, FLOOR + 1.4, -22.16], 1200, 11),
  spot([32.4, SOFFIT.y - 0.02, -22.6], [34.2, FLOOR + 1.45, -23.3], 900, 11),
  spot([32.4, SOFFIT.y - 0.02, -13.2], [34.6, FLOOR + 1.5, -12.6], 900, 11),
  spot([34.4, SOFFIT.y - 0.02, -15.4], [36.6, FLOOR + 1.1, -14.9], 1200, 15),
  spot([34.4, SOFFIT.y - 0.02, -13.9], [36.6, FLOOR + 1.1, -14.2], 1200, 15),
];

/** Spots on black track under the beams of the side bays. */
export const BAY_SPOTS: readonly Lamp[] = [
  spot([35.05, 9.55, -8.9], [33.6, FLOOR + 1.1, -8.6], 1100, 22),
  spot([35.05, 9.55, -5.2], [34, FLOOR + 1.1, -4.6], 1100, 22),
  spot([41.95, 9.55, -9.4], [42.6, FLOOR + 1.1, -8.4], 1100, 24),
  spot([41.95, 9.55, -7.3], [44.6, FLOOR + 1.6, -9.6], 1100, 24),
  spot([41.95, 9.55, -4.9], [43, FLOOR + 1.1, -4.4], 1100, 22),
  // Two on the plain wall between gallery 101's windows.
  spot([35.05, 9.55, -6.4], [37.2, FLOOR + 1.9, -3.25], 1100, 30),
  spot([41.95, 9.55, -6.1], [40.4, FLOOR + 1.9, -3.25], 1100, 30),
  spot([35.05, 9.55, -27], [33.8, FLOOR + 1.1, -27.6], 1100, 22),
  spot([35.05, 9.55, -29.8], [34.6, FLOOR + 1.1, -30.8], 1100, 22),
  spot([41.95, 9.55, -26.6], [40.3, FLOOR + 1.6, -24.7], 1100, 22),
  spot([41.95, 9.55, -29.6], [43, FLOOR + 1.2, -30.4], 1100, 24),
];

/** In the slots of the ceiling of gallery 102 (./chapel-room.ts), slanting on to the chapel's reliefs, and down the passage beside it. */
const CHAPEL: readonly Lamp[] = [
  ...[-15.2, -13.7, -12.2].map((z) => spot([ROOM.x1 + 2.25, FLOOR + 3.87, z], [ROOM.x1 + 0.5, FLOOR + 1.3, z], 1000, 30)),
  ...[-15.2, -12.2].map((z) => spot([ROOM.x1 + 0.75, FLOOR + 3.87, z], [ROOM.x1 + 1.6, FLOOR, z], 250, 40)),
  ...[-21.6, -18.6, -15.6, -12.6].map((z) => spot([50.5, FLOOR + 3.87, z], [50.5, FLOOR, z], 400, 42)),
];

export const EGYPT_LAMPS: readonly Lamp[] = [...COVE_LAMPS, ...COURT_SPOTS, ...VESTIBULE, ...DOWNLIGHTS, ...BAY_SPOTS, ...CHAPEL];

const DOWN = new Vector3(0, -1, 0);
/** A box as a lamp: `size` across, its mouth `short` of `from` and looking along `way`. */
function lampBox(kit: Kit, what: Fabric, from: Place, way: Vector3, across: number, long: number, short: number): void {
  const middle = new Vector3(...from).addScaledVector(way, -short - long / 2);
  kit.add(UNIT_BOX, fabric, new Matrix4().compose(middle, new Quaternion().setFromUnitVectors(DOWN, way), new Vector3(across, long, across)), what);
}

/** A can on a track, looking from its mouth's place at `aim`. */
export function trackSpot(kit: Kit, from: Place, aim: Place): void {
  lampBox(kit, FABRIC.can, from, new Vector3(aim[0] - from[0], aim[1] - from[1], aim[2] - from[2]).normalize(), 0.095, 0.17, 0.045);
}

/** The fittings of listed spots: cans on their tracks, or trims flush with the ceiling round a lens. */
export function fittings(kit: Kit, spots: readonly Lamp[], recessed: boolean): void {
  for (const { x, y, z, aim } of spots) {
    if (aim === undefined) continue;
    if (recessed) lampBox(kit, FABRIC.downlight, [x, y, z], DOWN, 0.2, 0.03, -0.015);
    else trackSpot(kit, [x, y, z], aim);
  }
}
