/** Examine the solid part of a haircut. A few fine, translucent hairs can still leave the outline looking cut from a single sheet. */
import { Triangle, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { makeParts } from '../cast/parts.js';
import { SHEET_H, SHEET_W, chart } from '../draw/atlas.js';
import type { Mesh } from '../draw/mesh.js';

type Face = readonly [number, number, number];

/** Separate the connected surfaces, largest first. Ignore the translucent flyaways. */
function layers(mesh: Mesh): Face[][] {
  const faces: Face[] = [], parent = Int32Array.from({ length: mesh.position.length / 3 }, (_, i) => i);
  const root = (v: number): number => {
    for (;;) {
      const next = parent[v];
      if (next === undefined || next === v) return v;
      v = next;
    }
  };
  for (let i = 0; i < mesh.index.length; i += 3) {
    const a = mesh.index[i], b = mesh.index[i + 1], c = mesh.index[i + 2];
    if (a === undefined || b === undefined || c === undefined || mesh.kind[4 * a + 3] !== 1) continue;
    parent[root(b)] = root(a);
    parent[root(c)] = root(a);
    faces.push([a, b, c]);
  }
  const groups = new Map<number, Face[]>();
  for (const f of faces) {
    const id = root(f[0]), own = groups.get(id) ?? [];
    own.push(f);
    groups.set(id, own);
  }
  return [...groups.values()].sort((a, b) => b.length - a.length);
}

it('raises separate tapered locks from the near cut', () => {
  for (const style of ['bob', 'long', 'wavy', 'tousled']) {
    const name = 'hair.' + style, part = makeParts([name], () => 0).get(name);
    if (!part) throw Error('Missing haircut');
    const m = part.meshes[0];
    if (!m) throw Error('Missing close mesh');
    const [base, ...locks] = layers(m);
    if (!base) throw Error('Missing shell');
    expect(locks.length, name).toBeGreaterThan(8);
    for (const other of part.meshes.slice(1)) expect(layers(other)).toHaveLength(1);

    const point = (i: number): Vector3 => new Vector3().fromArray(m.position, i * 3).multiplyScalar(1000);
    const shell = base.map(([a, b, c]) => new Triangle(point(a), point(b), point(c)));
    const hit = new Vector3();
    const gap = (p: Vector3): number => {
      let best = Infinity;
      for (const tri of shell) best = Math.min(best, tri.closestPointToPoint(p, hit).distanceToSquared(p));
      return Math.sqrt(best);
    };
    for (const lock of locks) {
      // Rows follow the lock. Its root meets the main surface within a millimetre, the middle
      // lifts into view and the tip ends in a few strands, less than a fifth of the full width.
      const rows = [...new Set(lock.flat())].sort((a, b) => (m.chart[a * 2 + 1] ?? 0) - (m.chart[b * 2 + 1] ?? 0));
      let most = 0, wide = 0;
      for (let i = 0; i < rows.length; i += 2) {
        const p = point(rows[i] ?? -1), q = point(rows[i + 1] ?? -1);
        wide = p.distanceTo(q);
        most = Math.max(most, wide);
        if (i === 0) expect(gap(p.lerp(q, 0.5))).toBeLessThan(1);
      }
      const mid = 2 * Math.floor(rows.length / 4);
      expect(gap(point(rows[mid] ?? -1).lerp(point(rows[mid + 1] ?? -1), 0.5))).toBeGreaterThan(0.5);
      expect(wide).toBeLessThan(most * 0.2);
    }
  }
});

it('keeps the two sides of the part the same colour where they meet', () => {
  for (const style of ['bob', 'long', 'wavy']) {
    const name = 'hair.' + style, sheet = makeParts([name], () => 0).get(name)?.sheet;
    if (!sheet) throw Error('Missing haircut');
    const [, v] = chart({ x: 0, y: 0, w: SHEET_W, h: SHEET_H }, 1, 1, 0, 0);
    const row = Math.floor(v * SHEET_H) * SHEET_W;
    let worst = 0;
    for (let i = 0; i < SHEET_W / 2; i++) {
      const a = 4 * (row + i), b = 4 * (row + SHEET_W - 1 - i);
      for (const c of [0, 1, 2]) worst = Math.max(worst, Math.abs((sheet.tint[a + c] ?? NaN) - (sheet.tint[b + c] ?? NaN)));
      worst = Math.max(worst, Math.abs((sheet.facing[a + 3] ?? NaN) - (sheet.facing[b + 3] ?? NaN)));
    }
    expect(worst, name).toBeLessThanOrEqual(1);
  }
});

/** A mesh reaches below the visible edge. Sample its triangles on the opaque side
 * of the half-coverage contour, including between rows and between strands. */
function covered(mesh: Mesh, tint: Uint8Array): Vector3[] {
  const [base] = layers(mesh);
  if (!base) throw Error('Missing middle shell');
  const points: Vector3[] = [];
  const point = (i: number): Vector3 => new Vector3().fromArray(mesh.position, i * 3);
  for (const [a, b, c] of base) {
    const u = point(a), v = point(b), w = point(c);
    const at = (i: number, d: number): number => (mesh.chart[2 * i + d] ?? NaN) / 65535;
    if (Math.max(at(a, 1), at(b, 1), at(c, 1)) < 0.5) continue;
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) {
      const k = 8 - i - j;
      const sample = (d: number): number => (i * at(a, d) + j * at(b, d) + k * at(c, d)) / 8;
      const texel = Math.floor(sample(1) * SHEET_H) * SHEET_W + Math.floor(sample(0) * SHEET_W);
      if ((tint[4 * texel + 3] ?? 0) >= 128) points.push(u.clone().multiplyScalar(i / 8).addScaledVector(v, j / 8).addScaledVector(w, k / 8));
    }
  }
  return points;
}

it('keeps raised tips within two pixels of the shoulder cut when detail changes', () => {
  for (const style of ['bob', 'long', 'wavy']) {
    const name = 'hair.' + style, part = makeParts([name], () => 0).get(name);
    const close = part?.meshes[0], middle = part?.meshes[1];
    if (!close || !middle || !part.sheet) throw Error('Missing haircut');
    const surface = covered(middle, part.sheet.tint);
    const [, ...locks] = layers(close);
    let worst = 0, count = 0;
    for (const lock of locks) {
      const v = (i: number): number => close.chart[2 * i + 1] ?? NaN;
      const rows = [...new Set(lock.flat())].sort((a, b) => v(a) - v(b));
      if (v(rows[0] ?? -1) < 65535 / 2) continue; // Above the temples.
      const point = (i: number): Vector3 => new Vector3().fromArray(close.position, 3 * i);
      const tip = point(rows.at(-1) ?? -1).lerp(point(rows.at(-2) ?? -1), 0.5);
      let nearest = Infinity;
      for (const p of surface) nearest = Math.min(nearest, p.distanceToSquared(tip));
      worst = Math.max(worst, Math.sqrt(nearest));
      count++;
    }
    expect(count, name).toBeGreaterThan(8);
    // At first sight the finest mesh enters at 350 × 1.08 pixels per metre (draw/level.ts).
    expect(378 * worst, name).toBeLessThan(2);
  }
});

it('sweeps loose temple hairs up from the receding band on both sides', () => {
  const name = 'hair.ring', part = makeParts([name], () => 0).get(name), close = part?.meshes[0];
  if (!part || !close) throw Error('Missing receding haircut');
  const [base, ...tufts] = layers(close);
  if (!base) throw Error('Missing shell');
  for (const mesh of part.meshes.slice(1)) expect(layers(mesh)).toHaveLength(1);

  const point = (i: number): Vector3 => new Vector3().fromArray(close.position, 3 * i).multiplyScalar(1000);
  const shell = base.map(([a, b, c]) => new Triangle(point(a), point(b), point(c)));
  const hit = new Vector3();
  const gap = (p: Vector3): number => {
    let best = Infinity;
    for (const tri of shell) best = Math.min(best, tri.closestPointToPoint(p, hit).distanceToSquared(p));
    return Math.sqrt(best);
  };
  let left = 0, right = 0;
  for (const lock of tufts) {
    // Each pair of vertices spans one section of the lock. Read it up
    // from the temple, whose roots sit lower than the tapering tips.
    const ids = [...new Set(lock.flat())].sort((a, b) => a - b);
    const centre = (i: number): Vector3 => point(ids[i] ?? -1).lerp(point(ids[i + 1] ?? -1), 0.5);
    const root = centre(0), tip = centre(ids.length - 2), middle = 2 * Math.floor(ids.length / 4);
    expect(gap(root)).toBeLessThan(1);
    const lift = gap(centre(middle));
    expect(lift).toBeGreaterThan(0.5);
    expect(lift).toBeLessThan(4);
    expect(tip.y).toBeGreaterThan(root.y);
    const width = (i: number): number => point(ids[i] ?? -1).distanceTo(point(ids[i + 1] ?? -1));
    expect(width(ids.length - 2)).toBeLessThan(width(middle) * 0.2);
    if (root.x < -45) left++;
    if (root.x > 45) right++;
  }
  expect(Math.min(left, right)).toBeGreaterThan(6);
});
