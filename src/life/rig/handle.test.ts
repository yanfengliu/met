/** At the first step a woman with a tote used to miss the handles by 25 to 60 mm. */
import { Matrix4, Triangle, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { handFrame } from '../body/hand.js';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { makeParts } from '../cast/parts.js';
import { Crowd } from '../crowd.js';
import { blank, doing } from '../draw/doing.js';
import type { Mesh } from '../draw/mesh.js';
import { museumPlan } from '../plan.js';
import { F } from '../sim/person.js';
import { figureOf } from '../wear/figures.js';
import { Poser } from './pose.js';
import { B, RIGHT_ARM } from './skeleton.js';
import { Rig, SKIN } from './skin.js';

const hand = B.hand + RIGHT_ARM;

/** Sample the actual bag cloth in the hand's frame so a hand behind the straps cannot pass. */
function gaps(mesh: Mesh, skin: Float32Array, targets: Vector3[]): number[] {
  const mats = Array.from({ length: SKIN / 12 }, (_, i) => {
    return new Matrix4().fromArray([...skin.subarray(i * 12, i * 12 + 12), 0, 0, 0, 1]).transpose();
  });
  const inverse = mats[hand]?.clone().invert();
  if (!inverse) throw new Error('Missing hand');
  const source = new Vector3();
  const points = Array.from({ length: mesh.position.length / 3 }, (_, i) => {
    const p = new Vector3();
    for (let j = 4 * i; j < 4 * i + 4; j++) {
      const w = mesh.weight[j] ?? 0, m = mats[mesh.bone[j] ?? 0];
      if (w > 0 && m) p.addScaledVector(source.fromArray(mesh.position, 3 * i).applyMatrix4(m), w / 255);
    }
    return p.applyMatrix4(inverse);
  });
  const at = (i: number): Vector3 => points[mesh.index[i] ?? 0] ?? source;
  const face = new Triangle(), hit = new Vector3();
  // Track the two ribbons separately. One tape spanning both ends of the hand
  // cannot cover for a second tape that still lies against the shirt.
  const parent = points.map((_, i) => i);
  const root = (i: number): number => {
    let next = parent[i];
    while (next !== undefined && next !== i) {
      i = next;
      next = parent[i];
    }
    return i;
  };
  const piece = (i: number): number => root(mesh.index[i] ?? 0);
  for (let i = 0; i < mesh.index.length; i += 3) {
    const head = piece(i);
    parent[piece(i + 1)] = head;
    parent[piece(i + 2)] = head;
  }
  const parts = new Map<number, number[]>();
  for (let i = 0; i < mesh.index.length; i += 3) {
    const part = piece(i), closest = parts.get(part) ?? targets.map(() => Infinity);
    face.set(at(i), at(i + 1), at(i + 2));
    targets.forEach((p, j) => {
      closest[j] = Math.min(closest[j] ?? Infinity, face.closestPointToPoint(p, hit).distanceTo(p));
    });
    parts.set(part, closest);
  }
  return [...parts.values()].map((distances) => Math.max(...distances)).sort((a, b) => a - b);
}

it('keeps the tote handles inside the curled hand when the other goes in a pocket', () => {
  const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 1);
  const bags = members.flatMap((m) => m.guise.parts.filter((s) => s.startsWith('bag.tote.')));
  // Each work item fits one garment. Build each tote over its own top.
  const parts = new Map([...new Set(bags)].flatMap((name) => [...makeParts([name], () => 0)]));
  const poser = new Poser(), skin = new Float32Array(SKIN);
  const builds = new Set<number>();
  let pockets = 0;
  for (const p of crowd.people) {
    const g = members[p.id]?.guise, bag = g?.parts.find((s) => s.startsWith('bag.tote.'));
    if (!g || !bag) continue;
    const mesh = parts.get(bag)?.meshes[0], { body } = figureOf(FACES[g.face].figure);
    if (!mesh) throw new Error('Missing tote');
    const rig = new Rig(body.figure), shoe = shoeOf(g), frame = handFrame(body, 1);
    const size = body.figure.name === 'man' ? 1 : 0.9;
    // The cloth must pass through the curl at both ends of the fist, not just skim one fingertip.
    const targets = [-0.022, 0.022].map((t) => new Vector3(...frame.wrist)
      .addScaledVector(new Vector3(...frame.along), 0.087 * size)
      .addScaledVector(new Vector3(...frame.thumb), t * size)
      .addScaledVector(new Vector3(...frame.back), -0.023 * size));
    builds.add(g.build.wide);
    p.stanceA = 'strap';
    p.stanceB = p.can('pocket') ? 'pocket' : undefined;
    p.was[F.holdA] = 1;
    for (const share of p.stanceB ? [0, 0.5, 1] : [0]) {
      p.was[F.holdB] = share;
      const d = doing(p, 0, blank());
      if (share > 0) {
        expect(d.stanceB).toBe('pocket');
        expect(d.holdB).toBe(share);
        pockets++;
      }
      poser.pose(rig, g.build, shoe, g.manner, d);
      rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, g.build, skin, 0, shoe);
      // A tape is about 18 mm across where it folds. Stay within half a tape of each target.
      expect.soft(gaps(mesh, skin, targets)[1] ?? Infinity, bag).toBeLessThan(0.009);
    }
  }
  expect(builds.size).toBeGreaterThan(1);
  expect(pockets).toBeGreaterThan(0);
});
