/**
 * The Great Hall under its balcony: the walls that close the side bays with a tall opening at each end, the jambs and antae against the piers, the beam over
 * the entrance's pair of columns, the outer walls' linings (./hall-linings.ts) and the balcony's slabs. Each material's stonework is one geometry in world
 * coordinates, since no piece of it repeats often. Forms and sizes: P1 (Daderot 2020) for the openings and the jambs' pedestals, P2 (TheCatalyst31 2025)
 * for the antae.
 */
import * as THREE from 'three';

import type { Kit } from '../../build/types.js';
import { MeshBuilder, ProfilePen, type V2 } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import { HALL_X, MAIN, NAVE_MID_Z, SECOND, WALL_BACK_Z } from './dims.js';
import { starHoles } from './hall-balustrade.js';
import { lazy, plate, rectPlan, risen } from './hall-build.js';
import { ARCH_R, BAYS, COLUMN_TOP, EDGE_SET, END_EDGE_X, PIER, RUN_HALF, SIDES, WEST } from './hall-dims.js';
import { beamsInto, liningTrimInto, stoneInto, tanInto, terracottaInto } from './hall-linings.js';
import { hall } from './hall-materials.js';
import { BASE_PROFILE, LEDGE } from './hall-niche.js';
import { cellUv, TITLE } from './hall-print.js';
import { at, box } from './shapes.js';

/** The side bays' walls: half their length, and the far edge of the opening at each end (P1 on both sides: 1.8 m wide, up to the architrave). */
const WALL_HALF = 4.105;
const OPENING_FAR = 5.905;
const WALL_THICK = 0.8;
/** Behind the entablature's back the slab starts; it ends under the balcony's own floor. */
const SLAB_SET = EDGE_SET + 0.6;
const SLAB = { foot: SECOND - 0.45, top: SECOND - 0.04 } as const;

const ordered = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);

/** Coursed stone: the side bays' walls but the one below, and the outer wall beside the entrance. */
const ashlar = lazy(() => {
  const b = new MeshBuilder();
  for (const side of SIDES) {
    const [z0, z1] = ordered(side.z + side.out * EDGE_SET, side.z + side.out * (EDGE_SET + WALL_THICK));
    for (const bay of [BAYS[0], BAYS[2]]) {
      if (bay === undefined || (side === WEST && bay === BAYS[2])) continue;
      b.box([bay.x - WALL_HALF, MAIN, z0], [bay.x + WALL_HALF, COLUMN_TOP + 0.01, z1]);
    }
  }
  stoneInto(b);
  return b.build();
});

/**
 * The west wall of the north bay, which carries the exhibitions' names in light (P2): left to right 0.55 to 7.55 m along it, 3.16 to 4.86 m over the floor.
 * Its face is cut in nine round them, and every other corner of the wall lies on a black point of the sheet.
 */
const TYPE = { x: [0.55, 7.55], y: [3.16, 4.862] } as const;
const typeWall = lazy(() => {
  const b = new MeshBuilder();
  const bay = BAYS[2]?.x ?? 0;
  const [z0, z1] = [WEST.z + WEST.out * (EDGE_SET + WALL_THICK), WEST.z + WEST.out * EDGE_SET];
  const [x0, x1, y1] = [bay - WALL_HALF, bay + WALL_HALF, COLUMN_TOP + 0.01];
  b.box([x0, MAIN, z0], [x1, y1, z1], ['+z']);
  const plain = b.vertexCount;
  const xs = [x0, x0 + TYPE.x[0], x0 + TYPE.x[1], x1];
  const ys = [MAIN, MAIN + TYPE.y[0], MAIN + TYPE.y[1], y1];
  const at = (i: number, j: number): THREE.Vector3 => new THREE.Vector3(xs[i], ys[j], z1);
  // The middle piece first, its corners from the lower left round.
  const cells = [[1, 1], [0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]] as const;
  for (const [i, j] of cells) b.polygon([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
  const g = b.build();
  const [u, v, w, h] = cellUv(TITLE);
  const uv = g.getAttribute('uv');
  const corners = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
  for (let k = 0; k < uv.count; k++) {
    const [s, t] = corners[k - plain] ?? [0.002, 0.002];
    uv.setXY(k, u + w * s, v + h * t);
  }
  return g;
});

/** A jamb's or an anta's outline as (projection, height over the main floor): the jambs have the ledge that runs along the walls (P1), the antae a moulded cap in line with the capitals (P2). */
const TOP = COLUMN_TOP - MAIN;
const JAMB: readonly V2[] = [...BASE_PROFILE, ...LEDGE, [0, TOP + 0.01]];
const ANTA: readonly V2[] = [
  ...BASE_PROFILE, [0, TOP - 0.48], [0.018, TOP - 0.475], [0.018, TOP - 0.35], [0.03, TOP - 0.345],
  ...new ProfilePen(0.03, TOP - 0.345).to(0.03, TOP - 0.325).cyma(0.045, 0.115, 'reversa', 2).to(0.08, TOP - 0.21).to(0.08, TOP - 0.03).to(0.07, TOP + 0.01).open().points,
];
const ANTA_WIDE = 0.38;

/**
 * The old gratings in the side bays' walls, two pairs of them under each wall's ledge (P1, east and west of the north bay): two stars side by side in a slab, cut as
 * the balustrade's are, before dark. Each pair's place is on the wall's face over the floor, +Z into the nave.
 */
export const GRATING = { half: 0.67, foot: 0.385, head: 0.965, star: 0.255, bar: 0.075, proud: 0.03 } as const;
export const GRATINGS: readonly THREE.Matrix4[] = SIDES.flatMap((side) => [BAYS[0], BAYS[2]].flatMap((bay) => [-2.495, 2.495].map((x) => at((bay?.x ?? 0) + x, MAIN, side.z + side.out * EDGE_SET, side.out > 0 ? Math.PI : 0))));

/** Moulded stone: jambs, antae, the walls' feet, the outer walls' mouldings and the entrance's beam. */
const trim = lazy(() => {
  const b = new MeshBuilder();
  const lift = (profile: readonly V2[]): V2[] => profile.map(([d, y]) => [d, y + MAIN]);
  const post = (x0: number, z0: number, x1: number, z1: number, profile: readonly V2[]): void => {
    const [xa, xb] = ordered(x0, x1);
    const [za, zb] = ordered(z0, z1);
    risen(b, rectPlan(xa, za, xb, zb), lift(profile));
  };
  for (const side of SIDES) {
    const face = side.z + side.out * EDGE_SET;
    for (const [k, bay] of BAYS.entries()) {
      const run = (RUN_HALF * bay.half) / (BAYS[0]?.half ?? 1);
      for (const s of [-1, 1]) {
        if (k !== 1) post(bay.x + s * OPENING_FAR, face + side.out * 0.02, bay.x + s * (run + 0.05), side.z + side.out * PIER.depth, JAMB);
        else post(bay.x + s * (run - ANTA_WIDE), face + side.out * 0.03, bay.x + s * (run + 0.05), face + side.out * 0.68, ANTA);
      }
      if (k !== 1) {
        // The wall's plain foot under its ledge, and the two fasciae under the architrave.
        const [z0, z1] = ordered(face, face + side.out * WALL_THICK);
        risen(b, rectPlan(bay.x - WALL_HALF, z0, bay.x + WALL_HALF, z1), lift([...BASE_PROFILE, ...LEDGE].map(([d, y]): V2 => [d + 0.001, y])));
        const band = new ProfilePen(-0.05, COLUMN_TOP - 0.23).to(0.012, COLUMN_TOP - 0.23).to(0.012, COLUMN_TOP - 0.13).to(0.026, COLUMN_TOP - 0.12).to(0.026, COLUMN_TOP + 0.005).to(-0.05, COLUMN_TOP + 0.005).close();
        const ends = side.out > 0 ? [bay.x + WALL_HALF, bay.x - WALL_HALF] : [bay.x - WALL_HALF, bay.x + WALL_HALF];
        sweepInto(b, band, ends.map((x) => [x, 0, face] as const));
      }
    }
  }
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) {
      const z = NAVE_MID_Z + e * ARCH_R;
      post(s * (END_EDGE_X + 0.03), z - e * ANTA_WIDE, s * (END_EDGE_X + 0.68), z + e * 0.05, ANTA);
    }
  }
  for (const place of GRATINGS) {
    const mark = b.vertexCount;
    const { half, foot, head, star, bar, proud } = GRATING;
    plate(b, [[-half, foot], [half, foot], [half, head], [-half, head]], [-half / 2, half / 2].flatMap((x) => starHoles(x, (foot + head) / 2, star, bar)), -0.01, proud, false);
    b.transform(mark, place);
  }
  // Over the pair of columns inside the entrance, its mouldings returned to the wall at each end.
  const beam = new ProfilePen(-1.1, COLUMN_TOP).to(0, COLUMN_TOP).to(0, COLUMN_TOP + 0.17).to(0.02, COLUMN_TOP + 0.17).to(0.02, COLUMN_TOP + 0.33).cyma(0.05, 0.05, 'reversa', 2).to(0.075, COLUMN_TOP + 0.42).to(0, COLUMN_TOP + 0.44)
    .to(0, SLAB.foot - 0.12).cyma(0.08, 0.09, 'recta', 2).to(0.09, SLAB.foot + 0.01).to(-1.1, SLAB.foot + 0.01).close();
  const [x, front, wall] = [4.35, WALL_BACK_Z - 1.1, WALL_BACK_Z + 0.03];
  sweepInto(b, beam, [[x, 0, wall], [x, 0, front], [-x, 0, front], [-x, 0, wall]]);
  liningTrimInto(b);
  return b.build();
});

const painted = (draw: (b: MeshBuilder) => void): (() => THREE.BufferGeometry) => lazy(() => {
  const b = new MeshBuilder();
  draw(b);
  return b.build();
});
const terracotta = painted(terracottaInto);
const tan = painted(tanInto);

/** The balcony's slabs and the plaster under them, with a beam from each pier to the outer wall. */
const slabs = lazy(() => {
  const b = new MeshBuilder();
  const inner: number[] = [];
  for (const side of SIDES) {
    const near = side.z + side.out * SLAB_SET;
    inner.push(near);
    const [z0, z1] = ordered(near, side.back);
    b.box([-HALL_X, SLAB.foot, z0], [HALL_X, SLAB.top, z1]);
  }
  const [z0, z1] = ordered(inner[0] ?? 0, inner[1] ?? 0);
  for (const s of [-1, 1]) {
    const [x0, x1] = ordered(s * (END_EDGE_X + 0.6), s * HALL_X);
    b.box([x0, SLAB.foot, z0], [x1, SLAB.top, z1]);
  }
  beamsInto(b, SIDES.map((side) => [side.z + side.out * (PIER.depth - 0.1), side.back] as const));
  return b.build();
});

export function walls(kit: Kit): void {
  const here = at(0, 0, 0);
  kit.add(ashlar(), hall.wall, here);
  kit.add(typeWall(), hall.title, here);
  kit.add(trim(), hall.trim, here);
  kit.add(terracotta(), hall.terracotta, here);
  kit.add(tan(), hall.tan, here);
}

export function balconyFloor(kit: Kit): void {
  kit.add(slabs(), hall.ceiling, at(0, 0, 0));
  const z = SIDES.map((side) => side.z + side.out * SLAB_SET);
  for (const [k, side] of SIDES.entries()) {
    const [z0, z1] = ordered(z[k] ?? 0, side.back);
    box(kit, hall.floor, [-HALL_X, SLAB.top, z0], [HALL_X, SECOND, z1]);
  }
  const [z0, z1] = ordered(z[0] ?? 0, z[1] ?? 0);
  for (const s of [-1, 1]) {
    const [x0, x1] = ordered(s * (END_EDGE_X + 0.6), s * HALL_X);
    box(kit, hall.floor, [x0, SLAB.top, z0], [x1, SECOND, z1]);
  }
}
