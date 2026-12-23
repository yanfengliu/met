/**
 * The lamps of the Egyptian galleries beyond the entrance, listed for the traced light (src/model/lamps.ts) and drawn from the same lists: spots on black
 * track that hangs below the ceiling and looks at the walls and cases on either side, and strips behind the fascias of the wall cases. Where tracks hang,
 * how high, and how strong their lamps are is estimated: ordinary museum spots, one to every two metres.
 */
import type { Kit } from '../../build/types.js';
import type { Lamp } from '../lamps.js';
import { FLOOR } from './dims.js';
import { FABRIC } from './fabric.js';
import { spot, trackSpot } from './lamps.js';
import { along } from './walls.js';

export type Way = 'x' | 'z';
/** Which way each track runs, its line, its ends, and which side its lamps look (2: both). */
const TRACKS: readonly (readonly [Way, number, number, number, number])[] = [
  ['x', -8.6, 46.2, 49.2, -1], ['x', -5.6, 46.2, 49.2, 1], ['x', -8.6, 50.6, 87.8, -1], ['x', -5.6, 50.6, 87.8, 1],
  ['x', -8.6, 90.6, 99.6, -1], ['x', -5.4, 90.6, 99.6, 1], ['x', -7.1, 101, 107.8, 2], ['x', -7.1, 109.2, 115.4, 2], ['x', -7.1, 116.8, 122.6, 2], ['x', -7.1, 124, 130, 2], ['x', -7.1, 131.2, 135.2, 2],
  ['z', 102.3, -23.6, -11.8, -1], ['z', 106.4, -23.6, -11.8, 1], ['z', 102.3, -31.4, -25, -1], ['z', 106.4, -31.4, -25, 1],
  ['z', 105.4, -51, -42, -1], ['z', 112, -51, -36.6, 1],
  ['x', -17.7, 109.4, 131, 2], ['x', -29.8, 109.4, 131, 2], ['x', -24.5, 109.4, 117.2, 2], ['x', -24.5, 123.4, 131, 2], ['z', 136, -31.4, -19, 2], ['z', 146, -13.4, -4, 2], ['z', 146, -33, -21.2, 2], ['x', -17.2, 141, 151, 2],
  ['x', -29.1, 56, 78.8, 2], ['x', -28.2, 80.2, 89, 2], ['x', -28.2, 90.6, 99.6, 2], ['x', 2.8, 91, 106.4, 2], ['x', 2.8, 108.8, 134, 2], ['x', 2.8, 136, 151, 2], ['z', 67.3, -25.2, -11.8, 2],
  ['x', -12.5, 109.4, 135, 2], ['z', 138, -13, -4.2, 2], ['z', 120.2, -26.6, -22.4, 2], ['x', -32.3, 141, 147.8, 2], ['x', -16.2, 132.8, 139.3, 2], ['z', 52.5, -31.2, -25.2, 2], ['z', 104.9, -40.4, -36.4, 2],
];
const HEIGHT = FLOOR + 4.7;

/** A lamp to about every two metres of a track, each turned a little off its neighbours. */
const spotsOn = ([way, line, from, to, side]: (typeof TRACKS)[number]): Lamp[] => {
  const count = Math.max(2, Math.round((to - from) / 2.1));
  return Array.from({ length: count }, (_, k) => {
    const a = from + ((to - from) * (k + 0.5)) / count;
    const out = (side === 2 ? (k % 2 === 0 ? 1 : -1) : side) * (1.25 + 0.5 * ((k * 0.618) % 1));
    const aim = [a + 0.5 * (((k * 0.382) % 1) - 0.5), FLOOR + 1.4, line + out] as const;
    return way === 'x' ? spot([a, HEIGHT - 0.08, line], aim, 1200, 25) : spot([line, HEIGHT - 0.08, a], [aim[2], aim[1], aim[0]], 1200, 25);
  });
};
const TRACK_SPOTS = TRACKS.flatMap(spotsOn);

/** A wall case: where its sheets of glass meet, the wall behind it, which way along Z it looks, and how deep it is. */
export interface WallCase {
  readonly joints: readonly number[];
  readonly wall: number;
  readonly out: 1 | -1;
  readonly deep: number;
}
const LINK_WALL = -10.95 + 0.225;
/** Round the Old Kingdom's reliefs in gallery 103, and those of Queen Neferu's tomb in 104. */
export const WALL_CASES: readonly WallCase[] = [[56.2, 57.9, 59.6, 61.3], [71, 73.8, 76.6, 79.45, 82.2, 85], [90.05, 92.86, 95.9, 98.8, 100.05]].map((joints) => ({ joints, wall: LINK_WALL, out: 1, deep: 0.62 }));
/** A strip's light, as a lamp a metre or so apart: 500 lumens to the metre. */
const STRIP_LAMPS = WALL_CASES.flatMap(({ joints, wall, out, deep }): Lamp[] => {
  const x0 = (joints[0] ?? 0) + 0.1, long = (joints.at(-1) ?? 0) - 0.1 - x0, count = Math.round(long / 1.2);
  return Array.from({ length: count }, (_, i) => ({ x: x0 + (long * (i + 0.5)) / count, y: FLOOR + 3.1, z: wall + out * (deep - 0.13), colour: '#ffe3b4', lumens: (500 * long) / count, radius: 0.04 }));
});

export const ROOM_LAMPS: readonly Lamp[] = [...TRACK_SPOTS, ...STRIP_LAMPS];

/** The two tracks of the long gallery's first bay hang in Hunt's wing, all the others in the McKim, Mead & White wings beyond it. */
const inHunt = ([way, line, from]: (typeof TRACKS)[number]): boolean => (way === 'x' ? from : line) < 49.4;

/** The tracks in Hunt's wing or those beyond it, on their thin rods under a ceiling at `ceilingAt(x)`, and their lamps. */
export function tracks(kit: Kit, ceilingAt: (x: number) => number, hunt: boolean): void {
  for (const track of TRACKS) {
    if (inHunt(track) !== hunt) continue;
    const [way, line, from, to] = track;
    const top = ceilingAt(way === 'z' ? line : (from + to) / 2);
    along(kit, FABRIC.track, way, from, to, HEIGHT, HEIGHT + 0.045, line - 0.018, line + 0.018);
    const rods = Math.max(1, Math.round((to - from) / 6));
    for (let k = 0; k <= rods; k += 1) {
      const a = from + 0.15 + ((to - from - 0.3) * k) / rods;
      along(kit, FABRIC.track, way, a - 0.007, a + 0.007, HEIGHT + 0.045, top, line - 0.007, line + 0.007);
    }
    for (const { x, y, z, aim } of spotsOn(track)) if (aim) trackSpot(kit, [x, y, z], aim);
  }
}
