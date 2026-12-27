/**
 * Choose the silhouettes by their weights and preserve a solid after reducing each coordinate to one byte. The full sequence also checks closure
 * on the generated meshes including the walk's own readings. These checks exercise their sources, even for a drawing currently unused.
 */
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { openAlong } from '../../src/model/lib/check.js';
import { inwardAlong } from '../../src/model/lib/facing.js';
import { BOARDS } from './boards.js';
import { medoids } from './outline.js';
import type { Outline } from './outline.js';
import { PROFILES } from './profiles.js';
import { turned } from './rings.js';
import { PAD } from './solid.js';

describe('the distant forms', () => {
  it('keeps the heavier outline and breaks a tie between it and a repeated candidate in input order', () => {
    // A occurs twice. Together those works carry the same weight as C, a single work. B outweighs either.
    const outlines = [1, 2, 4, 1].map((bit): Outline => ({ bits: Uint32Array.of(bit), deep: new Uint8Array(), share: [1, 0, 0] }));
    const weights = [1, 3, 2, 1], families = outlines.map(() => 'piece');
    expect(medoids(outlines, weights, families, 2)).toEqual({ picks: [1, 0], of: [1, 0, 0, 1] });
  });

  it('closes each hand-drawn volume, including the spaces between limbs and inside the horn, after packing', () => {
    for (const { shape, triangles } of PROFILES) {
      const { position, index, normal } = shape, edges = new Map<string, number>();
      expect(index.length).toBe(3 * triangles);
      expect(triangles).toBeLessThanOrEqual(200);
      const packed = position.map((x, i) => Math.round(255 * (x + (i % 3 === 1 ? 0 : 0.5))));
      expect(packed.every((v) => v >= 0 && v <= 255)).toBe(true);
      expect(normal.every(Number.isFinite)).toBe(true);
      const corner = (i: number): string => { const k = index[i]; if (k === undefined) throw new Error('Incomplete triangle.'); return packed.slice(3 * k, 3 * k + 3).join(','); };
      for (let i = 0; i < index.length; i += 3) {
        for (let j = 0; j < 3; j += 1) {
          const a = corner(i + j), b = corner(i + (j + 1) % 3);
          if (a === b) throw new Error('An edge vanished during packing.');
          const key = a < b ? a + '/' + b : b + '/' + a;
          edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1));
        }
      }
      expect([...edges.values()].every((v) => v === 0)).toBe(true);
    }
  });

  it('joins the temple rim at the seam and bends the arms without folding through the elbow', () => {
    const up = new Vector3(0, 1, 0);
    for (const { shape } of BOARDS) {
      const mesh = new BufferGeometry(), position = Float32Array.from(shape.position, (v, i) => {
        const origin = i % 3 === 1 ? 0 : 0.5;
        return Math.round(255 * (v + origin)) / 255 - origin;
      });
      mesh.setAttribute('position', new BufferAttribute(position, 3));
      mesh.setIndex([...shape.index]);
      expect(openAlong(mesh, up)).toBeNull();
      expect(inwardAlong(mesh, up, 64).lines).toBe(0);
    }
  });

  it('lays the colours of each flat drawing side by side without folding one face back over another', () => {
    for (const { shape, family } of BOARDS) {
      if (family !== 'board') continue;
      const point = (i: number): Vector3 => new Vector3().fromArray(shape.position, 3 * (shape.index[i] ?? 0));
      for (let i = 0; i < shape.index.length; i += 3) {
        const a = point(i), normal = point(i + 1).sub(a).cross(point(i + 2).sub(a));
        expect(normal.dot(new Vector3().fromArray(shape.normal, 3 * (shape.index[i] ?? 0)))).toBeGreaterThan(0);
      }
    }
  });

  it('closes a concave ring with each triangle looking out, even at a single cell', () => {
    const side = 2 + 2 * PAD, solid = new Uint8Array(side ** 3);
    solid[PAD * (1 + side + side * side)] = 1;
    for (const axis of [0, 1, 2] as const) {
      const [form] = turned({ solid, wide: [side, side, side], spots: new Map(), n: [2, 2, 2], size: [1, 1, 1] }, axis, 6, 1);
      if (!form) throw new Error('No turned form for the single cell.');
      const point = (i: number): Vector3 => new Vector3().fromArray(form.position, 3 * (form.index[i] ?? 0));
      expect(form.index.length).toBe(3 * (12 + 4 + 4));
      for (let i = 3 * 12; i < form.index.length; i += 3) {
        const a = point(i), normal = point(i + 1).sub(a).cross(point(i + 2).sub(a));
        expect(normal.getComponent(axis) * (i < 3 * 16 ? -1 : 1)).toBeGreaterThan(0);
      }
    }
  });
});
