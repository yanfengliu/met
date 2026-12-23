/**
 * The galleries of Chinese ceramics either side of the Grand Staircase on the second floor (200 and 201), as far as the arcades show them (P3, interior-images.md
 * #9) and the doorways on the hall's balcony (#154, #155): cream walls with a run of lit wall cases under a cornice between the doors, and a ceiling that curves
 * down to the walls. What stands in the cases is our own: rows of blue-and-white dishes.
 */
import * as THREE from 'three';

import type { Kit } from '../../build/types.js';
import { MeshBuilder, type V2 } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import { CROSS_HALL_FRONT_Z, GALLERY_OUTER_X, HALL_WEST_WALL_Z, PARTITION_T, SECOND } from './dims.js';
import { arc, lazy, plate } from './hall-build.js';
import { Fittings, print } from './hall-print.js';
import { DISHES } from './stair-dishes.js';
import { at } from './shapes.js';
import { HALL_DOOR, LINING, WALL } from './stair-dims.js';
import { stair } from './stair-materials.js';

/** The outer wall's face, and the rooms' two ends. */
const FACE = GALLERY_OUTER_X - PARTITION_T / 2;
const [WEST, EAST] = [CROSS_HALL_FRONT_Z, HALL_WEST_WALL_Z];
/**
 * The doors in the outer walls along Z, for ./galleries.ts, on either floor: from the cross hall's ends and by the hall on the floor map's lines. The second
 * floor's middle one is ours: the map draws none there.
 */
export const SIDE_DOORS = { main: [[-63.63, -61.85], [-40.33, -38.56], [-36.58, -34.25]], second: [[-63.63, -61.85], [-49.3, -47.3], [-37.6, -35.5]] } as const;
export const DOOR_HEAD = 2.75;
/** The ceiling's height, and the foot of the curve that carries it down to the walls. */
export const CEILING = { foot: 5.95, y: 6.75 } as const;
/** The wall cases: their depth, sill, head and the top of the cornice over them; the wall left bare beside a door. */
const CASE = { deep: 0.36, sill: 0.86, head: 2.86, top: 3.3, bare: 0.32, bay: 1.5 } as const;

/** The doors that open into these rooms. */
const OPEN = SIDE_DOORS.second.filter(([z]) => z > WEST);
/** Where the cases run, between the doors, along Z. */
const RUNS: readonly (readonly [number, number])[] = (() => {
  const edges = [WEST, ...OPEN.flatMap(([z0, z1]) => [z0 - CASE.bare, z1 + CASE.bare]), EAST];
  return Array.from({ length: edges.length / 2 }, (_, k) => [edges[2 * k] ?? 0, edges[2 * k + 1] ?? 0] as const).filter(([a, b]) => b - a > 1.4);
})();

/** The ceiling with its curved foot over one gallery, in a frame with x from the arcade's back to the outer wall and z along the room (`stair.cream`). */
const ceiling = lazy(() => {
  const b = new MeshBuilder();
  const w = FACE - WALL.back;
  const r = CEILING.y - CEILING.foot;
  const [z0, z1] = [WEST - 0.02, EAST + 0.02];
  const curve = (x: number, from: number, to: number): V2[] => arc(x, CEILING.foot, r, r, from, to, 6);
  // Its section, counter-clockwise: along the plaster from wall to wall and back over the top.
  const line: readonly V2[] = [[-0.03, CEILING.foot], ...curve(r, Math.PI, Math.PI / 2), ...curve(w - r, Math.PI / 2, 0), [w + 0.03, CEILING.foot], [w + 0.03, CEILING.y + 0.15], [-0.03, CEILING.y + 0.15]];
  const [first, last] = [line.map(([x, y]) => new THREE.Vector3(x, y, z1)), line.map(([x, y]) => new THREE.Vector3(x, y, z0))];
  line.forEach((_, i) => {
    const n = (i + 1) % line.length;
    const [p, q, s, t] = [first[i], first[n], last[n], last[i]];
    if (p && q && s && t) b.polygon([p, q, s, t].reverse());
  });
  const [X, Y] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)];
  b.planar([...line].reverse(), [], new THREE.Vector3(0, 0, z1), X, Y);
  b.planar(line.map(([x, y]): V2 => [-x, y]), [], new THREE.Vector3(0, 0, z0), X.clone().negate(), Y);
  return b.build();
});

/** The casing of the doorway to the balcony, 1 wide, as (out from the opening, out from the wall). */
const CASING: readonly V2[] = [[1, 0.014], [1, 0.05], [0.9, 0.055], [0.8, 0.035], [0.12, 0.03], [0, 0.02], [0, 0.014]];

/** The cream coat of the outer walls and of the hall's, from the floor to the ceiling, open at the doors, in the world's frame (`stair.cream`). */
const coat = lazy(() => {
  const b = new MeshBuilder();
  const [middle, half] = [(WEST + EAST) / 2, (EAST - WEST) / 2];
  for (const s of [-1, 1]) {
    const mark = b.vertexCount;
    // Along the wall from its left end, as the room sees it.
    const doors = OPEN.map((span) => span.map((z) => s * (z - middle)).sort((p, q) => p - q)).sort(([p = 0], [q = 0]) => p - q);
    const notches = doors.flatMap(([x0 = 0, x1 = 0]): V2[] => [[x0, 0], [x0, DOOR_HEAD], [x1, DOOR_HEAD], [x1, 0]]);
    plate(b, [[-half, CEILING.foot + 0.02], [-half, 0], ...notches, [half, 0], [half, CEILING.foot + 0.02]], [], -0.02, 0.014);
    b.transform(mark, at(s * FACE, SECOND, middle, (-s * Math.PI) / 2));
    // On the hall's wall, as one sees it from the gallery: up into the ceiling, and round the doorway to the balcony.
    const end = b.vertexCount;
    const [left, right] = [s * WALL.back, s * FACE].map((x) => -x).sort((p, q) => p - q);
    const [door, wide, head] = [-s * HALL_DOOR.x, HALL_DOOR.half + LINING, HALL_DOOR.head + LINING];
    const [x0 = 0, x1 = 0, top] = [left, right, CEILING.y + 0.04];
    plate(b, [[x0 - 0.01, 0], [door - wide, 0], [door - wide, head], [door + wide, head], [door + wide, 0], [x1 + 0.01, 0], [x1 + 0.01, top], [x0 - 0.01, top]], [], -0.02, 0.014);
    const [inner, outer] = [wide - 0.01, wide + 0.17];
    sweepInto(b, { points: CASING.map(([d, y]): V2 => [d * (outer - inner), y]), closed: true }, [[door + inner, 0, 0], [door + inner, head - 0.01, 0], [door - inner, head - 0.01, 0], [door - inner, 0, 0]], { up: [0, 0, 1] });
    b.transform(end, at(0, SECOND, EAST, Math.PI));
  }
  return b.build();
});

const WOOD = '#cfc4ae';
const MATT = { rough: 0.8 } as const;
const GLAZE = { rough: 0.25 } as const;
/** The cornice over the cases as (out from the wall, height). */
const CORNICE: readonly V2[] = [[-0.02, CASE.head], [CASE.deep + 0.02, CASE.head], [CASE.deep + 0.02, CASE.head + 0.2], [CASE.deep + 0.05, CASE.head + 0.22], [CASE.deep + 0.13, CASE.top - 0.1], [CASE.deep + 0.13, CASE.top], [-0.02, CASE.top]];

/** A dish on edge against the lit back, leaning on it a little; `k` picks its pattern and its size. */
function dish(f: Fittings, x: number, foot: number, k: number): void {
  const pick = (Math.imul(k + 5, 2654435761) >>> 8) & 1023;
  const face = DISHES[pick % DISHES.length];
  const r = 0.165 + 0.05 * (pick / 1023);
  if (face !== undefined) f.dial(face, at(x, foot + r, 0.085).multiply(new THREE.Matrix4().makeRotationX(-0.16)), r, 0.02, 12, '#dfe3e2', GLAZE);
}

/** The cases of one run, `long` metres between their ends about the origin, the wall at z = 0 and the room on +Z. */
function cases(f: Fittings, long: number): void {
  const { deep, sill, head } = CASE;
  const h = long / 2;
  f.plain(WOOD, MATT, (b) => {
    b.box([-h, -0.01, -0.02], [h, sill, deep], ['-z']);
    for (const s of [-1, 1]) b.box([Math.min(s * h, s * (h - 0.05)), sill - 0.01, -0.02], [Math.max(s * h, s * (h - 0.05)), head + 0.01, deep], ['-z']);
    sweepInto(b, { points: CORNICE, closed: true }, [[-h - 0.02, 0, 0], [h + 0.02, 0, 0]]);
  });
  f.glow('#ffe2b4', 0.036, (b) => { b.box([-h + 0.05, sill - 0.01, -0.02], [h - 0.05, head + 0.01, 0.02], ['-z']); });
  const bays = Math.max(1, Math.round(long / CASE.bay));
  const step = long / bays;
  // The doors' thin bronze stiles, and a shelf through them.
  f.plain('#4b3c2a', { rough: 0.5 }, (b) => { for (let k = 1; k < bays; k++) b.box([-h + k * step - 0.018, sill - 0.01, deep - 0.05], [-h + k * step + 0.018, head + 0.01, deep - 0.01]); });
  f.plain('#dfe3e0', { rough: 0.3 }, (b) => { b.box([-h + 0.05, 1.86, 0.01], [h - 0.05, 1.875, deep - 0.06], ['-z']); });
  for (let k = 0; k < bays; k++) {
    [[-0.25, sill], [0.25, sill], [-0.25, 1.875], [0.25, 1.875]].forEach(([side = 0, foot = 0], i) => { dish(f, -h + (k + 0.5 + side) * step, foot, 4 * k + i + Math.round(long * 10)); });
  }
}

const fitted = lazy(() => {
  const f = new Fittings();
  for (const s of [-1, 1]) {
    for (const [z0, z1] of RUNS) {
      const mark = f.vertexCount;
      cases(f, z1 - z0);
      f.move(mark, at(s * FACE, SECOND, (z0 + z1) / 2, (-s * Math.PI) / 2));
    }
  }
  return f.build();
});

export function sideGalleries(kit: Kit): void {
  // One section serves both rooms: on the south it is turned about, and the rooms are as long one way as the other.
  kit.add(ceiling(), stair.cream, at(WALL.back, SECOND, 0));
  kit.add(ceiling(), stair.cream, at(-WALL.back, SECOND, WEST + EAST, Math.PI));
  kit.add(coat(), stair.cream, at(0, 0, 0));
  kit.add(fitted(), print, at(0, 0, 0));
}
