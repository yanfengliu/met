/**
 * How ./met-rooms-corners.ts brings the walls, linings and doorways of the galleries' rooms together, on small buildings made of boxes. Each case is a place
 * where a rule was missing once, named beside it; src/model/galleries/rooms.test.ts holds the plan that the rules make of the whole building.
 */
import { BoxGeometry, InstancedMesh, Matrix4, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';

import type { Timeline } from '../src/build/timeline.js';
import type { Hole } from '../src/model/galleries/room-types.js';
import { blind, covered, forward, jambless, led, reach, through, touching } from './met-rooms-corners.js';
import { apart, type Known, type Lined, type Wall } from './met-rooms-parts.js';
import { Probe } from './met-rooms-probe.js';
import type { Outline, Stretch } from './met-rooms-rules.js';

type Box = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];
/** A building of plain boxes, measured as the museum is. */
function building(...boxes: readonly Box[]): Probe {
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ name: 'plaster' }), boxes.length);
  boxes.forEach(([x0, y0, z0, x1, y1, z1], i) => {
    mesh.setMatrixAt(i, new Matrix4().makeScale(x1 - x0, y1 - y0, z1 - z0).setPosition((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  });
  return new Probe({ steps: [{ meshes: [mesh] }], tagOf: () => null } as unknown as Timeline);
}
const lining = (over: Partial<Lined> = {}): Lined => ({ name: 'A', floor: 0, axis: 'x', at: 0, side: 1, from: -4, to: 6, holes: [], ...over });
const wall = (over: Partial<Wall> = {}): Wall => ({ axis: 'x', at: 0, from: -4, to: 6, low: 'A', high: 'B', start: '', end: '', floor: 0, doors: [], blind: false, ...over });
const door = (from: number, to: number, deep = 0): Hole => [from, to, 0, 9, deep, 0];
const room = (name: string, ring: Outline): [string, Known] => [name, { name, rings: [ring], floor: 0, over: () => 5, height: 4, sky: false, passage: false }];

describe('a doorway in masonry', () => {
  // Masonry 0.9 m thick with its face on X 0 and an opening from Z 0 to 2.
  const front = building([-0.9, 0, -4, 0, 5, 0], [-0.9, 0, 2, 0, 5, 6]);

  it('is no wider than the masonry leaves it (gallery 500, whose door the map draws beside the one of 1880)', () => {
    const l = lining({ holes: [door(0, 3.8)] });
    led(front, l);
    expect(l.holes).toHaveLength(1);
    const [from, to, , , deep] = l.holes[0] ?? door(0, 0);
    expect(from).toBeCloseTo(0, 1);
    expect(to).toBeCloseTo(2, 1);
    expect(Math.abs(deep - 0.9)).toBeLessThan(0.07); // measured in steps of 5 cm
  });

  it('stays as it is where the masonry agrees', () => {
    const l = lining({ holes: [door(0, 2, 0.9)] });
    led(front, l);
    expect(l.holes).toEqual([door(0, 2, 0.9)]);
  });

  it('is none where another wall stands a step behind it (232, onto the limestone of the north wing)', () => {
    const l = lining({ holes: [door(0, 2, 0.9)] });
    led(building([-0.9, 0, -4, 0, 5, 0], [-0.9, 0, 2, 0, 5, 6], [-2, 0, -4, -1.5, 5, 6]), l);
    expect(l.holes).toEqual([]);
  });

  it('is one with the doorway it touches, and has no jamb where the wall ends (546 and 547)', () => {
    const l = lining({ from: 0, holes: [door(1, 2, 0.9), door(0, 1.02, 0.9)] });
    jambless(front, l);
    expect(l.holes).toEqual([door(0, 2, 0.9)]);
    const end = lining({ holes: [door(-6, -4, 0.9)] });
    jambless(front, end);
    expect(end.holes[0]?.[6]).toBe(1);
  });

  it('is covered where it is only a slit (the corner of gallery 214), but a narrow window is kept', () => {
    const slot = building([-0.9, 0, -4, 0, 5, 0], [-0.9, 0, 0.5, 0, 5, 6]);
    const pane: Hole = [0, 0.5, 0, 3, 0.9, 1];
    const [slit, glazed] = [lining({ holes: [door(0, 0.5, 0.9)] }), lining({ holes: [pane] })];
    jambless(slot, slit);
    jambless(slot, glazed);
    expect(slit.holes).toEqual([]);
    expect(glazed.holes).toEqual([pane]);
  });
});

describe('a built wall', () => {
  it('has one doorway where two touch (723 and 729)', () => {
    expect(touching([[102.4, 104.7], [100.6, 102.4], [98, 99]])).toEqual([[98, 99], [100.6, 104.7]]);
  });

  it('has a doorway wherever it crosses one in the masonry before it, as far as it goes', () => {
    const w = wall({ to: 1.5 });
    through([w], [lining({ at: 0.3, holes: [door(0, 2)] }), lining({ at: 0.3, holes: [[3, 4, 1.2, 3, 0, 1]] })]);
    expect(w.doors).toEqual([[0, 1.5]]);
  });

  it('has no doorway onto masonry', () => {
    const behind = building([-1, 0, -4, -0.5, 5, 6]);
    const [shut, open] = [wall({ low: '', doors: [[0, 2]] }), wall({ low: '', doors: [[0, 2]] })];
    blind(behind, shut);
    blind(building([-4, 0, -4, -3.5, 5, 6]), open);
    expect(shut.doors).toEqual([]);
    expect(open.doors).toEqual([[0, 2]]);
  });
});

describe('a corner', () => {
  const none = building([-9, 0, -9, -8.9, 5, -8.9]);
  const stretches = (...list: readonly Partial<Stretch>[]): Stretch[] => list.map((s) => ({ axis: 'x', at: 0, from: 0, to: 0, low: null, high: null, kind: 'door', ...s }));
  const square: Outline = [[0, 0], [6, 0], [6, 6], [0, 6]];

  it('is closed over a chink too narrow to walk through, but not over a door of the map (500)', () => {
    const [far, near] = [lining({ axis: 'z', at: 0, side: 1, from: 0.85, to: 6 }), lining({ at: 0, side: 1, from: 0, to: 6 })];
    reach(none, [], new Map([room('A', square)]), [], [far, near]);
    expect(far.from).toBe(0);
    const kept = lining({ axis: 'z', at: 0, side: 1, from: 0.85, to: 6 });
    reach(none, stretches({ axis: 'z', at: 0, from: 0, to: 0.85 }), new Map([room('A', square)]), [], [kept, near]);
    expect(kept.from).toBe(0.85);
  });

  it('is closed at a wall built for the room as at masonry (158), but not behind another such wall (401)', () => {
    const own = wall({ axis: 'x', at: -0.2, from: 0, to: 6, low: '', high: 'A' });
    const [far, kept] = [lining({ axis: 'z', at: 0, side: 1, from: 0.9, to: 6 }), lining({ axis: 'z', at: 0, side: 1, from: 0.9, to: 6 })];
    reach(none, [], new Map([room('A', square)]), [own], [far]);
    expect(far.from).toBeCloseTo(0);
    reach(none, [], new Map([room('A', square)]), [own, wall({ axis: 'z', at: 1, from: -0.2, to: 1.5, low: '', high: 'A' })], [kept]);
    expect(kept.from).toBe(0.9);
  });

  it('is not sought across a room (549, whose way in from 199 a wall once shut)', () => {
    const across = (): Wall => wall({ axis: 'z', at: 0, from: 2, to: 6, low: 'A', high: 'B' });
    const face = lining({ name: 'B', at: 0, side: 1, from: -1, to: 6 });
    const [shut, free] = [across(), across()];
    // A lies on both sides of the way on, then only where its wall says.
    reach(none, [], new Map([room('A', [[0, -6], [6, -6], [6, 6], [0, 6]]), room('B', square)]), [shut], [face]);
    reach(none, [], new Map([room('A', [[0, -6], [6, -6], [6, 0], [0, 0]]), room('B', square)]), [free], [face]);
    expect(shut.from).toBe(2);
    expect(free.from).toBeCloseTo(-0.03);
  });
});

it('sets a lining before the pilasters of its masonry', () => {
  const l = lining({ holes: [door(0, 2, 0.9)] });
  forward(building([-0.9, 0, -4, 0, 5, 0], [-0.9, 0, 2, 0, 5, 6], [0, 0, 3, 0.12, 5, 3.6]), l);
  expect(l.at).toBeCloseTo(0.12, 2);
  expect(l.holes[0]?.[4]).toBeCloseTo(1.02, 2);
});

describe('a room beside another', () => {
  const [, a] = room('A', [[0, 0], [5, 0], [5, 4], [0, 4]]);
  const [, b] = room('B', [[5, 0], [9, 0], [9, 4], [5, 4]]);

  it('draws its floor back to the middle of the wall between them (747 and 748, whose floors flickered through one another)', () => {
    const between = wall({ at: 5, from: 0, to: 4 });
    const [first, second] = apart([{ known: a, parts: [[0, 0, 6.6, 4, 5, [20, 20, 62, 20]]] }, { known: b, parts: [[5, 0, 9, 4, 5, [20, 20, 20, 20]]] }], [between]);
    expect(first?.parts).toEqual([[0, 0, 5, 4, 5, [20, 20, 20, 20]]]);
    expect(second?.parts).toEqual([[5, 0, 9, 4, 5, [20, 20, 20, 20]]]);
  });

  it('keeps no lining behind its own wall (747)', () => {
    const between = wall({ at: 5, from: 0, to: 4 });
    expect(covered(lining({ at: 6.6, side: -1, from: 0.4, to: 4 }), [between])).toBe(true);
    expect(covered(lining({ at: 6.6, side: -1, from: 3, to: 8 }), [between])).toBe(false);
    expect(covered(lining({ name: 'B', at: 6.6, side: 1, from: 0.4, to: 4 }), [between])).toBe(false);
  });
});
