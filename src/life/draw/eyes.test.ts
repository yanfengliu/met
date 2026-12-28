/** The direction in which the drawn pupils turn should meet the displayed surface in the posed hand. */
import { Box3, Matrix4, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { headFrame } from '../body/head.js';
import { handFrame } from '../body/hand.js';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { Crowd } from '../crowd.js';
import { museumPlan } from '../plan.js';
import { Poser } from '../rig/pose.js';
import { B, RIGHT_ARM } from '../rig/skeleton.js';
import { Rig, SKIN } from '../rig/skin.js';
import { figureOf } from '../wear/figures.js';
import { heldPart } from '../wear/held.js';
import { blank, doing } from './doing.js';
import { writeEyes } from './eyes.js';

function matrix(skin: Float32Array, b: number): Matrix4 {
  return new Matrix4().fromArray([...skin.subarray(b * 12, b * 12 + 12), 0, 0, 0, 1]).transpose();
}

it('reads the raised phone on the steps and follows the subject when turning the camera', () => {
  const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 31);
  for (let i = 0; i < 381; i++) crowd.step();
  const poser = new Poser(), bones = new Float32Array(SKIN), live = new Float32Array(4);
  for (const [id, stance, yaw, pitch] of [
    [26, 'phone', 0, -0.533], [3, 'phoneTwo', 0, -0.533], [102, 'phoneTwo', 0, -0.533],
    [85, 'photo', 0, 0.37], [144, 'photo', -0.94, 0.27], [145, 'photo', 0.94, 0.45],
  ] as const) {
    const member = members[id], p = crowd.people[id];
    if (member?.wearing.held !== 'phone' || !p) throw new Error('Missing reader');
    const g = member.guise, f = FACES[g.face].figure, { body } = figureOf(f);
    const rig = new Rig(body.figure), d = doing(p, 1, blank());
    Object.assign(d, { stanceA: stance, holdA: 1, stanceB: undefined, holdB: 0, lookYaw: yaw, lookPitch: pitch, gazeX: yaw * 0.16 / 0.84, gazeY: pitch * 0.14 / 0.86 });
    poser.pose(rig, g.build, shoeOf(g), g.manner, d);
    rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, g.build, bones, 0);
    const head = matrix(bones, B.head), hand = matrix(bones, B.hand + RIGHT_ARM);
    const { eyes, scale } = headFrame(body), mesh = heldPart('phone', body)[0];
    if (!mesh) throw new Error('Missing display');
    const target = new Box3().setFromArray(mesh.position).getCenter(new Vector3()).applyMatrix4(hand);
    const normal = new Vector3().fromArray(handFrame(body, 1).back).transformDirection(hand);
    const mid = new Vector3().fromArray(eyes).add(new Vector3(0, 0, 0.056 * scale)).applyMatrix4(head);
    const ray = target.clone().sub(mid);
    expect(ray.length()).toBeGreaterThan(0.16);
    expect(ray.length()).toBeLessThan(0.5);
    expect(ray.angleTo(normal), 'angle ' + String(id)).toBeLessThan(0.38);
    if (stance === 'photo') {
      const yawTo = d.yaw + yaw / 0.84, elevation = pitch / 0.86;
      const subject = new Vector3(Math.sin(yawTo) * Math.cos(elevation), Math.sin(elevation), Math.cos(yawTo) * Math.cos(elevation));
      expect(normal.angleTo(subject), 'subject ' + String(id)).toBeLessThan(0.02);
    }
    const convergence = writeEyes(live, 0, bones, 0, d, f, 381 / 60, id, 'phone');
    expect(convergence).toBeGreaterThan(0.6);
    // Test each eye separately. A 3.5-degree error at 40 cm would miss the middle by 24 mm.
    for (const side of [-1, 1]) {
      const origin = new Vector3().fromArray(eyes).add(new Vector3(side * 0.0315 * scale, 0, 0.056 * scale)).applyMatrix4(head);
      const x = ((live[0] ?? 0) - side * convergence) / 12, y = (live[1] ?? 0) / 12;
      const look = new Vector3(x, y, Math.sqrt(1 - x * x - y * y)).transformDirection(head);
      expect(look.angleTo(target.clone().sub(origin)), stance + ' ' + String(id)).toBeLessThan(0.061);
    }
  }
});

it('looks up at the approaching visitor and leaves other poses free to look around', () => {
  const d = blank(), skin = new Float32Array(SKIN), live = new Float32Array(4);
  d.stanceA = 'phone';
  d.holdA = 1;
  d.lookPitch = 0.1;
  d.gazeX = 0.14;
  d.gazeY = -0.06;
  for (const held of ['phone', 'cup', undefined] as const) {
    expect(writeEyes(live, 0, skin, 0, d, 'woman', 13, 8, held)).toBe(0);
    expect(live[0]).toBeCloseTo(12 * Math.sin(0.14));
    expect(live[1]).toBeCloseTo(12 * Math.sin(-0.06));
  }
});
