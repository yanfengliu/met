/**
 * The Iris and B. Gerald Cantor Roof Garden on the Wallace Wing (1987, closed in October 2025), as the architects' aerial photograph shows it from the park side
 * (docs/research/exterior.md section 7; heights are ±0.7 m): pale pinkish paving, low clipped hedges in stone planters that part it in the shape of an L, small trees,
 * some bare and some in purple flower, a round table and blue parasols, the low lift house, and under its south-west corner the lounge's dark glass wall. It stands on a
 * solid body over the galleries' roof. Estimates include the parapets toward the Rockefeller Wing and 80th Street, the seating and what the trees and the lift house hide.
 */
import { Matrix4, Vector3 } from 'three';

import { grow, limbs } from '../../planting/branches.js';
import type { PlantedShape } from '../../planting/plants.js';
import { ROOF_GARDEN_Y } from '../frame.js';
import { MeshBuilder, type V3 } from '../lib/index.js';
import { tubeInto } from '../lib/organic.js';
import { COVER } from './fabric.js';
import type { Roof } from './sheets.js';

const FLOOR = ROOF_GARDEN_Y;
/** The body's foot, a hair over the galleries' roof (../roche-south/wallace.ts); its corners: the part toward Kravis, and past `STEP` the lower-lying south-west one. */
const ROOF = 18.01;
const [SOUTH, STEP, NORTH] = [-139.4, -123.7, -90];
const [PARK, LOUNGE, EAST] = [-128.6, -119.8, -97.22];
const PARAPET = 24.6;

function body(roof: Roof): void {
  const terrace = -108;
  roof.box(COVER.stucco, STEP, ROOF, PARK, NORTH, FLOOR, terrace, COVER.paving).box(COVER.stucco, STEP, ROOF, terrace, NORTH, FLOOR, EAST, COVER.terrace);
  roof.box(COVER.stucco, SOUTH, ROOF, LOUNGE + 0.3, STEP, FLOOR, EAST, COVER.terrace);
  // Along the park a broad stone parapet over the slope of glass, with a rail where no hedge stands behind it.
  roof.box(COVER.stone, STEP, FLOOR, PARK, NORTH, PARAPET, PARK + 0.9).rail(COVER.steel, [-105.7, PARAPET + 0.2, PARK + 0.5], [-97.8, PARAPET + 0.2, PARK + 0.5], 0.06, 0.06);
  // The lounge's glass wall toward the park carries the garden's parapet; stone ones on the other two sides, and a solid closes the gap to the wing's tower.
  roof.box(COVER.stucco, -141.18, ROOF, -104.74, SOUTH, PARAPET, EAST, COVER.terrace);
  roof.box(COVER.lounge, SOUTH, 20.46, LOUNGE, STEP, PARAPET - 0.12, LOUNGE + 0.3).box(COVER.white, SOUTH, PARAPET - 0.12, LOUNGE - 0.05, STEP, PARAPET, LOUNGE + 0.34);
  roof.box(COVER.stucco, SOUTH, FLOOR, LOUNGE + 0.34, SOUTH + 0.3, PARAPET, EAST, COVER.white).box(COVER.stucco, SOUTH + 0.3, FLOOR, EAST - 0.3, NORTH, PARAPET, EAST, COVER.white);
  // The pale floor by the tower, with dark mats on it.
  roof.box(COVER.pale, -137.6, FLOOR, -103.2, -118, FLOOR + 0.02, -98.7);
  for (let k = 0; k < 6; k += 1) roof.box(COVER.dark, -136.4 + 3.05 * k, FLOOR + 0.02, k % 2 === 0 ? -102.2 : -100.6, -135.2 + 3.05 * k, FLOOR + 0.07, k % 2 === 0 ? -101 : -99.4);
}

/** The hedges' lines, each from end to end, with their widths: along the park, down to the lounge's corner, round the south-west terrace and along its far side. */
const HEDGES: readonly (readonly [readonly [number, number], readonly [number, number], number])[] = [
  [[-123.9, -127.1], [-105.9, -127.1], 1.15],
  [[-97.5, -127.1], [-90.2, -127.1], 1.15],
  [[-122, -126.4], [-122, -117.4], 1.1],
  [[-138, -116.7], [-121.4, -116.7], 1.15],
  [[-133.2, -108.3], [-122.8, -108.6], 1.1],
  [[-133, -107.5], [-130.7, -104.8], 1.1],
  [[-138, -104.1], [-130.2, -104.1], 1.1],
  [[-138.6, -113.3], [-138.6, -103.6], 1.1],
  [[-139, -98.1], [-125, -98.1], 1],
];

/** A clipped hedge in its planter of stone. */
function hedge(roof: Roof, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], width: number): void {
  const run = Math.hypot(bx - ax, bz - az);
  const [ux, uz] = [(bx - ax) / run, (bz - az) / run];
  const plan = (y: number, half: number, more: number): V3[] => [[ax - ux * more - uz * half, y, az - uz * more + ux * half], [bx + ux * more - uz * half, y, bz + uz * more + ux * half], [bx + ux * more + uz * half, y, bz + uz * more - ux * half], [ax - ux * more + uz * half, y, az - uz * more - ux * half]];
  roof.sheet(COVER.buff, plan(FLOOR + 0.55, width / 2 + 0.1, 0), 0.55, COVER.terrace).sheet(COVER.box, plan(FLOOR + 1.7, width / 2, -0.12), 1.15, COVER.hedgeSide);
}

/** A shallow stone edge round the soil. The small beds at the eight stems are estimates, kept low beside the chairs. */
function treeBed(roof: Roof, x: number, z: number): void {
  roof.box(COVER.gravel, x - 0.3, FLOOR, z - 0.3, x + 0.3, FLOOR + 0.012, z + 0.3);
  for (const edge of [-0.33, 0.33]) {
    roof.box(COVER.terrace, x - 0.36, FLOOR, z + edge - 0.03, x + 0.36, FLOOR + 0.032, z + edge + 0.03, COVER.stone);
    roof.box(COVER.terrace, x + edge - 0.03, FLOOR, z - 0.3, x + edge + 0.03, FLOOR + 0.032, z + 0.3, COVER.stone);
  }
}

/** Four of the little trees are bare [R12]. Their branch patterns are estimates. Keep each crown's span and height above its bed. */
function bare(roof: Roof, x: number, z: number, [width, height, depth]: V3, turn: number, seed: number): void {
  treeBed(roof, x, z);
  const tree = grow({
    seed, height, spread: Math.max(width, depth), clear: Math.max(2.12, 0.46 * height),
    outline: (t) => Math.sqrt(Math.max(0, 1 - ((t - 0.42) / 0.67) ** 2)),
    clumps: 11, points: 125, step: 0.052 * height, leader: 0.13, lift: 0.47, girth: 0.076, plump: 0.68,
    off: [0.1 * Math.cos(turn), 0.1 * Math.sin(turn)],
  });
  // Shoots rise a little toward the sky. Carry that rise through the whole fork so its branches still meet.
  const at = (n: number): Vector3 => new Vector3().fromArray(tree.at, 3 * n);
  const points: Vector3[] = [];
  for (const [n, from] of tree.from.entries()) {
    const point = at(n);
    const start = points[from];
    if (start) {
      const run = point.clone().sub(at(from));
      point.y = start.y + 0.64 * run.y + 0.36 * run.length();
    }
    points.push(point);
  }
  // Keep every joint on the exposed wood. Each side branch starts just inside its parent at its own thickness.
  const wood = new MeshBuilder();
  for (const { joints } of limbs(tree)) {
    const path = joints.map((n) => points[n] ?? at(n));
    const radii = joints.map((n) => tree.radius[n] ?? 0.005);
    const stem = joints[0] === 0;
    if (!stem) radii[0] = 1.08 * (radii[1] ?? 0.005);
    tubeInto(wood, path, radii, stem ? 7 : (radii[0] ?? 0) >= 0.024 ? 4 : 3);
  }
  const geometry = wood.build();
  const box = geometry.boundingBox;
  if (box === null) throw new Error('Missing bounds on a bare tree');
  const size = box.getSize(new Vector3());
  roof.add(COVER.bark, geometry, new Matrix4().makeScale(width / size.x, height / box.max.y, depth / size.z).setPosition(x, FLOOR, z));
}

/** The sprays of CANTOR in src/planting/kinds.ts, measured at rest in metres. Quarter turns keep the same spread along both axes. */
function leafy(shape: 0 | 1, x: number, z: number, height: number, spread: number, turn: number, tint: readonly [number, number, number]): PlantedShape {
  const [top, across, angle] = shape === 0 ? [4.635, 4.501, 0.5814] as const : [4.791, 4.952, 0.2805] as const;
  const scale = height / top;
  return { x, y: FLOOR, z, scale, wide: spread / (scale * across), yaw: angle + turn * Math.PI / 2, shape, tint };
}

/** Three trees in purple flower and one in yellow leaf. The model and the leaf layer use these same placements. */
export const CANTOR_PLANTS: readonly PlantedShape[] = [
  leafy(0, -99.4, -112.2, 5.2, 5.4, 0, [1, 1, 1]),
  leafy(0, -98.6, -115.4, 4.4, 4.6, 1, [0.91, 0.95, 1]),
  leafy(0, -116, -107.6, 3.4, 3.2, 3, [1, 0.94, 0.92]),
  leafy(1, -108.6, -109.4, 4.4, 5, 1, [1, 1, 1]),
];

function planting(roof: Roof): void {
  for (const [a, b, width] of HEDGES) hedge(roof, a, b, width);
  for (const { x, z } of CANTOR_PLANTS) treeBed(roof, x, z);
  // Width, height and depth in metres, measured on the original outlines.
  bare(roof, -98.3, -123.4, [3.2, 4.512, 2.762], 0.4, 149);
  bare(roof, -109.3, -119.4, [2.618, 4.27, 3.049], 1.9, 112);
  bare(roof, -113, -122.4, [3.513, 4.914, 3.045], 3.4, 124);
  bare(roof, -120.4, -112.9, [2.169, 3.547, 2.521], 5.1, 121);
}

/** The round table in exterior.md [R12]. The frame and the chairs' slats are estimates. */
function table(roof: Roof): void {
  const [cx, cz] = [-111.4, -110.4];
  const round = (x: number, z: number, r: number, n: number): [number, number][] => Array.from({ length: n }, (_, k) =>
    [x + r * Math.cos(2 * Math.PI * k / n), z + r * Math.sin(2 * Math.PI * k / n)]);
  roof.extrude('y', round(cx, cz, 1.6, 24), FLOOR + 0.69, FLOOR + 0.74, COVER.steel, COVER.white);
  roof.extrude('y', round(cx, cz, 1.36, 24), FLOOR + 0.62, FLOOR + 0.69, COVER.dark);
  for (let k = 0; k < 5; k++) {
    // The table legs fall between the seats.
    const turn = 0.5 + 2 * Math.PI * k / 5, leg = turn + Math.PI / 5;
    roof.extrude('y', round(cx + 1.16 * Math.cos(leg), cz + 1.16 * Math.sin(leg), 0.047, 8), FLOOR, FLOOR + 0.62, COVER.dark);
    const c = Math.cos(turn), s = Math.sin(turn);
    // Across the chair, out from the table and up. The rear legs continue up to carry the back.
    const at = (x: number, z: number, y: number): V3 => [cx + (2.3 + z) * c - x * s, FLOOR + y, cz + (2.3 + z) * s + x * c];
    for (const x of [-0.185, 0.185]) {
      roof.rail(COVER.steel, at(x, -0.192, 0.388), at(x, -0.16, 0.388), 0.032, 0.388);
      roof.rail(COVER.steel, at(x, 0.194, 0.8), at(x, 0.226, 0.8), 0.032, 0.8);
      roof.rail(COVER.steel, at(x, -0.22, 0.425), at(x, 0.194, 0.425), 0.032, 0.037);
    }
    for (const z of [-0.172, -0.066, 0.04, 0.146]) roof.rail(COVER.parasol, at(-0.232, z, 0.45), at(0.232, z, 0.45), 0.096, 0.025);
    for (const y of [0.58, 0.68, 0.78]) roof.rail(COVER.parasol, at(-0.169, 0.21, y), at(0.169, 0.21, y), 0.022, 0.072);
  }
}

/**
 * The glazing on the east side of the garden (exterior-images.md #44). The divisions are estimates at about the pitch of the lounge glazing below.
 * Pale metal over dark seals, with a low rail and sill, all within the original 6 cm. The lift house stays closed.
 */
function liftGlass(roof: Roof, x0: number, x1: number, bays: number): void {
  const [front, seal, pane] = [-105.26, -105.244, -105.225];
  const [sill, rail, head] = [FLOOR + 0.032, FLOOR + 0.112, 25.53];
  roof.box(COVER.pane, x0, FLOOR, pane, x1, 25.6, -105.2);
  roof.box(COVER.dark, x0, FLOOR, front, x1, sill, pane).box(COVER.steel, x0, sill, seal, x1, rail, pane);
  roof.box(COVER.dark, x0, head, front, x1, 25.6, pane);
  for (let i = 0; i <= bays; i++) {
    const x = x0 + i * (x1 - x0) / bays;
    const left = Math.max(x0, x - 0.046), right = Math.min(x1, x + 0.046);
    roof.box(COVER.shadow, left, rail, seal, right, head, pane);
    roof.box(COVER.steel, left + 0.01, rail, front, right - 0.01, head, seal);
  }
}

/** The lift house, the round table and its chairs, parasols, and benches on the south-west terrace. */
function furniture(roof: Roof): void {
  roof.box(COVER.terrace, -114.2, FLOOR, -105.2, -92, 25.88, -101.1, COVER.shed).box(COVER.dark, -114.35, 25.88, -105.35, -91.85, 26, -100.95, COVER.shed);
  liftGlass(roof, -112.6, -106.2, 6);
  liftGlass(roof, -98.4, -95.6, 3);
  table(roof);
  for (const [x, z] of [[-105.6, -113.4], [-103.4, -112]] as const) {
    roof.box(COVER.dark, x - 0.04, FLOOR, z - 0.04, x + 0.04, FLOOR + 1.75, z + 0.04);
    roof.tent({ slope: COVER.parasol }, [x - 1.25, z - 1.25, x + 1.25, z + 1.25], FLOOR + 1.75, [x, z, x, z], FLOOR + 2.4);
  }
  for (let k = 0; k < 5; k++) {
    const x = -133.4 + 2.05 * k;
    roof.box(COVER.white, x, FLOOR + 0.36, -110.6, x + 1.3, FLOOR + 0.45, -110);
    for (const foot of [x + 0.16, x + 1]) roof.box(COVER.dark, foot, FLOOR, -110.55, foot + 0.14, FLOOR + 0.36, -110.05);
  }
}

export function roofGarden(roof: Roof): void {
  body(roof);
  planting(roof);
  furniture(roof);
}
