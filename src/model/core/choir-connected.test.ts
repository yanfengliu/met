/**
 * The Valladolid choir screen holds together (docs/learning/gate-proofs.md, "A rebuilt ornament's joints can float with every gate green"): the parts of
 * the screen (src/model/core/choir-screen.ts), each drawn by hand from measured heights, joined wherever two lie within 8 mm by the exact distance
 * between them (three-mesh-bvh `closestPointToGeometry`), form one group, and that group stands on the hall floor. One mesh holds many parts, so each
 * mesh is read apart first: a part is the triangles that share corners, corners being shared where they lie within a hundredth of a millimetre.
 * Bound: parts within 8 mm count as joined, so a gap under 8 mm passes; a part joins by its nearest point, so one touching by a corner counts as one
 * resting on a face; the floor is the hall floor's level (`L1`) under the lowest part, not the floor step; only the screen's own pieces are read, by
 * their artwork tag, not the hall's banners, tapestries and lamps, which the same step builds.
 */
import { Box3, BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import type { HitPointInfo } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import { FIT_OUT } from '../collection/fit-out.js';
import { L1 } from './constants.js';
import { medievalHallSteps } from './index.js';

/** Parts nearer than this are joined (metres): the ornament laid on a face stands up to 7 mm before it, so that the depth buffer keeps the two apart. */
const TOUCH = 0.008;
const STEP = 'medieval-hall-choir-screen';

interface Part {
  readonly name: string;
  readonly geometry: BufferGeometry;
  readonly box: Box3;
  readonly bvh: MeshBVH;
}

const hitInfo = (): HitPointInfo => ({ point: new Vector3(), distance: 0, faceIndex: 0 });
const span = (box: Box3): string => (['x', 'y', 'z'] as const).map((a) => `${a} ${box.min[a].toFixed(3)}..${box.max[a].toFixed(3)}`).join(', ');

/** Groups of numbers that `join` ties together. */
class Groups {
  private readonly up: number[];
  constructor(count: number) { this.up = Array.from({ length: count }, (_, i) => i); }
  root(i: number): number {
    let r = i;
    while ((this.up[r] ?? r) !== r) r = this.up[r] ?? r;
    this.up[i] = r;
    return r;
  }
  join(i: number, j: number): void { this.up[this.root(i)] = this.root(j); }
}

/** A mesh's parts, in the world. */
function partsOf(name: string, source: BufferGeometry, matrix: Matrix4): Part[] {
  const whole = source.clone().applyMatrix4(matrix);
  const p = whole.getAttribute('position');
  const index = whole.getIndex() ?? new BufferAttribute(Uint32Array.from({ length: p.count }, (_, k) => k), 1);
  const corners = new Map<string, number>();
  const corner = Array.from({ length: p.count }, (_, k) => {
    const key = [p.getX(k), p.getY(k), p.getZ(k)].map((v) => Math.round(v * 1e5)).join(' ');
    const known = corners.get(key);
    if (known === undefined) corners.set(key, k);
    return known ?? k;
  });
  const groups = new Groups(p.count);
  for (let k = 0; k < index.count; k += 3) {
    groups.join(corner[index.getX(k)] ?? 0, corner[index.getX(k + 1)] ?? 0);
    groups.join(corner[index.getX(k)] ?? 0, corner[index.getX(k + 2)] ?? 0);
  }
  const faces = new Map<number, number[]>();
  for (let k = 0; k < index.count; k += 3) {
    const root = groups.root(corner[index.getX(k)] ?? 0);
    const own = faces.get(root) ?? [];
    own.push(index.getX(k), index.getX(k + 1), index.getX(k + 2));
    faces.set(root, own);
  }
  return [...faces.values()].map((own) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(Float32Array.from(own.flatMap((k) => [p.getX(k), p.getY(k), p.getZ(k)])), 3));
    geometry.setIndex(own.map((_, k) => k));
    geometry.computeBoundingBox();
    return { name, geometry, box: (geometry.boundingBox ?? new Box3()).clone(), bvh: new MeshBVH(geometry) };
  });
}

describe('the Valladolid choir screen', () => {
  it('is one group of parts, each within 8 mm of another, standing on the hall floor', () => {
    const step = medievalHallSteps.find((s) => s.id === STEP);
    if (step === undefined) throw new Error(`No core step has the id "${STEP}"; the choir screen is built by src/model/core/later.ts.`);
    const pieces = collectStep(step).pieces.filter((p) => p.tag?.kind === 'artwork' && p.tag.id === String(FIT_OUT.choirScreen));
    expect(pieces.length, "the step's pieces tagged as the screen's").toBeGreaterThan(0);
    const parts = pieces.flatMap((p) => partsOf(p.material.name, p.geometry, p.matrix));
    const groups = new Groups(parts.length);
    const same = new Matrix4();
    const [near, far] = [hitInfo(), hitInfo()];
    parts.forEach((a, i) => {
      const reach = a.box.clone().expandByScalar(TOUCH);
      for (let j = i + 1; j < parts.length; j += 1) {
        const b = parts[j];
        if (b === undefined || !reach.intersectsBox(b.box) || groups.root(i) === groups.root(j)) continue;
        // The threshold only prunes the search by bounds: a nearest pair farther than it can still come back, so its distance is read.
        const hit = a.bvh.closestPointToGeometry(b.geometry, same, near, far, 0, TOUCH);
        if (hit !== null && hit.distance <= TOUCH) groups.join(i, j);
      }
    });
    const together = new Map<number, Part[]>();
    parts.forEach((p, i) => { together.set(groups.root(i), [...(together.get(groups.root(i)) ?? []), p]); });
    const sorted = [...together.values()].sort((g, h) => h.length - g.length);
    const apart = sorted.slice(1).map((g) => g.map((p) => `${p.name} at ${span(p.box)}`).join('; '));
    expect(apart, `${String(sorted.length)} groups of the screen's ${String(parts.length)} parts; each listed group is nearer than 8 mm to no other part: move it onto what carries it`).toEqual([]);
    const lowest = Math.min(...parts.map((p) => p.box.min.y));
    expect(lowest - L1, `the screen's lowest point stands ${(lowest - L1).toFixed(4)} m from the hall floor's level`).toBeCloseTo(0, 3);
  });
});
