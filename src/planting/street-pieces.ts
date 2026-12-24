/**
 * What stands along Fifth Avenue's curbs, in ./coat.ts's faces: signals, lamps, signs, hydrants, bins and bollards (the vendors: ./vendors.ts). Origins on
 * the ground, and each piece's own front looks along +Z; where they stand, which way they turn and what a walker meets of them: ./street-plan.ts. The
 * signals' lamps are drawn apart, since they change (./signals.ts).
 * The two signal posts before the steps follow Schneider 2019 (docs/research/exterior-images.md); the rest follow the city's standard patterns by eye.
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import { geometryOf } from './arrays.js';
import { CoatBuilder, FINISH, coat } from './coat.js';
import type { Coat, P3 } from './coat.js';
import { write } from './letters.js';

const GALVANISED = coat(0.3, 0.31, 0.315);
const STEEL = coat(0.55, 0.56, 0.57, FINISH.metal);
const BLACK = coat(0.018, 0.018, 0.02);
const LENS = coat(0.02, 0.02, 0.02, FINISH.glass);
const YELLOW = coat(0.62, 0.33, 0.015);
const WHITE = coat(0.68, 0.68, 0.66);
const RED = coat(0.46, 0.018, 0.016);
const BLUE = coat(0.016, 0.075, 0.36);
const GREEN = coat(0.0, 0.13, 0.065);

/** Builds one piece at the builder's place. */
export type Piece = (b: CoatBuilder) => void;

export interface Placed {
  readonly piece: Piece;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Radians about Y, from +Z toward +X. */
  readonly turn: number;
}

/** Many pieces in one builder, in the world's own frame. */
export function assemble(list: readonly Placed[], b = new CoatBuilder()): CoatBuilder {
  for (const { piece, x, y, z, turn } of list) placed(b, x, y, z, turn, () => { piece(b); });
  return b;
}

/** The same without the faces that no one can see (`CoatBuilder.bare`): each piece is made once and copied to its places. */
export function assembleBare(list: readonly Placed[]): BufferGeometry {
  const made = new Map<Piece, CoatBuilder>();
  return geometryOf(CoatBuilder.copies(list.map(({ piece, x, y, z, turn }) => {
    let one = made.get(piece);
    if (one === undefined) {
      one = new CoatBuilder();
      piece(one);
      one.bare();
      made.set(piece, one);
    }
    return [one, new Matrix4().makeRotationY(turn).setPosition(x, y, z)];
  })));
}

/** What a signal's lamp says: the three lenses from the top down, and the walker's hand and figure. */
export const LAMP = { stop: 0, clear: 1, go: 2, wait: 3, walk: 4 } as const;

/** Runs `make` with +Z turned `turn` radians about Y and moved to (x, y, z). */
function placed(b: CoatBuilder, x: number, y: number, z: number, turn: number, make: () => void): void {
  const keep = b.at;
  b.at = keep.clone().multiply(new Matrix4().makeRotationY(turn).setPosition(x, y, z));
  make();
  b.at = keep;
}

/** A three-lens head 0.9 m tall, hung by its middle, its lenses toward +Z. */
function head(b: CoatBuilder): void {
  b.box(-0.15, -0.45, -0.1, 0.15, 0.45, 0.1, YELLOW);
  [0.29, 0, -0.29].forEach((y, role) => {
    placed(b, 0, y, 0.1, 0, () => {
      b.mark(role);
      const keep = b.at;
      b.at = keep.clone().multiply(new Matrix4().makeRotationX(Math.PI / 2));
      b.turned([[0.105, 0], [0.105, 0.012]], 12, LENS);
      b.at = keep;
      // The visor: a hood over each lens.
      b.box(-0.125, 0.105, 0, 0.125, 0.125, 0.2, BLACK);
      b.box(-0.125, -0.02, 0, -0.112, 0.105, 0.16, BLACK);
      b.box(0.112, -0.02, 0, 0.125, 0.105, 0.16, BLACK);
    });
  });
}

/** The walker's signal, 0.45 m square, facing +Z. */
function walkHead(b: CoatBuilder): void {
  b.box(-0.225, -0.225, -0.1, 0.225, 0.225, 0.1, YELLOW);
  b.box(-0.19, -0.19, 0.1, 0.19, 0.19, 0.105, BLACK);
  placed(b, 0, 0, 0.1, 0, () => {
    b.mark(LAMP.wait);
    b.mark(LAMP.walk);
  });
}

const post = (b: CoatBuilder, r: number, h: number, sides: number, c: Coat): void => {
  b.turned([[r * 2.1, 0], [r * 2.1, 0.06], [r * 1.25, 0.32], [r, 0.4], [r * 0.86, h], [0, h + 0.05]], sides, c);
};

/** The signal post south of the steps: three lenses to the traffic (+X), the hand to the far side (+Z), a small red sign. */
export const SIGNAL_SOUTH: Piece = (b) => {
  post(b, 0.075, 3.55, 10, GALVANISED);
  placed(b, 0.24, 2.95, 0, Math.PI / 2, () => { head(b); });
  placed(b, 0, 2.55, 0.2, 0, () => { walkHead(b); });
  b.box(-0.17, 1.95, 0.076, 0.17, 2.25, 0.09, RED);
  b.box(-0.13, 2.07, 0.09, 0.13, 2.13, 0.094, WHITE);
};

/** The post north of them: ONE WAY to the south, which is a black plate with a white arrow, and the walker's signal. */
export const SIGNAL_NORTH: Piece = (b) => {
  post(b, 0.075, 3.55, 10, GALVANISED);
  placed(b, 0, 2.55, 0.2, 0, () => { walkHead(b); });
  b.box(-0.46, 3.02, 0.076, 0.46, 3.34, 0.09, BLACK);
  b.box(-0.24, 3.105, 0.09, 0.42, 3.255, 0.094, WHITE);
  write(b, 'ONE WAY', 0.09, 3.142, 0.0946, 0.076, BLACK, 0.9);
  b.face([[-0.42, 3.18, 0.0945], [-0.22, 3.05, 0.0945], [-0.22, 3.31, 0.0945]], WHITE);
  b.face([[-0.22, 3.31, 0.09], [-0.22, 3.05, 0.09], [-0.42, 3.18, 0.09]], WHITE);
};

/** A plate with a street's name on both faces, `wide` × `high` metres about (0, y, 0), read from ±Z. */
function plate(b: CoatBuilder, name: string, y: number, wide: number, high: number): void {
  b.box(-wide / 2, y - high / 2, -0.012, wide / 2, y + high / 2, 0.012, GREEN);
  for (const turn of [0, Math.PI]) placed(b, 0, y, 0, turn, () => { write(b, name, 0, -0.3 * high, 0.0125, 0.6 * high, WHITE); });
}

/** The mast at the corner of `street`: a tapered pole at the curb with an arm 5.6 m out over the avenue (−Z), a head for the traffic from +X at its end, a lamp above, and the names of the two streets. */
export const mast = (street: string): Piece => (b) => {
  b.turned([[0.2, 0], [0.2, 0.12], [0.13, 0.7], [0.075, 9.0], [0, 9.05]], 8, GALVANISED);
  b.bar([0, 5.3, 0], [0, 6.05, -5.6], 0.05, 6, GALVANISED);
  b.bar([0, 7.3, 0], [0, 6.0, -4.2], 0.014, 4, GALVANISED);
  placed(b, 0.16, 5.45, -5.4, Math.PI / 2, () => { head(b); });
  b.box(0.0, 5.85, -5.44, 0.14, 5.95, -5.36, GALVANISED);
  lampArm(b, 8.7, -1);
  placed(b, 0, 0, -1.25, Math.PI / 2, () => { plate(b, street, 5.17, 1.6, 0.38); });
  placed(b, 0.5, 0, 0, 0, () => { plate(b, '5 Av', 3.05, 0.76, 0.23); });
  placed(b, 0, 0, 0.55, Math.PI / 2, () => { plate(b, street, 3.32, 0.92, 0.23); });
  placed(b, 0, 2.6, -0.22, Math.PI, () => { walkHead(b); });
};

/** The arm and flat head of a street lamp at height y, reaching out over the road along `way` × Z. */
function lampArm(b: CoatBuilder, y: number, way: 1 | -1): void {
  const points: P3[] = [[0, y, 0], [0, y + 0.5, way * 0.7], [0, y + 0.62, way * 1.6], [0, y + 0.55, way * 2.3]];
  for (let k = 0; k + 1 < points.length; k += 1) b.bar(points[k] ?? [0, 0, 0], points[k + 1] ?? [0, 0, 0], 0.032, 6, GALVANISED);
  b.box(-0.17, y + 0.44, Math.min(way * 2.2, way * 2.95), 0.17, y + 0.6, Math.max(way * 2.2, way * 2.95), GALVANISED);
  b.box(-0.13, y + 0.4, Math.min(way * 2.4, way * 2.85), 0.13, y + 0.44, Math.max(way * 2.4, way * 2.85), LENS);
}

/** A street lamp on an eight-sided steel pole, its arm over the avenue (−Z). */
export const STREET_LAMP: Piece = (b) => {
  b.turned([[0.19, 0], [0.19, 0.12], [0.12, 0.6], [0.07, 8.2], [0, 8.25]], 8, GALVANISED);
  lampArm(b, 7.9, -1);
};

export const HYDRANT: Piece = (b) => {
  b.turned([[0.17, 0], [0.17, 0.05], [0.11, 0.08], [0.11, 0.52], [0.155, 0.55], [0.155, 0.6], [0.12, 0.66], [0.05, 0.76], [0, 0.78]], 10, (_, ring) => (ring > 3 ? coat(0.5, 0.5, 0.48) : BLACK));
  b.bar([-0.2, 0.42, 0], [0.2, 0.42, 0], 0.055, 8, coat(0.45, 0.45, 0.43));
  b.bar([0, 0.36, 0], [0, 0.36, 0.22], 0.075, 8, coat(0.45, 0.45, 0.43));
};

/** The city's wire litter basket, dark green, a liner showing at its rim. */
export const BASKET: Piece = (b) => {
  b.turned([[0.24, 0], [0.31, 0.78], [0.335, 0.8], [0.335, 0.86], [0.29, 0.87], [0.28, 0.6], [0, 0.6]], 18, (side, ring) => (ring > 2 ? coat(0.03, 0.03, 0.032) : side % 2 === 0 ? coat(0.012, 0.045, 0.028) : coat(0.02, 0.065, 0.04)));
};

/** A brushed steel bollard. */
export const BOLLARD: Piece = (b) => {
  b.turned([[0.085, 0], [0.085, 0.86], [0.07, 0.9], [0, 0.91]], 12, STEEL);
};

/** A post with the curb's parking rules, red on white. */
export const PARKING_SIGN: Piece = (b) => {
  b.box(-0.025, 0, -0.025, 0.025, 3.0, 0.025, GALVANISED);
  b.box(-0.15, 2.45, -0.045, 0.15, 2.92, -0.026, WHITE);
  b.box(-0.13, 2.7, -0.05, 0.13, 2.9, -0.045, RED);
  b.box(-0.15, 1.95, -0.045, 0.15, 2.4, -0.026, coat(0.02, 0.2, 0.09));
};

/** A light of the plaza's: a slender dark pole 6 m tall with a flat head along Z, its lens apart (src/model/site/furniture.ts, POLE_LENS). */
export const PLAZA_LIGHT: Piece = (b) => {
  const dark = coat(0.045, 0.044, 0.042, FINISH.metal);
  b.turned([[0.13, 0], [0.13, 0.018], [0.066, 0.024], [0.062, 0.9], [0.042, 5.96], [0, 5.98]], 12, dark);
  b.bar([0, 5.93, -0.02], [0, 6.05, -0.02], 0.03, 8, dark);
  b.box(-0.12, 6.0, -0.36, 0.12, 6.055, 0.36, dark);
  b.box(-0.085, 6.055, -0.3, 0.085, 6.075, 0.3, dark);
};

/** A bus stop's pole: the blue plate and under it the routes that stop before the museum, M1 to M4. */
export const BUS_STOP: Piece = (b) => {
  b.turned([[0.035, 0], [0.035, 3.15], [0, 3.16]], 8, GALVANISED);
  b.box(-0.23, 2.62, 0.034, 0.23, 3.08, 0.05, BLUE);
  // A bus seen from its side, as on every such plate.
  const flat = (x0: number, y0: number, x1: number, y1: number, z: number, c: Coat): void => { b.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c); };
  flat(-0.16, 2.77, 0.16, 2.95, 0.052, WHITE);
  for (const x of [-0.14, -0.047, 0.046]) flat(x, 2.855, x + 0.075, 2.925, 0.054, BLUE);
  for (const x of [-0.09, 0.09]) for (const [r, z, c] of [[0.036, 0.053, WHITE], [0.02, 0.055, BLUE]] as const) b.face(Array.from({ length: 8 }, (_, k): P3 => [x + r * Math.cos((Math.PI * k) / 4), 2.77 + r * Math.sin((Math.PI * k) / 4), z]), c);
  b.box(-0.17, 1.75, 0.034, 0.17, 2.5, 0.05, WHITE);
  for (let k = 0; k < 4; k += 1) {
    b.box(-0.13, 1.82 + 0.165 * k, 0.05, 0.13, 1.95 + 0.165 * k, 0.054, BLUE);
    write(b, `M${String(4 - k)}`, 0, 1.845 + 0.165 * k, 0.0546, 0.08, WHITE);
  }
};

/** A letter box, round-topped, on four short legs. */
export const LETTER_BOX: Piece = (b) => {
  const blue = coat(0.02, 0.06, 0.2, FINISH.paint);
  for (const x of [-0.24, 0.18]) for (const z of [-0.24, 0.18]) b.box(x, 0, z, x + 0.06, 0.14, z + 0.06, BLACK);
  const arc = Array.from({ length: 9 }, (_, k): readonly [number, number] => [0.28 * Math.cos((Math.PI * k) / 8), 0.98 + 0.28 * Math.sin((Math.PI * k) / 8)]);
  const side = (x: number): P3[] => [[x, 0.14, 0.28], ...arc.map(([z, y]): P3 => [x, y, z]), [x, 0.14, -0.28]];
  const [left, right] = [side(-0.26), side(0.26)];
  b.face([...right].reverse(), blue);
  b.face(left, blue);
  for (let k = 0; k < left.length; k += 1) {
    const n = (k + 1) % left.length;
    b.face([left[k] ?? [0, 0, 0], right[k] ?? [0, 0, 0], right[n] ?? [0, 0, 0], left[n] ?? [0, 0, 0]], blue);
  }
  // The flap's handle, and the hours of collection under it.
  b.box(-0.19, 0.93, 0.27, 0.19, 0.965, 0.315, BLACK);
  b.box(-0.11, 0.62, 0.27, 0.11, 0.78, 0.284, WHITE);
};

/** A cast-iron cover, level with the road but for its lift, ringed and studded. */
export const MANHOLE: Piece = (b) => {
  const iron = coat(0.075, 0.07, 0.066);
  b.turned([[0.4, -0.04], [0.4, 0.004], [0.36, 0.006], [0.352, 0.001], [0.33, 0.001], [0.322, 0.007], [0.2, 0.007], [0.192, 0.002], [0.17, 0.002], [0.162, 0.008], [0, 0.008]], 18, (side, ring) => (ring === 3 || ring === 7 ? coat(0.03, 0.03, 0.03) : ring === 5 && side % 2 === 0 ? coat(0.11, 0.1, 0.095) : iron));
};
