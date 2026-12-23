/** The paired capitals from Philae beside Dendur, The Met 11.154.4 and 11.154.5 (docs/research/dendur.md).
 * Work in radii of the cut foot. Each flower, leaf and rib is a closed loft in the same local radial frame. */
import { Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { MeshBuilder } from '../lib/builder.js';

const radii = new Map([[551889, 1.32], [551890, 1.38]]);
const cache = new Map<number, { form: BufferGeometry; flare: number }>();

/** The Met gives the diameter at the base. Scale the whole capital by the wider bell for the walker's bounds. */
export const bellRatio = (id: number): number => capital(id)?.flare ?? 1;

type Section = readonly [height: number, radius: number, halfWidth: number, thickness: number, shift?: number];
type Cut = (point: Vector3, angle: number, row: number) => void;

/** A ring lies in a horizontal plane around (shift, radius), looking out from the axis of the stone, with `count` points spread evenly or at the angles given.
 * A cap can have a broken edge, so fan it from its centre instead of treating it as planar. */
function carve(b: MeshBuilder, direction: number, profile: readonly Section[], points: number | readonly number[], cut?: Cut): void {
  const sin = Math.sin(direction), cos = Math.cos(direction);
  const world = ({ x, y, z }: Vector3): Vector3 => new Vector3(cos * x + sin * z, y, cos * z - sin * x);
  const angles = typeof points === 'number' ? Array.from({ length: points }, (_, i) => 2 * Math.PI * i / points) : points;
  const count = angles.length;
  const rings = profile.map(([y, r, w, d, x = 0], j) => angles.map((a) => {
    const point = new Vector3(x + w * Math.sin(a), y, r + d * Math.cos(a));
    cut?.(point, a, j);
    return world(point);
  }));
  b.grid(rings, { wrapU: true });
  for (const end of [0, rings.length - 1]) {
    const row = rings[end];
    if (!row) continue;
    const centre = row.reduce((v, p) => v.add(p), new Vector3()).multiplyScalar(1 / count);
    row.forEach((p, i) => {
      const q = row[(i + 1) % count];
      if (q) b.polygon(end === 0 ? [centre, q, p] : [centre, p, q]);
    });
  }
}

function bell(b: MeshBuilder, lip: number, worn: boolean): void {
  const profile: Section[] = [
    [0, 0, 1, 1], [.04, 0, .985, .985], [.3, 0, .991, .991], [.49, 0, 1.03, 1.03],
    [.62, 0, 1.09, 1.09], [.74, 0, lip - .16, lip - .16], [.84, 0, lip - .056, lip - .056],
    [.89, 0, lip, lip], [.955, 0, lip - .03, lip - .03], [1, 0, lip - .14, lip - .14],
  ];
  // The broken face is a shallow undulating bed. Carry the chipping in from the rim for
  // a few centimetres only, so no long triangle fans connect each chip to the centre.
  const rim = profile.length - 1;
  const rings = 7;
  for (let k = 1; k <= rings; k++) {
    const r = (lip - .14) * .85 * (1 - (k - 1) / rings);
    profile.push([.987, 0, r, r]);
  }
  carve(b, 0, profile, 64, (p, a, j) => {
    if (j === 0) return;
    const phase = worn ? 1.7 : .5;
    if (j > rim) {
      const wave = Math.sin(13 * p.x + phase) * Math.cos(11 * p.z) + .38 * Math.sin(22 * p.z + 7 * p.x);
      const tooth = Math.sin(47 * p.x + 24 * p.z + phase) * Math.cos(53 * p.z - 15 * p.x);
      p.y += Math.min(1, (rim + rings - j) / 3) * (.006 * wave + .0028 * tooth);
      return;
    }
    const broken = Math.abs(.52 * Math.sin(5 * a + phase) + .24 * Math.sin(13 * a - phase) + .18 * Math.sin(22 * a + j) + .12 * Math.sin(37 * a));
    const loss = Math.max(0, j - 5) * .25 * (broken ** 2 * (worn ? .09 : .051) + .008 * Math.sin(49 * a + j));
    const factor = 1 - loss - .009 * (1 - Math.cos(6 * a));
    p.x *= factor;
    p.z *= factor;
    p.y -= loss;
  });
}

/** The points round a leaf: 25 across its scored front, four to a diamond, and five behind, where the bell hides it. */
const FRONT = 24;
const ROUND: readonly number[] = [...Array.from({ length: FRONT + 1 }, (_, i) => (i / FRONT - 0.5) * Math.PI), ...[1, 2, 3, 4, 5].map((i) => Math.PI / 2 + i * Math.PI / 6)];

/** A broad scored leaf behind two out-turned halves. Cut the lattice into the front surface, six diamonds across and four up,
 * growing them wider as the leaf opens. */
function leaf(b: MeshBuilder, a: number, worn: boolean): void {
  const profile: Section[] = [[.008, .94, .086, .065], [.3, .98, .09, .07], [.43, 1.041, .12, .079]];
  const n = 16;
  for (let j = 0; j <= n; j++) {
    const t = j / n;
    const w = .13 + .21 * Math.sin(t * 2.75 + .19) - .09 * t ** 6;
    profile.push([.46 + .435 * t, 1.064 + (worn ? .216 : .265) * t ** 1.6, w, .108 - .014 * t]);
  }
  carve(b, a, profile, ROUND, (p, u, j) => {
    if (j < 3 || Math.cos(u) <= 1e-6) return;
    const x = FRONT * u / Math.PI;
    const cuts = Math.cos((x + j) * Math.PI * .5) + Math.cos((x - j) * Math.PI * .5);
    p.z += (.018 * cuts - .009 - (worn ? .007 * Math.cos(7 * x + j) : 0)) * Math.cos(u);
  });
  carve(b, a, [[.01, 1, .031, .024], [.29, 1.05, .034, .034], [.48, 1.158, .028, .042], [.72, worn ? 1.26 : 1.285, .025, .054], [.899, worn ? 1.36 : 1.413, .014, .023]], 6);
  for (const sign of [-1, 1]) {
    carve(b, a, [
      [.05, .963, .034, .05, sign * .079], [.33, 1.016, .054, .07, sign * .098],
      [.46, 1.078, .094, .105, sign * .143], [.55, 1.106, .127, .113, sign * .189],
      [.62, 1.194, .149, .115, sign * .267], [.68, 1.227, .139, .092, sign * .359],
      [.715, 1.245, .1, .06, sign * .433], [.735, 1.26, .024, .018, sign * .523],
    ], 8);
  }
}

function buds(b: MeshBuilder, a: number): void {
  carve(b, a, [
    [.004, .979, .053, .038], [.232, 1.02, .054, .059], [.277, 1.039, .071, .07],
    [.319, 1.062, .112, .105], [.343, 1.084, .211, .13], [.365, 1.063, .18, .108], [.374, 1.051, .089, .071],
  ], 8);
  for (const s of [-1, 1]) {
    const side = a + .156 * s;
    carve(b, side, [[.004, .982, .027, .035], [.18, 1.021, .028, .039], [.222, 1.036, .064, .046], [.26, 1.043, .051, .046], [.317, 1.043, .006, .012]], 5);
    carve(b, side, [[.004, 1.01, .009, .013], [.189, 1.056, .009, .013], [.248, 1.084, .008, .012], [.306, 1.061, .005, .007]], 4);
  }
}

function capital(id: number): { form: BufferGeometry; flare: number } | undefined {
  const lip = radii.get(id);
  if (!lip) return;
  const prior = cache.get(id);
  if (prior) return prior;
  const b = new MeshBuilder();
  const worn = id === 551889;
  bell(b, lip, worn);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    leaf(b, a, worn);
    buds(b, a + Math.PI / 12);
    buds(b, a - Math.PI / 12);
  }
  const form = b.build();
  const bounds = form.boundingBox;
  if (!bounds) throw new Error('Capital has no bounds.');
  const flare = Math.max(bounds.max.x, bounds.max.z, -bounds.min.x, -bounds.min.z);
  form.scale(.5 / flare, 1 / bounds.max.y, .5 / flare);
  const result = { form, flare };
  cache.set(id, result);
  return result;
}

export const philaeCapital = (id: number): BufferGeometry | undefined => capital(id)?.form;
