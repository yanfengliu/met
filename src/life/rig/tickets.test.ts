/**
 * All three visitors using the ticket machines (seed 1). Test the skinned fingertips through the approach, a tap and the pause to read.
 * The old reach put one hand 60 mm into the glass and another 40 mm short. The five millimetres allow for the rounded tips on the near mesh.
 */
import { expect, it } from 'vitest';
import { TICKETS, kioskAt, kioskX } from '../../model/hunt/hall-dims.js';
import { GRIPS, hand } from '../body/hand.js';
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

/** Positive on the visitor's side. Measure only over the printed rectangle. */
function closest(m: Mesh, skin: Float32Array, centre: number): number {
  const { width, height, slope } = TICKETS, length = Math.hypot(1, slope);
  let best = Infinity;
  for (let v = 0; v < m.position.length / 3; v++) {
    const x = m.position[3 * v] ?? 0, y = m.position[3 * v + 1] ?? 0, z = m.position[3 * v + 2] ?? 0;
    let u = -centre, up = -TICKETS.y, out = -TICKETS.z;
    for (let i = 4 * v; i < 4 * v + 4; i++) {
      const weight = (m.weight[i] ?? 0) / 255, j = (m.bone[i] ?? 0) * 12;
      if (weight === 0) continue;
      u += weight * (x * (skin[j] ?? 0) + y * (skin[j + 1] ?? 0) + z * (skin[j + 2] ?? 0) + (skin[j + 3] ?? 0));
      up += weight * (x * (skin[j + 4] ?? 0) + y * (skin[j + 5] ?? 0) + z * (skin[j + 6] ?? 0) + (skin[j + 7] ?? 0));
      out += weight * (x * (skin[j + 8] ?? 0) + y * (skin[j + 9] ?? 0) + z * (skin[j + 10] ?? 0) + (skin[j + 11] ?? 0));
    }
    if (Math.abs(u) <= width / 2 && Math.abs(up - slope * out) <= length * height / 2) best = Math.min(best, (out + slope * up) / length);
  }
  return best;
}

it('touches each working kiosk with a free hand and draws it back between taps', () => {
  const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 1);
  const poser = new Poser(), pose = blank(), skin = new Float32Array(SKIN);
  const visitors = crowd.people.flatMap((person) => {
    const member = members[person.id];
    if (member?.habit !== 'ticket' || member.guise.manner.ticket === undefined) return [];
    const { wearing, guise } = member, { body, weights } = figureOf(FACES[guise.face].figure);
    const name = guise.parts.find((key) => key.startsWith('arms.'))?.split('.')[2];
    const left = wearing.held === 'phone';
    expect(name).toBe(left ? 'tapLeft' : 'tap');
    const shape = new MeshBuilder();
    hand(shape, body, weights, left ? 0 : 1, GRIPS.tap, 0, 1);
    return [{ person, guise, mesh: shape.done(), rig: new Rig(body.figure), shoe: shoeOf(guise) }];
  });
  const pressed = new Set<number>(), reading = new Set<number>();
  let worst = Infinity;
  for (let tick = 0; tick <= 206; tick++) {
    if (tick > 0) crowd.step();
    for (const { person, guise, mesh, rig, shoe } of visitors) {
      if (person.stanceA !== 'touch' && person.stanceB !== 'touch') continue;
      const d = doing(person, 1, pose), k = kioskAt(d.x);
      poser.pose(rig, guise.build, shoe, guise.manner, d);
      rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, guise.build, skin, 0);
      const gap = closest(mesh, skin, kioskX(k));
      worst = Math.min(worst, gap);
      if (gap <= .005) pressed.add(k);
      if (gap > .045 && gap < .1 && (d.stanceA === 'touch' ? d.holdA : d.holdB) === 1) reading.add(k);
    }
  }
  expect(worst).toBeGreaterThanOrEqual(-.001);
  expect(pressed).toEqual(new Set([0, 2, 4]));
  expect(reading).toEqual(pressed);
});
