/**
 * All three visitors using the ticket machines (seed 1). Test the skinned fingertips through the approach, a tap and the pause to read.
 * The old reach put one hand 60 mm into the glass and another 40 mm short. The coarse fist fell 30 mm short even when the near index touched.
 */
import { expect, it } from 'vitest';
import { TICKETS, kioskAt, kioskX } from '../../model/hunt/hall-dims.js';
import { SCREEN } from '../../model/hunt/hall-print.js';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { makeParts } from '../cast/parts.js';
import { Crowd } from '../crowd.js';
import { blank, doing } from '../draw/doing.js';
import type { Mesh } from '../draw/mesh.js';
import { showReaches } from '../draw/tickets.js';
import { museumPlan } from '../plan.js';
import { figureOf } from '../wear/figures.js';
import { Poser } from './pose.js';
import { B, RIGHT_ARM } from './skeleton.js';
import { Rig, SKIN } from './skin.js';

/** Positive on the visitor's side. Measure only over the printed rectangle. */
function closest(m: Mesh, skin: Float32Array, centre: number): { gap: number; x: number; y: number; bone: number } {
  const { width, height, slope } = TICKETS, length = Math.hypot(1, slope);
  let gap = Infinity, across = NaN, above = NaN, bone = -1;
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
    const rise = up - slope * out;
    if (Math.abs(u) > width / 2 || Math.abs(rise) > length * height / 2) continue;
    const distance = (out + slope * up) / length;
    if (distance < gap) {
      gap = distance;
      bone = m.bone[4 * v] ?? -1;
      across = u;
      above = rise / length;
    }
  }
  // Fittings.board in hall-print.ts leaves one pixel at each edge. The sheet runs down from the top.
  return { gap, bone, x: SCREEN.w / 2 + across * (SCREEN.w - 2) / width, y: SCREEN.h / 2 - above * (SCREEN.h - 2) / height };
}

it('taps the lit Get tickets button at each working kiosk with a free hand and draws it back between taps', () => {
  const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 1);
  const poser = new Poser(), pose = blank(), skin = new Float32Array(SKIN);
  const made = new Map<string, readonly Mesh[]>();
  const visitors = crowd.people.flatMap((person) => {
    const member = members[person.id];
    if (member?.habit !== 'ticket' || member.guise.manner.ticket === undefined) return [];
    const { wearing, guise } = member, { body } = figureOf(FACES[guise.face].figure);
    const name = guise.parts.find((key) => key.startsWith('arms.'));
    if (!name) throw new Error('Missing arms');
    const left = wearing.held === 'phone';
    expect(name.split('.')[2]).toBe(left ? 'tapLeft' : 'tap');
    return [{ person, guise, name, free: B.hand + (left ? 0 : RIGHT_ARM), rig: new Rig(body.figure), shoe: shoeOf(guise) }];
  });
  const levels = [1, 2, 4].map(stride => ({ stride, pressed: new Set<number>(), reading: new Set<number>() }));
  const screens = new Float32Array(2 * TICKETS.count);
  let worst = Infinity;
  for (let tick = 0; tick <= 206; tick++) {
    if (tick > 0) crowd.step();
    showReaches(crowd.people, 1, screens);
    for (const { person, guise, name, free, rig, shoe } of visitors) {
      if (person.stanceA !== 'touch' && person.stanceB !== 'touch') continue;
      // Build each pair just once, through the same worker path as the scene.
      const meshes = made.get(name) ?? makeParts([name], () => 0).get(name)?.meshes;
      if (!meshes) throw new Error('Missing ticket meshes');
      made.set(name, meshes);
      const d = doing(person, 1, pose), k = kioskAt(d.x);
      poser.pose(rig, guise.build, shoe, guise.manner, d);
      rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, guise.build, skin, 0);
      for (const [level, { stride, pressed, reading }] of levels.entries()) {
        const mesh = meshes[level];
        if (!mesh) throw new Error('Missing ticket hand detail');
        const { gap, x, y, bone } = closest(mesh, skin, kioskX(k));
        worst = Math.min(worst, gap);
        const light = screens[2 * k + 1] ?? 0;
        if (gap <= .005 || light > 0) {
          const frame = `kiosk ${String(k)}, tick ${String(tick)}, stride ${String(stride)}, pixel (${x.toFixed(1)}, ${y.toFixed(1)})`;
          expect(bone, frame).toBe(free);
          expect(x > 22 && x < SCREEN.w - 22 && y > 237 && y < 293, frame).toBe(true);
          expect(screens[2 * k], frame).toBe(1);
          expect(light, frame).toBeGreaterThan(0);
          // The button fades in over the last 6 mm. Allow 1 mm for the rounded fingertip.
          expect(Math.abs(gap - .006 * (1 - light)), frame).toBeLessThanOrEqual(.001);
        }
        if (gap <= .005) pressed.add(k);
        if (gap > .045 && gap < .1 && (d.stanceA === 'touch' ? d.holdA : d.holdB) === 1) reading.add(k);
      }
    }
  }
  expect(worst).toBeGreaterThanOrEqual(-.001);
  for (const { pressed, reading } of levels) {
    expect(pressed).toEqual(new Set([0, 2, 4]));
    expect(reading).toEqual(pressed);
  }
});
