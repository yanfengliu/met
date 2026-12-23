/**
 * The arcades behind the Grand Staircase's columns, five arches a side that open into the galleries (1902; P3, interior-images.md #9 and #89 at native size):
 * piers with a moulded foot and a deep impost, the wall over them, and in every bay a flat archivolt with square flowers, a scrolled console, two of Karl
 * Bitter's angels, and a balustrade of turned balusters either side of a pedestal. Sizes in ./stair-dims.ts.
 * A wall's frame: x along it from the room's middle, y over the second floor, z out toward the stair from the piers' face. All of it is alike on both sides of
 * its middle, so one drawing turned round serves the north and the south.
 */
import * as THREE from 'three';

import { MeshBuilder, ProfilePen, type V2 } from '../lib/index.js';
import { disc, turn, type Turn } from '../lib/turned-column.js';
import { arc, archSweep, CLEAN, dust, Painted, plate, rectPlan, risen } from './hall-build.js';
import { at } from './shapes.js';
import { angel, console, flowers } from './stair-carving.js';
import { ARCADE, HALF_LENGTH, VAULT, WALL } from './stair-dims.js';

const DEPTH = WALL.back - ARCADE.face;
const { half, spring, impost } = ARCADE;

/** A pier's foot, and its impost: astragal and fillet, a plain band, a carved ovolo, the corona and its cyma, as (projection, height). */
const FOOT: readonly V2[] = new ProfilePen(0.075, -0.01).to(0.075, 0.2).to(0.06, 0.215).half(0, 0.05, 0.018, 3).to(0.045, 0.275).cyma(-0.035, 0.06, 'reversa', 2).to(0, 0.345).open().points;
const HEAD: readonly V2[] = new ProfilePen(0, impost).to(0.018, impost + 0.008).to(0.018, impost + 0.024).half(0, 0.034, 0.016, 3).to(0, impost + 0.066)
  .to(0, impost + 0.33).to(0.015, impost + 0.335).to(0.015, impost + 0.36).quarter(0.055, 0.085, true, 3).to(0.085, impost + 0.45).to(0.085, impost + 0.47)
  .to(0.135, impost + 0.475).to(0.135, impost + 0.6).to(0.145, impost + 0.605).to(0.145, impost + 0.62).cyma(0.045, 0.1, 'recta', 4).to(0.195, impost + 0.725).to(0.195, impost + 0.752).to(0, impost + 0.765)
  .open().points;
const TOP = impost + 0.765;

/** The piers' extents along the wall; the end ones run into the end walls. */
const PIERS: readonly (readonly [number, number])[] = (() => {
  const edges = [-HALF_LENGTH - 0.06, ...ARCADE.along.flatMap((x) => [x - half, x + half]), HALF_LENGTH + 0.06];
  return Array.from({ length: ARCADE.along.length + 1 }, (_, k) => [edges[2 * k] ?? 0, edges[2 * k + 1] ?? 0] as const);
})();

/** The piers and the wall over them up to the vault's springing (`stair.wall`). */
export function arcadeWall(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  for (const [x0, x1] of PIERS) risen(b, rectPlan(x0, -DEPTH, x1, 0), [...FOOT, ...HEAD]);
  const foot = TOP - 0.004;
  const notches = [...ARCADE.along].reverse().flatMap((x): V2[] => [[x + half, foot], ...arc(x, spring, half, half, 0, Math.PI, 28), [x - half, foot]]);
  const end = HALF_LENGTH + 0.06;
  plate(b, [[-end, foot], [-end, VAULT.spring - 0.04], [end, VAULT.spring - 0.04], [end, foot], ...notches].reverse() as V2[], [], -DEPTH, 0);
  return b.build();
}

/** The archivolt as (out from the opening's edge, toward the stair): a bead, a flat band for the flowers, a cyma and its fillet. */
const BAND = 0.43;
const ARCHIVOLT: readonly V2[] = [[BAND, -0.01], [BAND, 0.052], [BAND - 0.024, 0.052], [BAND - 0.06, 0.026], [BAND - 0.075, 0.018], [0.06, 0.018], [0.05, 0.036], [0.012, 0.034], [0, 0.012], [0, -0.01]];

/** The balustrade across an arch: its foot, the pedestal in its middle, and the rail; the balusters stand between them. */
const RAIL = { y: 0.8, back: -0.4, front: -0.12, pedestal: 0.29 } as const;
const PLINTH: readonly V2[] = [[0.035, -0.01], [0.035, 0.1], [0.028, 0.115], [0.01, 0.135], [0, 0.14]];
const COPING: readonly V2[] = [[0, RAIL.y - 0.02], [0, RAIL.y], [0.012, RAIL.y + 0.012], [0.035, RAIL.y + 0.035], [0.045, RAIL.y + 0.04], [0.045, RAIL.y + 0.125], [0.03, RAIL.y + 0.14]];

/** What stands in and on one bay, about the arch's middle (`stair.carved`). */
export function bay(): THREE.BufferGeometry {
  const p = new Painted();
  p.paint(CLEAN, (b) => {
    const mark = b.vertexCount;
    archSweep(b, { points: ARCHIVOLT, closed: true }, { inner: [half, half], outer: [half + BAND, half + BAND] }, BAND, 18);
    b.transform(mark, at(0, spring, 0));
  });
  p.paint(dust(0.96), flowers);
  p.paint(dust(0.94), console);
  p.paint(dust(0.95), (b) => {
    const right = new MeshBuilder();
    angel(right);
    b.append(right);
    b.append(right, new THREE.Matrix4().makeScale(-1, 1, 1));
  });
  p.paint(CLEAN, (b) => {
    const { back, front, pedestal: w, y } = RAIL;
    const reach = half + 0.02;
    for (const profile of [PLINTH, COPING]) for (const s of [-1, 1]) risen(b, s < 0 ? rectPlan(-reach, back, -w + 0.02, front) : rectPlan(w - 0.02, back, reach, front), profile);
    // The pedestal: a foot, a sunk die and a cap that carries the rail across.
    risen(b, rectPlan(-w, back - 0.03, w, front + 0.05), [[0.03, -0.01], [0.03, 0.15], [0.02, 0.165], [0, 0.185], [0, y - 0.01], [0.012, y + 0.012], [0.035, y + 0.035], [0.05, y + 0.04], [0.05, y + 0.135], [0.03, y + 0.155]]);
  });
  return p.build();
}

/** Where the balusters of one bay stand, about the arch's middle: five either side of the pedestal. */
export const BALUSTERS: readonly number[] = [-1, 1].flatMap((s) => Array.from({ length: 5 }, (_, k) => s * (RAIL.pedestal + 0.115 + k * 0.198)));
export const BALUSTER = { y: 0.13, z: (RAIL.back + RAIL.front) / 2, height: RAIL.y - 0.13 } as const;

/** A baluster with two bellies between square blocks, alike from its middle up and down: the arches' and the bridge's. Its foot is on y = 0. */
export function turnedBaluster(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const h = BALUSTER.height;
  const lower: readonly V2[] = [[0.036, 0.062], [0.063, 0.172], [0.029, h / 2 - 0.028], [0.042, h / 2]];
  const line = [...lower, ...[...lower.slice(0, -1)].reverse().map(([r, y]): V2 => [r, h - y])];
  const run = line.map(([r, y], k): Turn => {
    const [r0, y0] = line[k - 1] ?? [r, y];
    const [r1, y1] = line[k + 1] ?? [r, y];
    return [r, y, y1 - y0, r0 - r1];
  });
  turn(b, [run], 6);
  disc(b, lower[0]?.[0] ?? 0, lower[0]?.[1] ?? 0, 6, false);
  disc(b, lower[0]?.[0] ?? 0, h - (lower[0]?.[1] ?? 0), 6, true);
  b.box([-0.065, 0, -0.065], [0.065, 0.066, 0.065]);
  b.box([-0.065, h - 0.066, -0.065], [0.065, h, 0.065]);
  return b.build();
}
