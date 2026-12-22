import { Box3, Mesh, PerspectiveCamera, Texture, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { BlendWindow, distantShare, drawDistant } from './detail-blend.js';
import type { DetailBlend } from './detail-blend.js';

function form(x: number, z: number): DetailBlend {
  const box = new Box3(new Vector3(x - .4, -.8, z - .35), new Vector3(x + .4, .8, z + .35));
  return { box, far: .75, mesh: new Mesh(), slot: 1, table: Uint8Array.of(0, 255, 0, 255), state: new Texture() };
}

describe('changing detail on an installed sculpture', () => {
  it('gives both directions the same light and holds a full close view', () => {
    const reach = 3.75;
    const sample = (i: number) => distantShare(reach - i / 60, reach);
    expect(sample(-25)).toBe(1);
    expect(sample(0)).toBe(1);
    expect(sample(22.5)).toBeCloseTo(.5, 8);
    expect(sample(45)).toBe(0);
    expect(sample(165)).toBe(0);
    for (let k = 1; k <= 45; k++) {
      expect(sample(k)).toBeLessThan(sample(k - 1));
      expect(sample(k - 1) - sample(k)).toBeLessThan(.034);
      expect(sample(k) + sample(45 - k)).toBeCloseTo(1, 8);
    }
  });

  it('restores both objects and the original table even on a lost frame', () => {
    const first = form(-1, -4);
    const second = { ...first, slot: 3, mesh: new Mesh() };
    second.mesh.visible = false;
    expect(() => {
      drawDistant([first, second], () => {
        expect(first.mesh.visible).toBe(false);
        expect(second.mesh.visible).toBe(false);
        expect([...first.table]).toEqual([0, 0, 0, 0]);
        throw new Error('lost frame');
      });
    }).toThrow('lost frame');
    expect(first.mesh.visible).toBe(true);
    expect(second.mesh.visible).toBe(false);
    expect([...first.table]).toEqual([0, 255, 0, 255]);
    expect(first.state.version).toBeGreaterThanOrEqual(2);
  });

  it('contains the two projected views, ignores hidden ones and discards the weights on a cut', () => {
    const lens = new PerspectiveCamera(45, 1600 / 900, .03, 25_000);
    const near = form(-2, -3.5), back = form(.9, -4.5), hidden = form(.3, 3);
    const mix = new BlendWindow();
    const patch = mix.project([back, hidden, near, form(-8, -4)], lens, 1600, 900);
    if (!patch) throw new Error('No patch');
    expect(patch.forms).toEqual([near, back]);
    expect(mix.weights.toArray()).toEqual([.75, .75, 0, 0]);
    for (const { box } of [near, back]) {
      for (const point of [box.min, box.max]) {
        const { x, y } = point.clone().project(lens);
        expect((1 + x) * 800).toBeGreaterThan(patch.left);
        expect((1 + x) * 800).toBeLessThan(patch.right);
        expect((1 + y) * 450).toBeGreaterThan(patch.bottom);
        expect((1 + y) * 450).toBeLessThan(patch.top);
      }
    }
    expect(mix.project([hidden], lens, 1600, 900)).toBeNull();
    expect(mix.weights.toArray()).toEqual([0, 0, 0, 0]);
  });
});
