/** Let the installed PMREMGenerator make its own materials and drive its public
 * renderer calls. Record program lifetime and target changes without a GPU. */
import { ACESFilmicToneMapping, Mesh, WebGLRenderTarget } from 'three';
import type { Color, Material, Object3D, WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';

import { withSkyPrograms } from './startup.js';

function record(extension: string, fail = false) {
  const original = new WebGLRenderTarget(8, 8);
  const linked = new Set<Material>();
  const released = new Set<Material>();
  const events: string[] = [];
  const draw = (): never => { throw new Error('Unexpected draw'); };
  let current = original, face = 4, level = 2;
  const adapter = {
    extensions: new Set([extension]),
    xr: { enabled: true },
    state: { buffers: { depth: { getReversed: () => false } } },
    autoClear: true, toneMapping: ACESFilmicToneMapping,
    getClearColor: (colour: Color) => colour.set(0),
    getRenderTarget: () => current,
    getActiveCubeFace: () => face,
    getActiveMipmapLevel: () => level,
    setRenderTarget(target: WebGLRenderTarget, side = 0, mip = 0) {
      current = target;
      face = side;
      level = mip;
      if (target !== original) {
        events.push(`target ${String(target.width)}×${String(target.height)}`);
        target.addEventListener('dispose', () => events.push('dispose target'));
      }
    },
    getContext: () => ({ flush: () => events.push('flush') }),
    render: draw,
    compile(root: Object3D) {
      expect(adapter.render).toBe(draw);
      expect(current).not.toBe(original);
      root.traverse(o => {
        if (!(o instanceof Mesh)) return;
        const material = o.material as Material | Material[];
        if (Array.isArray(material) || linked.has(material)) return;
        linked.add(material);
        material.addEventListener('dispose', () => released.add(material));
      });
      if (fail) throw new Error('Shader failure');
    },
  };
  const renderer = adapter as unknown as WebGLRenderer;
  function checkState(): void {
    expect(current).toBe(original);
    expect([face, level]).toEqual([4, 2]);
    expect(adapter.render).toBe(draw);
    expect(renderer.xr.enabled).toBe(true);
    expect(renderer.autoClear).toBe(true);
    expect(renderer.toneMapping).toBe(ACESFilmicToneMapping);
  }
  return { renderer, linked, released, events, checkState };
}

describe('preparing the sky programs', () => {
  it.each(['EXT_color_buffer_float', 'EXT_color_buffer_half_float'])('links for %s before building and releases after lighting', async extension => {
    const r = record(extension);
    await withSkyPrograms(r.renderer, () => {
      r.checkState();
      expect([...r.linked].map(m => m.name)).toEqual(expect.arrayContaining(['clouds', 'sky', 'PMREM.Background', 'SphericalGaussianBlur', 'PMREMGGXConvolution']));
      expect(r.released.size).toBe(0);
      r.events.push('build');
    });
    expect(r.events).toEqual(['target 1×1', 'flush', 'dispose target', 'build']);
    expect(r.released).toEqual(r.linked);
  });

  it('leaves devices without the render target to the build alone', async () => {
    const r = record('OES_texture_float_linear');
    await withSkyPrograms(r.renderer, () => { r.events.push('build'); });
    r.checkState();
    expect(r.events).toEqual(['build']);
    expect(r.linked.size).toBe(0);
  });

  it.each([true, false])('cleans up when a shader or the model fails (shader failure %s)', async shader => {
    const r = record('EXT_color_buffer_float', shader);
    await expect(withSkyPrograms(r.renderer, () => { throw new Error('Model failure'); }))
      .rejects.toThrow(shader ? 'Shader failure' : 'Model failure');
    r.checkState();
    expect(r.events.at(-1)).toBe('dispose target');
    expect(r.linked.size).toBeGreaterThan(0);
    expect(r.released).toEqual(r.linked);
  });
});
