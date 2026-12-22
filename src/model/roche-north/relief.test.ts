/** A mirrored cut reverses the horizontal slope, leaving its vertical bevel alone.
 * Check the injected material program, without needing the browser's drawing canvas. */
import { ShaderLib } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';
import { expect, it, vi } from 'vitest';

import { noRenderer } from '../../build/testing.js';
import { templeStone } from './relief.js';

vi.mock('./relief-drawing.js', () => ({ reliefDrawing: () => null }));

it('keeps the relief normal aligned with U on opposite walls and mirrored jambs', () => {
  const shader = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
  templeStone.onBeforeCompile(shader, noRenderer);
  const source = shader.fragmentShader;
  // Up cross the north face (+X) points toward -Z. The frieze runs toward +Z.
  expect(source).toContain('uSign = south ? 1. : -1.');
  for (const axis of ['x', 'q.x', 'z - .95']) {
    expect(source).toContain('uSign = sign(' + axis + ');');
  }
  expect(source).toContain('dy * up - dx * uSign * tangent');
});
