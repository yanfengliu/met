/**
 * The columns that visitors stand beside: round at the foot, whole from the plinth to the abacus, and as big as the shared Ionic column.
 * Bound: whether the volutes read as Ionic is judged on captures against docs/research/interior-images.md #P2.
 */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { attributeProblems, boxOf, invertedFraction, openAlong, triangles } from './check.js';
import { BASE_HEIGHT, column, PLINTH_WIDTH } from './column.js';
import { inwardAlong, partVolumes } from './facing.js';
import { ionicColumn } from './ionic-column.js';

const D = 0.75;
const HEIGHT = 5.56;
const shape = ionicColumn({ diameter: D, height: HEIGHT });
const position = shape.getAttribute('position');
const normal = shape.getAttribute('normal');

describe('the Ionic column to be read up close', () => {
  it('fills the shared column’s plinth and height, within the hall’s triangle allowance for it', () => {
    const [mine, shared] = [boxOf(shape), boxOf(column({ order: 'ionic', diameter: D, height: HEIGHT }))];
    for (const axis of [0, 2] as const) expect(mine.max[axis]).toBeCloseTo((PLINTH_WIDTH / 2) * D, 5);
    expect(mine.min[1]).toBeCloseTo(0, 6);
    expect(mine.max[1]).toBeCloseTo(shared.max[1], 5);
    expect(triangles(shape)).toBeLessThanOrEqual(5400);
  });

  it('turns the tori, the scotia and the shaft’s foot in 48 steps, their normals running on round them', () => {
    const rings = new Map<string, number[]>();
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i);
      // Above the plinth and up to the foot of the flutes.
      if (y < D / 6 + 1e-4 || y > (BASE_HEIGHT + 0.06) * D) continue;
      const [x, z] = [position.getX(i), position.getZ(i)];
      const key = `${y.toFixed(5)} ${Math.hypot(x, z).toFixed(5)}`;
      const ring = rings.get(key) ?? [];
      ring.push(i);
      rings.set(key, ring);
    }
    expect(rings.size).toBeGreaterThan(16);
    for (const [key, ring] of rings) {
      const angles = new Set(ring.map((i) => Math.round((Math.atan2(position.getZ(i), position.getX(i)) * 48) / (2 * Math.PI) + 48) % 48));
      expect(angles.size, key).toBe(48);
      // A point's normal lies in the upright plane through it and the axis, so the steps show in no shading.
      for (const i of ring) expect(Math.abs(normal.getX(i) * position.getZ(i) - normal.getZ(i) * position.getX(i)), key).toBeLessThan(1e-5);
    }
  });

  it('is sound, closed and faces outward', () => {
    const up = new Vector3(0, 1, 0);
    expect(attributeProblems(shape)).toEqual([]);
    expect(invertedFraction(shape)).toBeLessThan(0.002);
    expect(openAlong(shape, up)).toBeNull();
    expect(inwardAlong(shape, up, 96).worst).toBeLessThan(0.02);
    expect(partVolumes(shape, up).filter((part) => part.volume <= part.noise)).toEqual([]);
  });

  it('is built once for equal sizes, and refuses one too short for its shaft', () => {
    expect(ionicColumn({ diameter: D, height: HEIGHT })).toBe(shape);
    expect(() => ionicColumn({ diameter: 1, height: 3 })).toThrow(/at least/);
  });
});
