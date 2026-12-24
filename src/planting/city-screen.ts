/**
 * What the houses near the avenue hide of the city behind them from an eye on the museum's side: nearly all of it from the steps and the plaza, where only the
 * side streets let one look in, and less the higher or farther off the eye stands. ./city.ts leaves the hidden squares out of the picture.
 */
import type { Sphere } from 'three';

import type { Field } from './fields.js';
import type { Sight } from './sight.js';

/** The city is cut along these lines beside the avenue, metres by Z: through the row's fronts, its middle and its backs, and the houses behind it. */
const CUTS: readonly number[] = [56, 61, 66, 71, 77, 85, 95, 107, 121, 139, 160];
const [FIRST, LAST] = [Math.min(...CUTS), Math.max(...CUTS)];
/** How far each cut is known on both sides of the axis, by X, and in how fine steps, metres; past its ends all is seen. */
const REACH = 1800;
const STEP = 2;

/** For every cut, how high the houses stand over each step of its length, metres in the world: `OPEN` where a street, a garden or a gap lets one look through. */
export type Skylines = readonly Float32Array[];
/** Under every sight line. */
const OPEN = -1000;

/** Reads the cuts from the city's own boxes. */
export function skylines({ parts }: Field): Skylines {
  const [at, size] = [parts['boxAt']?.array ?? [], parts['boxSize']?.array ?? []];
  const near: { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number; readonly top: number }[] = [];
  for (let k = 0; k < at.length; k += 4) {
    const [x0 = 0, y = 0, z0 = 0] = [at[k], at[k + 1], at[k + 2]];
    const [wide = 0, high = 0, deep = 0] = [size[k], size[k + 1], size[k + 2]];
    // Only what stands on the ground: a cornice or a penthouse hides nothing under it.
    if (z0 > 40 && z0 < LAST && y < 10 && high > 3) near.push({ x0, x1: x0 + wide, z0, z1: z0 + deep, top: y + high });
  }
  // From the highest down: a step is as high as the box with which it is full.
  near.sort((a, b) => b.top - a.top);
  return CUTS.map((z) => {
    const filled = new Float32Array((2 * REACH) / STEP);
    const line = new Float32Array(filled.length).fill(OPEN);
    for (const { x0, x1, z0, z1, top } of near) {
      if (z0 > z || z1 < z) continue;
      const last = Math.min(filled.length - 1, Math.floor((x1 + REACH) / STEP));
      for (let i = Math.max(0, Math.floor((x0 + REACH) / STEP)); i <= last; i += 1) {
        const was = filled[i] ?? 0;
        const from = i * STEP - REACH;
        const now = was + Math.min(x1, from + STEP) - Math.max(x0, from);
        filled[i] = now;
        if (was < STEP - 0.2 && now >= STEP - 0.2) line[i] = top;
      }
    }
    return line;
  });
}

/** `sight` less the squares behind the cuts. Each square's houses stand in a ball, and `topOf` says how high they reach. */
export function screened(sight: Sight, topOf: (ball: Sphere) => number, lines: Skylines): Pick<Sight, 'sees'> {
  const { x, y, z } = sight.eye;
  if (!(z < FIRST - 4) || !sight.standing) return sight;
  const cuts = CUTS.map((cut, k) => ({ away: cut - z, line: lines[k] ?? new Float32Array(0) }));
  return {
    sees: (ball) => {
      if (!sight.sees(ball)) return false;
      const { center, radius } = ball;
      const near = center.z - radius - z;
      const before = cuts.filter(({ away }) => away < near - 4);
      const last = before[before.length - 1]?.away;
      if (last === undefined) return true;
      // The sight lines to the ball's box, by how far each runs along the avenue for a metre across it, and how much the steepest rises.
      const far = center.z + radius - z;
      const [left, right] = [center.x - radius - x, center.x + radius - x];
      const [from, to] = [left / (left > 0 ? far : near), right / (right > 0 ? near : far)];
      const rise = topOf(ball) - y;
      const steep = rise / (rise > 0 ? near : far);
      const open = ({ away, line }: (typeof cuts)[number], slope: number): boolean => y + steep * away > (line[Math.floor((x + slope * away + REACH) / STEP)] ?? OPEN);
      for (let slope = from; slope <= to; slope += STEP / last) if (before.every((cut) => open(cut, slope))) return true;
      return false;
    },
  };
}
