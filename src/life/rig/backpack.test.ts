/** In the Great Hall a visitor in a burgundy tee reached for a strap and missed it.
 * Hold the pose fixed even if the group later chooses a different gesture. */
import { Matrix4, Triangle, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { handFrame } from '../body/hand.js';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { makeParts } from '../cast/parts.js';
import { blank } from '../draw/doing.js';
import { bagPart } from '../wear/bags.js';
import { figureOf } from '../wear/figures.js';
import { makeTop } from '../wear/wardrobe.js';
import { Poser } from './pose.js';
import { B, RIGHT_ARM } from './skeleton.js';
import { Rig, SKIN } from './skin.js';

it.each([
  { id: 164, cut: 'teeM' },
  { id: 162, cut: 'shirtM' },
] as const)('rests the fingers on the backpack strap over $cut', ({ id, cut }) => {
  const g = company().members[id]?.guise, name = g?.parts.find((p) => p.startsWith('arms.'));
  if (!g || !name || !g.parts.includes(`bag.backpack.${cut}`)) throw new Error('Missing backpack wearer');
  const { body, weights } = figureOf(FACES[g.face].figure), rig = new Rig(body.figure), shoe = shoeOf(g);
  const strap = bagPart('backpack', body, weights, makeTop(cut).hung)[0], arm = makeParts([name], () => 0).get(name)?.meshes[0];
  if (!strap || !arm) throw new Error('Missing backpack or hand');
  const poser = new Poser(), skin = new Float32Array(SKIN);
  poser.pose(rig, g.build, shoe, g.manner, { ...blank(), stanceA: 'strap', holdA: 1 });
  rig.pose(poser.local, 0, poser.root[1] ?? 0, 0, g.build, skin, 0, shoe);

  // Move the pack with the same bone shares as the renderer.
  const bones = Array.from({ length: SKIN / 12 }, (_, i) => new Matrix4().fromArray([...skin.subarray(i * 12, i * 12 + 12), 0, 0, 0, 1]).transpose());
  const point = new Vector3(), hand = B.hand + RIGHT_ARM, pose = bones[hand];
  if (!pose) throw new Error('Missing hand matrix');
  const points = Array.from({ length: strap.position.length / 3 }, (_, i) => {
    const p = new Vector3();
    for (let j = 4 * i; j < 4 * i + 4; j++) {
      const w = strap.weight[j] ?? 0, m = bones[strap.bone[j] ?? 0];
      if (w > 0 && m) p.addScaledVector(point.fromArray(strap.position, 3 * i).applyMatrix4(m), w / 255);
    }
    return p;
  });
  const at = (i: number): Vector3 => points[strap.index[i] ?? 0] ?? point;
  const frame = handFrame(body, 1), wrist = new Vector3(...frame.wrist), along = new Vector3(...frame.along);
  const face = new Triangle(), hit = new Vector3();
  let gap = Infinity;
  for (let i = 0; i < arm.position.length / 3; i++) {
    if (arm.bone[i * 4] !== hand || arm.weight[i * 4] !== 255) continue;
    point.fromArray(arm.position, 3 * i);
    // Only fingers beyond the knuckles count. A wrist touching a buckle cannot stand in for them.
    if (point.dot(along) - wrist.dot(along) <= 0.115) continue;
    point.applyMatrix4(pose);
    for (let j = 0; j < strap.index.length; j += 3) {
      face.set(at(j), at(j + 1), at(j + 2));
      // Some seams close to an edge. Only triangles with an area have a surface to touch.
      if (face.getArea() <= 1e-12) continue;
      face.closestPointToPoint(point, hit);
      gap = Math.min(gap, hit.distanceTo(point));
    }
  }
  expect(Number.isFinite(gap)).toBe(true);
  expect(gap).toBeLessThan(0.003);
});
