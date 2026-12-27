/**
 * Four approaches to the lower sculpture landing and the bank door, and the Temple of Dendur hall, walked by the walk mode's walker (docs/design/spec.md, Walk mode; work unit 2, M1): the whole sequence's collision,
 * built as the page builds it, the walker stepped at 60 frames a second. No trap: put in the pool anywhere, the walker walks out onto the walkway
 * beside it without a jump, and walking off the walkway into the pool drops it one step, which it climbs back. The gate, as the real building has it
 * (interior.md, The gate's front and the forecourt): on its axis from the terrace the walker stops at the low rail before the gate's riser, never on it;
 * from the forecourt it walks into the gate's passage, level with the forecourt, and back; and the forecourt is reached from the terrace up the short
 * flight at the gate's north end. In Engelhard Court take each west stair in both directions along its centre, cross the balconies and enter 772, 774 and 703.
 * Bound: start points 2 m apart over the pool's water, each walked straight toward the walkway on its nearer side; the gate is walked on its axis and
 * on the north flight's middle line only.
 */
import { beforeAll, describe, expect, it } from 'vitest';

import { SEQUENCE } from '../../build/sequence.js';
import { Timeline } from '../../build/timeline.js';
import { GeometryBvhs } from '../../walk/bvh-cache.js';
import { CollisionWorld, collisionMeshes } from '../../walk/collision.js';
import { BODY, MOTION, NO_INPUT, Walker } from '../../walk/walker.js';
import type { WalkInput } from '../../walk/walker.js';
import { MAIN_FLOOR_Y, SACKLER_MAX_Z } from '../frame.js';
import { COURT_AXIS_Z, DAIS, DAIS_STEPS, DAIS_TOP_Y, DENDUR_FLOOR_Y, GATE_RAIL, GATE_THRESHOLD, GATE_X, PLATFORM_Y, POOL, POOL_FLOOR_Y, TERRACE_Y } from './plan.js';

const FPS = 60;
const WALK: WalkInput = { forward: 1, right: 0, run: false };

let world: CollisionWorld;
let floorY: number;

beforeAll(() => {
  const timeline = new Timeline(SEQUENCE);
  world = new CollisionWorld(new GeometryBvhs());
  world.build(collisionMeshes(timeline.steps));
  floorY = Math.min(0, timeline.bounds.min.y) - 0.5;
});

/** Yaw that faces the level direction (x, z). */
const facing = (x: number, z: number): number => Math.atan2(-x, -z);
const where = (w: Walker): string => `(${w.feet.x.toFixed(2)}, ${w.feet.y.toFixed(3)}, ${w.feet.z.toFixed(2)})`;

/** Holds `input` for `seconds` at 60 frames a second; calls `each` after every frame. */
function hold(walker: Walker, seconds: number, input: WalkInput, each?: () => void): void {
  for (let i = 0; i < Math.round(seconds * FPS); i += 1) {
    walker.update(1 / FPS, input);
    each?.();
  }
}

/** A walker standing at (x, z) on the first surface under `y`. */
function standAt(x: number, y: number, z: number, faceX: number, faceZ: number): Walker {
  const walker = new Walker(world, floorY);
  walker.place(x, y, z, facing(faceX, faceZ));
  hold(walker, 0.3, NO_INPUT);
  return walker;
}

/** The pool's water in plan, inset from its kerbs: the main basin and the two arms along the terrace. */
const WATER: readonly { readonly name: string; readonly x: readonly [number, number]; readonly z: readonly [number, number] }[] = [
  { name: 'the basin', x: [POOL.minX + 0.6, POOL.maxX - 0.6], z: [POOL.basinMinZ + 0.3, SACKLER_MAX_Z - 0.6] },
  { name: 'the south arm', x: [POOL.minX + 0.6, POOL.armSouthMaxX - 0.3], z: [POOL.armMinZ + 0.6, POOL.basinMinZ] },
  { name: 'the north arm', x: [POOL.armNorthMinX + 0.3, POOL.maxX - 0.6], z: [POOL.armMinZ + 0.6, POOL.basinMinZ] },
];

describe('the sculpture landing, walked', () => {
  for (const [x, z, dx, dz] of [
    [81.78, COURT_AXIS_Z, 1, 0], [81.78, -118.39, 1, 0],
    [89.98, -128.39, 0, 1], [89.98, -102.76, 0, -1],
  ] as const) {
    it('takes four steps down from ' + [x, z].join(', ') + ' and climbs back to the same floor', () => {
      const levels = new Set<number>();
      const walk = (fromX: number, y: number, fromZ: number, sign: number): Walker => {
        const w = standAt(fromX, y, fromZ, dx * sign, dz * sign);
        expect(w.feet.y).toBeCloseTo(y, 3);
        levels.clear();
        hold(w, 2.02, WALK, () => {
          if (!w.onGround) throw new Error('Airborne at ' + where(w));
          levels.add(Math.round((w.feet.y - TERRACE_Y) * 1000));
        });
        hold(w, .33, NO_INPUT);
        expect([...levels].sort((a, b) => a - b)).toEqual([0, 150, 300, 450, 600]);
        return w;
      };
      const lower = walk(x, MAIN_FLOOR_Y, z, 1);
      expect(lower.feet.y).toBeCloseTo(TERRACE_Y, 3);
      const home = walk(lower.feet.x, TERRACE_Y, lower.feet.z, -1);
      expect(home.feet.y).toBeCloseTo(MAIN_FLOOR_Y, 3);
      expect(Math.hypot(home.feet.x - x, home.feet.z - z)).toBeLessThan(.01);
    });
  }

  it('climbs five risers from the lower landing to the locked bank doors', () => {
    const w = standAt(89, TERRACE_Y, COURT_AXIS_Z, 1, 0);
    const heights = new Set<number>();
    hold(w, 3, WALK, () => { heights.add(Math.round((w.feet.y - TERRACE_Y) * 1000)); });
    expect([...heights]).toEqual([0, 150, 300, 450, 600, 750]);
    expect(w.onGround).toBe(true);
    expect(w.feet.x).toBeGreaterThan(92.55);
    expect(w.feet.x).toBeLessThan(93.1);
  });
});

describe('the stairs and balconies of Engelhard Court', () => {
  for (const [name, x, y, z, dx, dz, level] of [
    ['between the two rows of café tables', 85, 4.11, -131.5, -25, 0, 4.11],
    ['from 701 to 707', 54.74, 4.11, -119.55, 0, -9.2, 10.01],
    ['from 707 to 701', 54.74, 10.01, -128.45, 0, 9.2, 4.11],
    ['from 774 to 706', 95.1, 10.018, -133.665, -7.25, 0, 14.11],
    ['from 706 to 774', 88, 14.11, -133.665, 7.5, 0, 10.018],
    ['across 707', 60, 10.01, -130.55, 33, 0, 10.01],
    ['across 706', 60, 14.11, -130.55, 33, 0, 14.11],
    ['through the door into 774', 91.35, 10.01, -130.65, 4.25, 0, 10.018],
    ['through the door into 772', 92.45, 14.11, -131.55, 3.15, 0, 14.118],
    ['over the loggia through 705', 56.83, 14.11, -128.62, 0, 28.48, 14.11],
    ['along 704 to the entrance of 703', 56.83, 14.11, -100.14, 36, 0, 14.11],
    ['through to 703', 92.83, 14.11, -100.14, 2.4, 0, 14.118],
    ['from the east walk beside 730', 91.7, 4.11, -101.75, 4.7, 0, 4.068],
    ['below 703 by the east wall', 91.7, 4.11, -99.14, 5.1, 0, 4.068],
  ] as const) {
    it('walks ' + name, () => {
      const walker = standAt(x, y, z, dx, dz);
      expect(walker.feet.y).toBeCloseTo(y, 3);
      hold(walker, Math.hypot(dx, dz) / MOTION.walk, WALK);
      hold(walker, 0.4, NO_INPUT);
      expect(walker.onGround).toBe(true);
      expect(walker.feet.y, where(walker)).toBeCloseTo(level, 3);
      expect(Math.hypot(walker.feet.x - x - dx, walker.feet.z - z - dz), where(walker)).toBeLessThan(0.05);
    });
  }
  it('stops at the return beside the park window on the mezzanine', () => {
    // The rear rail stops short of the park wall. Approach the drop from beside it.
    const walker = standAt(89.68, 10.01, -137.39, -1, 0);
    expect(walker.feet.x, where(walker)).toBeCloseTo(89.68, 2);
    expect(walker.feet.y, where(walker)).toBeCloseTo(10.01, 3);
    hold(walker, 2.2 / MOTION.walk, WALK);
    hold(walker, 1.2, NO_INPUT);
    expect(walker.feet.y, where(walker)).toBeCloseTo(10.01, 3);
    expect(walker.feet.x, where(walker)).toBeGreaterThan(88.8);
    expect(walker.feet.x).toBeLessThan(89.45);
  });

  it('stops at the café counter and the edge of a table', () => {
    for (const [x, z, dx, dz, distance] of [[58.2, -131.5, -1, 0, 1.68], [60.64, -131.5, 0, -1, 2.03]] as const) {
      const walker = standAt(x, 4.11, z, dx, dz);
      hold(walker, 3 / MOTION.walk, WALK);
      expect(Math.hypot(walker.feet.x - x, walker.feet.z - z), where(walker)).toBeLessThan(distance);
    }
  });
});

describe('the Temple of Dendur hall, walked', () => {
  it('lets a walker out of the pool from anywhere, onto the walkway beside it, at a walk', () => {
    const trapped: string[] = [];
    let starts = 0;
    for (const water of WATER) {
      for (let x = water.x[0]; x <= water.x[1] + 1e-6; x += 2) {
        for (let z = water.z[0]; z <= water.z[1] + 1e-6; z += 2) {
          starts += 1;
          const walker = standAt(x, DENDUR_FLOOR_Y, z, 0, 1);
          if (Math.abs(walker.feet.y - POOL_FLOOR_Y) > 0.01) {
            trapped.push(`${water.name} at (${x.toFixed(1)}, ${z.toFixed(1)}): stands at ${walker.feet.y.toFixed(3)}, not on the pool's bottom`);
            continue;
          }
          // Straight toward each side in turn, nearest first: one that ends on the walkway shows the walker was not trapped. The pool's south side is the
          // McKim, Mead & White wing's wall and its west side the terrace's face, so the way out is north, east, or past an arm's west end.
          const sides = ([[1, 0, POOL.maxX - x], [0, 1, SACKLER_MAX_Z - z], [0, -1, z - POOL.armMinZ], [-1, 0, x - POOL.minX]] as const).slice().sort((a, b) => a[2] - b[2]);
          const out = sides.find(([dx, dz]) => {
            const trial = standAt(x, DENDUR_FLOOR_Y, z, dx, dz);
            hold(trial, 10, WALK);
            hold(trial, 0.5, NO_INPUT);
            return Math.abs(trial.feet.y - DENDUR_FLOOR_Y) < 0.01 && trial.onGround;
          });
          if (out === undefined) trapped.push(`${water.name} at (${x.toFixed(1)}, ${z.toFixed(1)}): no straight walk out, from ${where(walker)}`);
        }
      }
    }
    expect(starts, 'start points in the water').toBeGreaterThan(40);
    expect(trapped, 'starts in the pool the walker could not walk out of').toEqual([]);
  });

  it('drops a walker that walks off the east walkway into the basin one step, and it walks back out', () => {
    const walker = standAt(133, DENDUR_FLOOR_Y + 0.5, SACKLER_MAX_Z + 2.5, 0, -1);
    expect(walker.feet.y).toBeCloseTo(DENDUR_FLOOR_Y, 2);
    let lowest = walker.feet.y;
    hold(walker, 2.5, WALK, () => {
      lowest = Math.min(lowest, walker.feet.y);
    });
    expect(lowest, 'into the pool, down to its bottom and no further').toBeCloseTo(POOL_FLOOR_Y, 2);
    expect(walker.feet.y).toBeCloseTo(POOL_FLOOR_Y, 2);
    walker.turn(Math.PI, 0);
    hold(walker, 3, WALK);
    expect(walker.feet.y, `back on the walkway at ${where(walker)}`).toBeCloseTo(DENDUR_FLOOR_Y, 2);
    expect(walker.feet.z).toBeGreaterThan(SACKLER_MAX_Z);
  });

  it('stops a walker on the gate’s axis from the terrace at the rail before its riser, never on it', () => {
    const walker = standAt(GATE_X, PLATFORM_Y + 0.5, -57, 0, -1);
    expect(walker.feet.y).toBeCloseTo(PLATFORM_Y, 2);
    let highest = walker.feet.y;
    hold(walker, 6, WALK, () => {
      highest = Math.max(highest, walker.feet.y);
    });
    expect(highest, 'never climbs onto the rail or the riser').toBeLessThan(PLATFORM_Y + 0.01);
    expect(walker.feet.z, `stopped before the rail at ${where(walker)}`).toBeGreaterThan(GATE_RAIL.z + BODY.radius - 0.1);
    expect(walker.feet.z).toBeLessThan(GATE_RAIL.z + BODY.radius + 0.3);
    expect(walker.onGround).toBe(true);
  });

  it('walks a walker from the forecourt into the gate’s passage on the forecourt’s level, and back', () => {
    const walker = standAt(GATE_X, DAIS_TOP_Y + 0.5, DAIS_STEPS.minZ - 1, 0, 1);
    const level = GATE_THRESHOLD.topY;
    expect(Math.abs(walker.feet.y - level), `on the forecourt at ${where(walker)}`).toBeLessThan(0.025);
    const off: string[] = [];
    hold(walker, 2.2, WALK, () => {
      if (Math.abs(walker.feet.y - level) > 0.025) off.push(where(walker));
    });
    hold(walker, 0.3, NO_INPUT);
    expect(off, 'feet off the forecourt\'s level on the way in').toEqual([]);
    expect(walker.feet.z, `in the passage at ${where(walker)}`).toBeGreaterThan(GATE_THRESHOLD.minZ + 0.5);
    expect(walker.feet.z).toBeLessThan(GATE_THRESHOLD.maxZ);
    walker.turn(Math.PI, 0);
    hold(walker, 2.5, WALK);
    expect(walker.feet.z, `back on the forecourt at ${where(walker)}`).toBeLessThan(DAIS.maxZ - 0.5);
    expect(Math.abs(walker.feet.y - level)).toBeLessThan(0.025);
  });

  it('climbs from the platform onto the forecourt by the short flights off the dais’s two long sides', () => {
    // The flights run south and north (interior-images.md #13), beside the gate's plinths.
    const z = (DAIS_STEPS.minZ + DAIS_STEPS.maxZ) / 2;
    for (const [side, edge] of [[1, DAIS.maxX], [-1, DAIS.minX]] as const) {
      const walker = standAt(edge + side * (DAIS_STEPS.run + 1.2), PLATFORM_Y + 0.5, z, -side, 0);
      expect(walker.feet.y).toBeCloseTo(PLATFORM_Y, 2);
      hold(walker, 3.5, WALK);
      expect(side * (edge - walker.feet.x), `past the flight at ${where(walker)}`).toBeGreaterThan(0.5);
      expect(Math.abs(walker.feet.y - DAIS_TOP_Y), `on the forecourt at ${where(walker)}`).toBeLessThan(0.025);
      expect(walker.onGround).toBe(true);
    }
  });
});
