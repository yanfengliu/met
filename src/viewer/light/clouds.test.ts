/** The dome must never read the unfinished part of the sky or leave a still half resolved. */
import { Vector3 } from 'three';
import type { WebGLRenderer, WebGLRenderTarget } from 'three';
import { expect, it } from 'vitest';

import { Clouds } from './clouds.js';

function painter() {
  const clouds = new Clouds(new Vector3(1, 1, 1));
  const strips: number[][] = [];
  let bound: WebGLRenderTarget | null = null;
  const renderer = {
    autoClear: true,
    getRenderTarget: () => bound,
    setRenderTarget: (target: WebGLRenderTarget | null) => { bound = target; },
    render: () => {
      if (!bound) throw new Error('Missing target');
      strips.push([bound.scissor.x, bound.scissor.z, bound.height]);
    },
  } as unknown as WebGLRenderer;
  clouds.first(renderer);
  return { clouds, renderer, strips };
}

it('paints every strip once, then brings in the full sky without dropping the preview early', () => {
  const { clouds, renderer, strips } = painter();
  expect(strips).toEqual([[0, 1024, 256]]);
  let previous = 0;
  for (let frame = 1; frame <= 73; frame++) {
    const full = clouds.next(renderer);
    expect(clouds.done).toBe(frame === 73);
    if (frame < 64) {
      expect(full).toBeNull();
      expect(clouds.share).toBe(0);
    } else {
      expect(full).not.toBeNull();
      expect(clouds.share).toBeGreaterThan(previous);
      expect(clouds.share - previous).toBeLessThan(0.16);
      previous = clouds.share;
    }
  }
  expect(previous).toBe(1);
  expect(clouds.next(renderer)).toBeNull();
  expect(strips.slice(1)).toEqual(Array.from({ length: 64 }, (_, i) => [i * 64, 64, 1024]));
  expect(renderer.autoClear).toBe(true);
  expect(renderer.getRenderTarget()).toBeNull();
  clouds.dispose();
});

it('finishes a still immediately, even while the full sky is coming in', () => {
  for (const frames of [0, 1, 64, 70]) {
    const { clouds, renderer, strips } = painter();
    for (let i = 0; i < frames; i++) clouds.next(renderer);
    expect(clouds.next(renderer, true)).not.toBeNull();
    expect(clouds.done).toBe(true);
    expect(clouds.share).toBe(1);
    expect(clouds.next(renderer, true)).toBeNull();
    expect(strips.slice(1).reduce((sum, s) => sum + (s[1] ?? 0), 0)).toBe(4096);
    clouds.dispose();
  }
});
