/**
 * Seed 31, both relaxed hands on a lap in chinos. On the steps one knee is up, on the bench they are level.
 * Wrists and knuckles cleared the cloth even when the curled fingertips went over 20 mm through it.
 */
import { BufferAttribute, BufferGeometry, Matrix4 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { expect, it } from 'vitest';
import { GRIPS, hand } from '../body/hand.js';
import { company } from '../cast/company.js';
import { shoeOf } from '../cast/guise.js';
import { makeParts } from '../cast/parts.js';
import { Crowd } from '../crowd.js';
import { blank, doing } from '../draw/doing.js';
import { MeshBuilder, type Mesh } from '../draw/mesh.js';
import { museumPlan } from '../plan.js';
import { figureOf } from '../wear/figures.js';
import { Poser } from './pose.js';
import { Rig, SKIN } from './skin.js';

/** Bend each vertex with the four bone shares sent to the renderer. */
function posed(mesh: Mesh, skin: Float32Array): BufferGeometry {
  const position = new Float32Array(mesh.position.length);
  for (let i = 0, j = 0; i < position.length; i += 3, j += 4) {
    const x = mesh.position[i] ?? 0, y = mesh.position[i + 1] ?? 0, z = mesh.position[i + 2] ?? 0;
    for (let k = j; k < j + 4; k++) {
      const weight = (mesh.weight[k] ?? 0) / 255;
      if (weight === 0) continue;
      for (let c = 0; c < 3; c++) {
        const b = 12 * (mesh.bone[k] ?? 0) + 4 * c;
        const value = x * (skin[b] ?? 0) + y * (skin[b + 1] ?? 0) + z * (skin[b + 2] ?? 0) + (skin[b + 3] ?? 0);
        position[i + c] = (position[i + c] ?? 0) + weight * value;
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  // Building the tree may reorder triangles. Keep the shared mesh in its original order.
  geometry.setIndex(new BufferAttribute(mesh.index.slice(), 1));
  return geometry;
}

it('rests both hands close to the trousers without the fingers cutting through a thigh', () => {
  const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 31);
  const { body, weights } = figureOf('man'), rig = new Rig(body.figure), poser = new Poser(), skin = new Float32Array(SKIN);
  const name = 'bottom.chinosM.low', trousers = makeParts([name], () => 0).get(name)?.meshes[0];
  if (!trousers) throw new Error('Missing near mesh for the chinos');
  const hands = ([0, 1] as const).map((side) => {
    const out = new MeshBuilder();
    hand(out, body, weights, side, GRIPS.relaxed, 0, 1);
    const mesh = out.done();
    // A palm without its nail-bearing fingers cannot reproduce this defect.
    expect(mesh.chart.some((v, i) => i % 2 === 1 && v > 0)).toBe(true);
    return mesh;
  });
  const seen = new Set<string>(), identity = new Matrix4();
  for (const p of crowd.people) {
    const member = members[p.id];
    if (!member || p.sit < 1 || (member.habit !== 'sit' && member.habit !== 'bench')) continue;
    const { guise } = member;
    if (!guise.parts.includes(name) || !guise.parts.some((part) => part.startsWith('arms.man.relaxed.'))) continue;
    const d = doing(p, 0, blank());
    poser.pose(rig, guise.build, shoeOf(guise), guise.manner, { ...d, talk: 0, stanceA: 'lap', holdA: 1, stanceB: undefined, holdB: 0 });
    rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, guise.build, skin, 0);
    const cloth = new MeshBVH(posed(trousers, skin));
    for (const [side, mesh] of hands.entries()) {
      const fingers = posed(mesh, skin), label = `visitor ${String(p.id)}, ${side === 0 ? 'left' : 'right'} hand`;
      fingers.boundsTree = new MeshBVH(fingers);
      expect(cloth.intersectsGeometry(fingers, identity), label).toBe(false);
      // The nearest skin should stay within a finger's breadth of the cloth.
      expect(cloth.closestPointToGeometry(fingers, identity)?.distance ?? Infinity, label).toBeLessThan(0.015);
    }
    seen.add(member.habit);
  }
  expect(seen).toEqual(new Set(['sit', 'bench']));
});
