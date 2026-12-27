/** The octagonal desk and the sloped racks of guides in interior-images.md #P1: the built meshes, with the printed face of every stack, held against
 * the sizes read from the photograph. Every guide rests on the ledge and lies back on the slope of its side. */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { attributeProblems, boxOf, levelFaces, openAlong, triangles } from '../lib/check.js';
import { inwardAlong } from '../lib/facing.js';
import { EGYPT, KEYS, ROME } from './desk-map.js';
import { cellUv, GUIDES } from './hall-print.js';
import { DESK, deskContents, deskStone } from './information-desk.js';

describe('the Great Hall information desk', () => {
  it('closes the ring, the tiers and the vase, and keeps the accessible envelope', () => {
    const up = new Vector3(0, 1, 0);
    const [stone, fittings] = [deskStone(), deskContents()];
    for (const shape of [stone, fittings]) {
      expect(attributeProblems(shape)).toEqual([]);
      expect(openAlong(shape, up)).toBeNull();
      expect(inwardAlong(shape, up, 64).worst).toBe(0);
    }
    const bounds = boxOf(stone);
    expect(bounds.min[1]).toBeCloseTo(0, 5);
    expect(bounds.max[1]).toBeCloseTo(DESK.mouth, 5);
    expect(bounds.max[2]).toBeCloseTo(DESK.half, 5);
    // The counter and the upper tier, on which the vase stands, are level tops.
    for (const y of [DESK.counter, DESK.tier]) expect(levelFaces(stone, y, 1e-4)).toContain(1);
    expect(triangles(fittings)).toBeLessThan(3000);
    const p = fittings.getAttribute('position');
    for (let n = 0; n < p.count; n++) expect(Math.hypot(p.getX(n), p.getZ(n))).toBeLessThan(3.08);
  });

  it('faces the screens in toward the staff and rests the keys on the working surface', () => {
    const g = deskContents();
    const uv = g.getAttribute('uv'), points = g.getAttribute('position'), normal = g.getAttribute('normal');
    for (const cell of [EGYPT, ROME, KEYS]) {
      const [x, y, w, h] = cellUv(cell);
      const sides = new Set<number>();
      for (let i = 0; i < points.count; i++) {
        if (uv.getX(i) <= x || uv.getY(i) <= y || uv.getX(i) >= x + w || uv.getY(i) >= y + h) continue;
        const p = new Vector3().fromBufferAttribute(points, i);
        const n = new Vector3().fromBufferAttribute(normal, i);
        sides.add((Math.round(Math.atan2(p.x, p.z) * 4 / Math.PI) + 8) % 8);
        if (cell === KEYS) {
          expect(n.y).toBeCloseTo(1, 5);
          expect(p.y - 0.015).toBeCloseTo(0.77, 5);
        } else {
          expect(n.dot(p)).toBeCloseTo(-2.1655, 5);
        }
      }
      expect(sides).toEqual(new Set(cell === KEYS ? [1, 3, 5, 7] : cell === EGYPT ? [1, 5] : [3, 7]));
    }
  });

  it('stands ten guides on each of the eight ledges, with the print facing outward', () => {
    const g = deskContents();
    const uv = g.getAttribute('uv'), points = g.getAttribute('position'), normal = g.getAttribute('normal');
    const cells = GUIDES.map(cellUv);
    const sides = Array.from({ length: 8 }, () => 0);
    let [low, high] = [Infinity, -Infinity];
    for (let i = 0; i < points.count; i++) {
      const [u, v] = [uv.getX(i), uv.getY(i)];
      if (!cells.some(([x, y, w, h]) => u > x && u < x + w && v > y && v < y + h)) continue;
      const p = new Vector3().fromBufferAttribute(points, i);
      const n = new Vector3().fromBufferAttribute(normal, i);
      const side = (Math.round((Math.atan2(n.x, n.z) * 4) / Math.PI) + 8) % 8;
      sides[side] = (sides[side] ?? 0) + 1;
      expect(n.dot(p)).toBeGreaterThan(2);
      // The slope rises 0.325 m over the 0.24 m from the ledge to the counter.
      expect(n.y).toBeCloseTo(0.24 / Math.hypot(0.24, 0.325), 3);
      low = Math.min(low, p.y);
      high = Math.max(high, p.y);
    }
    expect(sides).toEqual(Array.from({ length: 8 }, () => 40));
    expect(low).toBeGreaterThan(0.79);
    expect(low).toBeLessThan(0.84);
    expect(high).toBeLessThan(DESK.counter);
  });
});
