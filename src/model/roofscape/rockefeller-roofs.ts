/**
 * The skylights over the Rockefeller Wing's galleries (1982): ten hipped ridges of glass in a row and half of an eleventh against the south pavilion, as the state's
 * orthophoto counts them and the architects' aerial photograph shows them (docs/research/exterior.md section 7): pale blue glass between dark valleys, and a white beam
 * along the head of the sloping glass wall. The valleys show past the ridges from 25 degrees over them and the far slopes do not, so the slopes are a little under that. The galleries see only the laylights under them (../roche-south/rockefeller.ts), so the bars are drawn on the glass.
 */
import type { V3 } from '../lib/index.js';
import { COVER } from './fabric.js';
import type { Pane } from './sky-glass.js';
import { facing, type Roof } from './sheets.js';

/** Where the ridges lie: the first valley and the pitch, the glass's width between valleys and the hips' ends. */
export interface Ridges {
  readonly first: number;
  readonly pitch: number;
  readonly count: number;
  readonly width: number;
  readonly x: readonly [number, number];
  /** The roof they stand on, and where the last half ridge ends against the pavilion's wall. */
  readonly roof: number;
  readonly end: number;
}
/** The curbs that carry the glass over the roof, and its slope. */
const CURB = 0.95;
const RATE = Math.tan((24 * Math.PI) / 180);
const UP: V3 = [0, 1, 0];

export function rockefellerGlass({ first, pitch, count, width, x: [x0, x1], roof, end }: Ridges): Pane[] {
  const [foot, half] = [roof + CURB, width / 2];
  const top = foot + half * RATE;
  const list: Pane[] = [];
  for (let k = 0; k < count; k += 1) {
    const middle = first + pitch * (k + 0.5);
    const [z0, z1] = [middle - half, middle + half];
    const [p, q]: [V3, V3] = [[x0 + half, top, middle], [x1 - half, top, middle]];
    const [a, b, c, d]: [V3, V3, V3, V3] = [[x0, foot, z0], [x1, foot, z0], [x1, foot, z1], [x0, foot, z1]];
    list.push({ bay: 'gallery', corners: [a, b, q, p] }, { bay: 'gallery', corners: [c, d, p, q] }, { bay: 'gallery', corners: [b, c, q] }, { bay: 'gallery', corners: [d, a, p] });
  }
  const z0 = first + pitch * count + (pitch - width) / 2;
  const high = foot + (end - z0) * RATE;
  list.push({ bay: 'gallery', corners: [[x0, foot, z0], [x1, foot, z0], [x1, high, end], [x0, high, end]] });
  const slopes = list.map(({ bay, corners }): Pane => ({ bay, corners: facing(corners, UP) }));
  const gable = (x: number, way: number): Pane => ({ bay: 'gallery', corners: facing([[x, foot, z0], [x, high, end], [x, foot, end]], [way, 0, 0]) });
  return [...slopes, gable(x0, -1), gable(x1, 1)];
}

/** The curbs with the dark gutters between the ridges, a dark cap along each ridge, and the white beam on the wall's stone head, whose top is `head` and which runs from `x` to `x`. */
export function rockefellerRoofs(roof: Roof, { first, pitch, count, width, x: [x0, x1], roof: deck, end }: Ridges, beam: { readonly x: readonly [number, number]; readonly head: number }): void {
  const [foot, top, gap] = [deck + 0.01, deck + CURB, (pitch - width) / 2];
  for (let k = 0; k <= count; k += 1) {
    const z = first + pitch * k;
    roof.box(COVER.steel, x0, foot, k === 0 ? z : z - gap, x1, top, z + gap, COVER.shadow);
    // From the air the cap hides the far slope, which is seen nearly edge on there and would mirror the bright sky over the roofs.
    if (k === count) continue;
    const [half, ridge] = [width / 2, top + (width / 2) * RATE + 0.13];
    roof.rail(COVER.shadow, [x0 + half, ridge, z + pitch / 2], [x1 - half, ridge, z + pitch / 2], 0.24, 0.12);
  }
  for (const [a, b] of [[beam.x[1] + 0.01, x0], [x1, x1 + 0.25]] as const) roof.box(COVER.steel, a, foot, first, b, top + 0.02, end, COVER.dark);
  roof.box(COVER.white, beam.x[0], beam.head + 0.01, first, beam.x[1], beam.head + 0.72, end);
}
