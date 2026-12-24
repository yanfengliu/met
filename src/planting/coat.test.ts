/**
 * Made things without the faces that no one can see (`CoatBuilder.bare`, ./coat.ts), and copies of them. Counts worked out by hand on boxes.
 * Bound: a face is hidden by one box alone, so one that two boxes cover between them stays.
 */
import { Matrix4 } from 'three';
import { describe, expect, it } from 'vitest';

import { CoatBuilder, coat } from './coat.js';

const [STONE, STEEL] = [coat(0.5, 0.4, 0.3), coat(0.1, 0.1, 0.1, 3)];
const faces = (b: CoatBuilder): number => b.arrays().index.length / 3;

describe('CoatBuilder.bare', () => {
  it('leaves out what lies on the ground, flat against a box or in it, and keeps the rest in its colours', () => {
    const b = new CoatBuilder();
    b.box(0, 0, 0, 1, 1, 1, STONE);
    // A smaller box on it, and a bolt wholly in the first.
    b.box(0.2, 1, 0.2, 0.8, 2, 0.8, STEEL);
    b.box(0.4, 0.4, 0.4, 0.6, 0.6, 0.6, STEEL);
    expect(faces(b)).toBe(36);
    b.bare();
    expect(faces(b)).toBe(20);
    const { parts } = b.arrays();
    expect(parts.position.array).toHaveLength(3 * 40);
    // Half of the corners left are the upper box's.
    expect(Array.from(parts['coat']?.array ?? []).filter((finish, k) => k % 4 === 3 && finish === 3)).toHaveLength(20);
  });

  it('knows a box that is turned, and keeps a face in its skin that looks out', () => {
    const b = new CoatBuilder();
    b.at = new Matrix4().makeRotationY(0.7).setPosition(3, 0.5, -2);
    b.box(0, 0, 0, 1, 1, 1, STONE);
    // A sign let into its front, flush with it: only its face shows.
    b.box(0.2, 0.2, 0.9, 0.8, 0.8, 1, STEEL);
    b.bare();
    expect(faces(b)).toBe(14);
  });

  it('leaves out a triangle without area, as a face gives whose first corners lie on one line', () => {
    const b = new CoatBuilder();
    b.face([[0, 1, 0], [1, 1, 0], [2, 1, 0], [2, 2, 0], [0, 2, 0]], STONE);
    expect(faces(b)).toBe(3);
    b.bare();
    expect(faces(b)).toBe(2);
  });
});

describe('CoatBuilder.copies', () => {
  it('is the same as making each piece at its places', () => {
    const places = [new Matrix4().makeRotationY(-1.1).setPosition(4, 0.2, 7), new Matrix4().makeRotationY(0.4).setPosition(-2, 0, 1)];
    const make = (b: CoatBuilder): void => {
      b.box(0, 0, 0, 0.3, 1, 0.2, STONE);
      b.turned([[0.1, 1], [0.05, 1.4], [0, 1.5]], 7, STEEL);
    };
    const [one, there] = [new CoatBuilder(), new CoatBuilder()];
    make(one);
    for (const at of places) {
      there.at = at.clone();
      make(there);
    }
    const [a, b] = [there.arrays(), CoatBuilder.copies(places.map((at) => [one, at]))];
    expect(b.index).toEqual(a.index);
    expect(b.parts['coat']).toEqual(a.parts['coat']);
    for (const name of ['position', 'normal'] as const) {
      const [from, to] = [a.parts[name]?.array ?? [], b.parts[name]?.array ?? []];
      expect(to.length).toBe(from.length);
      expect(Math.max(...Array.from(from, (v, k) => Math.abs(v - (to[k] ?? NaN))))).toBeLessThan(1e-6);
    }
  });
});
