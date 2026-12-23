/** The drawn body against the simulation's plan: a foot stays where it was set, whatever the hips and the knee above it do. */
import { describe, expect, it } from 'vitest';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { Crowd } from '../crowd.js';
import { blank, doing } from '../draw/doing.js';
import { museumPlan } from '../plan.js';
import { figureOf } from '../wear/figures.js';
import { Poser } from './pose.js';
import { B, RIGHT_LEG, bound } from './skeleton.js';
import type { V3 } from './skeleton.js';
import { Rig, SKIN } from './skin.js';

describe('everyone as they are drawn', () => {
  it('keeps each planted foot within 15 mm of where it came down, and the hips from jumping', () => {
    const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 3), poser = new Poser(), pose = blank(), skin = new Float32Array(SKIN);
    const figures = { man: figureOf('man').body.figure, woman: figureOf('woman').body.figure }, rigs = { man: new Rig(figures.man), woman: new Rig(figures.woman) };
    /** Where a place in the build pose has come to, by one bone's matrix. */
    const moved = (bone: number, p: V3): V3 => [0, 1, 2].map((r) => [0, 1, 2, 3].reduce((sum, c) => sum + (skin[bone * 12 + r * 4 + c] ?? 0) * (c === 3 ? 1 : (p[c] ?? 0)), 0)) as unknown as V3;
    const from = members.map(() => [{ at: [0, 0, 0] as V3, on: '' }, { at: [0, 0, 0] as V3, on: '' }]), hips = members.map(() => NaN);
    let slide = 0, sunk = 0, steps = 0, jump = 0;
    for (let tick = 0; tick < 60 * 12; tick++) {
      crowd.step();
      for (const p of crowd.people) {
        const member = members[p.id];
        if (member === undefined) continue;
        const { guise } = member, kind = FACES[guise.face].figure, rig = rigs[kind], shoe = shoeOf(guise), ankles = bound(figures[kind]).p, { size } = guise.build;
        poser.pose(rig, guise.build, shoe, guise.manner, doing(p, 1, pose));
        rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, guise.build, skin, 0);
        const high = (poser.root[1] ?? 0) - pose.y, last = hips[p.id] ?? NaN;
        if (p.sit === 0 && Math.abs(high - last) > jump) jump = Math.abs(high - last);
        hips[p.id] = high;
        for (const k of [0, 1] as const) {
          const bone = B.foot + k * RIGHT_LEG, [x = 0, y = 0, z = 0] = ankles[bone] ?? [], foot = p.feet.foot[k], heel = p.feet.ankle[k].pitch > 0, was = from[p.id]?.[k];
          // It turns on its heel until the sole is down, then on its ball.
          const on = foot.cycle >= p.feet.duty ? '' : heel ? 'heel' : 'ball', at = moved(bone, [x, y - shoe.high / size, z + (heel ? -shoe.heel : shoe.ball) / size]);
          if (was === undefined) continue;
          if (on !== '' && on === was.on) {
            slide = Math.max(slide, Math.hypot(at[0] - was.at[0], at[2] - was.at[2]));
            sunk = Math.max(sunk, Math.abs(at[1] - foot.from.y));
          } else {
            if (on === 'heel') steps++;
            Object.assign(was, { at, on });
          }
        }
      }
    }
    expect(steps).toBeGreaterThan(200);
    expect(slide).toBeLessThan(0.015);
    expect(sunk).toBeLessThan(0.015);
    // In a sixtieth of a second; an ordinary step takes 9 mm.
    expect(jump).toBeLessThan(0.025);
  });
});
