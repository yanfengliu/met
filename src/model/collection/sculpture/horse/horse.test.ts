/**
 * The horse body (./horse.ts) read as a horse from its geometry alone, by slicing it (work unit 35, Approach 2: a horse shows four legs, a neck and
 * a head, and its front and side outlines differ), in each pose the armour kit's mounted armours stand in and standing square:
 * - level cuts through its legs, at 15%, 19% and 23% of its height, each meet four legs, one in each quarter of its plan;
 * - a level cut through its barrel, at 42%, meets one body, over half the horse's length and more than twice as long as it is wide;
 * - a level cut at two thirds of its height, over its back, meets a neck narrower than the barrel (its largest cluster; a head carried low may
 *   reach down to it), and nothing behind the barrel's middle;
 * - a cut across its long axis 10 cm behind its foremost point meets one head, wholly over 60% of its height and narrower than the barrel;
 * - at four levels in five or more, from 5% to 95% of its height, its side outline is at least 1.3 times as wide as its front outline, as no solid
 *   of revolution's is.
 * A cut is read as the clusters of the places where it crosses the triangles, each crossing segment sampled every centimetre and joined to its
 * neighbours within 3 cm, so that a coarse grid's cut is as continuous as a fine one's and the overlapping wraps of one part read as one.
 * Red proofs: docs/learning/gate-proofs.md.
 */
import { describe, expect, it } from 'vitest';

import { horseJoints, horseLofts } from '../../armour/horse.js';
import type { HorsePose } from '../../armour/horse.js';
import { horseBody } from './horse.js';

type P2 = readonly [number, number];
interface Mesh {
  readonly position: Float32Array;
  readonly index: Uint32Array;
}

/** The poses the horses stand in: square, and the mounted armours' (src/model/collection/armour/mounted.ts MOUNTED). */
const POSES: Readonly<Record<string, HorsePose>> = {
  square: { raised: 0, lift: 0, tuck: 0.3 },
  'the Freyberg armour’s (22874)': { raised: -1, lift: 1, tuck: 0.2, head: { poll: [0.94, 2.23], bend: (4 * Math.PI) / 180, turn: Math.PI / 4, length: 0.63 } },
  'the Milanese armour’s (35772)': { raised: 1, lift: 0.7, tuck: 0.6 },
};

const at = (list: ArrayLike<number>, k: number): number => list[k] ?? Number.NaN;

/** Where plane `axis` = `value` crosses the mesh, in the other two coordinates ([z, y] across x, [x, z] level): each segment sampled every centimetre. */
function cut(mesh: Mesh, axis: 0 | 1, value: number): P2[] {
  const { position: p, index } = mesh;
  const [u, v] = axis === 0 ? [2, 1] : [0, 2];
  const out: P2[] = [];
  for (let t = 0; t < index.length; t += 3) {
    const ends: P2[] = [];
    for (let e = 0; e < 3; e += 1) {
      const a = at(index, t + e);
      const b = at(index, t + ((e + 1) % 3));
      const da = at(p, a * 3 + axis) - value;
      const db = at(p, b * 3 + axis) - value;
      if (da < 0 === db < 0) continue;
      const s = da / (da - db);
      ends.push([at(p, a * 3 + u) + s * (at(p, b * 3 + u) - at(p, a * 3 + u)), at(p, a * 3 + v) + s * (at(p, b * 3 + v) - at(p, a * 3 + v))]);
    }
    const [first, second] = ends;
    if (first === undefined || second === undefined) continue;
    const n = Math.max(1, Math.ceil(Math.hypot(second[0] - first[0], second[1] - first[1]) / 0.01));
    for (let k = 0; k <= n; k += 1) out.push([first[0] + ((second[0] - first[0]) * k) / n, first[1] + ((second[1] - first[1]) * k) / n]);
  }
  return out;
}

/** A cut's points in clusters: joined when within 3 cm, through any chain of others; clusters of fewer than 4 points left out. */
function clusters(points: readonly P2[]): P2[][] {
  const R = 0.03;
  const parent = points.map((_, i) => i);
  const find = (i: number): number => {
    let k = i;
    while (at(parent, k) !== k) k = at(parent, k);
    return k;
  };
  const cells = new Map<string, number[]>();
  points.forEach(([x, y], i) => {
    const [cx, cy] = [Math.floor(x / R), Math.floor(y / R)];
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        for (const j of cells.get(`${String(cx + dx)},${String(cy + dy)}`) ?? []) {
          const q = points[j];
          if (q !== undefined && (q[0] - x) ** 2 + (q[1] - y) ** 2 <= R * R) parent[find(i)] = find(j);
        }
      }
    }
    const key = `${String(cx)},${String(cy)}`;
    cells.set(key, [...(cells.get(key) ?? []), i]);
  });
  const groups = new Map<number, P2[]>();
  points.forEach((q, i) => {
    const root = find(i);
    groups.set(root, [...(groups.get(root) ?? []), q]);
  });
  return [...groups.values()].filter((g) => g.length >= 4);
}

/** A cluster's extent in each of its two coordinates. */
function extent(points: readonly P2[]): { readonly u: P2; readonly v: P2 } {
  const us = points.map((q) => q[0]);
  const vs = points.map((q) => q[1]);
  return { u: [Math.min(...us), Math.max(...us)], v: [Math.min(...vs), Math.max(...vs)] };
}

const describeCut = (groups: readonly P2[][]): string =>
  groups.map((g) => extent(g)).map((e) => `${e.u[0].toFixed(2)}..${e.u[1].toFixed(2)} by ${e.v[0].toFixed(2)}..${e.v[1].toFixed(2)}`).join('; ') || 'nothing';

/** The class readings of one horse's mesh, as named failures: none when it reads as a horse. */
function horseReadings(mesh: Mesh): string[] {
  const p = mesh.position;
  const ys = Array.from({ length: p.length / 3 }, (_, k) => at(p, k * 3 + 1));
  const xs = Array.from({ length: p.length / 3 }, (_, k) => at(p, k * 3));
  const height = Math.max(...ys);
  const front = Math.max(...xs);
  const problems: string[] = [];
  const barrel = clusters(cut(mesh, 1, 0.42 * height));
  const body = barrel[0];
  const bodyBox = body === undefined ? undefined : extent(body);
  if (bodyBox === undefined || barrel.length !== 1 || bodyBox.u[1] - bodyBox.u[0] < 0.5 * (front - Math.min(...xs)) || bodyBox.u[1] - bodyBox.u[0] < 2 * (bodyBox.v[1] - bodyBox.v[0])) {
    problems.push(`the barrel's cut at 42% meets ${describeCut(barrel)}, not one body over half the horse's length and twice as long as wide`);
  }
  const middle = bodyBox === undefined ? 0 : (bodyBox.u[0] + bodyBox.u[1]) / 2;
  const width = bodyBox === undefined ? 0 : bodyBox.v[1] - bodyBox.v[0];
  for (const share of [0.15, 0.19, 0.23]) {
    const legs = clusters(cut(mesh, 1, share * height));
    const quarters = new Set(legs.map((g) => extent(g)).map((e) => `${(e.u[0] + e.u[1]) / 2 > middle ? 'fore' : 'hind'} ${(e.v[0] + e.v[1]) / 2 < 0 ? 'left' : 'right'}`));
    if (legs.length !== 4 || quarters.size !== 4) problems.push(`the legs' cut at ${String(share * 100)}% meets ${describeCut(legs)}, not four legs, one in each quarter`);
  }
  // Over the back only the neck rises, and a head carried low may reach down to it: the cut's largest cluster is the neck.
  const necks = clusters(cut(mesh, 1, (2 / 3) * height)).sort((a, b) => b.length - a.length);
  const neck = necks[0] === undefined ? undefined : extent(necks[0]);
  if (neck === undefined || necks.some((g) => extent(g).u[0] <= middle) || neck.v[1] - neck.v[0] >= 0.6 * width) {
    problems.push(`the cut over the back at two thirds meets ${describeCut(necks)}, not a neck narrower than the barrel with nothing behind the barrel's middle`);
  }
  const heads = clusters(cut(mesh, 0, front - 0.1));
  const head = heads[0] === undefined ? undefined : extent(heads[0]);
  if (head === undefined || heads.length !== 1 || head.v[0] <= 0.6 * height || head.u[1] - head.u[0] >= 0.6 * width) {
    problems.push(`the cut across 10 cm behind the foremost point meets ${describeCut(heads)}, not one head over 60% of the height and narrower than the barrel`);
  }
  const levels = Array.from({ length: 19 }, (_, k) => (k + 1) * 0.05 * height);
  const differ = levels.filter((y) => {
    const band = Array.from({ length: p.length / 3 }, (_, k) => k).filter((k) => Math.abs(at(p, k * 3 + 1) - y) < 0.01 * height);
    if (band.length === 0) return false;
    const side = Math.max(...band.map((k) => at(p, k * 3))) - Math.min(...band.map((k) => at(p, k * 3)));
    const across = Math.max(...band.map((k) => at(p, k * 3 + 2))) - Math.min(...band.map((k) => at(p, k * 3 + 2)));
    return side >= 1.3 * across || across >= 1.3 * side;
  });
  if (differ.length < 0.8 * levels.length) problems.push(`the front and side outlines differ at ${String(differ.length)} of ${String(levels.length)} levels, not four in five`);
  return problems;
}

describe('the horse body', () => {
  for (const [name, pose] of Object.entries(POSES)) {
    it(`reads as a horse in ${name} pose: four legs, one barrel, a neck and a head, its front and side outlines different`, () => {
      const body = horseBody({ joints: horseJoints(pose), lofts: horseLofts(pose) }, 'near');
      expect(horseReadings(body.mesh)).toEqual([]);
    });
  }
});
