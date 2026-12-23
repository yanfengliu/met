/** The lawns' level on a 1 m grid, read off their meshes, so that a tuft stands on the ground that is drawn (./lawn.ts). */
import { SITE_MAX_X, SITE_MIN_X, SITE_MIN_Z } from '../model/frame.js';
import { PARK_EDGE_Z } from '../model/site/ground.js';

/** The level where no lawn lies. */
export const NONE = -1000;
/** The grid begins this far outside the site's south-west corner, so that no lawn ends on the site's edge. */
const PAST = 14;
export const [FROM_X, FROM_Z] = [SITE_MIN_X - PAST, SITE_MIN_Z - PAST];
export const WIDE = Math.ceil(SITE_MAX_X + PAST - FROM_X) + 1;
export const DEEP = Math.ceil(PARK_EDGE_Z - FROM_Z) + 1;

/** Points and triangles. */
export interface Faces {
  readonly position: ArrayLike<number>;
  readonly index: ArrayLike<number>;
}

export function lawnLevels(...lawns: readonly Faces[]): Float32Array<ArrayBuffer> {
  const out = new Float32Array(WIDE * DEEP).fill(NONE);
  for (const lawn of lawns) read(lawn, out);
  return out;
}

function read({ position, index }: Faces, out: Float32Array): void {
  const at = (corner: number, axis: number): number => position[3 * (index[corner] ?? 0) + axis] ?? 0;
  for (let k = 0; k + 2 < index.length; k += 3) {
    const [ax, az, bx, bz, cx, cz] = [at(k, 0) - FROM_X, at(k, 2) - FROM_Z, at(k + 1, 0) - FROM_X, at(k + 1, 2) - FROM_Z, at(k + 2, 0) - FROM_X, at(k + 2, 2) - FROM_Z];
    const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(area) < 1e-6) continue;
    const [ay, by, cy] = [at(k, 1), at(k + 1, 1), at(k + 2, 1)];
    for (let j = Math.max(0, Math.ceil(Math.min(az, bz, cz) - 1e-6)); j <= Math.min(DEEP - 1, Math.max(az, bz, cz) + 1e-6); j += 1) {
      for (let i = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 1e-6)); i <= Math.min(WIDE - 1, Math.max(ax, bx, cx) + 1e-6); i += 1) {
        const u = ((i - ax) * (cz - az) - (cx - ax) * (j - az)) / area;
        const v = ((bx - ax) * (j - az) - (i - ax) * (bz - az)) / area;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        out[j * WIDE + i] = ay + u * (by - ay) + v * (cy - ay);
      }
    }
  }
}
