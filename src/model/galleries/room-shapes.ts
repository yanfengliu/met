/** The few shapes that the galleries' rooms are built of (./room-shell.ts), each of unit size, and how one is set in its place. */
import type { BufferGeometry } from 'three';
import { Matrix4, Vector3 } from 'three';

import { MeshBuilder, sheet } from '../lib/index.js';

/** The cove's steps, the vault's and a rib's. */
const COVE_STEPS = 4;
const VAULT_STEPS = 12;
const RIB_STEPS = 8;

/** An upright face, a metre by a metre, its front toward +Z, its foot in the middle of its lower edge. */
export const FACE: BufferGeometry = (() => {
  const b = new MeshBuilder();
  b.polygon([new Vector3(-0.5, 0, 0), new Vector3(0.5, 0, 0), new Vector3(0.5, 1, 0), new Vector3(-0.5, 1, 0)]);
  return sheet(b.build());
})();
export const FLOOR: BufferGeometry = (() => {
  const b = new MeshBuilder();
  b.polygon([new Vector3(-0.5, 0, 0.5), new Vector3(0.5, 0, 0.5), new Vector3(0.5, 0, -0.5), new Vector3(-0.5, 0, -0.5)]);
  return sheet(b.build());
})();
export const CEILING: BufferGeometry = (() => {
  const b = new MeshBuilder();
  b.polygon([new Vector3(-0.5, 0, -0.5), new Vector3(0.5, 0, -0.5), new Vector3(0.5, 0, 0.5), new Vector3(-0.5, 0, 0.5)]);
  return sheet(b.build());
})();

/** A strip a metre long whose section is `at`, from its foot at the wall to its top, seen from under it: x along the wall, z out from it. */
function strip(points: readonly { readonly z: number; readonly y: number; readonly nz: number; readonly ny: number }[]): BufferGeometry {
  const b = new MeshBuilder();
  const rows = points.map(({ z, y, nz, ny }) => [b.vertex(-0.5, y, z, 0, ny, nz), b.vertex(0.5, y, z, 0, ny, nz)] as const);
  rows.forEach(([left, right], i) => {
    const next = rows[i + 1];
    if (next) b.quad(left, right, next[1], next[0]);
  });
  return sheet(b.build());
}
/** A quarter of a circle in a metre's square. Two that meet at a corner of a room cut each other along the mitre. */
export const COVE = strip(Array.from({ length: COVE_STEPS + 1 }, (_, i) => {
  const a = (i / COVE_STEPS) * (Math.PI / 2);
  return { z: 1 - Math.cos(a), y: Math.sin(a), nz: Math.cos(a), ny: -Math.sin(a) };
}));
/** A shallow vault from z −0.5 to 0.5, a metre high: a parabola, which at a vault's flat rise is its circle. */
const curve = (z: number): number => 1 - 4 * z * z;
export const VAULT = strip(Array.from({ length: VAULT_STEPS + 1 }, (_, i) => {
  const z = -0.5 + i / VAULT_STEPS;
  return { z, y: curve(z), nz: -8 * z, ny: -1 };
}));

/** A rib under that vault, a metre thick along x: its two sides and its under side, `RIB_DEPTH` of the vault's rise deep. Its few steps end above the vault, which hides them. */
const RIB_DEPTH = 0.27;
const RIB_ABOVE = 0.03;
export const RIB: BufferGeometry = (() => {
  const b = new MeshBuilder();
  const at = Array.from({ length: RIB_STEPS + 1 }, (_, i) => -0.5 + i / RIB_STEPS);
  for (const [x, nx] of [[-0.5, -1], [0.5, 1]] as const) {
    const rows = at.map((z) => [b.vertex(x, curve(z) - RIB_DEPTH, z, nx, 0, 0), b.vertex(x, curve(z) + RIB_ABOVE, z, nx, 0, 0)] as const);
    rows.forEach(([low, high], i) => {
      const next = rows[i + 1];
      if (!next) return;
      if (nx > 0) b.quad(low, high, next[1], next[0]);
      else b.quad(low, next[0], next[1], high);
    });
  }
  const under = at.map((z) => [b.vertex(-0.5, curve(z) - RIB_DEPTH, z, 0, -1, -8 * z), b.vertex(0.5, curve(z) - RIB_DEPTH, z, 0, -1, -8 * z)] as const);
  under.forEach(([left, right], i) => {
    const next = under[i + 1];
    if (next) b.quad(left, right, next[1], next[0]);
  });
  return sheet(b.build());
})();

const QUARTER = { '0': [1, 0], '1': [0, 1], '2': [-1, 0], '3': [0, -1] } as const;
/** A part of its own size, turned `quarter` quarter turns about +Y: 0 leaves its front toward +Z, 1 turns it to +X, 2 to −Z and 3 to −X. */
export function turned(x: number, y: number, z: number, quarter: 0 | 1 | 2 | 3, sx: number, sy: number, sz: number): Matrix4 {
  const [c, s] = QUARTER[quarter];
  return new Matrix4().set(c * sx, 0, s * sz, x, 0, sy, 0, y, -s * sx, 0, c * sz, z, 0, 0, 0, 1);
}
