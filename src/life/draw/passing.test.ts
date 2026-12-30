/** From below on the front steps a sitter looked well over the walker.
 * On a neighbouring tread another looked down through their knees. Test
 * both the simulated target and each pupil after the seated lean.
 */
import { Matrix4, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { headFrame } from '../body/head.js';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { Crowd } from '../crowd.js';
import { Meeting } from '../meeting.js';
import { museumPlan, OUTSIDE } from '../plan.js';
import { Poser } from '../rig/pose.js';
import { B } from '../rig/skeleton.js';
import { Rig } from '../rig/skin.js';
import { figureOf } from '../wear/figures.js';
import { blank, doing } from './doing.js';
import { follow, writeEyes } from './eyes.js';
import { LIVE, ROW } from './material.js';

it.each([
  { id: 1, x: 8.35, z: 15.6 },
  { id: 14, x: -12.35, z: 15.98 },
])('visitor $id meets the walker on a different tread', ({ id, x, z }) => {
  const plan = museumPlan(), { members, parties } = company(), floor = plan.floors[OUTSIDE];
  const crowd = new Crowd(plan, parties, 31), meeting = new Meeting(plan);
  const person = crowd.people[id], member = members[id];
  if (!floor || !person || !member) throw Error('Missing seat');
  const walker = new Vector3(x, floor.height(x, z) + 1.6, z);
  for (let i = 0; i < 61; i++) {
    crowd.step(meeting.who);
    meeting.look(crowd.ticks, walker);
  }
  expect(person.sit).toBe(1);
  expect(person.glance).toBeGreaterThan(0.5);
  const pitch = Math.atan2(walker.y - person.eye, Math.hypot(x - person.x, z - person.z));
  expect(Math.abs(person.lookPitch + person.gazeY - pitch)).toBeLessThan(0.01);

  const { guise } = member, { figure } = FACES[guise.face], { body } = figureOf(figure);
  const rig = new Rig(body.figure), poser = new Poser(), shoe = shoeOf(guise), rigs: Rig[] = [];
  rigs[id] = rig;
  const bones = new Float32Array(ROW * members.length), row = ROW * id, at = row + LIVE * 4;
  const gaze = (share: number): number[] => {
    const d = doing(person, share, blank());
    poser.pose(rig, guise.build, shoe, guise.manner, d);
    rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, guise.build, bones, row, shoe);
    bones[at + 4] = writeEyes(bones, at, bones, row, d, figure, (crowd.ticks + share) / 60, id, member.wearing.held);
    follow(bones, person, rigs, new Uint8Array(members.length), share);
    return [bones[at] ?? NaN, bones[at + 1] ?? NaN, bones[at + 4] ?? NaN];
  };
  const first = gaze(1), head = row + B.head * 12;
  const pose = new Matrix4().fromArray([...bones.subarray(head, head + 12), 0, 0, 0, 1]).transpose();
  const { eyes, scale } = headFrame(body);
  for (const side of [-1, 1]) {
    const origin = new Vector3(...eyes).add(new Vector3(side * 0.0315 * scale, 0, 0.056 * scale)).applyMatrix4(pose);
    const u = ((first[0] ?? NaN) - side * (first[2] ?? NaN)) / 12, v = (first[1] ?? NaN) / 12;
    const ray = new Vector3(u, v, Math.sqrt(1 - u * u - v * v)).transformDirection(pose);
    const target = walker.clone().sub(origin);
    expect(ray.angleTo(target)).toBeLessThan(Math.atan2(0.06, target.length()));
  }
  // Recording a new camera position on hold must not change a past pose.
  crowd.step(meeting.who);
  const held = gaze(1);
  meeting.look(crowd.ticks, walker.clone().add(new Vector3(0.1, 0.2, 0)));
  expect(gaze(0)).toEqual(first);
  expect(gaze(1)).toEqual(held);

  crowd.reset(31);
  expect(person.watching).toEqual({ x: 0, y: 0, z: 0, amount: 0 });
  expect(person.watched).toEqual(person.watching);
});
