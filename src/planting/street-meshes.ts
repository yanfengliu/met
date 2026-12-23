/**
 * The street's meshes outside the model as plain arrays (./arrays.ts): the far curb's furniture, the signals' lamps and the vehicles. ./street.ts draws them.
 */
import { Vector3 } from 'three';

import { ballOf, indexOf } from './arrays.js';
import type { Arrays, Ball } from './arrays.js';
import { CoatBuilder } from './coat.js';
import type { Mark } from './coat.js';
import { LAMP, SIGNAL_NORTH, SIGNAL_SOUTH, assemble } from './street-pieces.js';
import { CORNERS, COVERS, EAST_SIDE, WEST_SIDE } from './street-plan.js';
import { PLAIN, VEHICLES } from './vehicles.js';

export interface StreetMeshes {
  /** The far curb's furniture and the covers in the roadway, one mesh from south to north. */
  readonly curb: Arrays;
  /** Where each of its things starts in the index, and the end; and the ball each stands in. */
  readonly starts: readonly number[];
  readonly balls: readonly Ball[];
  /** Every lamp of every signal, on or off: each vertex knows its corner and what its lamp says. */
  readonly lamps: Arrays;
  /** The ball each corner's lamps hang in. */
  readonly corners: readonly Ball[];
  /** In the order of ./vehicles.ts's list, and the plain car for the distance. */
  readonly vehicles: readonly Arrays[];
  readonly plain: Arrays;
}

type Flat = readonly (readonly [x: number, y: number])[];
const box = (x0: number, y0: number, x1: number, y1: number): Flat => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const lens: Flat = Array.from({ length: 14 }, (_, k) => [0.1 * Math.cos((Math.PI * k) / 7), 0.1 * Math.sin((Math.PI * k) / 7)] as const);
/** The raised hand, and the walking figure. */
const HAND: readonly Flat[] = [box(-0.075, -0.13, 0.075, 0.02), ...[0, 1, 2, 3].map((k) => box(-0.075 + 0.04 * k, 0.02, -0.045 + 0.04 * k, 0.125)), [[0.075, -0.09], [0.12, -0.01], [0.1, 0.03], [0.075, 0]]];
const FIGURE: readonly Flat[] = [
  lens.map(([x, y]) => [x * 0.3 + 0.01, y * 0.3 + 0.12] as const),
  [[-0.03, -0.03], [0.03, -0.03], [0.035, 0.08], [-0.03, 0.08]],
  [[-0.03, -0.02], [-0.09, -0.15], [-0.055, -0.15], [0.01, -0.02]],
  [[-0.01, -0.02], [0.05, -0.15], [0.085, -0.15], [0.035, -0.02]],
  [[0.03, 0.08], [0.02, 0.05], [0.085, -0.01], [0.1, 0.015]],
  [[-0.03, 0.08], [-0.09, 0.02], [-0.08, -0.01], [-0.02, 0.05]],
];
const LOOK: Readonly<Record<number, readonly [shape: readonly Flat[], colour: readonly [number, number, number]]>> = {
  [LAMP.stop]: [[lens], [1, 0.035, 0.015]],
  [LAMP.clear]: [[lens], [1, 0.42, 0.02]],
  [LAMP.go]: [[lens], [0.02, 1, 0.42]],
  [LAMP.wait]: [HAND, [1, 0.24, 0.02]],
  [LAMP.walk]: [FIGURE, [0.9, 0.95, 1]],
};
/** Off the face it is painted on, metres. */
const LIFT = { lens: 0.0135, panel: 0.0065 } as const;

function lampsAt(marks: readonly Mark[]): Pick<StreetMeshes, 'lamps' | 'corners'> {
  const position: number[] = [];
  const glow: number[] = [];
  const lamp: number[] = [];
  const index: number[] = [];
  const places = CORNERS.map((): number[] => []);
  const v = new Vector3();
  for (const { role, at } of marks) {
    const [shapes, colour] = LOOK[role] ?? [[], [0, 0, 0] as const];
    const x = at.elements[12];
    const corner = CORNERS.reduce((best, c, k) => (Math.abs(c - x) < Math.abs((CORNERS[best] ?? 0) - x) ? k : best), 0);
    for (const shape of shapes) {
      const first = position.length / 3;
      for (const [px, py] of shape) {
        v.set(px, py, role < LAMP.wait ? LIFT.lens : LIFT.panel).applyMatrix4(at);
        position.push(v.x, v.y, v.z);
        places[corner]?.push(v.x, v.y, v.z);
        glow.push(...colour);
        lamp.push(corner, role);
      }
      for (let k = 1; k + 1 < shape.length; k += 1) index.push(first, first + k, first + k + 1);
    }
  }
  return {
    lamps: {
      parts: {
        position: { array: new Float32Array(position), size: 3 }, normal: { array: Float32Array.from(position, (_, k) => (k % 3 === 1 ? 1 : 0)), size: 3 },
        glow: { array: new Float32Array(glow), size: 3 }, lamp: { array: new Float32Array(lamp), size: 2 },
      },
      index: indexOf(index, position.length / 3),
      ball: ballOf(position),
    },
    corners: places.map(ballOf),
  };
}

export function streetMeshes(): StreetMeshes {
  const pieces = [...EAST_SIDE, ...COVERS].sort((a, b) => a.x - b.x);
  const builder = new CoatBuilder();
  const starts = pieces.map((p) => {
    const from = builder.size;
    assemble([p], builder);
    return from;
  });
  // The signals on the museum's side stand in the model; their lamps are drawn with the others'.
  const near = assemble(WEST_SIDE.filter(({ piece }) => piece === SIGNAL_SOUTH || piece === SIGNAL_NORTH));
  return {
    curb: builder.arrays(),
    starts: [...starts, builder.size],
    balls: pieces.map((p) => [p.x, p.y + 3, p.z, 6.5]),
    ...lampsAt([...builder.marks, ...near.marks]),
    vehicles: VEHICLES.map((v) => v.mesh()),
    plain: PLAIN(),
  };
}
