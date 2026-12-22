/** The five Great Hall arrangements as placed, including the urn mouth, shallow recesses and the section cut's closed solids. */
import { Color, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import { attributeProblems, boxOf, openAlong, triangles } from '../lib/check.js';
import { inwardAlong, partVolumes } from '../lib/facing.js';
import { palette } from '../palette.js';
import { HALL_NICHE } from './hall.js';
import { fitoutSteps, greatHallDesk1970Steps } from './hall-fitout.js';
import { hunt } from './materials.js';

const niches = fitoutSteps.flatMap((step) => collectStep(step).pieces);
const desk = greatHallDesk1970Steps.flatMap((step) => collectStep(step).pieces);
const pieces = [...niches, ...desk].filter((p) => p.material === hunt.flowers);
const shapes = new Set(pieces.map((p) => p.geometry));

describe('Great Hall arrangements', () => {
  it('shares the niche geometry, with one taller arrangement at the desk and one vertex-coloured material', () => {
    expect(pieces.filter((p) => niches.includes(p))).toHaveLength(4);
    expect(pieces.filter((p) => desk.includes(p))).toHaveLength(1);
    expect(pieces.every((p) => p.tag === null && p.matrix.determinant() > 0)).toBe(true);
    expect(shapes.size).toBe(2);
    expect(pieces.reduce((sum, p) => sum + triangles(p.geometry), 0)).toBeLessThanOrEqual(24_000);
    expect(hunt.flowers.vertexColors).toBe(true);
    for (const shape of shapes) {
      const colour = shape.getAttribute('color');
      expect(colour.count).toBe(shape.getAttribute('position').count);
      expect(colour.array.every((value) => value >= 0 && value <= 1)).toBe(true);
      const hues = new Set<number>();
      const pigment = new Color();
      for (let i = 0; i < colour.count; i++) hues.add(pigment.fromBufferAttribute(colour, i).getHex());
      expect(hues.size).toBeGreaterThanOrEqual(6);
    }
  });

  it('plants each stem bundle in the matching urn and clears the niche walls', () => {
    const urns = [...niches, ...desk].filter((p) => p.material === palette.limestone);
    expect(urns).toHaveLength(5);
    for (const p of pieces) {
      const base = new Vector3().setFromMatrixPosition(p.matrix);
      const urn = urns.find((v) => v.matrix.elements[12] === base.x && v.matrix.elements[14] === base.z);
      if (urn === undefined) throw new Error('No urn under the arrangement');
      const h = boxOf(urn.geometry).max[1];
      const above = base.y - urn.matrix.elements[13];
      const { min, max } = boxOf(p.geometry);
      const atDesk = desk.includes(p);
      expect(above + min[1]).toBeLessThanOrEqual(h * 0.86);
      expect(above + min[1]).toBeGreaterThan(h * 0.84);
      expect(above + max[1]).toBeCloseTo(atDesk ? 3.85 : 2.35);
      expect(Math.max(-min[0], max[0])).toBeCloseTo(atDesk ? 1.275 : 0.55);
      if (!atDesk) expect(Math.max(-min[2], max[2])).toBeLessThan(HALL_NICHE.depth / 2);
      const points = p.geometry.getAttribute('position');
      let radius = 0;
      for (let i = 0; i < points.count; i++) {
        if (above + points.getY(i) <= h) radius = Math.max(radius, Math.hypot(points.getX(i), points.getZ(i)));
      }
      expect(radius).toBeLessThan(0.19 * h);
    }
  });

  it('closes and faces out on stems, leaves and petals', () => {
    const up = new Vector3(0, 1, 0);
    for (const shape of shapes) {
      expect(attributeProblems(shape)).toEqual([]);
      expect(openAlong(shape, up)).toBeNull();
      expect(inwardAlong(shape, up, 64).worst).toBe(0);
      const parts = partVolumes(shape, up);
      expect(parts.length).toBeGreaterThan(1);
      expect(parts.filter((part) => part.volume <= part.noise)).toEqual([]);
    }
  });
});
