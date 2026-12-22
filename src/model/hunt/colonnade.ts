/** Static contact at the Great Hall's square plinths. These occlude the broad overhead
 * light even when the edge of the plinth lies off screen or behind glass. Column positions
 * and the floor shader use the same dimensions. Geometry still drives the screen-space pass. */
import type { MeshStandardMaterial } from 'three';
import { PLINTH_WIDTH } from '../lib/column.js';
import { CENTRE_COLUMN_X, END_SCREEN_Z, NAVE_EAST_Z, NAVE_WEST_Z, PIER_X, WALL_BACK_Z } from './dims.js';

export const IONIC_D = .75;
export const PORCH_Z = WALL_BACK_Z - .6;
const half = PLINTH_WIDTH * IONIC_D / 2;

/** Shortest planar distance to a row of square bases, separable along the two axes.
 * Emit the small constant expression once at material creation. */
function distance(xs: readonly number[], zs: readonly number[]): string {
  const nearest = (axis: string, values: readonly number[]): string =>
    values.map((v) => 'abs(vBuildingPosition.' + axis + ' - (' + v.toFixed(4) + '))').reduce((a, b) => 'min(' + a + ', ' + b + ')');
  return 'length(max(vec2(' + nearest('x', xs) + ', ' + nearest('z', zs) + ') - ' + half.toFixed(4) + ', 0.))';
}

const shade = /* glsl */ `
  float porchDist = ${distance([CENTRE_COLUMN_X[1], CENTRE_COLUMN_X[2]], [PORCH_Z])};
  float naveDist = ${distance(CENTRE_COLUMN_X, [NAVE_EAST_Z, NAVE_WEST_Z])};
  float endDist = ${distance([PIER_X[0], PIER_X[3]], END_SCREEN_Z)};
  float footDist = min(porchDist, min(naveDist, endDist));
  float masked = .47 * exp2(-footDist * 27.) + .26 * exp2(-footDist * 3.7);
  outgoingLight *= 1. - masked * max(vBuildingNormal.y, 0.);
`;

/** Local to the Great Hall. Keep the other terrazzo floors and the marble bands' grain. */
export function underColumns<T extends MeshStandardMaterial>(floor: T): T {
  const finish = floor.onBeforeCompile.bind(floor);
  floor.customProgramCacheKey = () => 'met-colonnade-floor';
  floor.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', shade + '\n#include <opaque_fragment>');
  };
  return floor;
}
