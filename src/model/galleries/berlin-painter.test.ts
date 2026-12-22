/** The silhouette and through-openings of 56.171.38 from DP-16774-003. Check the handle
 * caps against the actual turned wall, including the inner face visible down the mouth.
 * The drawings and their surface response are judged beside the photographs in Chrome. */
import { LinearMipmapLinearFilter, Matrix4, Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { segmentMeets, worldTriangles } from '../lib/check.js';
import { chipTile } from './berlin-painter.js';
import { berlinProfile } from './berlin-profile.js';

const jar = berlinProfile();
const faces = worldTriangles(jar, new Matrix4());
const throughAxis = faces.filter((f) => f.some((v) => v.x <= 0.0001) && f.some((v) => v.x >= 0.0001));

/** Inner and outer radii at the front, just clear of the seam between sectors. */
function section(y: number, solid = false): [number, number] {
  const ray = new Ray(new Vector3(0.0001, y, 0), new Vector3(0, 0, 1));
  const p = new Vector3();
  const crossings: number[] = solid ? [0] : [];
  for (const tri of throughAxis) {
    if (ray.intersectTriangle(...tri, false, p)) crossings.push(p.z);
  }
  if (crossings.length !== 2) throw new Error(`Expected two sides of the wall at height ${String(y)}.`);
  return [Math.min(...crossings), Math.max(...crossings)];
}

describe('the Berlin Painter amphora', () => {
  it('has the flared foot, swelling belly, narrow neck and rolled mouth of the photograph', () => {
    // Radii on the 1,712-pixel diameter, read on the side, away from the handles.
    for (const [row, radius] of [[3030, 369], [2900, 280], [2500, 643], [2100, 813], [1750, 856], [850, 378], [620, 527]] as const) {
      const [inner, outer] = section((3060 - row) / 2500, row === 2900); // Solid between the two cavities.
      expect(Math.abs(outer - radius / 1712), String(row)).toBeLessThan(0.022);
      expect(outer - inner).toBeGreaterThan(0.014);
    }
    const fromAbove = new Vector3(0.015, 1.05, 0.02);
    const down = new Vector3(0, -1, 0);
    expect(faces.some((tri) => segmentMeets(fromAbove, down, 0.9, ...tri))).toBe(false);
    expect(faces.some((tri) => segmentMeets(fromAbove, down, 1.1, ...tri))).toBe(true);
  });

  it('leaves both loop handles open and beds all four end caps inside the wall', () => {
    const inSight = (x: number): boolean => {
      const eye = new Vector3(x, 0.806, 1);
      const forward = new Vector3(0, 0, -1);
      return faces.some((tri) => segmentMeets(eye, forward, 2, ...tri));
    };
    for (const s of [-1, 1]) {
      expect([0.22, 0.32, 0.42, 0.47].map((x) => inSight(s * x))).toEqual([true, false, true, false]);
    }
    // The only flat-shaded facets in this span are the planar end caps of the swept handles.
    const indices = jar.getIndex();
    const normals = jar.getAttribute('normal');
    const normal = (i: number): Vector3 => new Vector3().fromBufferAttribute(normals, indices?.getX(i) ?? i);
    const caps = new Set<string>();
    for (const [k, face] of faces.entries()) {
      if (face[0].y < 0.6 || face[0].y > 0.9) continue;
      const n = normal(k * 3);
      if (!n.equals(normal(k * 3 + 1)) || !n.equals(normal(k * 3 + 2))) continue;
      caps.add(n.toArray().join(','));
      for (const { x, y, z } of face) {
        const [inner, outer] = section(y);
        const r = Math.hypot(x, z);
        expect(r).toBeGreaterThan(inner + 0.002);
        expect(r).toBeLessThan(outer - 0.002);
      }
    }
    expect(caps.size).toBe(4);
  });

  it('pre-filters repeatable scattered glaze losses before the jar recedes', () => {
    const tile = chipTile();
    expect(tile.generateMipmaps).toBe(true);
    expect(tile.minFilter).toBe(LinearMipmapLinearFilter);
    const data = tile.image.data;
    if (!(data instanceof Uint8Array)) throw new Error('Missing chip mask.');
    const occupied = data.filter((v) => v > 0).length / data.length;
    expect(occupied).toBeGreaterThan(0.03);
    expect(occupied).toBeLessThan(0.13);
    expect(data).toEqual(chipTile().image.data);
  });
});
