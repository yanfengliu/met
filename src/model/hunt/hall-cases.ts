/**
 * The long glazed cases on the Great Hall's balcony, which stand along its outer walls and across both ends (P1, P2, interior-images.md #151 and #160): a painted
 * front with eight lit panes between thin dark bars, under a plain frieze and a moulded cornice. In them stands Chinese porcelain on a low pale step: white,
 * celadon and cream vessels, jars painted in a soft blue, and here and there a painted dish on the wall behind.
 */
import * as THREE from 'three';

import { ProfilePen, type V2 } from '../lib/index.js';
import { latheInto } from '../lib/sweep.js';
import { against } from './hall-build.js';
import { DISHES } from './hall-pictures.js';
import { BAND, Fittings, FRONT, LIT_BACK } from './hall-print.js';

/** A front, drawn with x along it, y up from the balcony's floor and z out from the wall behind it. */
export interface CaseFront {
  /** Half its length, and half that of the run of panes. */
  readonly half: number;
  readonly lit: number;
  /** Where its face stands, and where its back ends in the wall. */
  readonly plane: number;
  readonly back: number;
  /** Heights: the panes' feet and heads, the frieze's top and the cornice's. */
  readonly pane: V2;
  readonly frieze: number;
  readonly top: number;
  /** The light of the cloth behind the vessels: what the sheet's yellow is multiplied by, or its own even colour and strength. */
  readonly cloth: THREE.Color | readonly [colour: string, strength: number];
  /** Whether names stand on the frieze. */
  readonly named?: boolean;
}

const PANES = 8;
/** From the panes to the cloth behind them. */
const DEEP = 0.46;
const PAINT = { rough: 0.6 };
const GLAZED = { rough: 0.2 };
/** Glazes as they look from across the hall (interior-images.md #160): white with a cold cast, celadon, cream, and white all over painted in cobalt. */
const [WHITE, CELADON, CREAM, PAINTED] = ['#d8dbd4', '#b3bdaa', '#d9c8a0', '#8f9ca9'];

/** Half outlines of a bottle, a jar with a wide shoulder, a bowl and a beaker, as (radius, height). */
const BOTTLE: readonly V2[] = [[0.045, 0], [0.08, 0.07], [0.078, 0.14], [0.036, 0.23], [0.024, 0.33], [0.036, 0.37], [0, 0.36]];
const JAR: readonly V2[] = [[0.062, 0], [0.07, 0.09], [0.112, 0.22], [0.114, 0.28], [0.066, 0.335], [0.078, 0.37], [0, 0.36]];
const BOWL: readonly V2[] = [[0.05, 0], [0.05, 0.02], [0.115, 0.07], [0.15, 0.13], [0.135, 0.13], [0, 0.045]];
const BEAKER: readonly V2[] = [[0.07, 0], [0.05, 0.06], [0.066, 0.16], [0.05, 0.21], [0.062, 0.29], [0.11, 0.37], [0, 0.34]];

/** One vessel in a pane: where along it, its outline, its glaze and its size. */
type Vessel = readonly [u: number, points: readonly V2[], glaze: string, size: number];
/** What the panes show in turn, and in two of the four a dish on the back, as (along the pane, over its foot, radius). */
const SHOWS: readonly { readonly vessels: readonly Vessel[]; readonly dish?: readonly [u: number, v: number, r: number] }[] = [
  { vessels: [[-0.38, BOWL, WHITE, 1], [0.12, JAR, CREAM, 1.2], [0.42, BEAKER, CELADON, 0.95]] },
  { vessels: [[-0.4, BOTTLE, WHITE, 0.62], [-0.14, JAR, WHITE, 0.62], [0.12, BOTTLE, WHITE, 0.74], [0.4, BOTTLE, CELADON, 1]] },
  { vessels: [[-0.36, JAR, WHITE, 1], [0.05, BOWL, PAINTED, 0.8]], dish: [0.3, 0.74, 0.23] },
  { vessels: [[-0.4, JAR, PAINTED, 1.15], [-0.04, JAR, PAINTED, 0.95]], dish: [0.33, 0.66, 0.2] },
];

/** What stands in one case, the pane's plane on `z` and its foot at `foot`. */
function contents(f: Fittings, k: number, x: number, foot: number, z: number): void {
  const place = (u: number, v: number, w: number): THREE.Matrix4 => new THREE.Matrix4().makeTranslation(x + u, foot + v, z + w);
  const show = SHOWS[k % SHOWS.length];
  if (show === undefined) return;
  const step = 0.1;
  f.plain('#d8d3c6', { rough: 0.95 }, (b) => { b.box([x - 0.62, foot, z - DEEP + 0.02], [x + 0.62, foot + step, z - 0.1], ['-x', '+x', '-z']); });
  for (const [u, points, glaze, size] of show.vessels) {
    const mark = f.vertexCount;
    f.plain(glaze, GLAZED, (b) => { latheInto(b, { points: [[0, 0], ...points.map(([r, y]): V2 => [r * size, y * size])], closed: false }, { segments: 7 }); });
    f.move(mark, place(u, step, -0.24));
  }
  const dish = DISHES[(k >> 1) % DISHES.length];
  if (show.dish !== undefined && dish !== undefined) f.dial(dish, place(show.dish[0], show.dish[1], -DEEP + 0.07), show.dish[2], 0.03, 14, WHITE, GLAZED);
}

/** The front, its lit cloth and what stands before it. */
export function caseFront(c: CaseFront): Fittings {
  const f = new Fittings();
  const { half, lit, plane: z, back, pane: [y0, y1], frieze, top } = c;
  const pitch = (2 * lit) / PANES;
  f.plain(FRONT, PAINT, (b) => {
    b.box([-half, 0, back], [half, y0, z]);
    for (const s of [-1, 1]) b.box([s > 0 ? lit : -half, y0, back], [s > 0 ? half : -lit, y1, z], ['-z']);
    // The frieze and the cornice over it, returned along both ends.
    const k = (top - frieze) / 0.3;
    against(b, -half, half, z, new ProfilePen(0, y1).to(0, frieze).to(0.03, frieze + 0.012 * k).to(0.03, frieze + 0.05 * k).cyma(0.07, 0.09 * k, 'recta', 3)
      .to(0.115, frieze + 0.15 * k).to(0.115, frieze + 0.2 * k).to(0.15, frieze + 0.215 * k).to(0.15, top - 0.02).to(0.135, top).open().points, back);
    // A skirting and a sill, to be read from the balcony.
    b.box([-half, 0, z], [half, 0.12, z + 0.02], ['-z']);
    b.box([-half, y0 - 0.05, z], [half, y0, z + 0.03], ['-z']);
  });
  f.plain('#352d25', PAINT, (b) => {
    for (let k = 0; k <= PANES; k++) b.box([-lit + pitch * k - 0.02, y0, z - 0.05], [-lit + pitch * k + 0.02, y1, z + 0.004], ['-z']);
  });
  if (c.named === true) {
    const letters = 2.6;
    f.board(BAND, new THREE.Matrix4().makeTranslation(0, y1 + 0.24, z + 0.004), 2 * letters, 0.4, 0.01, FRONT, PAINT);
  }
  // The cloth is lit from the cases' heads: more than twice as bright as the stone before it across the hall (P1). Along the outer walls it is an even cream (interior-images.md #160).
  if (c.cloth instanceof THREE.Color) f.board(LIT_BACK, new THREE.Matrix4().makeTranslation(0, (y0 + y1) / 2, z - DEEP), 2 * lit + 0.02, y1 - y0 + 0.02, 0.025, '#cdc4b2', { rough: 0.95 }, c.cloth);
  else f.glow(c.cloth[0], c.cloth[1], (b) => { b.box([-lit - 0.01, y0 - 0.01, z - DEEP - 0.025], [lit + 0.01, y1 + 0.01, z - DEEP]); });
  for (let k = 0; k < PANES; k++) contents(f, k, -lit + pitch * (k + 0.5), y0, z);
  return f;
}
