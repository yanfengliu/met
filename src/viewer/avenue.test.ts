/** Cross-check the entrance backdrop with the city's intervals in surroundings.md V2
 * and the site's cross-street profile. A blocked return, a missing curb or a wall
 * crossing the site edge is visible from the steps even if the front still looks right. */
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { EAST_LINE_Z, roadY, walkEastY } from '../model/site/ground.js';
import { avenueCoverage, avenueGeometry } from './avenue.js';

describe('the view east across the avenue', () => {
  const geometry = avenueGeometry();
  const street = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }));
  it('frames the 18.3 m opening of East 82nd between 1009 and 1010', () => {
    const ray = (x: number, y: number): number => new Raycaster(new Vector3(x, y, 0), new Vector3(0, 0, 1), 0, 100)
      .intersectObject(street)[0]?.distance ?? Infinity;
    expect(ray(-8.51, 25)).toBeLessThan(53);
    expect(ray(-8.51, 28)).toBe(Infinity);
    expect(ray(9.81, 50)).toBeLessThan(53);
    expect(ray(9.81, 52)).toBe(Infinity);
    for (const x of [-8.1, 0, 9.4]) expect(ray(x, 5)).toBe(Infinity);
  });
  it('keeps road and sidewalk on separate levels at the line where the model ends', () => {
    for (const x of [-162, -81, 0, 80, 162]) for (const dx of [-5.5, -5.2, 0, 5.2, 5.5]) {
      const sample = new Raycaster(new Vector3(x + dx, 5, EAST_LINE_Z + .02), new Vector3(0, -1, 0));
      const expected = Math.abs(dx) < 5.35 ? roadY : walkEastY;
      expect(sample.intersectObject(street)[0]?.point.y).toBeCloseTo(expected(x + dx, EAST_LINE_Z), 5);
    }
  });
  it('stays beyond the site edge, bounded and repeatable in both shape and colour', () => {
    expect(geometry.boundingBox?.min.z).toBeGreaterThanOrEqual(EAST_LINE_Z);
    expect(geometry.index?.count).toBeLessThan(3 * 80000);
    const second = avenueGeometry();
    for (const field of ['position', 'color']) {
      const values = geometry.getAttribute(field).array;
      expect(values.every(Number.isFinite)).toBe(true);
      expect(Buffer.from(values.buffer).equals(Buffer.from(second.getAttribute(field).array.buffer))).toBe(true);
    }
  });
  it('withdraws for section, aerial and reverse views from beyond the lot line', () => {
    expect(avenueCoverage(5.71, -6, false)).toBe(1);
    expect(avenueCoverage(1.7, 44.5, false)).toBe(1);
    expect(avenueCoverage(5.71, -6, true)).toBe(0);
    expect(avenueCoverage(1.7, 48, false)).toBe(.5);
    expect(avenueCoverage(1.7, 50, false)).toBe(0);
    expect(avenueCoverage(85, -35, false)).toBe(0);
  });
});
