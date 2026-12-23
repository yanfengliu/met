/**
 * What stands over the Hunt wing behind its front: the Great Hall's hipped roof, the leaning skylights of the wings beside it, the west block's two storeys
 * of offices with their loggias, mansards and flat tan deck, and the terraces either side of that. None of it shows from Fifth Avenue; from the park and
 * the air it is the middle of the museum.
 * Evidence: docs/research/exterior.md section 7: plan from the state's orthophoto, heights from the architects' aerial photograph (its camera solved with 64
 * corners, 3 px), read on the walls' own planes. The slab under the mansards, the well's floor and all backs are estimates.
 */
import { Matrix4 } from 'three';

import type { Opening, V2, V3 } from '../lib/index.js';
import { COVER, type Cover } from './fabric.js';
import type { Rect, Roof } from './sheets.js';

/** The west block: its outline, the plane of its projecting bays and of the recesses between them, and its heights. */
const BLOCK = { x0: -34.2, x1: 32.8, bays: -65.5, recess: -64.2, back: -36.9, foot: 20.5, slab: 29.6, deck: 30, rim: 30.35 } as const;
/** The three limestone bays, south to north; the mansards lie between them. */
const BAYS: readonly V2[] = [[-34.2, -27.4], [-10.4, 9.8], [26.2, 32.8]];
/** The mansards: foot and head in section, and their windows' first centre and spacing. */
const MANSARD = { foot: 25.4, out: -65.9, head: 30.35, in: -64.3, back: -64.05, sill: 26.8, lintel: 28.7, half: 0.58, pitch: 2.77 } as const;
/** The plant's well in the deck, and the stairhead beside it. */
const WELL: Rect = [12.8, -51.2, 24.3, -37.6];
const T = 0.45;

const west = (x: number, y: number, z: number): Matrix4 => new Matrix4().makeRotationY(Math.PI).setPosition(x, y, z);

/** A stone cornice over a strip of plan along the wall on its side `wall`: two steps under the rim. */
function cornice(roof: Roof, [x0, z0, x1, z1]: Rect, wall: 'x0' | 'x1' | 'z1', top: number, cover: Cover = COVER.stone): void {
  roof.box(cover, wall === 'x0' ? x0 : x0 + 0.22, top - 0.85, z0 + 0.22, wall === 'x1' ? x1 : x1 - 0.22, top - 0.42, z1);
  roof.box(cover, x0, top - 0.42, z0, x1, top, z1, COVER.white);
}

/** A loggia: a canted bay of five lights hung on the wall's plane `z`, looking west. */
function loggia(roof: Roof, x: number, z: number): void {
  const plan = (half: number, out: number, cant = 0.62): V2[] => [[x - half, z], [x + half, z], [x + half - cant, z - out], [x - half + cant, z - out]];
  roof.extrude('y', plan(2.4, 0.95), 24.8, 26.55, COVER.stone);
  roof.extrude('y', plan(2.32, 0.88), 26.55, 28.2, COVER.pane);
  roof.extrude('y', plan(2.4, 0.95), 28.2, 28.75, COVER.stone);
  roof.extrude('y', plan(2.55, 1.12), 28.75, 28.95, COVER.stone, COVER.white);
  // The posts between the lights.
  for (const dx of [-0.6, 0.6]) roof.box(COVER.stone, x + dx - 0.09, 26.55, z - 0.97, x + dx + 0.09, 28.2, z - 0.86);
  for (const s of [-1, 1]) roof.box(COVER.stone, x + s * 1.75 - 0.13, 26.55, z - 0.97, x + s * 1.75 + 0.13, 28.2, z - 0.8);
}

function mansard(roof: Roof, x0: number, x1: number): void {
  const m = MANSARD;
  const z = (y: number): number => m.out + ((y - m.foot) * (m.in - m.out)) / (m.head - m.foot);
  const part = (a: number, b: number, y0: number, y1: number): void => {
    roof.extrude('x', [[z(y0), y0], [z(y1), y1], [m.back, y1], [m.back, y0]], a, b, [COVER.mansard, COVER.mansard, COVER.dark, COVER.mansard], COVER.mansard);
  };
  const windows = 6;
  const first = (x0 + x1) / 2 - ((windows - 1) / 2) * m.pitch;
  let from = x0;
  for (let k = 0; k < windows; k += 1) {
    const [a, b] = [first + k * m.pitch - m.half, first + k * m.pitch + m.half];
    part(from, a, m.foot, m.head);
    part(a, b, m.foot, m.sill);
    part(a, b, m.lintel, m.head);
    roof.box(COVER.pane, a, m.sill, m.back - 0.16, b, m.lintel, m.back - 0.08);
    from = b;
  }
  part(from, x1, m.foot, m.head);
  // The storey under it stands back behind white posts.
  roof.box(COVER.stucco, x0, m.foot - 0.35, m.back, x1, m.foot, -62.6);
  for (const x of [x0 + (x1 - x0) * 0.36, x0 + (x1 - x0) * 0.7]) roof.box(COVER.white, x - 0.22, BLOCK.foot, -65.75, x + 0.22, m.foot, -65.31);
  const lights = [-6, -3, 0, 3, 6].map((x): Opening => ({ x, y: 1.9, width: 1.25, height: 1.8 }));
  roof.facade(COVER.stucco, west((x0 + x1) / 2, BLOCK.foot, -62.6), x1 - x0, m.foot - 0.35 - BLOCK.foot, T, lights);
}

/** The west block, over the galleries behind the Great Hall. */
export function westBlock(roof: Roof): void {
  const b = BLOCK;
  const high = b.slab - b.foot;
  const upper = (x: number): Opening => ({ x, y: 26.7 - b.foot, width: 0.98, height: 1.65 });
  for (const [k, [x0, x1]] of BAYS.entries()) {
    const middle = (x0 + x1) / 2;
    const windows = k === 1 ? [2.85, -0.05, -2.95].map((x) => upper(middle - x)) : [-1.35, 0, 1.35].map((x): Opening => ({ x, y: 23.35 - b.foot, width: 1.1, height: 1.05 }));
    roof.facade(COVER.stone, west(middle, b.foot, b.bays), x1 - x0, high, T, windows);
    for (const x of k === 1 ? [middle - 6.9, middle + 6.6] : [middle + (k === 0 ? -0.1 : 0.1)]) loggia(roof, x, b.bays);
    // The bay's cheeks back to the recesses, its deck and its cornice.
    for (const x of [x0, x1 - T]) roof.box(COVER.stone, x, b.foot, b.bays + T, x + T, b.slab, -62.6);
    roof.box(COVER.stone, x0, b.slab, b.bays, x1, b.deck, b.recess, COVER.tan);
    cornice(roof, [x0 - 0.35, b.bays - 0.4, x1 + 0.35, b.bays], 'z1', b.rim);
  }
  for (const [k, [, x0]] of BAYS.entries()) {
    const next = BAYS[k + 1];
    if (next !== undefined) mansard(roof, x0, next[0]);
  }
  // The side walls and the back, plain, with a few windows to the north.
  roof.facade(COVER.stone, new Matrix4().makeRotationY(Math.PI / 2).setPosition(b.x1, b.foot, (-62.6 + b.back) / 2), b.back + 62.6, high, T, [-9, -5.2, -1.4, 6.4].map((x) => upper(x)));
  roof.box(COVER.stone, b.x0, b.foot, -62.6, b.x0 + T, b.slab, b.back);
  roof.box(COVER.stucco, b.x0 + T, b.foot, b.back - T, b.x1 - T, b.slab, b.back);
  cornice(roof, [b.x1, b.bays - 0.4, b.x1 + 0.4, b.back], 'x0', b.rim);
  cornice(roof, [b.x0 - 0.4, b.bays - 0.4, b.x0, b.back], 'x1', b.rim);
  // The deck round the plant's well, its rims, and the well itself: white walls and a grey floor two storeys down.
  const [wx0, wz0, wx1, wz1] = WELL;
  roof.box(COVER.stone, b.x0, b.slab, b.recess, b.x1, b.deck, wz0, COVER.tan);
  roof.box(COVER.stone, b.x0, b.slab, wz0, wx0, b.deck, b.back, COVER.tan);
  roof.box(COVER.stone, wx1, b.slab, wz0, b.x1, b.deck, b.back, COVER.tan);
  roof.box(COVER.stone, wx0, b.slab, wz1, wx1, b.deck, b.back, COVER.tan);
  for (const [x0, x1] of [[b.x0, b.x0 + 0.35], [b.x1 - 0.35, b.x1]] as const) roof.box(COVER.stone, x0, b.deck, b.recess, x1, b.rim, b.back, COVER.white);
  roof.box(COVER.dark, wx0 - 0.3, b.deck, wz0 - 0.3, wx1 + 0.3, b.deck + 0.22, wz0);
  roof.box(COVER.dark, wx0 - 0.3, b.deck, wz0, wx0, b.deck + 0.22, wz1);
  const floor = 26.2;
  roof.box(COVER.grey, wx0, floor - 0.3, wz0, wx1, floor, wz1);
  roof.box(COVER.stucco, wx0 - 0.3, floor - 0.3, wz0 - 0.3, wx1 + 0.3, b.slab, wz0).box(COVER.stucco, wx0 - 0.3, floor - 0.3, wz1, wx1 + 0.3, b.slab, wz1 + 0.3);
  roof.box(COVER.stucco, wx0 - 0.3, floor - 0.3, wz0, wx0, b.slab, wz1).box(COVER.stucco, wx1, floor - 0.3, wz0, wx1 + 0.3, b.slab, wz1);
  // The gutter between this block and the hall's back wall.
  roof.box(COVER.dark, b.x0, 25.6, b.back, b.x1, 26, -33.4);
  for (const z of [-49.3, -46.8, -44.3, -41.8]) roof.box(COVER.pane, wx0, 27.2, z - 0.6, wx0 + 0.04, 29, z + 0.6);
  for (let k = 0; k < 4; k += 1) roof.vent(16.8, floor, -49.3 + 3 * k, 1.1, 0.7);
  roof.box(COVER.steel, 19.5, floor, -49.5, 22.5, floor + 1.7, -44.5);
  // A stairhead beside the well, and bulkheads at the back corners, each under a low tan hipped roof.
  roof.box(COVER.stucco, 24.5, b.deck, -50.6, 31.4, 33, -40.2, COVER.pale);
  roof.box(COVER.pane, 25.75, 30.65, -50.63, 27.45, 32.1, -50.6);
  for (const [x0, z0, x1, z1] of [[24.4, -40.2, 31.8, -34], [-33.2, -38.4, -25.6, -33.9]] as const) {
    // They stand half on the deck and half on the gutter behind it.
    roof.box(COVER.stucco, x0, b.deck, z0, x1, 32.2, b.back).box(COVER.stucco, x0, 26, b.back, x1, 32.2, z1);
    const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    roof.box(COVER.white, x0 - 0.35, 32.2, z0 - 0.35, x1 + 0.35, 32.45, z1 + 0.35);
    roof.tent({ slope: COVER.clay }, [x0 - 0.3, z0 - 0.3, x1 + 0.3, z1 + 0.3], 32.45, [cx - 1.4, cz, cx + 1.4, cz], 33.4);
    roof.box(COVER.pane, cx - 0.55, 30.5, z0 - 0.03, cx + 0.45, 31.8, z0);
  }
  for (let k = 0; k < 23; k += 1) roof.box(COVER.white, -29.95 + 2.66 * k, b.deck, -53.25, -29.25 + 2.66 * k, b.deck + 0.42, -52.75);
  roof.box(COVER.white, -30.9, b.deck, -52.1, -27.8, b.deck + 0.95, -50.9);
  roof.extrude('x', [[-44.3, b.deck + 0.25], [-44.3, b.deck + 0.95], [-43.95, b.deck + 1.25], [-43.35, b.deck + 1.25], [-43, b.deck + 0.95], [-43, b.deck + 0.25]], -23.4, -14.5, COVER.white);
}

/** The terraces either side of the west block: the southern one a storey over the galleries with tables and a hedge, the northern one with plant. */
export function terraces(roof: Roof): void {
  const foot = BLOCK.foot;
  // South: windows in two rows to the west, its deck behind a stone rim, and a lower strip along the seam.
  const south: Rect = [-46.6, -64, -34.65, -33.3];
  const [sx0, sz0, sx1, sz1] = south;
  const rows = [4.4, 1.35, -1.7, -4.7].flatMap((x): Opening[] => [{ x, y: 22.5 - foot, width: 1.15, height: 1.8 }, { x, y: 0.55, width: 1.15, height: 0.75 }]);
  roof.facade(COVER.stone, west((sx0 + sx1) / 2, foot, sz0), sx1 - sx0, 25.6 - foot, T, rows);
  roof.box(COVER.stone, sx0, foot, sz0 + T, sx0 + T, 25.6, sz1).box(COVER.stone, sx0 + T, foot, sz1 - T, sx1, 25.6, sz1);
  roof.box(COVER.stone, sx0, 25.6, sz0, sx1, 26, sz1, COVER.tan);
  cornice(roof, [sx0 - 0.3, sz0 - 0.35, sx1, sz0], 'z1', 26.4);
  roof.box(COVER.stone, sx0, 26, sz0, sx1, 26.4, sz0 + 0.35, COVER.white).box(COVER.stone, sx0, 26, sz0 + 0.35, sx0 + 0.35, 26.4, sz1, COVER.white);
  roof.box(COVER.hedge, -39.2, 26, -57, -37.7, 27.05, -42);
  for (const [x, z] of [[-44.2, -61.5], [-41.8, -59.8], [-44.4, -57.4], [-42, -55.2], [-44.1, -51.6], [-42.2, -48.3], [-44.3, -45.9], [-41.6, -43.4], [-44, -39.5], [-41.5, -37.2]] as const) {
    roof.box(COVER.dark, x - 0.05, 26, z - 0.05, x + 0.05, 26.7, z + 0.05).box(COVER.steel, x - 0.4, 26.7, z - 0.4, x + 0.4, 26.74, z + 0.4);
  }
  roof.box(COVER.stone, -48.5, foot, -64.4, sx0, 21.7, sz1, COVER.tan);
  // North: stone and buff brick to the west, plant on the deck, and a dark lean-to of glass along its outer side.
  const north: Rect = [33.25, -64.9, 45.4, -33.3];
  const [nx0, nz0, nx1, nz1] = north;
  roof.box(COVER.stone, 41, foot, nz0, nx1, 24.6, nz0 + T).box(COVER.brick, nx0, foot, nz0, 41, 24.6, nz0 + T);
  roof.box(COVER.stone, nx1 - T, foot, nz0 + T, nx1, 24.6, nz1).box(COVER.stone, nx0, foot, nz1 - T, nx1 - T, 24.6, nz1);
  roof.box(COVER.stone, nx0, 24.6, nz0, nx1, 25, nz1, COVER.tan);
  roof.box(COVER.stone, nx1 - 0.35, 25, nz0, nx1, 25.45, nz1, COVER.white).box(COVER.stone, 41, 25, nz0, nx1 - 0.35, 25.45, nz0 + 0.35, COVER.white);
  roof.box(COVER.brick, 34.4, 25, nz0, 41, 26.1, -60.5, COVER.pale);
  for (const [x, z, sx, sz, h] of [[36.6, -39.6, 1.9, 2.1, 1.5], [39.2, -40.2, 1.7, 1.9, 1.2], [38, -36.8, 3, 1.5, 1.5], [42.9, -36.2, 1.2, 1.4, 1.1], [39.6, -44.4, 2, 1.2, 0.8], [38.7, -56.2, 1.3, 1.1, 0.7]] as const) roof.box(COVER.white, x, 25, z, x + sx, 25 + h, z + sz);
  roof.extrude('z', [[nx1, 22.55], [49.35, 22.55], [nx1, 25.3]], -59.5, -33.3, [COVER.stone, COVER.curtain, COVER.stone], COVER.stucco);
}

/** The decks of the wings beside the pavilion, inside their parapets, each with a glass half hip leaning on the attic's flank. */
export function wingRoofs(roof: Roof, flank: number, parapet: number): void {
  for (const s of [-1, 1]) {
    const x = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
    const [x0, x1] = x(flank, 48.2);
    const deck = parapet - 0.25;
    roof.box(COVER.tan, x0, deck - 0.4, -33.2, x1, deck, -3.1);
    const [foot, top, near, out] = [deck + 0.35, 27.6, flank + 0.95, 42.9];
    const [c0, c1] = x(near, out);
    roof.box(COVER.white, c0, deck, -30.4, c1, foot, -4.2);
    // The long slope, a hip at each end, the plumb side toward the attic and the underside.
    const [i, o] = [s * near, s * out];
    const corners = { a: [o, foot, -4.2], b: [o, foot, -30.4], c: [i, foot, -30.4], d: [i, foot, -4.2], p: [i, top, -13.9], q: [i, top, -20.5] } as const;
    const { a, b, c, d, p, q } = corners;
    const turn = <P>(face: P[]): P[] => (s > 0 ? face : face.reverse());
    roof.face(COVER.sea, turn([a, b, q, p])).face(COVER.sea, turn([b, c, q])).face(COVER.sea, turn([d, a, p])).face(COVER.white, turn([c, d, p, q])).face(COVER.white, turn([d, c, b, a]));
  }
}

/** The Great Hall's roof: a low hip of old seamed metal from the gutter behind the cresting up to the long skylight over the domes. */
const HALL = { x: 30.45, z0: -32.8, z1: -0.35, gutter: 26.9, curb: [-22.4, -23.4, 22.4, -10.9] as Rect, top: 31.2, ridge: 16.3 } as const;

export function hallRoof(roof: Roof, ridgeY: number): void {
  const { x, z0, z1, gutter, top } = HALL;
  const [c0, d0, c1, d1] = HALL.curb;
  const outer: V3[] = [[-x, gutter, z1], [x, gutter, z1], [x, gutter, z0], [-x, gutter, z0]];
  const inner: V3[] = [[c0, top, d1], [c1, top, d1], [c1, top, d0], [c0, top, d0]];
  outer.forEach((a, k) => {
    const [b, c, d] = [outer[(k + 1) % 4] ?? a, inner[(k + 1) % 4] ?? a, inner[k] ?? a];
    roof.sheet(COVER.lead, [a, b, c, d], 0.3, COVER.stucco);
  });
  const mid = (d0 + d1) / 2;
  roof.box(COVER.white, c0 - 0.12, top - 0.2, d0 - 0.12, c1 + 0.12, top + 0.3, d1 + 0.12);
  roof.tent({ slope: COVER.sea }, HALL.curb, top + 0.3, [-HALL.ridge, mid, HALL.ridge, mid], ridgeY);
  const west = (z: number): number => gutter + ((z - z0) / (d0 - z0)) * (top - gutter);
  for (const [vx, vz] of [[-18.7, -25], [-8.8, -30], [-0.7, -25], [10.8, -25], [14.9, -25], [17.1, -25.2]] as const) roof.vent(vx, west(vz) - 0.12, vz, 1.15, 0.5);
  // The wall across the back.
  roof.box(COVER.stone, -30.8, 21.8, -33.4, 30.8, 26.97, z0, COVER.white);
}
