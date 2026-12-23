/** The Great Hall's printed sheet takes a tenth of a second to draw, so loading the page's modules must not draw it. */
import { BufferGeometry, Camera, Group, Object3D, Scene } from 'three';
import { afterEach, expect, it, vi } from 'vitest';

import { noRenderer } from '../../build/testing.js';

/** A pen whose every method does nothing and whose every measure is one. */
function pen(): CanvasRenderingContext2D {
  const nothing: unknown = new Proxy(() => nothing, { get: (_, key) => (key === 'width' ? 1 : nothing) });
  return nothing as CanvasRenderingContext2D;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it('is drawn once, when a material that shows it is prepared or first drawn, and never as the modules load', async () => {
  const getContext = vi.fn(pen);
  const createElement = vi.fn(() => ({ width: 0, height: 0, getContext }));
  vi.stubGlobal('document', { createElement });
  const { print, sheet, withSheet } = await import('./hall-print.js');
  const { prepareTextures } = await import('../texture-uniform.js');
  expect(createElement).not.toHaveBeenCalled();
  expect([print.map, sheet?.version]).toEqual([sheet, 0]);

  const wall = withSheet(print.clone());
  wall.onBeforeRender(noRenderer, new Scene(), new Camera(), new BufferGeometry(), new Object3D(), new Group());
  prepareTextures([print, wall]);
  expect(createElement).toHaveBeenCalledTimes(1);
  expect(getContext).toHaveBeenCalledWith('2d', { willReadFrequently: true });
  expect(sheet?.version).toBe(1);
});

it('is not there without a page, so that the traced light takes a fitting by its own colour', async () => {
  const { print, sheet } = await import('./hall-print.js');
  expect([sheet, print.map]).toEqual([null, null]);
});
