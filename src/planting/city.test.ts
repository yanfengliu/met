/**
 * The city's own invariants: the towers and houses read from the architects' photograph (docs/research/surroundings.md [A2]) show from its camera, over
 * whatever filler grows round them; a water tank stands on a roof; a square of houses is left out of the picture only where the row hides it
 * (./city-screen.ts); the shade map agrees with the sun's own rays (./city-sun.ts); the road's shader finds the nearest street. Where houses may stand:
 * ./land.test.ts. What they cost: ../viewer/avenue.test.ts.
 */
import { Sphere, Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';

import { SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG, sunDirection } from '../viewer/sun.js';
import { seeded } from '../model/site/random.js';
import { GROUND } from './city-kit.js';
import type { House } from './city-kit.js';
import { cityPlan } from './city-plan.js';
import type { City } from './city-plan.js';
import { COUNTED } from './city-road.js';
import { screened, skylines } from './city-screen.js';
import { EYE } from './city-seen.js';
import { castShade } from './city-sun.js';
import { TOWERS } from './city-towers.js';
import { SQUARE_SIZE, houseField } from './fields.js';
import { MAP, STREETS } from './land.js';
import type { Sight } from './sight.js';

let plan: City;
beforeAll(() => {
  plan = cityPlan();
}, 60_000);

type Point = readonly [number, number, number];
const upright = ({ lean }: House): boolean => lean.every((l) => l === 0);
/** Whether the straight line from `a` to `b` meets the box of a house on its way. One that stands on the ground is drawn three metres into it (./city-material.ts). */
function crosses(a: Point, b: Point, h: House): boolean {
  let [from, to] = [0, 0.9995];
  const foot = (h.open & GROUND) !== 0 ? h.y - 3 : h.y;
  for (const [p, q, low, high] of [[a[0], b[0], h.x0, h.x1], [a[1], b[1], foot, h.y + h.h], [a[2], b[2], h.z0, h.z1]] as const) {
    const way = q - p;
    if (Math.abs(way) < 1e-9) {
      if (p <= low || p >= high) return false;
      continue;
    }
    const [s, t] = [(low - p) / way, (high - p) / way];
    from = Math.max(from, Math.min(s, t));
    to = Math.min(to, Math.max(s, t));
  }
  return from < to;
}

describe('the city', () => {
  it('keeps every tower read from the photograph in the sight of its camera, over the filler', () => {
    // A house read from it stands on a plot of that name; the others behind the measured row are filler.
    const read = new Set(TOWERS.map(({ parts }) => parts[parts.length - 1]?.[4]));
    const filler = plan.houses.filter((h) => upright(h) && h.h > 3 && h.z0 > 110 && !read.has(h.host[2]));
    const hidden: string[] = [];
    for (const { parts } of TOWERS) {
      const [x0, x1, z0, , top] = parts[parts.length - 1] ?? [0, 0, 0, 0, 0];
      const covered = (share: number): boolean => filler.some((h) => h.z0 < z0 && crosses([EYE.x, EYE.y, EYE.z], [x0 + share * (x1 - x0), top - 1.5, z0 - 0.05], h));
      // The Carlyle's tower, a landmark, stands before the middle of one.
      if ([0.1, 0.5, 0.9].every(covered)) hidden.push(`X ${x0.toFixed(0)}, Z ${z0.toFixed(0)}, ${top.toFixed(0)} m`);
    }
    expect(hidden).toEqual([]);
  });

  it('stands every water tank on a roof, its legs in sight', () => {
    const wrong: string[] = [];
    for (const { x, y, z } of plan.tanks) {
      let roof = -Infinity;
      for (const h of plan.houses) if (upright(h) && x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1) roof = Math.max(roof, h.y + h.h);
      // A few stand a little into what holds them up.
      if (roof < y - 0.01 || roof > y + 1.1) wrong.push(`X ${x.toFixed(0)}, Z ${z.toFixed(0)}: foot ${y.toFixed(1)}, roof ${roof.toFixed(1)}`);
    }
    expect(plan.tanks.length).toBeGreaterThan(100);
    expect(wrong).toEqual([]);
  });

  it('leaves a square out of the picture only where nearer houses hide all of it', () => {
    const field = houseField(plan.houses);
    const lines = skylines(field);
    const [at, size] = [field.parts['boxAt']?.array ?? [], field.parts['boxSize']?.array ?? []];
    const near = plan.houses.filter((h) => upright(h) && h.z0 < 240);
    const random = seeded(82);
    const seen: string[] = [];
    let left = 0;
    for (let n = 0; n < 24; n += 1) {
      // On the plaza, on the roofs, and over the park.
      const eye = new Vector3(-150 + 300 * random(), [1.7, 30, 30 + 120 * random()][n % 3] ?? 1.7, n % 3 === 0 ? 10 + 30 * random() : -300 + 290 * random());
      let first = 0;
      for (let k = 0; k < field.squares.length; k += SQUARE_SIZE) {
        const [x = 0, y = 0, z = 0, r = 0, held = 0] = field.squares.subarray(k, k + SQUARE_SIZE);
        const from = first;
        first += held;
        let top = -Infinity;
        for (let b = from; b < first; b += 1) top = Math.max(top, (at[4 * b + 1] ?? 0) + (size[4 * b + 1] ?? 0));
        const all = { eye, standing: true, sees: () => true } as unknown as Sight;
        if (screened(all, () => top, lines).sees(new Sphere(new Vector3(x, y, z), r))) continue;
        left += 1;
        // The nearer top edge of its tallest box, end to end.
        for (let b = from; b < first; b += 1) {
          if ((at[4 * b + 1] ?? 0) + (size[4 * b + 1] ?? 0) < top - 0.01) continue;
          const to: Point = [(at[4 * b] ?? 0) + (0.1 + 0.8 * random()) * (size[4 * b] ?? 0), top - 0.05, (at[4 * b + 2] ?? 0) - 0.05];
          if (!near.some((h) => crosses([eye.x, eye.y, eye.z], to, h))) seen.push(`from ${eye.toArray().map((v) => v.toFixed(0)).join()} the house at ${to.map((v) => v.toFixed(0)).join()}`);
          break;
        }
      }
    }
    expect(seen).toEqual([]);
    // From the ground most of the city is left out.
    expect(left).toBeGreaterThan(8 * 100);
  });

  it('lays its shade where the sun’s rays meet a house', () => {
    const { texels, sunOn } = castShade(plan.houses, [], sunDirection(SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG));
    const side = Math.sqrt(texels.length / 2);
    const random = seeded(1870);
    let [lit, wrong] = [0, 0];
    const tries = 4000;
    for (let n = 0; n < tries; n += 1) {
      const [x, z] = [-700 + 1400 * random(), 70 + 700 * random()];
      const [i, j] = [Math.floor(((x - MAP.x0) / MAP.side) * side), Math.floor(((z - MAP.z0) / MAP.side) * side)];
      const y = 14;
      const dark = (texels[2 * (j * side + i)] ?? 0) * 0.75 - 30;
      const sun = sunOn({ x, y, z, height: 0 });
      if (sun > 0.5) lit += 1;
      // At the very edge of a shadow the two may differ.
      if (Math.abs(dark - y) > 2 && dark < y !== sun > 0.5) wrong += 1;
    }
    expect(lit).toBeGreaterThan(0.1 * tries);
    expect(lit).toBeLessThan(0.9 * tries);
    expect(wrong).toBeLessThan(0.05 * tries);
  });

  it('counts its streets so that the road’s shader never takes the wrong one', () => {
    const wrong: number[] = [];
    for (let x = COUNTED.first - 40; x < (STREETS[STREETS.length - 1]?.at ?? 0) + 40; x += 0.5) {
      const off = (k: number): number => Math.abs(x - (STREETS[k]?.at ?? Infinity));
      const guess = Math.min(STREETS.length - 2, Math.max(1, Math.floor((x - COUNTED.first) / COUNTED.pitch + 0.5)));
      if (Math.min(off(guess - 1), off(guess), off(guess + 1)) > Math.min(...STREETS.map((_, k) => off(k))) + 1e-9) wrong.push(x);
    }
    expect(wrong).toEqual([]);
  });
});
