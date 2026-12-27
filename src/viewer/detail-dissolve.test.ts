/**
 * How a work of the galleries passes from its far shape to its near form (./detail-dissolve.ts), on two works that stand side by side:
 * - no frame changes a work's share of the pixels by more than one step, one every third frame, and the fold's state always holds the share the material draws;
 * - a still page has the whole near form at once; past OUTER times its reach a work goes back the same way, and between the two it ends what it began;
 * - the last wanted go back when the layer draws all it may.
 * Bound: it reads steps and bytes; whether a step is seen is looked at in the frames of a walk.
 */
import { Box3, BufferGeometry, Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import type { DetailObject } from '../build/detail.js';
import { STEP, STEPS } from '../model/galleries/forms/far-material.js';
import { Dissolve, OUTER } from './detail-dissolve.js';
import { detailMaterial } from './detail-material.js';
import type { NearSet } from './detail-near.js';

const REACH = 5;
const work = (index: number, x: number): DetailObject => ({ index, box: new Box3(new Vector3(x, 0, 0), new Vector3(x, 2, 0)), detail: { record: { kind: 'sculpture', work: 1, id: index }, triangles: 100, reach: REACH } }) as unknown as DetailObject;
const near = (...wanted: number[]): NearSet => ({ wanted, tiers: wanted.map(() => 'near'), ahead: [], triangles: 0, calls: wanted.length }) as unknown as NearSet;
const at = (z: number): Vector3 => new Vector3(0, 1.6, z);

function setUp(works = [work(0, 0), work(1, 0.5)]) {
  const whole = detailMaterial(), dissolve = new Dissolve(whole, true), meshes = new Map(works.map((o, i) => [i, new Mesh(new BufferGeometry(), whole)] as const)), state = new Uint8Array(works.length).fill(255);
  const share = (i: number): number => { const mesh = meshes.get(i); return mesh?.visible !== true ? 0 : mesh.material === whole ? STEPS : dissolve.materials.findIndex((m) => m === mesh.material) + 1; };
  return { whole, dissolve, meshes, state, share, go: (z: number, still = false, calls = 32, chosen = near(...works.keys())) => dissolve.set(works, meshes, chosen, calls, state, at(z), still) };
}

describe('the dissolve of the galleries’ works', () => {
  it('passes one step at a time, one every third frame, its state the share its material draws', () => {
    const { go, share, state } = setUp(), seen: number[] = [];
    let busy = true;
    for (let frame = 0; frame < 3 * STEPS + 6; frame += 1) {
      busy = go(REACH - 0.1);
      const now = share(0), was = seen.at(-1) ?? 0;
      expect(now - was, `frame ${String(frame)}`).toBeLessThanOrEqual(1);
      expect(now).toBeGreaterThanOrEqual(was);
      expect(state[0]).toBe(now >= STEPS ? 255 : now * STEP);
      seen.push(now);
    }
    expect([seen.at(-1), busy]).toEqual([STEPS, false]);
    expect(seen.filter((v) => v === 3)).toHaveLength(3);
  });

  it('shows the whole near form at once on a still page, and goes back past its outer reach only', () => {
    const { go, share } = setUp();
    go(REACH - 0.1, true);
    expect(share(0)).toBe(STEPS);
    for (let i = 0; i < 9; i += 1) go(REACH * 1.01);
    expect(share(0), 'between its reach and the outer one it stays').toBe(STEPS);
    for (let i = 0; i < 3 * STEPS + 3; i += 1) go(REACH * OUTER + 0.1);
    expect(share(0)).toBe(0);
    for (let i = 0; i < 9; i += 1) go(REACH * 1.01);
    expect(share(0), 'it does not begin again before its reach').toBe(0);
  });

  it('sends the last wanted back when the layer draws all it may, and leaves other objects alone', () => {
    const { go, share } = setUp([work(0, 0), work(1, 0.5), work(2, 1)]);
    go(2, true, 32);
    expect([0, 1, 2].map(share)).toEqual([STEPS, STEPS, STEPS]);
    go(2, true, 3);
    expect([0, 1, 2].map(share)).toEqual([STEPS, 0, 0]);
    const plain = { ...work(0, 0), detail: { record: { kind: 'sculpture', id: 1 }, triangles: 100, reach: REACH } } as unknown as DetailObject, other = setUp([plain]);
    expect(other.go(2)).toBe(false);
    expect(other.meshes.get(0)?.material).toBe(other.whole);
    expect(new Dissolve(other.whole, false).materials).toEqual([]);
  });
});
