import { DataTexture, MeshStandardMaterial } from 'three';
import { expect, it, vi } from 'vitest';
import { prepareTextures, textureUniform } from './texture-uniform.js';

it('makes each texture once on preparation or first read and leaves unused materials alone', () => {
  const room = new MeshStandardMaterial(), detail = new MeshStandardMaterial();
  const draw = vi.fn(() => new DataTexture());
  const a = textureUniform(room, draw), b = textureUniform(room, draw), later = textureUniform(detail, draw);
  expect(draw).not.toHaveBeenCalled();
  prepareTextures([room]);
  prepareTextures([room]);
  expect(draw).toHaveBeenCalledTimes(2);
  expect(a.value).not.toBe(b.value);
  expect(later.value).toBe(later.value);
  prepareTextures([detail]);
  expect(draw).toHaveBeenCalledTimes(3);
});
