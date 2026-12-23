/**
 * What stands in the Roman court beside its catalogued marbles: a large calyx krater of marble on a low block and the visitors' black benches, both seen and
 * placed in docs/research/interior-images.md #P6 and #114. The krater is the one with maidens and dancing maenads (23.184, on view here): 80.7 cm high by its record, its
 * other sizes measured on the record's picture against that height; its frieze only as figures read from across the court.
 */
import { Matrix4, Vector3 } from 'three';

import { sweepInto } from '../lib/sweep.js';
import type { V2, V3 } from '../lib/index.js';
import type { Painted } from './roman-paint.js';
import { TONE } from './roman-paint.js';
import { FLOOR_Y } from './roman-plan.js';

const KRATER = { x: -113.5, z: -24.0, block: 0.84, top: 0.97 } as const;

/** Rows of points round the axis, from the foot up; `r` gives the radius at a height's row and an angle. */
function turned(into: Painted, sides: number, heights: readonly number[], r: (row: number, a: number) => number): void {
  const rows = heights.map((y, j) => Array.from({ length: sides }, (_, i) => {
    const a = (2 * Math.PI * i) / sides;
    return new Vector3(r(j, a) * Math.cos(a), y, -r(j, a) * Math.sin(a));
  }));
  into.b.grid(rows, { wrapU: true });
  // Closed at both ends, where one part stands in the next.
  into.b.polygon([...(rows[0] ?? [])].reverse());
  into.b.polygon(rows.at(-1) ?? []);
}

function krater(into: Painted): void {
  const { x, z, block, top } = KRATER;
  const y = FLOOR_Y + top;
  into.box(TONE.slate, 'block', x - block / 2, FLOOR_Y, z - block / 2, x + block / 2, y, z + block / 2);
  const mark = into.b.vertexCount;
  into.b.box([-0.155, 0, -0.155], [0.155, 0.05, 0.155]);
  // The foot, fluted, and its knop.
  const foot = [[0.05, 0.138], [0.068, 0.14], [0.086, 0.132], [0.108, 0.115], [0.146, 0.086], [0.183, 0.069], [0.228, 0.063], [0.236, 0.082], [0.254, 0.09], [0.276, 0.085], [0.29, 0.064]] as const;
  turned(into, 32, foot.map(([h]) => h), (j, a) => (foot[j]?.[1] ?? 0) * (1 - (j > 1 && j < 7 ? 0.05 : 0) * (1 - Math.cos(16 * a))));
  // The bowl's gadroons, then the calyx with its dancers.
  const bowl = [[0.29, 0.062], [0.3, 0.075], [0.323, 0.127], [0.351, 0.167], [0.379, 0.182], [0.407, 0.186], [0.418, 0.189], [0.426, 0.18]] as const;
  turned(into, 64, bowl.map(([h]) => h), (j, a) => (bowl[j]?.[1] ?? 0) * (1 + (j > 0 && j < 6 ? 0.03 : 0) * Math.cos(32 * a)));
  const calyx = [[0.426, 0.18], [0.436, 0.184], [0.448, 0.184], [0.5, 0.185], [0.552, 0.187], [0.6, 0.192], [0.645, 0.2], [0.69, 0.216], [0.717, 0.239], [0.743, 0.27], [0.762, 0.311], [0.773, 0.322], [0.789, 0.322], [0.807, 0.302], [0.8, 0.284], [0.74, 0.238], [0.66, 0.18], [0.64, 0.02]] as const;
  turned(into, 60, calyx.map(([h]) => h), (j, a) => {
    const [, r = 0] = calyx[j] ?? [];
    if (j < 2 || j > 7) return r;
    // Six figures: a head, a body that sways and a skirt that blows out behind.
    const u = (6 * a) / (2 * Math.PI), t = (j - 2) / 5, c = u - Math.floor(u) - 0.5 + 0.1 * Math.sin(5 * t + 2 * Math.floor(u));
    const half = t > 0.85 ? 0.1 : 0.3 - 0.2 * t;
    return r + 0.015 * Math.max(0, 1 - (c / half) ** 2) * (0.75 + 0.25 * Math.cos(26 * c));
  });
  // Two handles that curl up from the bowl.
  for (const s of [-1, 1]) {
    const path = [[0.172, 0.352], [0.226, 0.368], [0.262, 0.42], [0.262, 0.47], [0.238, 0.494], [0.178, 0.488]].map(([d = 0, h = 0]) => [0, h, s * d] as V3);
    sweepInto(into.b, { points: [[-0.02, -0.013], [0.02, -0.013], [0.026, 0], [0.02, 0.013], [-0.02, 0.013], [-0.026, 0]], closed: true }, path, { up: [1, 0, 0], pathCreaseDeg: 80 });
  }
  into.b.transform(mark, new Matrix4().makeTranslation(x, y, z));
  into.as(TONE.marble, 'marble');
}

/** Benches of black wood: middle, and the turn of the long side from x. Read from #114 and P6. */
const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[-124.4, -12.45, 0], [-114.5, -10.27, 0], [-129.7, -18.6, Math.PI / 2], [-109.45, -25.2, 0]];

function benches(into: Painted): void {
  for (const [x, z, turn] of BENCHES) {
    const mark = into.b.vertexCount;
    const [long, deep, high] = [0.9, 0.235, 0.44];
    into.b.box([-long, high - 0.065, -deep], [long, high, deep]);
    into.b.box([-long + 0.12, high - 0.125, -deep + 0.045], [long - 0.12, high - 0.065, deep - 0.045]);
    // Each end stands on a plank sawn to a double scroll.
    for (const s of [-1, 1]) {
      const path: readonly V2[] = [[0.2, 0], [0.215, 0.035], [0.18, 0.075], [0.115, 0.115], [0.085, 0.175], [0.1, 0.235], [0.16, 0.285], [0.2, 0.33], [0.195, 0.375]];
      const outline: readonly V2[] = [...path, ...path.map(([d, h]): V2 => [-d, h]).reverse()];
      const at = (x: number) => new Vector3(s * (long - 0.2) + x, 0, 0);
      into.b.planar(outline, [], at(0.03), new Vector3(0, 0, -1), new Vector3(0, 1, 0));
      into.b.planar(outline.map(([d, h]): V2 => [-d, h]).reverse(), [], at(-0.03), new Vector3(0, 0, 1), new Vector3(0, 1, 0));
      outline.forEach(([d, h], i) => {
        const [e, k] = outline[(i + 1) % outline.length] ?? [d, h];
        into.b.polygon([at(-0.03).setY(h).setZ(-d), at(-0.03).setY(k).setZ(-e), at(0.03).setY(k).setZ(-e), at(0.03).setY(h).setZ(-d)]);
      });
    }
    into.b.transform(mark, new Matrix4().makeRotationY(turn).setPosition(x, FLOOR_Y, z));
    into.as(TONE.blackWood, 'polished');
  }
}

export function furniture(into: Painted): void {
  krater(into);
  benches(into);
}
