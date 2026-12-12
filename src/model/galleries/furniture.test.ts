/**
 * Gallery furniture uses shared, closed shapes which the placement scales to each record's dimensions. Exercise the selection on the real data,
 * including misleading names, and probe a few openings that a block (or the wrong form of chair) would fill.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';

import { attributeProblems, boxOf, openAlong, segmentMeets, worldTriangles } from '../lib/check.js';
import { inwardAlong, partVolumes } from '../lib/facing.js';
import { furnitureOf } from './furniture.js';
import { GALLERY_OBJECTS } from './objects.js';

function record(id: number) {
  const entry = GALLERY_OBJECTS.find((e) => e.id === id);
  if (entry === undefined) throw new Error(`Missing Met record ${String(id)}`);
  return entry;
}

function furniture(id: number): BufferGeometry {
  const geometry = furnitureOf(record(id));
  if (geometry === undefined) throw new Error(`No furniture for ${String(id)}`);
  return geometry;
}

/** A short probe from the front, moving toward the back of the furniture. */
function solid(id: number, x: number, y: number, length = 1.2): boolean {
  const start = new Vector3(x, y, 0.6);
  const toward = new Vector3(0, 0, -1);
  return worldTriangles(furniture(id), new Matrix4()).some(([a, b, c]) => segmentMeets(start, toward, length, a, b, c));
}

describe('gallery furniture', () => {
  it('shares each form across records and keeps a different silhouette for each type', () => {
    const shapes = new Set([1720, 42743, 205522, 72285, 1427, 8278, 205155, 2004].map(furniture));
    expect(shapes.size).toBe(8);
    const selected = GALLERY_OBJECTS.map(furnitureOf).filter((g) => g !== undefined);
    expect(selected.length).toBeGreaterThan(270);
    expect(new Set(selected)).toEqual(shapes);
    expect(furniture(20498)).toBe(furniture(1720));
    expect(furniture(841559)).toBe(furniture(1720));
    expect(furniture(231916)).toBe(furniture(205522));
  });

  it('leaves a chair panel, table clock, bed textiles, canopic chest and cased small chair to their existing displays', () => {
    for (const id of [544826, 193624, 231962, 546275, 543868]) expect(furnitureOf(record(id)), String(id)).toBeUndefined();
  });

  it('fills the unit box with closed parts facing out, including at a section cut', () => {
    const up = new Vector3(0, 1, 0);
    for (const g of new Set(GALLERY_OBJECTS.map(furnitureOf))) {
      if (g === undefined) continue;
      expect(attributeProblems(g)).toEqual([]);
      expect(boxOf(g)).toEqual({ min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] });
      for (const axis of [up, new Vector3(1, 0, 0), new Vector3(0, 0, 1)]) expect(openAlong(g, axis)).toBeNull();
      for (const part of partVolumes(g, up)) expect(part.volume).toBeGreaterThan(part.noise);
      expect(inwardAlong(g, up, 64).lines).toBe(0);
    }
  });

  it('has open legs, a splat between openings in the chair back, and arms only on the armchair', () => {
    for (const id of [1720, 42743, 205522, 1427]) {
      expect(solid(id, 0, 0.15)).toBe(false);
      expect(solid(id, 0.4, 0.15)).toBe(true);
    }
    expect(solid(1720, 0, 0.75)).toBe(true);
    expect(solid(1720, 0.25, 0.75)).toBe(false);
    expect(solid(1720, 0.4, 0.68, 0.6)).toBe(false);
    expect(solid(42743, 0.4, 0.68, 0.6)).toBe(true);
  });
});
