/**
 * The relief of the Temple of Dendur: its sheets share one drawing without lying over each other, the scenes that repeat stay on their sheets, and the shader turns
 * the normal along the ways of the world, so that a scene drawn once and laid mirrored on the opposite wall is still cut in and not raised.
 * Checked on the injected program, without the browser's drawing canvas.
 */
import { ShaderLib } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';
import { expect, it, vi } from 'vitest';

import { noRenderer } from '../../build/testing.js';
import { floorMirror } from '../floor-gloss.js';
import { REPEATS, SHEETS, SIDE } from './dendur-atlas.js';
import { dendurFloor, graniteStone } from './dendur-surface.js';
import { templeStone } from './relief.js';

vi.mock('./dendur-laid.js', async (original) => ({ ...await original<object>(), reliefDrawing: () => null }));

it('keeps every sheet inside the drawing and off the others, a pixel or more between two', () => {
  const sheets = Object.entries(SHEETS);
  for (const [name, s] of sheets) {
    expect(s.x >= 0 && s.y >= 0 && s.x + s.w <= SIDE && s.y + s.h <= SIDE, name).toBe(true);
    // Some 310 pixels to the metre up and across, or more on the small ones; the unrolled column's width is an angle.
    expect(s.h / s.tall, name).toBeGreaterThan(250);
    if (name !== 'column') expect((s.w / s.width) / (s.h / s.tall), name).toBeGreaterThan(0.9);
    for (const [other, t] of sheets) if (other !== name) expect(s.x + s.w < t.x || t.x + t.w < s.x || s.y + s.h < t.y || t.y + t.h < s.y, `${name} and ${other}`).toBe(true);
  }
  for (const [name, { from, to }] of Object.entries(REPEATS)) {
    const sheet = SHEETS[name as keyof typeof REPEATS];
    expect(from >= sheet.from && to <= sheet.from + sheet.width && to > from, name).toBe(true);
  }
});

it('takes the slope along the wall in the world’s metres, whichever way round its sheet is laid', () => {
  const shader = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
  templeStone.onBeforeCompile(shader, noRenderer);
  const source = shader.fragmentShader;
  // The step along the wall goes through the sheet's own scale, whose sign is turned over on a mirrored one.
  expect(source).toContain('vec2 per = lay.xy / ');
  expect(source).toContain('at + vec2(reach * turn * per.x, 0.)');
  expect(source).toContain('stoneNormal - cut.x * way - cut.y * vec3(0., 1., 0.)');
  // Both antae and both jambs lie the two ways, as do the gate's two piers.
  for (const name of ['anta', 'jamb', 'pier'] as const) {
    const scale = (SHEETS[name].w / SHEETS[name].width).toFixed(5);
    expect(source, name).toContain(`lay = vec4(${scale}, `);
    expect(source, name).toContain(`lay = vec4(-${scale}, `);
  }
  expect(Object.keys(shader.uniforms).sort()).toEqual(['finishGrain', 'stoneGrain', 'templeRelief']);
});

it('shares one granite program while only the honed floor takes the room’s reflection', () => {
  const floor = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
  const split = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
  dendurFloor.onBeforeCompile(floor, noRenderer);
  graniteStone.onBeforeCompile(split, noRenderer);
  expect(graniteStone.customProgramCacheKey()).toBe(dendurFloor.customProgramCacheKey());
  expect(split.vertexShader).toBe(floor.vertexShader);
  expect(split.fragmentShader).toBe(floor.fragmentShader);
  expect(floor.uniforms['floorShine']).toBe(floorMirror.strength);
  expect(split.uniforms['floorShine']).not.toBe(floorMirror.strength);
  expect(split.uniforms['floorShine']?.value).toBe(0);
  expect([graniteStone.roughness, dendurFloor.roughness]).toEqual([0.72, 0.4]);
  expect(split.vertexShader).toContain('instanceMatrix');
  // Both stones still reflect the temple and gate. The room's own images are behind a separate switch.
  expect(split.fragmentShader).toMatch(/#define\s+fieldMirrored\s+glossSeen\s+#include\s+<lights_fragment_maps>/);
  expect(split.fragmentShader).toMatch(/if\s*\(\s*floorShine\s*>\s*0[^}]*floorMirrored\(/);
  for (const shader of [split, floor]) {
    expect(shader.uniforms['floorFine']).toBe(floorMirror.fine);
    expect(shader.uniforms['floorCoarse']).toBe(floorMirror.coarse);
  }
});
