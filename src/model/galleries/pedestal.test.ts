/**
 * The numbered galleries' pedestal (./pedestal.ts). The built one stays in the unit box that the plain one is and reaches all six of its sides, so the walk, the
 * labels and the shadows take either for the other. The plain one's shader is written into three.js's own by the names of its parts: each must be there to be
 * found, or the box would be drawn as a box. And every work whose pedestal the sun reaches is one on view.
 */
import { ShaderLib, Vector3 } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';
import { describe, expect, it } from 'vitest';

import { noRenderer } from '../../build/testing.js';
import { openAlong } from '../lib/check.js';
import { IN_SUN } from './in-sun.js';
import { boxed, pedestal } from './pedestal.js';
import { GALLERY_PLACEMENTS } from './placements.js';

describe('the built pedestal', () => {
  it.each([['open', false, 48], ['under a case', true, 60]] as const)('%s fills the unit box and is closed from every side', (_name, glazed, triangles) => {
    const shape = pedestal(glazed);
    expect(shape.index?.count).toBe(3 * triangles);
    expect(shape.boundingBox?.min.toArray()).toEqual([-0.5, 0, -0.5]);
    expect(shape.boundingBox?.max.toArray()).toEqual([0.5, 1, 0.5]);
    for (const way of [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)]) expect(openAlong(shape, way)).toBeNull();
  });
});

describe('the plain box in its place', () => {
  it('finds every part of the shader that it adds to', () => {
    const shader = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
    boxed.onBeforeCompile(shader, noRenderer);
    expect(shader.vertexShader).toContain('vDeckEye = ');
    for (const part of ['void deckPart(', 'vec3 deckNormal', 'gl_FragDepth', 'normal = normalize(mat3(viewMatrix) * deckNormal)', '#undef vViewPosition']) {
      expect(shader.fragmentShader).toContain(part);
    }
  });
});

it('builds the pedestals that the sun reaches for works on view', () => {
  const placed = new Set(GALLERY_PLACEMENTS.map(({ id }) => id));
  expect([...IN_SUN].filter((id) => !placed.has(id))).toEqual([]);
});
