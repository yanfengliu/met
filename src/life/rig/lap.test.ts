/** Everyone who sits on the steps, as they are drawn: where their hands lie, and how they go from one place to another. */
import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { Crowd } from '../crowd.js';
import { blank, doing } from '../draw/doing.js';
import { museumPlan } from '../plan.js';
import { figureOf } from '../wear/figures.js';
import { Poser } from './pose.js';
import { B, RIGHT_ARM, RIGHT_LEG } from './skeleton.js';
import { Rig, SKIN } from './skin.js';

describe('seated people', () => {
  // Poses from the steps at seed 1 step 1100, seed 31 step 3046 and seed 1 step 898.
  // Each ankle is [x, y, z, yaw] relative to the seat, rounded to centimetres and hundredths of a radian.
  it.each([
    { id: 21, yaw: -0.29, lookYaw: 0.24, left: [-0.06, -0.23, 0.64, -0.09], right: [-0.15, -0.06, 0.24, -0.41], stanceA: 'leanBack', holdA: 0.53, stanceB: 'elbows', holdB: 0.47 },
    { id: 8, yaw: -0.13, lookYaw: 1.03, left: [0.03, -0.23, 0.67, 0.07], right: [-0.13, -0.07, 0.28, -0.25], stanceA: 'elbows', holdA: 1, stanceB: 'leanBack', holdB: 0.44 },
    { id: 27, yaw: 0.43, lookYaw: 1.53, left: [0.14, -0.08, 0.27, 0.39], right: [-0.01, -0.08, 0.23, 0.24], stanceA: 'elbows', holdA: 1, stanceB: undefined, holdB: 0 },
  ] as const)('avoids folding the elbow and wrist too far over a raised knee, visitor $id', ({ id, left, right, ...stance }) => {
    const guise = company().members[id]?.guise;
    if (!guise) throw new Error('Missing sitter');
    const rig = new Rig(figureOf(FACES[guise.face].figure).body.figure), poser = new Poser(), pose = { ...blank(), sit: 1, ...stance };
    for (const side of [0, 1] as const) {
      const [x, y, z, yaw] = side === 0 ? left : right;
      Object.assign(pose.ankles[side], { x, y, z, yaw });
    }
    poser.pose(rig, guise.build, shoeOf(guise), guise.manner, pose);
    rig.pose(poser.local, 0, poser.root[1] ?? 0, 0, guise.build, new Float32Array(SKIN), 0);
    const at = (j: number): Vector3 => new Vector3().fromArray(rig.p, 3 * (j + RIGHT_ARM));
    const upper = at(B.forearm).sub(at(B.arm)), fore = at(B.hand).sub(at(B.forearm));
    // The right hand points down its negative X. In these poses folding past
    // 135 degrees at the elbow or 60 at the wrist can turn the skin inside out.
    const hand = new Vector3(-1, 0, 0).applyQuaternion(new Quaternion().fromArray(rig.q, 4 * (B.hand + RIGHT_ARM)));
    expect.soft(upper.angleTo(fore)).toBeLessThan(3 * Math.PI / 4);
    expect.soft(fore.angleTo(hand)).toBeLessThan(Math.PI / 3);
  });

  it('keep wrists and knuckles out of their thighs, rest them close over the cloth, and move them without a jump', () => {
    const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 7), poser = new Poser(), pose = blank(), skin = new Float32Array(SKIN);
    const rigs = { man: new Rig(figureOf('man').body.figure), woman: new Rig(figureOf('woman').body.figure) }, tracks = members.map((): number[][] => []);
    let deepest = 0, highest = 0, jerk = 0, resting = 0;
    for (let tick = 0; tick < 60 * 15; tick++) {
      crowd.step();
      for (const p of crowd.people) {
        const member = members[p.id], track = tracks[p.id];
        if (member === undefined || track === undefined) continue;
        if (p.sit < 1) {
          track.length = 0;
          continue;
        }
        const { guise } = member, rig = rigs[FACES[guise.face].figure], { size } = guise.build, d = doing(p, 1, pose);
        poser.pose(rig, guise.build, shoeOf(guise), guise.manner, d);
        rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, guise.build, skin, 0);
        const joint = (j: number): number[] => Array.from(rig.p.subarray(j * 3, j * 3 + 3)), now: number[] = [];
        for (const k of [0, 1]) {
          const arm = k * RIGHT_ARM, wrist = joint(B.hand + arm), [x = 0, y = 0, z = 0, w = 0] = rig.q.subarray((B.hand + arm) * 4, (B.hand + arm) * 4 + 4), way = k === 0 ? 1 : -1;
          // The hand points along its X, and the other way on the right.
          const ahead = [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)], knuckles = wrist.map((v, c) => v + (ahead[c] ?? 0) * way * 0.085 * size);
          now.push(...wrist);
          let near = Infinity;
          for (const leg of [0, RIGHT_LEG]) {
            const hip = joint(B.thigh + leg), along = joint(B.shin + leg).map((v, c) => v - (hip[c] ?? 0)), long = along.reduce((sum, v) => sum + v * v, 0);
            for (const point of [wrist, knuckles]) {
              const to = point.map((v, c) => v - (hip[c] ?? 0)), u = to.reduce((sum, v, c) => sum + v * (along[c] ?? 0), 0) / long, clear = Math.hypot(...to.map((v, c) => v - u * (along[c] ?? 0))) - (guise.manner.lap[0] + (guise.manner.lap[1] - guise.manner.lap[0]) * u);
              if (u > 0.2 && u < 1) deepest = Math.max(deepest, -clear);
              if (point === wrist) near = Math.min(near, clear);
            }
          }
          if (p.stanceA === 'lap' && p.holdA === 1 && p.holdB === 0 && !p.talking && p.talk === 0) {
            resting++;
            highest = Math.max(highest, near);
          }
        }
        const [before, last] = track;
        if (before !== undefined && last !== undefined) for (const k of [0, 3]) jerk = Math.max(jerk, Math.hypot(...[0, 1, 2].map((c) => (now[k + c] ?? 0) - 2 * (last[k + c] ?? 0) + (before[k + c] ?? 0))));
        track.push(now);
        if (track.length > 2) track.shift();
      }
    }
    expect(resting).toBeGreaterThan(500);
    expect(deepest).toBeLessThan(0.015);
    expect(highest).toBeLessThan(0.08);
    // In a sixtieth of a second, each sixtieth.
    expect(jerk).toBeLessThan(0.035);
  });
});
