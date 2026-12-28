/** Front sections of the cornice block in Gallery 137, before its final fit to the display box.
 * These check visible joins and clearances. Only the open hand has four exposed fingertips. */
import { Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';

import { madeOf } from './made.js';
import { nearWork } from './near.js';
import { assemble } from './work.js';

const size = { w: 0.61, h: 0.445, d: 0.13 };
const seed = 547283 % 9973;
const carving = assemble('thoth skin:sandstone', { size, seed, sample: '#bbb1a5', fine: 0.85 });
const { p, idx } = carving;
const point = (i: number): Vector3 => new Vector3().fromArray(p, 3 * (idx[i] ?? -1));
const faces = Array.from({ length: idx.length / 3 }, (_, i) => [point(3 * i), point(3 * i + 1), point(3 * i + 2)] as const);
const ray = new Ray(new Vector3(), new Vector3(0, 0, -1)), hit = new Vector3();
const mm = 0.001 / size.w;

it('uses the fitted sandstone carving for the work on display in Gallery 137', () => {
  const made = madeOf(547283);
  if (!made) throw new Error('Missing cornice block.');
  expect(made.size).toEqual(size);
  const actual = nearWork(made.detail.record);
  const expected = carving.shape(size.w, size.h, size.d, seed);
  expect(actual.index.length).toBe(3 * made.detail.triangles);
  for (const key of ['position', 'index', 'colour'] as const) {
    const data = actual[key], reference = expected[key];
    expect(data.length, key).toBe(reference.length);
    expect(data.every((v, i) => v === reference[i]), key).toBe(true);
  }
});

// The slab's roughness reaches 0.004 of its height. Count only the carving above it.
function raised(u: number, v: number, lift = 0.007): boolean {
  ray.origin.set((u - 0.5) * size.w, v * size.h, 1);
  const z = size.d / 2 + (lift - 0.02) * size.h;
  return faces.some(([a, b, c]) => Math.max(a.z, b.z, c.z) > z && ray.intersectTriangle(a, b, c, true, hit) !== null && hit.z > z);
}

function section(left: number, right: number, v: number): { start: number; end: number }[] {
  const runs: { start: number; end: number }[] = [];
  for (let u = left; u <= right; u += mm / 2) {
    if (!raised(u, v)) continue;
    const last = runs.at(-1);
    if (last && u - last.end < 0.75 * mm) last.end = u;
    else runs.push({ start: u, end: u });
  }
  return runs;
}

it('beds the broken underside of the neck into the stone and retains the raised profile above it', () => {
  // The neck ends on a diagonal. Below it only the 0.004 H roughness of the face can stand proud.
  const face = size.d / 2 - 0.02 * size.h;
  let below = 0;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i] ?? 0, y = p[i + 1] ?? 0;
    if (x < 0.2 * size.w || y + 0.26 * (x - 0.339 * size.w) > 0.055 * size.h) continue;
    expect((p[i + 2] ?? Infinity) - face).toBeLessThanOrEqual(0.004 * size.h);
    below++;
  }
  expect(below).toBeGreaterThan(0);
  for (const u of [0.81, 0.835, 0.86]) expect(raised(u, 0.112)).toBe(true);
});

it('keeps the roots of both arms level with the carved shoulder', () => {
  // The unsupported end of either arm stood 20 mm proud. The shoulder is 12 to 16 mm high.
  for (const [u, v] of [[0.105, 0.16], [0.205, 0.1]] as const) {
    expect(raised(u, v, 0.025)).toBe(true);
    expect(raised(u, v, 0.041)).toBe(false);
  }
});

it('leaves bare stone between the curved bill and the arm', () => {
  for (const v of [0.42, 0.45]) {
    const runs = section(0.27, 0.41, v);
    expect(runs).toHaveLength(2);
    expect(((runs[1]?.start ?? NaN) - (runs[0]?.end ?? NaN)) / mm).toBeGreaterThan(5);
  }
});

it('keeps at least 12 mm of raised stone across both wrist joins', () => {
  for (const [u, v] of [[0.415, 0.6], [0.7, 0.62]] as const) {
    for (let dy = 0; dy <= 10; dy += 1) for (const dx of [-6, -3, 0, 3, 6]) {
      expect(raised(u + (dx + 0.4 * dy) * mm, v + dy * 0.001 / size.h, 0.018), JSON.stringify({ u, dx, dy })).toBe(true);
    }
  }
});

it('separates the four fingers above the thumb and joins each to the open palm', () => {
  const fingers = section(0.39, 0.49, 0.745);
  expect(fingers).toHaveLength(4);
  fingers.forEach(({ start, end }, i) => {
    expect((end - start) / mm).toBeGreaterThan(2);
    const root = 0.43 + (i - 1.5) * 0.011, mid = (start + end) / 2;
    for (let j = 0; j <= 50; j += 1) {
      const t = j / 50;
      expect(raised(root + (mid - root) * t, 0.69 + 0.055 * t), JSON.stringify({ i, j })).toBe(true);
    }
  });
});

it('closes all four sides of the block up to the rough carved face', () => {
  const at = size.d / 2 - 0.025 * size.h;
  for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
    const side = new Ray(new Vector3(x, y + size.h / 2, at), new Vector3(-x, -y, 0));
    const hits = faces.flatMap(([a, b, c]) => {
      const q = side.intersectTriangle(a, b, c, true, hit);
      return q ? [q.x * x + (q.y - size.h / 2) * y] : [];
    });
    expect(Math.max(...hits), JSON.stringify([x, y])).toBeGreaterThan((x ? size.w : size.h) * 0.42);
  }
});
