/** The three falcons of Gallery 138, in millimetres. The records give the overall
 * measures. The heights of the supports and the proportions of the crowns are estimates. */
import { BufferAttribute, BufferGeometry, Matrix4, Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';

import { FORMS } from '../../../build/form-kinds.js';
import { buildForm } from '../../../build/forms.js';
import { worldTriangles } from '../../lib/check.js';
import { madeOf } from './made.js';
import './near.js';

it('retains the figures behind the portrait across the open aisle', () => {
  // Cat, block statue and head, 25, 44 and 18 pixels tall from the two ends of the aisle.
  expect([570740, 547800, 552855].map((id) => madeOf(id)?.detail.reach)).toEqual([17.2, 18, 16.3]);
});

for (const [id, w, h, d, support, metal] of [
  [570717, 38, 132, 91, 'none', 'dark'],
  [552456, 45, 122, 124, 'tapered', 'green'],
  [552436, 42, 105, 170, 'rectangular', 'gilt'],
] as const) {
  it(`keeps the scale, support, feet and double crown of falcon ${String(id)}`, () => {
    const made = madeOf(id);
    if (!made) throw new Error('Missing falcon');
    // 1080 pixels over a 45 degree field. Keep the crown across the cases down to about 12 pixels.
    const focal = 540 / Math.tan(Math.PI / 8);
    const distance = (Math.max(w, h, d) / 1000) * focal / 12;
    expect(made.detail.reach).toBe(Math.min(18, Math.round(distance * 10) / 10));
    const { min, max, position, colour, index } = buildForm(made.detail.record, FORMS);
    expect(max.map((v, i) => Math.round(1000 * (v - (min[i] ?? NaN))))).toEqual([w, h, d]);
    const geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(position, 3)).setIndex(new BufferAttribute(index, 1));
    const faces = worldTriangles(geometry, new Matrix4().makeScale(1000, 1000, 1000));
    function hits(from: Vector3, direction: Vector3, axis: 'x' | 'y' | 'z'): number[] {
      const ray = new Ray(from, direction), p = new Vector3();
      return faces.flatMap((face) => ray.intersectTriangle(...face, true, p) ? [p[axis]] : []);
    }

    // Look straight down between the talons, then across each end of the box and the plate above it.
    const below = hits(new Vector3(0.2, support === 'none' ? 4 : 39, 20), new Vector3(0, -1, 0), 'y');
    const base = support === 'none' ? 0 : Math.max(...below);
    if (support === 'none') expect(below).toEqual([]);
    else {
      expect(Math.abs(base - 35)).toBeLessThan(3);
      const edge = (y: number, z: number): number => Math.max(...hits(new Vector3(w, y, z), new Vector3(-1, 0, 0), 'x'));
      for (const z of [-1, 1]) expect(edge(base / 2, z * d * 0.43)).toBeGreaterThan(w * 0.4);
      const rear = edge(base - 1, -30), front = edge(base - 1, 30);
      expect(rear).toBeGreaterThan(8);
      expect(front).toBeLessThan(w * 0.4);
      if (support === 'tapered') expect(front - rear).toBeGreaterThan(2);
      else expect(Math.abs(front - rear)).toBeLessThan(0.5);
    }

    // Exclude the supporting surface itself from all three contact checks.
    const bird = faces.filter((face) => face.some((p) => p.y > base + 0.25)).flat();
    const lowest = (region: (p: Vector3) => boolean): number => Math.min(...bird.filter(region).map((p) => p.y));
    for (const side of [-1, 1]) expect(lowest((p) => p.z > 17 && side * p.x > 1)).toBeCloseTo(base, 0);
    expect(lowest((p) => p.z < -24 && Math.abs(p.x) < 7)).toBeCloseTo(base, 0);

    // Two separate front faces high in the crown. Average the metal across its worn patches.
    const peaks = hits(new Vector3(0.2, base + 0.8 * (h - base), d), new Vector3(0, 0, -1), 'z');
    expect(Math.max(...peaks) - Math.min(...peaks)).toBeGreaterThan(12);
    let red = 0, green = 0;
    for (let i = 0; i < position.length; i += 3) if ((position[i + 1] ?? 0) * 1000 > 0.8 * h) {
      red += colour[i] ?? 0;
      green += colour[i + 1] ?? 0;
    }
    expect(green > red * 1.08 ? 'green' : red > green * 1.15 ? 'gilt' : 'dark').toBe(metal);
  });
}
