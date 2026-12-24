/**
 * What the shared builders leave out because nobody sees it: the back of a part let into another (`MeshBuilder.back`), a triangle with no area where a grid is
 * pinched to a point, a swept profile's side against a wall (`omit`) and the ends of a flight between parapets. Read by the triangles that are left, each count
 * worked out by hand, and each shape is still closed along vertical lines, as the walk and the section cut need.
 * Bound: that something does hide those faces is the callers' to know; src/model/closure.test.ts reads the finished shapes.
 */
import { Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { MeshBuilder } from './builder.js';
import { attributeProblems, boxOf, openAlong, triangles } from './check.js';
import { ProfilePen, ringOf, without } from './profile.js';
import { stairFlight } from './stair.js';
import { sweep } from './sweep.js';

const UP = new Vector3(0, 1, 0);
const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);

describe('MeshBuilder.back', () => {
  const upright = (b: MeshBuilder): void => {
    b.polygon([v(2, 0, 0), v(0, 0, 0), v(0, 1, 0), v(2, 1, 0)]);
  };
  /** A block 1 m high whose back, an upright face, and underside are added as one, as a hidden back or not. */
  const block = (hidden: boolean): MeshBuilder => {
    const b = new MeshBuilder();
    b.box([0, 0, 0], [2, 1, 0.5], ['-z', '-y']);
    const back = (): void => {
      upright(b);
      b.polygon([v(0, 0, 0), v(2, 0, 0), v(2, 0, 0.5), v(0, 0, 0.5)]);
    };
    if (hidden) b.back(back);
    else back();
    return b;
  };

  it('leaves out its upright faces with their vertices, and keeps the level ones, so that the shape stays closed', () => {
    const [whole, cut] = [block(false).build(), block(true).build()];
    expect(triangles(whole)).toBe(12);
    expect(triangles(cut)).toBe(10);
    expect(cut.getAttribute('position').count).toBe(20);
    expect(attributeProblems(cut)).toEqual([]);
    expect(boxOf(cut)).toEqual(boxOf(whole));
    expect(openAlong(cut, UP)).toBeNull();
  });

  it('judges a face as it stands in the finished shape: one laid flat afterwards stays', () => {
    const b = new MeshBuilder();
    b.back(() => {
      upright(b);
    });
    b.transform(0, new Matrix4().makeRotationX(Math.PI / 2));
    expect(triangles(b.build())).toBe(2);
  });
});

describe('triangles with no area', () => {
  it('leaves them out where a grid is pinched to a point, and closes a cone with the rest', () => {
    const b = new MeshBuilder();
    const ring = (r: number, y: number): Vector3[] => Array.from({ length: 8 }, (_, k) => v(r * Math.cos((k * Math.PI) / 4), y, -r * Math.sin((k * Math.PI) / 4)));
    b.grid([ring(0, 0), ring(1, 0), ring(0, 2)], { wrapU: true });
    const cone = b.build();
    // Eight in the base and eight up to the tip, not two for every cell.
    expect(triangles(cone)).toBe(16);
    expect(openAlong(cone, UP)).toBeNull();
  });

  it('leaves them out of a four-cornered face with two corners in one place', () => {
    const b = new MeshBuilder();
    b.polygon([v(0, 0, 0), v(1, 0, 0), v(1, 1, 0), v(1, 1, 0)]);
    b.polygon([v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)]);
    expect(triangles(b.build())).toBe(3);
  });
});

describe('a profile without some of its sides', () => {
  const square = new ProfilePen(0, 0).to(0.2, 0).to(0.2, 0.3).to(0, 0.3).close();

  it('drops the sides by number, from the end if below 0, and the vertices only they use', () => {
    const ring = ringOf(square);
    expect(without(ring, [])).toBe(ring);
    expect(without(ring, [-1])).toEqual(without(ring, [3]));
    expect(without(ring, [-1]).edges).toHaveLength(3);
    expect(without(ring, [-1]).verts).toHaveLength(6);
  });

  it('leaves the back of a moulding on a wall out of its sweep, which stays closed and as large', () => {
    const path = [[-1, 0, 0], [1, 0, 0]] as const;
    const [whole, cut] = [sweep(square, path), sweep(square, path, { omit: [-1] })];
    expect(triangles(whole) - triangles(cut)).toBe(2);
    expect(boxOf(cut)).toEqual(boxOf(whole));
    expect(attributeProblems(cut)).toEqual([]);
    expect(openAlong(cut, UP)).toBeNull();
  });
});

describe('a flight between parapets', () => {
  it('draws the ends of its first step and the slope alone, closed, and no less wide or high', () => {
    const [whole, cut] = [stairFlight({ width: 3, steps: 12 }).steps, stairFlight({ width: 3, steps: 12, ends: false }).steps];
    // Three triangles for each step but the first, at either end; how many a step's end takes depends on rounding, where its inner corners lie on one line.
    expect(triangles(whole) - triangles(cut)).toBeGreaterThan(2 * 3 * 11);
    expect(boxOf(cut)).toEqual(boxOf(whole));
    expect(openAlong(cut, UP)).toBeNull();
  });
});
