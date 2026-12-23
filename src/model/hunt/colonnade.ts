/**
 * Where the Great Hall's Ionic columns stand, and the shade their round bases cast on the floor right beside them. That shade occludes the broad
 * overhead light even when the base lies off screen or behind glass, where the screen-space pass has nothing to go by. The columns (./hall.ts) and the
 * floor's shader read the same positions.
 */
import type { MeshStandardMaterial } from 'three';

import { WALL_BACK_Z } from './dims.js';
import { CENTRE_COLUMNS, COLUMN_SET, EAST, END_COLUMN_X, END_COLUMNS, WEST } from './hall-dims.js';

/** The shafts' diameter at the foot, and the radius of their bases (P1 at the south end and beside the desk). */
export const IONIC_D = 0.7;
const BASE_R = 0.45;
/** The pair inside the entrance arch, on the lines of the doorway screen's own columns. */
export const PORCH_Z = WALL_BACK_Z - 0.6;
const PORCH_X = 1.27;

/** The columns in rows square to the axes: every X of a row with every Z of it. */
const ROWS: readonly { readonly xs: readonly number[]; readonly zs: readonly number[] }[] = [
  { xs: [-PORCH_X, PORCH_X], zs: [PORCH_Z] },
  { xs: CENTRE_COLUMNS, zs: [EAST.z + EAST.out * COLUMN_SET, WEST.z + WEST.out * COLUMN_SET] },
  { xs: [-END_COLUMN_X, END_COLUMN_X], zs: END_COLUMNS },
];
/** Every column's axis, as (x, z). */
export const HALL_COLUMNS: readonly (readonly [number, number])[] = ROWS.flatMap(({ xs, zs }) => xs.flatMap((x) => zs.map((z) => [x, z] as const)));

/** Shortest distance in plan to a row's bases, whose nearest one is found along the two axes apart. The constant expression is written once, as the material is made. */
function distance(xs: readonly number[], zs: readonly number[]): string {
  const nearest = (axis: string, values: readonly number[]): string =>
    values.map((v) => `abs(vBuildingPosition.${axis} - (${v.toFixed(4)}))`).reduce((a, b) => `min(${a}, ${b})`);
  return `max(length(vec2(${nearest('x', xs)}, ${nearest('z', zs)})) - ${BASE_R.toFixed(4)}, 0.)`;
}

const shade = /* glsl */ `
  float footDist = ${ROWS.map(({ xs, zs }) => distance(xs, zs)).reduce((a, b) => `min(${a}, ${b})`)};
  float masked = .47 * exp2(-footDist * 27.) + .26 * exp2(-footDist * 3.7);
  outgoingLight *= 1. - masked * max(vBuildingNormal.y, 0.) * step(vBuildingPosition.y, 6.);
`;

/** Adds that shade to a floor's material; for the Great Hall's floors alone. */
export function underColumns<T extends MeshStandardMaterial>(floor: T): T {
  const finish = floor.onBeforeCompile.bind(floor);
  const key = floor.customProgramCacheKey.bind(floor)();
  floor.customProgramCacheKey = () => `${key} met-colonnade-floor`;
  floor.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', shade + '\n#include <opaque_fragment>');
  };
  return floor;
}
