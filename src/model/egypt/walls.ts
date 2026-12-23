/** The Egyptian galleries' plain walls: painted boxes on the floor map's lines, with their doors, lintels and stone skirtings. */
import type { Kit } from '../../build/types.js';
import { FABRIC, put, type Fabric } from './fabric.js';

/** The skirting's height and how far it stands out (docs/research/interior-images.md #131). */
export const FOOT = { h: 0.29, out: 0.022 } as const;
/** The plain openings between the rooms: their heads over the floor. */
export const HEAD = 3.05;

/** A door through a wall: from and to along it, and its head over the wall's foot. */
export type Door = readonly [from: number, to: number, head?: number];

export interface Wall {
  /** The way it runs, and the line its middle stands on. */
  readonly along: 'x' | 'z';
  readonly line: number;
  readonly from: number;
  readonly to: number;
  readonly foot: number;
  readonly top: number;
  readonly thick: number;
  readonly doors?: readonly Door[];
  readonly paint?: Fabric;
}

/** A box given along a wall, up, and across it. */
export function along(kit: Kit, what: Fabric, way: 'x' | 'z', a: number, b: number, y0: number, y1: number, c0: number, c1: number): void {
  if (way === 'x') put(kit, what, a, y0, c0, b, y1, c1);
  else put(kit, what, c0, y0, a, c1, y1, b);
}

/** The wall: its pieces between the doors, whole to the top, a skirting round each, and the piece over each door. */
export function wall(kit: Kit, { along: way, line, from, to, foot, top, thick, doors = [], paint = FABRIC.wall }: Wall): void {
  const half = thick / 2;
  let at = from;
  for (const [a, b, head = HEAD] of [...[...doors].sort((p, q) => p[0] - q[0]), [to, to, top - foot] as const]) {
    if (a - at > 0.02) {
      along(kit, paint, way, at, a, foot, top, line - half, line + half);
      along(kit, FABRIC.skirting, way, at - FOOT.out, a + FOOT.out, foot, foot + FOOT.h, line - half - FOOT.out, line + half + FOOT.out);
    }
    if (b > a) along(kit, paint, way, a, b, foot + head, top, line - half, line + half);
    at = b;
  }
}
