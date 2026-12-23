/**
 * The Medieval Sculpture Hall's end walls and the linings of its aisles (docs/research/interior-images.md #P8, #72 and #29; docs/research/interior.md, "Work
 * unit 16's four findings, read again"): on each end a round-headed doorway in stepped orders of grey stone, and high over it a round window in a plain
 * splay; across the east one a panelled stone balcony on corbels. #72 shows neither a balcony nor an opening on the west one, only the string course that
 * runs round the nave. The aisles' outer walls, brick in 1880, are plastered, with stone round the floor map's doors. One mesh, in world metres.
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import { drawn, section, tone } from '../mmw/armor-mesh.js';
import type { P2, P3, Pen } from '../mmw/armor-mesh.js';
import { ORNAMENT } from '../mmw/armor-relief.js';
import { L1, L2, PARTY_WALL, SLAB, VAUX_HALL_EAST_Z, VAUX_HALL_WALL, VAUX_HALL_WEST_Z } from './constants.js';
import { INTERIOR } from './layout.js';
import { AISLE_DOORS, BALCONY, BARREL_LENGTH, barrel, CORBEL, DOORWAY, FACE, LINES, MIDDLES, ROUND, STRING } from './medieval-dims.js';
import { archBand, patch, PLASTER, STONE } from './medieval-shell.js';
import type { Band } from './medieval-shell.js';

const [AX0, , AX1] = INTERIOR.a;
/** How far the plaster stands off the brick. */
const COAT = 0.03;
const BACK = -VAUX_HALL_WALL - 2 * COAT;
/** The splays read 15 to 25 % darker than the wall about them in #P8; the glazing's iron. */
const SPLAY = tone('#c6c0b1');
const IRON = tone('#26241f');
const GRANITE = tone('#a9a49a');

const DOOR: Band = [
  [DOORWAY.band, 0], [DOORWAY.band, 0.07], [1.17, 0.07], [1.15, 0.03, ORNAMENT.blocks], [0.86, 0.03], [0.84, -0.02, ORNAMENT.roll], [0.74, -0.02], [0.72, -0.1, ORNAMENT.blocks], [0.5, -0.1],
  [0.5, -0.15, ORNAMENT.roll], [0.38, -0.15], [0.36, -0.24, ORNAMENT.blocks], [0.14, -0.24], [0.14, -0.29, ORNAMENT.roll], [0.04, -0.29], [0, -0.36, ORNAMENT.blocks], [0, BACK, ORNAMENT.blocks], [1.2, BACK],
];
const IMPOST = section([[0, 3.36], [0.03, 3.4], [0.03, 3.45], [0.08, 3.53], [0.08, 3.6], [0, 3.6]], {}, false);
/** The impost's way round the orders of the right jamb, from the back to the wall. */
const IMPOST_WAY: readonly P2[] = [[0, BACK], [0, -0.24], [0.36, -0.24], [0.36, -0.1], [0.72, -0.1], [0.72, 0.05], [DOORWAY.band + 0.01, 0.05], [DOORWAY.band + 0.01, 0]];

function doorway(pen: Pen): void {
  const { half, spring } = DOORWAY;
  pen.use(STONE);
  archBand(pen, { half, spring, rise: half }, DOOR, 10, Infinity, 6);
  for (const s of [-1, 1]) {
    for (let e = 0; e + 1 < DOOR.length; e += 1) {
      const [a, b] = [DOOR[e], DOOR[e + 1]];
      if (a === undefined || b === undefined) continue;
      const [dw, dz] = [b[0] - a[0], b[1] - a[1]];
      const l = Math.hypot(dw, dz) || 1;
      const kind = a[2] === ORNAMENT.blocks ? ORNAMENT.courses : 0;
      patch(pen, 1, 1, (i, j) => [s * (half + (j === 0 ? a[0] : b[0])), i === 0 ? 0 : spring, j === 0 ? a[1] : b[1]], () => [(s * dz) / l, 0, -dw / l],
        kind === 0 ? undefined : (_, j) => [j * l + 0.3 * e, 2 * kind]);
    }
    const way = IMPOST_WAY.map(([x, z]): P2 => [s * (half + x), z]);
    pen.run(s > 0 ? way : [...way].reverse(), 0, IMPOST);
  }
}

/** The end wall's plaster: from the floor up to the barrel, round the doorway and the round window. */
function wall(pen: Pen): void {
  const { half, spring, band } = DOORWAY;
  const steps = 12;
  const under = Array.from({ length: steps + 1 }, (_, k): P2 => { const b = barrel((BARREL_LENGTH * (steps - k)) / steps); return [b.x + 0.04, b.y + 0.04]; });
  const r = half + band - 0.05;
  const door = Array.from({ length: 17 }, (_, k): P2 => [r * Math.cos((Math.PI * k) / 16), spring + r * Math.sin((Math.PI * k) / 16)]);
  const outline: P2[] = [[FACE + 0.02, 0], [FACE + 0.02, CORBEL[1]], ...under, ...under.slice(0, -1).reverse().map(([x, y]): P2 => [-x, y]), [-FACE - 0.02, CORBEL[1]], [-FACE - 0.02, 0], [-r, 0], ...[...door].reverse(), [r, 0]];
  const hole = Array.from({ length: 28 }, (_, k): P2 => [ROUND.splay * Math.cos((2 * Math.PI * k) / 28), ROUND.y + ROUND.splay * Math.sin((2 * Math.PI * k) / 28)]);
  pen.use(PLASTER);
  pen.board(outline, -0.01, 0, 'f', [hole]);
  // The old opening at the second floor, closed: the pavilion's side of it.
  patch(pen, 1, 1, (i, j) => [i === 0 ? -3.02 : 3.02, L2 - L1 + j * 3.02, BACK + 0.02], () => [0, 0, -1]);
}

function roundWindow(pen: Pen): void {
  const { y, glass, splay, deep } = ROUND;
  const at = (k: number, of: number): { c: number; s: number } => ({ c: Math.cos((2 * Math.PI * k) / of), s: Math.sin((2 * Math.PI * k) / of) });
  const ring = (r0: number, z0: number, r1: number, z1: number, blocks = 0): void => {
    const l = Math.hypot(r1 - r0, z1 - z0);
    const [nr, nz] = [(z1 - z0) / l, -(r1 - r0) / l];
    patch(pen, 28, 1, (i, j) => { const { c, s } = at(i, 28); const r = j === 0 ? r0 : r1; return [r * c, y + r * s, j === 0 ? z0 : z1]; }, (i) => { const { c, s } = at(i, 28); return [c * nr, s * nr, nz]; },
      blocks > 0 ? (i, j) => [(i * blocks) / 28, 2 * ORNAMENT.blocks + j] : undefined);
  };
  pen.use(SPLAY);
  ring(splay, 0, glass, -deep);
  // The wall outside the splay: the way through it and a stone ring on its outer face.
  pen.use(GRANITE);
  ring(glass, -deep, glass, BACK);
  ring(glass, BACK, splay + 0.06, BACK, 18);
  // An iron ring, one within it, and three bars each way (#P8).
  pen.use(IRON);
  const z = -deep + 0.02;
  ring(glass + 0.01, z, glass - 0.07, z);
  ring(0.92, z, 0.87, z);
  for (const o of [-0.46, 0, 0.46]) {
    const reach = Math.sqrt(glass * glass - o * o);
    patch(pen, 1, 1, (i, j) => [o + (i - 0.5) * 0.045, y + (2 * j - 1) * reach, z + 0.01], () => [0, 0, 1]);
    patch(pen, 1, 1, (i, j) => [(2 * i - 1) * reach, y + o + (j - 0.5) * 0.045, z + 0.01], () => [0, 0, 1]);
  }
}

const STRING_COURSE = section([[0, STRING[0]], [0.04, STRING[0] + 0.03], [0.04, STRING[0] + 0.08], [0.13, STRING[0] + 0.19], [0.13, STRING[1] - 0.03], [0.1, STRING[1]], [0, STRING[1]]], {}, false);
const { foot, top, out } = BALCONY;
const PARAPET = section([[0, foot], [out - 0.18, foot], [out - 0.1, foot + 0.07], [out - 0.1, foot + 0.14], [out, foot + 0.24], [out, foot + 0.3], [out - 0.05, foot + 0.33], [out - 0.05, top - 0.17], [out + 0.02, top - 0.12], [out + 0.02, top - 0.04], [out - 0.02, top],
  [out - 0.24, top], [out - 0.24, foot + 0.33], [0, foot + 0.33]], {}, false);

function balcony(pen: Pen): void {
  pen.use(STONE);
  pen.run([[-FACE, 0], [FACE, 0]], 0, PARAPET);
  const panels = 21;
  for (let k = 0; k <= panels; k += 1) {
    const x = -FACE + (2 * FACE * k) / panels;
    pen.box(x - 0.055, foot + 0.33, out - 0.06, x + 0.055, top - 0.17, out - 0.015, 'yYz');
  }
  const { low } = BALCONY;
  const bracket: P2[] = [[0, low], [0.2, low + 0.02], [0.27, low + 0.14], [0.27, low + 0.42], [0.36, low + 0.5], [0.58, low + 0.62], [0.68, low + 0.78], [0.68, foot], [0, foot]];
  const held = new Matrix4().makeRotationY(-Math.PI / 2);
  for (const x of BALCONY.corbels.flatMap((c) => [-c, c])) pen.with(held.clone().setPosition(x, 0, 0), () => { pen.board(bracket, -0.17, 0.17); });
}

/** One aisle's outer wall from end to end, `x` along it from the hall's middle, with its doors. */
function aisle(pen: Pen, doors: readonly { readonly x: number; readonly half: number; readonly height: number }[]): void {
  const [high, end, deep] = [L2 - SLAB - L1, (VAUX_HALL_EAST_Z - VAUX_HALL_WEST_Z) / 2, -PARTY_WALL - 2 * COAT];
  const flat = (x0: number, x1: number, y0: number, y1: number, z: number, side: 1 | -1 = 1): void => {
    patch(pen, 1, 1, (i, j) => [i === 0 ? x0 : x1, j === 0 ? y0 : y1, z], () => [0, 0, side]);
  };
  const sorted = [...doors].sort((a, b) => a.x - b.x);
  let from = -end;
  for (const { x, half, height } of sorted) {
    pen.use(PLASTER);
    flat(from, x - half, 0, high, 0);
    flat(x - half, x + half, height, high, 0);
    // The brick arch behind is wider and taller: its far side is closed round the door.
    for (const s of [-1, 1]) flat(Math.min(x + s * half, x + s * 1.7), Math.max(x + s * half, x + s * 1.7), 0, high, deep, -1);
    flat(x - half, x + half, height, high, deep, -1);
    pen.use(STONE);
    for (const s of [-1, 1]) patch(pen, 1, 1, (i, j) => [x + s * half, j * height, i === 0 ? 0.05 : deep], () => [-s, 0, 0], (i, j) => [i * 0.96, 2 * ORNAMENT.courses + j]);
    patch(pen, 1, 1, (i, j) => [x + (2 * i - 1) * half, height, j === 0 ? 0.05 : deep], () => [0, -1, 0]);
    // A plain architrave, mitred, 0.24 m wide.
    const way: P2[] = [[x - half, 0], [x - half, height], [x + half, height], [x + half, 0]];
    const wide: P2[] = [[x - half - 0.24, 0], [x - half - 0.24, height + 0.24], [x + half + 0.24, height + 0.24], [x + half + 0.24, 0]];
    patch(pen, 3, 1, (i, j) => { const [a, b] = (j === 0 ? way : wide)[i] ?? [0, 0]; return [a, b, 0.05]; }, () => [0, 0, 1]);
    const sides: readonly P3[] = [[-1, 0, 0], [0, 1, 0], [1, 0, 0]];
    sides.forEach((n, k) => { patch(pen, 1, 1, (i, j) => { const [a, b] = wide[k + i] ?? [0, 0]; return [a, b, 0.05 * j]; }, () => n); });
    from = x + half;
  }
  pen.use(PLASTER);
  flat(from, end, 0, high, 0);
}

/** The end walls, the balcony and the aisles' linings. */
export const hallLining = (): BufferGeometry => drawn('hall-lining', (pen) => {
  const west = new Matrix4().setPosition(0, L1, VAUX_HALL_WEST_Z + COAT);
  const east = new Matrix4().makeRotationY(Math.PI).setPosition(0, L1, VAUX_HALL_EAST_Z - COAT);
  for (const at of [west, east]) {
    pen.at(at);
    wall(pen);
    doorway(pen);
    roundWindow(pen);
  }
  pen.at(west).use(STONE);
  pen.run([[-FACE, 0], [FACE, 0]], 0, STRING_COURSE);
  pen.at(east);
  balcony(pen);
  const middle = ((LINES[0] ?? 0) + (LINES[6] ?? 0)) / 2;
  for (const [side, x, turn] of [['south', AX0 + COAT, 1], ['north', AX1 - COAT, -1]] as const) {
    // The wall's own x runs toward −Z on the south side and toward +Z on the north.
    pen.at(new Matrix4().makeRotationY((turn * Math.PI) / 2).setPosition(x, L1, middle));
    aisle(pen, AISLE_DOORS[side].map(([bay, half, height]) => ({ x: -turn * ((MIDDLES[bay] ?? middle) - middle), half, height })));
  }
  pen.at(null);
});
