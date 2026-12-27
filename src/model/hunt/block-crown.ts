/**
 * What crowns each uncarved block: a palmette on a pedestal behind the block's top stone, and on the cresting's course either side of that stone a heap of fruit and
 * acanthus from which a pine cone rises in a crown of leaves.
 * Evidence: Epicgenius 2023 (frame 31, the north inner pair at 2 mm to a pixel) for the forms and, on the planes it was solved for, the sizes: a pointed slab 0.75 m
 * wide, its rim grey, its field black behind nine lobes that end in curls, a small pointed shield at their root; under it a cushion with a scaled band round its
 * middle and a horn curling up out of each end, 1.2 m over all; the cone's crown of seven leaves reaches 1.3 m over the course beside a round dish; next to it fruit, a
 * rose, a long leaf that curls over, half a moon and a bell flower. Schneider 2019 (front-axis, zoomed): the slab stands a metre behind the face of the block's top
 * stone, and the whole is darker than the heads between the blocks. The backs, which no photograph shows, are plain: a guess.
 * Frame: origin at the pair's centre on the course's top and the parapet's face, +Z out of the building, +Y up.
 */
import * as THREE from 'three';

import { cached } from '../lib/cache.js';
import { WEATHERED } from './antefix.js';
import { CarvedBuilder } from './carve.js';
import { bladeInto, domeInto, fruitInto, lobedInto, rosetteInto, scrollInto, sectorInto, WEDGE } from './foliage.js';
import { blackened } from './hollow.js';
import { reliefInto, ROUND, stainedGridInto, stemInto, type Vec2 } from './relief.js';

const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const HANDS = [1, -1] as const;

/** The slab's outline from its foot, behind the cushion, to its point: half-width and height. */
const SLAB: readonly Vec2[] = [[0.33, 1.3], [0.365, 1.48], [0.376, 1.66], [0.355, 1.83], [0.303, 1.975], [0.222, 2.1], [0.12, 2.19], [0, 2.24]];
/** The plane of its front. */
const FRONT = 0.42;
/** The lobes beside the middle one: where each curls, and how large. */
const LOBES: readonly (readonly [x: number, y: number, r: number])[] = [[0.1, 1.995, 0.063], [0.2, 1.825, 0.063], [0.23, 1.63, 0.058]];
/** The cushion from its middle to its end: half its length, its radius, and the soot there: a band round the middle, a groove each side of the swelling, a rim. */
const CUSHION: readonly (readonly [x: number, r: number, soot: number])[] = [[0, 0.235, 0.15], [0.07, 0.235, 0.2], [0.08, 0.2, 0.9], [0.17, 0.225, 0.05], [0.265, 0.205, 0.25], [0.28, 0.19, 0.95], [0.295, 0.24, 0.05], [0.37, 0.24, 0.3], [0.38, 0.08, 0.9]];
const CUSHION_AT = { y: 1.2, z: 0.38 } as const;

function palmetteInto(b: CarvedBuilder): void {
  // The pedestal behind the block, and the slab.
  b.soot = 0.5;
  b.box([-0.44, 0.3, 0.02], [0.44, 1.32, 0.32]);
  const outline = [...SLAB.map(([x, y]) => [x, y] as const), ...SLAB.slice(0, -1).reverse().map(([x, y]) => [-x, y] as const)];
  const ring = (inset: number, z: number): THREE.Vector3[] => outline.map(([x, y]) => v3(x * (1 - inset / 0.376), 1.66 + (y - 1.66) * (1 - inset / 0.58), z));
  const rows = [ring(0, FRONT - 0.18), ring(0, FRONT - 0.012), ring(0.012, FRONT), ring(0.05, FRONT), ring(0.062, FRONT - 0.075)];
  stainedGridInto(b, rows, (_i, j) => [0.85, 0.85, 0.7, 0.5, 1][j] ?? 0.5, { wrapU: true });
  b.soot = 1;
  b.polygon(rows.at(-1) ?? []);
  b.soot = 0.5;
  b.polygon([...(rows[0] ?? [])].reverse());
  // Its lobes spring from the shield at their root; the middle one ends in a leaf, the others curl over.
  const field = FRONT - 0.075;
  const stem = (path: readonly Vec2[], r: number): void => { stemInto(b, path.map(([x, y], k) => v3(x, y, field + 0.012 * k)), () => r, WEDGE, { soot: 0.06, gain: 0 }); };
  stem([[0, 1.6], [0, 2.02]], 0.03);
  bladeInto(b, v3(0, 2.0, field + 0.03), v3(0, 2.185, field + 0.02), 0.085, 0.3);
  for (const s of HANDS) for (const [x, y, r] of LOBES) {
    stem([[s * 0.05, 1.56 + 0.25 * (y - 1.6)], [s * (0.55 * x + 0.03), 1.6 + 0.62 * (y - 1.6)], [s * (x + 0.025), y - 0.01]], 0.036);
    b.soot = 0.06;
    scrollInto(b, s * x, y, field - 0.005, r, 0.075, s === 1 ? -1 : 1, 6);
  }
  const shield: readonly Vec2[] = [[-0.09, 1.4], [0.09, 1.4], [0.095, 1.56], [0.06, 1.66], [0, 1.715], [-0.06, 1.66], [-0.095, 1.56]];
  domeInto(b, shield.length, 3, (k, j) => {
    const [x, y] = shield[k] ?? [0, 0];
    const t = [0, 0.72, 1][j] ?? 1;
    return v3(t * x, 1.55 + t * (y - 1.55), [FRONT + 0.05, FRONT + 0.01, field - 0.01][j] ?? FRONT);
  }, (_k, j) => [0.05, 0.6, 0.4][j] ?? 0.4);
  // The cushion, its underside in the dark, and a horn out of each end.
  const along = [...CUSHION.slice(1).reverse().map(([x, r, soot]) => [-x, r, soot] as const), ...CUSHION];
  const turns = [-1.9, -1.15, -0.4, 0.35, 1.1, 1.8];
  reliefInto(b, turns.map((a) => along.map(([x, r]) => v3(x, CUSHION_AT.y + r * Math.sin(a), CUSHION_AT.z + r * Math.cos(a)))), (i, j) => Math.min(1, (along[i]?.[2] ?? 0) + (j < 2 ? 0.45 : 0) + (Math.abs(along[i]?.[0] ?? 0) < 0.01 && j % 2 === 0 ? 0.6 : 0)), CUSHION_AT.z - 0.12);
  for (const s of HANDS) {
    const horn = [v3(s * 0.33, 1.25, 0.36), v3(s * 0.43, 1.25, 0.38), v3(s * 0.52, 1.225, 0.4), v3(s * 0.59, 1.27, 0.4), v3(s * 0.605, 1.34, 0.39)];
    stemInto(b, horn, (k) => [0.085, 0.09, 0.065, 0.04, 0.012][k] ?? 0.04, ROUND, { soot: 0.25, gain: 1.5 });
  }
}

/** The pine cone, its cup and the ring under it, from below: height, half-width, how far it stands, the soot of its scales and between them. */
const CONE: readonly (readonly [y: number, half: number, z: number, pale: number, dark: number])[] = [
  [0.56, 0.05, 0.05, 0.8, 0.8], [0.645, 0.06, 0.06, 0.6, 0.6], [0.68, 0.11, 0.12, 0.1, 0.3], [0.72, 0.11, 0.12, 0.15, 0.35], [0.745, 0.065, 0.06, 1, 1], [0.8, 0.085, 0.09, 0.2, 0.7], [0.86, 0.125, 0.14, 0.05, 0.75], [0.885, 0.085, 0.08, 1, 1],
  [0.94, 0.1, 0.13, 0.1, 0.9], [1.01, 0.09, 0.125, 0.9, 0.1], [1.08, 0.062, 0.09, 0.1, 0.9], [1.14, 0, 0.02, 0.5, 0.5],
];

/** All that lies on the course from the block to the corner head, for the north side. */
function wingInto(b: CarvedBuilder): void {
  // The ground is as pale as the rest where the sun reaches it (frame 31); the hollows round the pieces are darkened below.
  b.soot = 0.5;
  const ground = ([[0.6, 0], [2.3, 0], [2.3, 0.62], [2.05, 0.7], [0.6, 0.7]] as const).map(([x, y]) => v3(x, y, 0.03));
  b.polygon(ground);
  b.grid([ground, ground.map((p) => p.clone().setZ(-0.01))], { wrapU: true, flat: true, flip: true });
  // The dish by the block, the cone in its crown of leaves, and the fruit at their foot.
  sectorInto(b, 0.6, 0.82, 0.36, 0.31, -1.2, 1.75, 7, [[1, 0.03, 0.75], [0.96, 0.17, 0.5], [0.85, 0.18, 0.1], [0.77, 0.1, 0.95], [0.6, 0.08, 0.3], [0, 0.06, 0.2]], -0.01);
  for (const [k, [deg, length, half]] of ([[-43, 0.4, 0.09], [37, 0.45, 0.095], [-27, 0.51, 0.095], [56, 0.4, 0.085], [-12, 0.6, 0.1], [20, 0.56, 0.1], [4, 0.66, 0.105]] as const).entries()) {
    const a = (deg * Math.PI) / 180;
    bladeInto(b, v3(1.11 + 0.05 * Math.sin(a), 0.64, 0.05 + 0.008 * k), v3(1.11 + length * Math.sin(a), 0.64 + length * Math.cos(a), 0.1 + 0.012 * k), half, 0.6);
  }
  const across = [-1, -0.5, 0, 0.5, 1];
  reliefInto(b, CONE.map(([y, half, z]) => across.map((u) => v3(1.11 + half * Math.sin((u * Math.PI) / 2), y, 0.13 + z * Math.cos((u * Math.PI) / 2)))), (i, j) => CONE[j]?.[i % 2 === 0 ? 3 : 4] ?? 0.5, 0.04);
  for (const [x, y, z, r] of [[0.73, 0.075, 0.12, 0.07], [0.87, 0.07, 0.14, 0.066], [0.99, 0.08, 0.1, 0.06], [0.75, 0.215, 0.16, 0.072], [0.89, 0.2, 0.2, 0.074], [1.0, 0.22, 0.12, 0.06], [0.79, 0.35, 0.16, 0.068], [0.92, 0.34, 0.14, 0.06], [0.75, 0.46, 0.1, 0.055]] as const) fruitInto(b, x, y, z, r);
  // Leaves over the fruit, a rose, and a long leaf over them that curls at its end.
  lobedInto(b, [1.02, 0.55], -0.75, 0.42, 5, 0.06, 0.55);
  lobedInto(b, [1.1, 0.02], 0.75, 0.36, 5, 0.07, 0.55);
  rosetteInto(b, 1.52, 0.25, 0.04, 0.17, 0.17, 5);
  const leaf: readonly (readonly [x: number, y: number, half: number])[] = [[1.22, 0.47, 0.06], [1.32, 0.58, 0.14], [1.43, 0.63, 0.075], [1.55, 0.63, 0.14], [1.67, 0.6, 0.075], [1.78, 0.58, 0.115], [1.89, 0.62, 0.03]];
  reliefInto(b, [-1, 0, 1].map((u) => leaf.map(([x, y, half]) => v3(x + 0.25 * u * half, y + u * half, u === 0 ? 0.19 : 0.05))), (i, j) => (j === 1 ? 0.05 : i % 2 === 1 ? 0.35 : 0.95), 0.02);
  scrollInto(b, 1.86, 0.7, 0.05, 0.075, 0.13, -1, 6);
  // Half a moon round the rose, and a bell flower.
  sectorInto(b, 1.62, 0.32, 0.4, 0.31, -1.35, 1.35, 6, [[1, 0.03, 0.75], [0.94, 0.12, 0.3], [0.68, 0.13, 0.05], [0.62, 0.04, 0.6]], 0.02);
  for (const [x, y] of [[1.85, 0.04], [2.04, 0.07], [1.94, 0.01]] as const) bladeInto(b, v3(1.95, 0.33, 0.1), v3(x, y, 0.16), 0.055, 0.55);
}

/** The crown of one block, all of it: one geometry, so the four are one mesh. */
export function blockCrown(): THREE.BufferGeometry {
  return cached('hunt-block-crown', {}, () => {
    const made = (add: (b: CarvedBuilder) => void): THREE.BufferGeometry => {
      const b = new CarvedBuilder();
      b.joints = 'none';
      [b.grime, b.under] = [WEATHERED + 0.06, 0.3];
      add(b);
      return b.build();
    };
    const [middle, wing] = [made(palmetteInto), made(wingInto)];
    const b = new CarvedBuilder();
    b.joints = 'none';
    b.include(middle);
    b.include(wing);
    b.include(wing, new THREE.Matrix4().makeScale(-1, 1, 1));
    return blackened(b.build(), { cell: 0.03, reach: 0.2, gain: 1.2 });
  });
}
