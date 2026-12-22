/** Profile, bearing and solidity checks for the two lamps. The top and bottom
 * landmarks use the court photographs named in docs/research/standards.md. */
import { Matrix4, MeshStandardMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { attributeProblems, boxOf, invertedFraction, openAlong, triangles } from '../lib/check.js';
import { inwardAlong, partVolumes } from '../lib/facing.js';
import { courtStandards } from './standards.js';

const installation = () => collectStep({
  id: 'court-standards', title: 'Bronze standards', chapter: 'roche-north-1980', build: courtStandards,
});

describe('Engelhard Court standards', () => {
  const first = installation();
  const roles = first.pieces.slice(0, 3);

  it('frames the approach to the bank with one pair on the court floor, sharing the metal, glass and lamp wire', () => {
    expect(first.lights).toHaveLength(0);
    expect(first.pieces).toHaveLength(6);
    const next = installation();
    for (const [i, p] of first.pieces.entries()) {
      const expected = new Matrix4().makeTranslation(81.15, MAIN_FLOOR_Y, i < 3 ? -121.04 : -110.04);
      expect(p.matrix.elements).toEqual(expected.elements);
      expect(p.geometry).toBe(roles[i % 3]?.geometry);
      expect(p.material).toBe(roles[i % 3]?.material);
      expect(p.geometry).toBe(next.pieces[i]?.geometry);
      expect(p.material).toBe(next.pieces[i]?.material);
    }
    expect(roles.reduce((sum, p) => sum + triangles(p.geometry), 0)).toBeLessThanOrEqual(23_000);
  });

  it('closes every part with outward faces, including the glass and the wire', () => {
    const up = new Vector3(0, 1, 0);
    for (const { geometry, material } of roles) {
      expect(attributeProblems(geometry, material.name)).toEqual([]);
      expect(invertedFraction(geometry)).toBe(0);
      expect(openAlong(geometry, up)).toBeNull();
      expect(inwardAlong(geometry, up, 64).lines).toBe(0);
      const parts = partVolumes(geometry, up);
      expect(parts.length).toBeGreaterThan(0);
      expect(parts.filter(p => p.volume <= p.noise)).toEqual([]);
    }
  });

  it('hangs one incandescent loop inside each of the four lower lanterns and the taller centre', () => {
    const [metal, panes, light] = roles;
    if (!metal || !panes || !light) throw new Error('Incomplete standard');
    const box = boxOf(metal.geometry);
    expect(box.min[1]).toBe(0);
    expect(box.max[1]).toBeCloseTo(4.37, 4);
    expect(panes.material.transparent).toBe(true);
    expect(light.material).toBeInstanceOf(MeshStandardMaterial);
    if (!(light.material instanceof MeshStandardMaterial)) throw new Error('Missing emissive wire');
    expect(light.material.emissiveIntensity).toBeGreaterThan(1);
    expect(light.material.emissive.r).toBeGreaterThan(light.material.emissive.b);
    const loops = light.geometry.getAttribute('position');
    const lanterns = panes.geometry.getAttribute('position');
    const finials = metal.geometry.getAttribute('position');
    const offsets = [[0, 0], [-.481, -.481], [.481, -.481], [.481, .481], [-.481, .481]] as const;
    for (const [i, [x, z]] of offsets.entries()) {
      const lift = i === 0 ? .43 : 0;
      const count = (p: typeof loops, radius: number, low: number, high: number): number => {
        let found = 0;
        for (let k = 0; k < p.count; k++) {
          const h = p.getY(k) - lift;
          if (h > low && h < high && Math.hypot(p.getX(k) - x, p.getZ(k) - z) < radius) found++;
        }
        return found;
      };
      expect(count(loops, .033, 3.33, 3.46)).toBeGreaterThan(12);
      expect(count(lanterns, .19, 3.6, 3.61)).toBeGreaterThanOrEqual(12);
      expect(count(finials, .003, 3.939, 3.941)).toBeGreaterThan(0);
    }
  });
});
