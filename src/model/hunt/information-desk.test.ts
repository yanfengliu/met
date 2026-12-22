/** The octagonal desk and the sloped brochure racks in interior-images.md #P1.
 * Verify the built meshes, including the printed face on every stack, against the independently
 * specified envelope. A tilted 220 mm guide must rest on the ledge on each of the eight sides. */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { attributeProblems, boxOf, openAlong, triangles } from '../lib/check.js';
import { deskBody, deskContents, deskVase } from './information-desk.js';

describe('the Great Hall information desk', () => {
  it('closes the ring, places the vase on the two-tier centre and keeps the accessible envelope', () => {
    const desk = deskBody(), vase = deskVase(), fittings = deskContents();
    for (const shape of [desk, vase, fittings]) {
      expect(attributeProblems(shape)).toEqual([]);
      expect(openAlong(shape, new Vector3(0, 1, 0))).toBeNull();
    }
    const bounds = boxOf(desk);
    expect(bounds.max[1]).toBeCloseTo(1.7, 5);
    expect(boxOf(vase).min[1]).toBeCloseTo(0, 5);
    expect(bounds.max[2]).toBeCloseTo(2.841, 5);
    expect(triangles(fittings)).toBeLessThan(3000);
    const p = fittings.getAttribute('position');
    for (let n = 0; n < p.count; n++) expect(Math.hypot(p.getX(n), p.getZ(n))).toBeLessThan(3.08);
  });
  it('stands the guides upright on all eight ledges, with the print facing outward', () => {
    const g = deskContents();
    const uv = g.getAttribute('uv'), points = g.getAttribute('position'), normal = g.getAttribute('normal');
    const sides = Array.from({ length: 8 }, () => 0);
    for (let i = 0; i < points.count; i++) {
      if (uv.getX(i) > .9 || uv.getY(i) > .1) continue;
      const p = new Vector3().fromBufferAttribute(points, i);
      const n = new Vector3().fromBufferAttribute(normal, i);
      const side = (Math.round(Math.atan2(n.x, n.z) * 4 / Math.PI) + 8) % 8;
      sides[side] = (sides[side] ?? 0) + 1;
      expect(p.y).toBeGreaterThan(.917);
      expect(p.y).toBeLessThan(.94);
      expect(n.dot(p)).toBeGreaterThan(2);
      expect(n.y).toBeCloseTo(.14 / Math.hypot(.14, .19), 5);
    }
    expect(sides.every((count) => count === 24 || count === 26)).toBe(true);
  });
});
