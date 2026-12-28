/** On a step or bench, check both the wrist position and the skin while a hand turns over. */
import { expect, it } from 'vitest';
import { GRIPS, SUPPORT, hand } from '../body/hand.js';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { Crowd } from '../crowd.js';
import { blank, doing } from '../draw/doing.js';
import { MeshBuilder, type Mesh } from '../draw/mesh.js';
import { museumPlan } from '../plan.js';
import { figureOf } from '../wear/figures.js';
import { Poser } from './pose.js';
import { Rig, SKIN } from './skin.js';

/** Lowest point in the high-detail skin relative to the seat. */
function clearance(mesh: Mesh, skin: Float32Array, seat: number): number {
  let lowest = Infinity;
  for (let i = 0, j = 0; i < mesh.position.length; i += 3, j += 4) {
    const x = mesh.position[i] ?? 0, y = mesh.position[i + 1] ?? 0, z = mesh.position[i + 2] ?? 0;
    let h = -seat;
    for (let k = j; k < j + 4; k++) {
      const b = 12 * (mesh.bone[k] ?? 0) + 4;
      h += ((mesh.weight[k] ?? 0) / 255) * (x * (skin[b] ?? 0) + y * (skin[b + 1] ?? 0) + z * (skin[b + 2] ?? 0) + (skin[b + 3] ?? 0));
    }
    lowest = Math.min(lowest, h);
  }
  return lowest;
}

it('rests the free hand beside the phone reader and clears the stone on the way back to the lap', () => {
  const { parties, members } = company(), crowd = new Crowd(museumPlan(), parties, 31);
  const poser = new Poser(), skin = new Float32Array(SKIN), tested = new Set<string>();
  for (const p of crowd.people) {
    const member = members[p.id];
    if (!member || p.sit < 1 || member.habit !== 'sit') continue;
    const { guise } = member, name = FACES[guise.face].figure;
    if (tested.has(name)) continue;
    const { body, weights } = figureOf(name), rig = new Rig(body.figure), d = doing(p, 0, blank());
    for (const stance of ['phone', 'leanBack'] as const) {
      const left = new MeshBuilder();
      hand(left, body, weights, 0, stance === 'phone' ? SUPPORT : GRIPS.relaxed, 0, 1);
      const mesh = left.done();
      let lowest = Infinity;
      for (let k = 0; k <= 30; k++) {
        poser.pose(rig, guise.build, shoeOf(guise), guise.manner, { ...d, talk: 0, stanceA: stance, holdA: 1, stanceB: 'lap', holdB: k / 30 });
        rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, guise.build, skin, 0);
        const gap = clearance(mesh, skin, d.seat);
        lowest = Math.min(lowest, gap);
        // The rounded fingertips of a supporting hand come within a centimetre of the tread.
        if (k === 0) expect(Math.abs(gap)).toBeLessThan(0.01);
      }
      expect(lowest).toBeGreaterThan(-0.005);
    }
    tested.add(name);
  }
  expect(tested).toEqual(new Set(['man', 'woman']));
});

it('keeps the curled right thumb of a backpack wearer clear of the bench as they lean back', () => {
  const { parties, members } = company(), crowd = new Crowd(museumPlan(), parties, 31);
  const poser = new Poser(), skin = new Float32Array(SKIN), tested = new Set<string>();
  for (const p of crowd.people) {
    const member = members[p.id];
    if (!member || p.sit < 1 || member.habit !== 'bench') continue;
    const { guise } = member, name = FACES[guise.face].figure;
    if (!guise.parts.some((item) => item.startsWith('arms.') && item.includes('.round.'))) continue;
    const { body, weights } = figureOf(name), rig = new Rig(body.figure), right = new MeshBuilder();
    hand(right, body, weights, 1, GRIPS.round, 0, 1);
    const mesh = right.done(), d = doing(p, 0, blank());
    for (let k = 0; k <= 30; k++) {
      poser.pose(rig, guise.build, shoeOf(guise), guise.manner, { ...d, talk: 0, stanceA: 'lap', holdA: 1, stanceB: 'leanBack', holdB: k / 30 });
      rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, guise.build, skin, 0);
      const gap = clearance(mesh, skin, d.seat);
      expect(gap).toBeGreaterThan(-0.005);
      if (k === 30) expect(gap).toBeLessThan(0.01);
    }
    tested.add(name);
  }
  expect(tested).toEqual(new Set(['man', 'woman']));
});
