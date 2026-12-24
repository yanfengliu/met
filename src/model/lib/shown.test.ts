/**
 * Shapes without what no one sees of them (./shown.ts): the faces against a wall or in an opening, and the vertices under a pixel from where people stand.
 * Each is read by the triangles it keeps, worked out by hand, and is still closed along vertical lines, as the walk and the section cut need.
 * Bound: whether something does stand against a face, and whether people come no nearer than a stand says, is each caller's to know.
 */
import { BoxGeometry, BufferAttribute, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';

import { MeshBuilder } from './builder.js';
import { attributeProblems, openAlong, triangles } from './check.js';
import { against, inOpening, offWall, seenAt, strip, unsided } from './shown.js';
import { latheInto } from './sweep.js';

const UP = new Vector3(0, 1, 0);

/** How many triangles of a shape look along each axis. */
function looking(shape: BufferGeometry): Record<string, number> {
  const [n, index] = [shape.getAttribute('normal'), shape.getIndex()];
  const ways: Record<string, number> = {};
  for (let t = 0; t < (index?.count ?? 0); t += 3) {
    const v = index?.getX(t) ?? 0;
    for (const [axis, d] of [['x', n.getX(v)], ['y', n.getY(v)], ['z', n.getZ(v)]] as const) if (Math.abs(d) > 0.9) ways[`${d > 0 ? '+' : '-'}${axis}`] = (ways[`${d > 0 ? '+' : '-'}${axis}`] ?? 0) + 1;
  }
  return ways;
}

const box = (low: readonly [number, number, number], high: readonly [number, number, number]): BufferGeometry => {
  const b = new MeshBuilder();
  b.box(low, high);
  return b.build();
};

/** A ball of radius r on a stalk, so that it is one closed shape on the ground: its middle is `high` over the origin. */
function ball(high: number, r: number): BufferGeometry {
  const b = new MeshBuilder();
  latheInto(b, { closed: false, points: Array.from({ length: 49 }, (_, k) => [r * Math.sin((Math.PI * k) / 48), high - r * Math.cos((Math.PI * k) / 48)] as const) }, { segments: 96 });
  return b.build();
}

describe('against', () => {
  const block = box([-1, 0, 0], [1, 2, 0.5]);

  it('leaves out the faces that lie in the named planes and look the named way, no others', () => {
    const cut = against(block, ['-z', 0], ['+x', 1]);
    expect(looking(cut)).toEqual({ '-x': 2, '+y': 2, '-y': 2, '+z': 2 });
    expect(attributeProblems(cut)).toEqual([]);
    expect(openAlong(cut, UP)).toBeNull();
    // The face there looks the other way, or lies elsewhere.
    expect(against(block, ['+z', 0], ['-x', 1], ['-z', 0.01])).toBe(block);
  });

  it('leaves out only what lies within the stretch and the height that are covered', () => {
    const two = new MeshBuilder();
    two.box([-1, 0, 0], [0, 1, 0.5]);
    two.box([0, 1, 0], [1, 2, 0.5]);
    const shape = two.build();
    expect(looking(against(shape, ['-z', 0, [-1, 0]]))['-z']).toBe(2);
    expect(looking(against(shape, ['-z', 0, undefined, [1, 2]]))['-z']).toBe(2);
    expect(looking(against(shape, ['-z', 0, undefined, [0.5, 2]]))['-z']).toBe(2);
    expect(looking(against(shape, ['-z', 0]))['-z']).toBeUndefined();
  });

  it('keeps a finish in bytes as it was', () => {
    const shape = box([0, 0, 0], [1, 1, 1]);
    shape.setAttribute('finish', new BufferAttribute(Uint8Array.from({ length: 48 }, (_, i) => 5 * i), 2, true));
    const finish = against(shape, ['-z', 0]).getAttribute('finish');
    expect(finish.normalized).toBe(true);
    expect(finish.array).toBeInstanceOf(Uint8Array);
    expect(finish.count).toBe(20);
  });
});

describe('strip', () => {
  it('cuts the shape itself, with its size read anew', () => {
    const shape = box([0, 0, 0], [1, 1, 1]);
    expect(strip(shape, ['-z', 0])).toBe(shape);
    expect(triangles(shape)).toBe(10);
    expect(shape.getAttribute('position').count).toBe(20);
    expect(shape.boundingBox?.max.toArray()).toEqual([1, 1, 1]);
  });
});

describe('offWall', () => {
  it('leaves out the upright faces on a wall or in it, and keeps the level ones', () => {
    const cut = offWall(box([-1, 0, -0.1], [1, 2, 0.5]));
    expect(looking(cut)).toEqual({ '+x': 2, '-x': 2, '+y': 2, '-y': 2, '+z': 2 });
    expect(openAlong(cut, UP)).toBeNull();
    // Wholly in the wall, only its top and bottom are left.
    expect(looking(offWall(box([-1, 0, -0.5], [1, 2, -0.1])))).toEqual({ '+y': 2, '-y': 2 });
  });
});

describe('unsided and inOpening', () => {
  it('leaves a box in the ground its top and bottom', () => {
    const cut = unsided(new BoxGeometry(1, 1, 1));
    expect(looking(cut)).toEqual({ '+y': 2, '-y': 2 });
    expect(openAlong(cut, UP)).toBeNull();
  });

  it('takes the outer sides off a window frame, and the ends of the bars let into it', () => {
    const [wide, frame] = [1.2, 0.05];
    const metal = new MeshBuilder();
    for (const s of [-1, 1]) metal.box([s === 1 ? wide / 2 - frame : -wide / 2, 0, 0], [s === 1 ? wide / 2 : frame - wide / 2, 2, 0.06]);
    metal.box([frame - wide / 2, 1, 0.01], [wide / 2 - frame, 1.03, 0.05]);
    const cut = inOpening(metal.build(), wide, frame);
    expect(looking(cut)).toEqual({ '+x': 2, '-x': 2, '+y': 6, '-y': 6, '+z': 6, '-z': 6 });
    expect(openAlong(cut, UP)).toBeNull();
  });
});

describe('seenAt', () => {
  const [high, r] = [12, 0.4];
  const whole = ball(high, r);
  /** How many of a shape's vertices lie over the ball's middle. */
  const over = (shape: BufferGeometry): number => {
    const p = shape.getAttribute('position');
    return Array.from({ length: p.count }, (_, i) => p.getY(i)).filter((y) => y > high + 0.05).length;
  };

  it('leaves out less the nearer people come, and hardly anything a hand from it', () => {
    const [beside, near, far] = [seenAt(whole, { eyes: high, out: 0.01 }), seenAt(whole, { eyes: 1.6, out: 4 }), seenAt(whole, { eyes: 1.6, out: 40 })];
    expect(triangles(beside)).toBeGreaterThan(triangles(near) * 5);
    expect(triangles(near)).toBeLessThan(triangles(whole) / 2);
    expect(triangles(far)).toBeLessThan(triangles(near) / 1.2);
    for (const shape of [beside, near, far]) {
      expect(attributeProblems(shape)).toEqual([]);
      expect(openAlong(shape, UP)).toBeNull();
    }
  });

  it('leaves more out where the shape looks away from people: above, and behind when it stands against a wall', () => {
    expect(over(seenAt(whole, { eyes: high - 5, out: 1 }))).toBeLessThan(over(seenAt(whole, { eyes: high + 5, out: 1 })) / 1.1);
    const walled = seenAt(whole, { eyes: high, out: 5, wall: true }).getAttribute('position');
    const z = Array.from({ length: walled.count }, (_, i) => walled.getZ(i));
    expect(z.filter((v) => v < -0.05).length).toBeLessThan(z.filter((v) => v > 0.05).length / 1.3);
  });

  it('counts the nearest of several places', () => {
    const [near, far] = [{ eyes: high, out: 3 }, { eyes: 1.6, out: 30 }] as const;
    expect(triangles(seenAt(whole, near, far))).toBe(triangles(seenAt(whole, far, near)));
    expect(triangles(seenAt(whole, near, far))).toBeGreaterThan(triangles(seenAt(whole, far)));
  });
});
