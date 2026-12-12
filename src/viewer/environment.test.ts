import { expect, it } from 'vitest';

import { supportsRoomReflections } from './environment.js';

it('keeps room reflections with either renderable half-float extension and falls back with texture sampling alone', () => {
  const full = 'EXT_color_buffer_float';
  const half = 'EXT_color_buffer_half_float';
  const sampling = 'OES_texture_float_linear';
  for (const extensions of [[full], [half], [full, half], [sampling, half]]) {
    expect(supportsRoomReflections(new Set(extensions)), extensions.join(', ')).toBe(true);
  }
  expect(supportsRoomReflections(new Set([sampling]))).toBe(false);
  expect(supportsRoomReflections(new Set<string>())).toBe(false);
});
