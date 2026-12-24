/**
 * The Ionic column of the Belfer Court, two of which stand between short walls in each opening from bay to bay (docs/research/interior-images.md #157, through the
 * Great Hall's south ways). One sees them from the next room, so the flutes are single creases and the capital's rolls plain drums.
 */
import { Matrix4, Vector3, type BufferGeometry } from 'three';

import { MeshBuilder, type V2 } from '../lib/index.js';
import { cached } from '../lib/cache.js';
import { latheInto } from '../lib/sweep.js';

const FLUTES = 20;
/** Radii at the shaft's foot and neck, and heights over the floor: the top of the base, and how far under the beam the capital starts. */
const SHAFT = { foot: 0.29, neck: 0.25, from: 0.32, capital: 0.3 } as const;

/** A fluted outline: for each flute the two ends of the fillet beside it and its deepest line. */
function outline(r: number): V2[] {
  const pitch = (2 * Math.PI) / FLUTES;
  return Array.from({ length: FLUTES }, (_, k) => [[-0.12, 1], [0.12, 1], [0.5, 0.905]].map(([t = 0, share = 1]): V2 => [r * share * Math.cos((k + t) * pitch), r * share * Math.sin((k + t) * pitch)])).flat();
}

export const belferColumn = (height: number): BufferGeometry => cached('belfer-column', { height }, () => {
  const b = new MeshBuilder();
  b.box([-0.4, 0, -0.4], [0.4, 0.11, 0.4]);
  latheInto(b, { points: [[0, 0.11], [0.38, 0.11], [0.395, 0.15], [0.38, 0.195], [0.33, 0.215], [0.33, 0.24], [0.355, 0.262], [0.335, 0.29], [SHAFT.foot, SHAFT.from], [0, SHAFT.from]], closed: false }, { segments: 16 });
  const neck = height - SHAFT.capital;
  const [foot, top] = [outline(SHAFT.foot), outline(SHAFT.neck)];
  foot.forEach(([x, z], k) => {
    const next = (k + 1) % foot.length;
    const [x1, z1] = foot[next] ?? [x, z];
    const [tx, tz] = top[k] ?? [x, z];
    const [tx1, tz1] = top[next] ?? [x1, z1];
    b.polygon([new Vector3(x, SHAFT.from, z), new Vector3(tx, neck, tz), new Vector3(tx1, neck, tz1), new Vector3(x1, SHAFT.from, z1)]);
  });
  const [X, Z] = [new Vector3(1, 0, 0), new Vector3(0, 0, 1)];
  b.planar(foot, [], new Vector3(0, SHAFT.from, 0), X, Z);
  b.planar(top.map(([x, z]): V2 => [z, x]).reverse(), [], new Vector3(0, neck, 0), Z, X);
  // The capital: an egg moulding, a cushion between two rolls whose ends look into the bays, and the abacus.
  latheInto(b, { points: [[0, neck], [SHAFT.neck + 0.005, neck], [0.265, neck + 0.03], [0.32, neck + 0.1], [0, neck + 0.1]], closed: false }, { segments: 16 });
  b.box([-0.29, neck + 0.1, -0.27], [0.29, height - 0.06, 0.27]);
  for (const s of [-1, 1]) {
    const mark = b.vertexCount;
    latheInto(b, { points: [[0, -0.285], [0.125, -0.285], [0.13, -0.26], [0.105, 0], [0.13, 0.26], [0.125, 0.285], [0, 0.285]], closed: false }, { segments: 14 });
    b.transform(mark, new Matrix4().makeTranslation(s * 0.305, height - 0.185, 0).multiply(new Matrix4().makeRotationX(Math.PI / 2)));
  }
  b.box([-0.36, height - 0.06, -0.31], [0.36, height, 0.31]);
  return b.build();
});
