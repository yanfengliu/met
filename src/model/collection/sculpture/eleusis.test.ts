/** Independent checks on the local relief. The gallery also tests both forms after
 * placement. Measurements below use the study frame in docs/research/eleusis.md.
 */
import { describe, expect, it } from 'vitest';

import { eleusis, eleusisField } from './eleusis.js';
import { ELEUSIS_HEIGHT, ELEUSIS_WIDTH, eleusisTile } from './eleusis-texture.js';
import type { Built } from './out.js';

/** Read the projection of the actual triangulation, in millimetres above the field. */
function projection(built: Built, x: number, y: number): number {
  const { position: p, index: f } = built.mesh;
  const tx = ((x - 2.5) / 424 - .5) * 1.55, ty = (621.5 - y) / 620 * 2.27;
  for (let i = 0; i < (built.partTriangles.carving ?? 0) * 3; i += 3) {
    const a = (f[i] ?? 0) * 3, b = (f[i+1] ?? 0) * 3, c = (f[i+2] ?? 0) * 3;
    const ax = p[a] ?? 0, ay = p[a+1] ?? 0, az = p[a+2] ?? 0;
    const bx = (p[b] ?? 0) - ax, by = (p[b+1] ?? 0) - ay;
    const cx = (p[c] ?? 0) - ax, cy = (p[c+1] ?? 0) - ay;
    const area = bx * cy - by * cx;
    const u = (tx - ax) * cy - (ty - ay) * cx;
    const v = (ty - ay) * bx - (tx - ax) * by;
    if (u < 0 || v < 0 || u + v > area) continue;
    const z = az + (((p[b+2] ?? 0) - az) * u + ((p[c+2] ?? 0) - az) * v) / area;
    return (z - .0225) * 1000;
  }
  throw new Error('Hole in the carving');
}

/** The sides duplicate the rim vertices for their sharp normals. Weld these by
 * exact position, then each directed edge must occur once in each direction.
 */
function checkClosed(built: Built): void {
  const { position: p, normal: n, index: f } = built.mesh;
  const vertices = p.length / 3;
  const ids = new Uint32Array(vertices);
  const ring = new Map<string, number>();
  const width = Math.fround(.775), height = Math.fround(2.27);
  let error = 0;
  for (let v = 0; v < vertices; v++) {
    const i = v * 3;
    const length = Math.hypot(n[i] ?? 0, n[i+1] ?? 0, n[i+2] ?? 0);
    error = Math.max(error, Math.abs(length - 1));
    ids[v] = v;
    if (Math.abs(p[i] ?? 0) !== width && p[i+1] !== 0 && p[i+1] !== height) continue;
    const key = p.subarray(i, i + 3).join(',');
    const match = ring.get(key);
    if (match === undefined) ring.set(key, v);
    else ids[v] = match;
  }
  expect(error).toBeLessThan(1e-6);
  const pending = new Set<number>();
  let area = 0, smallest = Infinity;
  for (let i = 0; i < f.length; i += 3) {
    const a = (f[i] ?? 0) * 3, b = (f[i+1] ?? 0) * 3, c = (f[i+2] ?? 0) * 3;
    const ax = p[a] ?? 0, ay = p[a+1] ?? 0, az = p[a+2] ?? 0;
    const ux = (p[b] ?? 0) - ax, uy = (p[b+1] ?? 0) - ay, uz = (p[b+2] ?? 0) - az;
    const vx = (p[c] ?? 0) - ax, vy = (p[c+1] ?? 0) - ay, vz = (p[c+2] ?? 0) - az;
    const xy = ux * vy - uy * vx;
    if (i < (built.partTriangles.carving ?? 0) * 3) {
      if (!(xy > 0)) throw new Error('Inverted or collapsed triangle on the front');
      area += xy * .5;
    }
    smallest = Math.min(smallest, Math.hypot(xy, uy * vz - uz * vy, uz * vx - ux * vz));
    for (let j = 0; j < 3; j++) {
      const start = ids[f[i + j] ?? 0] ?? 0;
      const end = ids[f[i + (j + 1) % 3] ?? 0] ?? 0;
      if (pending.delete(end * vertices + start)) continue;
      const edge = start * vertices + end;
      if (pending.has(edge)) throw new Error('Duplicate directed edge');
      pending.add(edge);
    }
  }
  expect(area).toBeCloseTo(1.55 * 2.27, 6);
  expect(smallest).toBeGreaterThan(1e-8);
  expect(pending.size).toBe(0);
}

describe('the Great Eleusinian Relief, 14.130.9', () => {
  for (const near of [false, true]) {
    it(`keeps one outward closed slab and all three figures in the ${near ? 'near' : 'far'} carving`, () => {
      const built = eleusis(near);
      expect(built.total).toBeLessThanOrEqual(near ? 106_000 : 15_000);
      expect(built.parts.edges?.min).toEqual([Math.fround(-.775), 0, -.0625]);
      expect(built.parts.carving?.max).toEqual([Math.fround(.775), Math.fround(2.27), .0625]);
      checkClosed(built);
      // Ledge, Demeter, sceptre and offering hand, the central head and sandal,
      // Persephone's raised hand, head, torch, left forearm and the lower ledge.
      for (const [x, y, min] of [
        [95,26,28], [90,80,25], [170,184,14], [142,216,17], [236,202,24], [208,594,21],
        [238,152,15], [322,105,22], [376,210,19], [384,283,25], [189,611,30],
      ] as const) {
        expect(projection(built, x, y), [x, y].join(',')).toBeGreaterThan(min);
      }
      expect(Math.abs(projection(built, 214, 90))).toBeLessThan(1);
      expect(Math.abs(projection(built, 130, 99))).toBeLessThan(1);
    });
  }

  it('distinguishes all ten surviving pieces from the plaster cast', () => {
    const r = eleusisField(false);
    const islands = [[90,80], [41,173], [131,335], [238,152], [305,97],
      [206,273], [185,391], [376,210], [384,283], [390,341]] as const;
    islands.forEach(([x, y], i) => {
      const k = Math.round((x - 2.5) / r.dx) + Math.round((y - 1.5) / r.dy) * r.stride;
      expect(r.fragment[k]).toBe(i + 1);
    });
    expect(r.fragment[0]).toBe(0);
  });

  it('writes repeatable bottom-up normals with positive Z and preserved detail in dark cuts', () => {
    const tile = eleusisTile();
    expect(tile.length).toBe(ELEUSIS_WIDTH * ELEUSIS_HEIGHT * 4);
    expect(Buffer.from(tile).equals(eleusisTile())).toBe(true);
    let error = 0, minZ = 255, minShade = 255;
    for (let k = 0; k < tile.length; k += 4) {
      const x = tile[k] ?? 0, y = tile[k+1] ?? 0, z = tile[k+2] ?? 0;
      const length = Math.hypot(x - 127.5, y - 127.5, z - 127.5) / 127.5;
      error = Math.max(error, Math.abs(1 - length));
      minZ = Math.min(minZ, z);
      minShade = Math.min(minShade, tile[k+3] ?? 0);
    }
    expect(error).toBeLessThan(.007);
    expect(minZ).toBeGreaterThan(128);
    expect(minShade).toBeGreaterThan(30);
    // Opposite faces of the shaft of Demeter's sceptre, well above the midline.
    const i = (x: number): number => Math.round((x - 2.5) / 424 * (ELEUSIS_WIDTH - 1));
    const row = Math.round((621.5 - 184) / 620 * (ELEUSIS_HEIGHT - 1)) * ELEUSIS_WIDTH;
    expect(tile[(row + i(167)) * 4]).toBeLessThan(75);
    expect(tile[(row + i(175)) * 4]).toBeGreaterThan(180);
  });

  it('keeps the worker finish registered to the warm tile without changing the stone colour', () => {
    expect(() => eleusisTile(0)).toThrow(RangeError);
    expect(() => eleusisTile(224.5)).toThrow(RangeError);
    const warm = eleusisTile(), worker = eleusisTile(672);
    expect(worker.length).toBe(1345 * 2017 * 4);
    // Compare matching points on the slab. Fine chisel marks and surface wear
    // may change individual normals, but cannot shift a feature or the overall tone.
    let difference = 0, shift = 0, direction = 0;
    for (let j = 0; j < ELEUSIS_HEIGHT; j++) {
      for (let i = 0; i < ELEUSIS_WIDTH; i++) {
        const a = 4 * (j * ELEUSIS_WIDTH + i), b = 4 * (j * 1345 + i) * 3;
        const delta = (worker[b+3] ?? 0) - (warm[a+3] ?? 0);
        shift += delta;
        difference += Math.abs(delta);
        direction += Math.hypot(
          (worker[b] ?? 0) - (warm[a] ?? 0), (worker[b+1] ?? 0) - (warm[a+1] ?? 0), (worker[b+2] ?? 0) - (warm[a+2] ?? 0),
        ) / 127.5;
      }
    }
    const count = ELEUSIS_WIDTH * ELEUSIS_HEIGHT;
    expect(Math.abs(shift) / count).toBeLessThan(3);
    expect(difference / count).toBeLessThan(16);
    expect(direction / count).toBeLessThan(.2);
    const row = Math.round((621.5 - 184) / 620 * 2016) * 1345;
    const x = (u: number): number => Math.round((u - 2.5) / 424 * 1344);
    expect(worker[(row + x(167)) * 4]).toBeLessThan(75);
    expect(worker[(row + x(175)) * 4]).toBeGreaterThan(180);
  });
});
