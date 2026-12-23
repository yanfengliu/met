/** Everyone who sits on the steps, as they are drawn: where their hands lie, and how they go from one place to another. */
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
