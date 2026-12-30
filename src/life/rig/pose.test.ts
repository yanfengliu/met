/** The drawn body against the simulation's plan: a foot stays where it was set, whatever the hips and the knee above it do. */
import { describe, expect, it } from 'vitest';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { Crowd } from '../crowd.js';
import { blank, doing } from '../draw/doing.js';
import { museumPlan } from '../plan.js';
import { figureOf } from '../wear/figures.js';
import { PLAIN_MANNER, Poser } from './pose.js';
import { B, RIGHT_LEG, bound } from './skeleton.js';
import type { V3 } from './skeleton.js';
import { MEDIUM, Rig, SKIN } from './skin.js';

/** Where a place in the build pose has come to, by one bone's matrix. */
function moved(skin: Float32Array, bone: number, [x, y, z]: V3): V3 {
  const row = (o: number): number => x * (skin[o] ?? 0) + y * (skin[o + 1] ?? 0) + z * (skin[o + 2] ?? 0) + (skin[o + 3] ?? 0);
  return [row(bone * 12), row(bone * 12 + 4), row(bone * 12 + 8)];
}

describe('everyone as they are drawn', () => {
  it('starts a clasp from the current arm pose even when a fold is still ending', () => {
    // Visitor 148, seed 31 at tick 2370. A new stance at zero weight
    // squared the unfinished fold in the other slot and moved a wrist 72 mm.
    const g = company().members[148]?.guise;
    if (!g) throw new Error('Missing visitor');
    const rig = new Rig(figureOf(FACES[g.face].figure).body.figure), poser = new Poser(), shoe = shoeOf(g);
    type Slot = 'front' | 'behind' | 'folded' | 'hip' | undefined;
    const turns = (stanceA: Slot, holdA: number, stanceB: Slot, holdB: number): Float32Array => {
      poser.pose(rig, g.build, shoe, g.manner, { ...blank(), stanceA, holdA, stanceB, holdB, walk: 0.65, amount: 0.7 });
      return poser.local.slice();
    };
    for (const [a, b] of [['front', 'folded'], ['folded', 'front'], ['behind', 'front'], ['front', 'behind'], ['hip', 'behind']] as const) {
      for (const weight of [0.184695, 0.58, 1]) {
        expect(turns(a, 0, b, weight), a + ' starts during ' + b).toEqual(turns(undefined, 0, b, weight));
        expect(turns(a, weight, b, 0), b + ' starts during ' + a).toEqual(turns(a, weight, undefined, 0));
      }
    }
  });

  it('keeps the coat on the left forearm as the right hand comes up to a ticket machine', () => {
    const { parties } = company(), crowd = new Crowd(museumPlan(), parties);
    const p = crowd.people.find((person) => person.holds === 'coat');
    if (p === undefined) throw new Error('No coat carrier');
    p.stanceA = 'touch';
    p.holdA = 1;
    p.record();
    expect(doing(p, 0.5, blank())).toMatchObject({ stanceA: 'coat', holdA: 1, stanceB: 'touch', holdB: 0.5 });
    expect(doing(p, 1, blank())).toMatchObject({ stanceA: 'coat', holdA: 1, stanceB: 'touch', holdB: 1 });
  });

  it('keeps a child on the lower tread even when lifting the heel is not enough', () => {
    // A child 1.19 m tall slowing down between two steps, from the plaza walk (seed 1, tick 5742).
    const size = 1.19 / 1.76, build = { ...MEDIUM, size, legs: 0.97, wide: 0.98 }, shoe = { high: 0.112 * size, heel: 0.055 * size, ball: 0.135 * size };
    const figure = figureOf('man').body.figure, rig = new Rig(figure), poser = new Poser(), skin = new Float32Array(SKIN);
    const pose = { ...blank(), yaw: 1.94, walk: 0.91, drawn: 0.0205, phase: 0.532, amount: 0.776, crouch: 0.016 };
    const [foot, other] = pose.ankles;
    Object.assign(foot, { x: -0.2164, y: 0.0402, z: 0.069, yaw: 2.1, pitch: -0.778, toes: 0.715 });
    Object.assign(other, { x: 0.1997, y: 0.1618, z: -0.0834, yaw: 1.84, pitch: 0.032 });
    // The pivot under the trailing foot, from the planned ankle. Compare it with the ball of the shoe on the drawn body.
    const along = shoe.ball * Math.cos(foot.pitch) + shoe.high * Math.sin(foot.pitch);
    const pivot = [foot.x + Math.sin(foot.yaw) * along, foot.y + shoe.ball * Math.sin(foot.pitch) - shoe.high * Math.cos(foot.pitch), foot.z + Math.cos(foot.yaw) * along] as const;
    poser.pose(rig, build, shoe, { ...PLAIN_MANNER, sway: 0.64 }, pose);
    rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, build, skin, 0);
    const [x = 0, y = 0, z = 0] = bound(figure).p[B.foot] ?? [];
    const at = moved(skin, B.foot, [x, y - shoe.high / size, z + shoe.ball / size]);
    expect(Math.hypot(at[0] - pivot[0], at[1] - pivot[1], at[2] - pivot[2])).toBeLessThan(0.015);
  });

  it('keeps the heel planted when a walker slows down at the foot of the steps', () => {
    // A visitor coming to a stop with one foot still on the pavement (seed 4, tick 4372).
    const size = 1.62 / 1.64, build = { ...MEDIUM, size, legs: 0.997 }, shoe = { high: 0.1047, heel: 0.0506, ball: 0.1243 };
    const figure = figureOf('woman').body.figure, rig = new Rig(figure), poser = new Poser(), skin = new Float32Array(SKIN);
    const pose = { ...blank(), yaw: -3.018, walk: 0.767, drawn: 0.0391, phase: 0.0545, amount: 0.709, crouch: 0.0299 };
    const [foot, other] = pose.ankles;
    Object.assign(foot, { x: -0.0481, y: 0.0351, z: 0.2292, yaw: 3.444, pitch: 0.103 });
    Object.assign(other, { x: 0.1752, y: 0.2185, z: -0.1916, yaw: 2.982, pitch: -0.366, toes: 0.337 });
    const floor = foot.y - shoe.heel * Math.sin(foot.pitch) - shoe.high * Math.cos(foot.pitch);
    poser.pose(rig, build, shoe, { ...PLAIN_MANNER, stoop: 1.71, sway: 1.2 }, pose);
    rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, build, skin, 0);
    const [x = 0, y = 0, z = 0] = bound(figure).p[B.foot] ?? [];
    const at = moved(skin, B.foot, [x, y - shoe.high / size, z - shoe.heel / size]);
    expect(Math.abs(at[1] - floor)).toBeLessThan(0.015);
  });

  // The same 12 seconds for every person, split by id to keep each full skinning test short.
  it.each([0, 1])('keeps each planted foot within 15 mm and the hips from jumping, half %i', (half) => {
    const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 3), poser = new Poser(), pose = blank(), skin = new Float32Array(SKIN);
    const figures = { man: figureOf('man').body.figure, woman: figureOf('woman').body.figure }, rigs = { man: new Rig(figures.man), woman: new Rig(figures.woman) };
    const joints = { man: bound(figures.man).p, woman: bound(figures.woman).p }, shoes = members.map((member) => shoeOf(member.guise));
    const from = members.map(() => [{ at: [0, 0, 0] as V3, on: '' }, { at: [0, 0, 0] as V3, on: '' }]), hips = members.map(() => NaN);
    let slide = 0, sunk = 0, steps = 0, jump = 0;
    for (let tick = 0; tick < 60 * 12; tick++) {
      crowd.step();
      for (const p of crowd.people) {
        if (p.id % 2 !== half) continue;
        const member = members[p.id], shoe = shoes[p.id];
        if (member === undefined || shoe === undefined) continue;
        const { guise } = member, kind = FACES[guise.face].figure, rig = rigs[kind], ankles = joints[kind], { size } = guise.build;
        poser.pose(rig, guise.build, shoe, guise.manner, doing(p, 1, pose));
        rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, guise.build, skin, 0);
        const high = (poser.root[1] ?? 0) - pose.y, last = hips[p.id] ?? NaN;
        if (p.sit === 0 && Math.abs(high - last) > jump) jump = Math.abs(high - last);
        hips[p.id] = high;
        for (const k of [0, 1] as const) {
          const bone = B.foot + k * RIGHT_LEG, [x = 0, y = 0, z = 0] = ankles[bone] ?? [], foot = p.feet.foot[k], heel = p.feet.ankle[k].pitch > 0, was = from[p.id]?.[k];
          // It turns on its heel until the sole is down, then on its ball.
          const on = foot.cycle >= p.feet.duty ? '' : heel ? 'heel' : 'ball', at = moved(skin, bone, [x, y - shoe.high / size, z + (heel ? -shoe.heel : shoe.ball) / size]);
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
    expect(steps).toBeGreaterThan(100);
    expect(slide).toBeLessThan(0.015);
    expect(sunk).toBeLessThan(0.015);
    // In a sixtieth of a second; an ordinary step takes 9 mm.
    expect(jump).toBeLessThan(0.025);
  });
});
