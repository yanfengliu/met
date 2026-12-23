/**
 * The Arms and Armor Court's electric light: three ring chandeliers on the vault's axis, each of 32 bells of frosted glass hung under an iron ring
 * (docs/research/interior-images.md #P7 and #77: the rings 1.25 m in radius, 9.65 m over the floor, on the axes of the doors). ./armor-ironwork.ts hangs
 * the fittings from the same places. The light is an estimate, 450 lumens a bell, listed four bells to a lamp. Bowls of the same glass light the passages
 * behind the columns, one between each two (#P7 shows them over the north ones, their tops hidden by the beam); the south passage is given the same.
 */
import type { Lamp } from '../lamps.js';
import { AXIS_Z, COURT_X0, COURT_X1, DOORS_X, up } from './armor-dims.js';

export const RING = { radius: 1.25, y: up(9.65), hub: up(13.4), bells: 32, chains: 8 } as const;
export const CHANDELIERS_X: readonly number[] = DOORS_X;

/** A bowl's radius, the height of its rim, and the stem from the ceiling over it. */
export const BOWL = { radius: 0.23, y: up(5.93), stem: 0.45 } as const;
export const BOWLS: readonly (readonly [number, number])[] = [COURT_X0 - 2.1, COURT_X1 + 2.1].flatMap((x) => [-2.87, 0, 2.87].map((z) => [x, AXIS_Z + z] as const));

const rings: readonly Lamp[] = CHANDELIERS_X.flatMap((x) => Array.from({ length: 8 }, (_, k): Lamp => {
  const angle = ((k + 0.5) * Math.PI) / 4;
  return { x: x + RING.radius * Math.cos(angle), y: RING.y - 0.24, z: AXIS_Z + RING.radius * Math.sin(angle), colour: '#ffe2b8', lumens: 1800, radius: 0.06 };
}));
export const ARMOR_COURT_LAMPS: readonly Lamp[] = [...rings, ...BOWLS.map(([x, z]): Lamp => ({ x, y: BOWL.y - 0.24, z, colour: '#ffdcab', lumens: 4200, radius: 0.12 }))];
