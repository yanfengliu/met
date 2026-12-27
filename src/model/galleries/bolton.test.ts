/** Gallery 704. The framed window and its support, the lights on each side of the tracery, and
 * the open air at its shoulders. Real input and the appearance of the enamels still need the viewer. */
import { Mesh, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { BOLTON, boltonWindow } from './bolton.js';
import { boltonGlass } from './bolton-glass.js';
import { displayOf, extent, piecesOf } from './display.js';
import { GALLERY_OBJECTS } from './objects.js';

const record = GALLERY_OBJECTS.find((e) => e.id === BOLTON);
if (!record) throw new Error('Missing Jubal and Miriam');
const display = displayOf(record);

describe('the Boltons’ organ window', () => {
  it('replaces the generic block depth with the estimated frame depth and rests the sill on its stand', () => {
    expect(display.entry.size).toEqual({ w: 3.073, h: 5.817, d: .16 });
    expect(display.entry.sizeFrom.d).toBe('estimate');
    expect(display.finish).toBe(boltonGlass);
    expect(displayOf(record).form).toBe(display.form);
    const box = extent(display);
    expect(box.min.y).toBeCloseTo(0, 6);
    expect(box.max.y).toBeCloseTo(6.017, 6);
    expect(box.max.z - box.min.z).toBeCloseTo(.45, 6);
    const [body, stand] = piecesOf(display, { x: 0, z: 0, floor: 0, facing: 0, id: BOLTON });
    if (!stand || !body) throw new Error('Missing the window or its plinth.');
    expect(body.matrix.elements[13]).toBeCloseTo(.2, 6);
    expect(stand.role).toBe('plinth');
    expect(stand.matrix.elements[5]).toBeCloseTo(body.matrix.elements[13], 6);
  });

  it('puts recessed glass inside the tracery and leaves the two shoulders open from both sides', () => {
    if (!display.form) throw new Error('No Bolton form.');
    const window = new Mesh(display.form, boltonGlass);
    for (const side of [-1, 1]) {
      const cast = (x: number, y: number) => new Raycaster(new Vector3(x / 240, 1 - y / 432, side), new Vector3(0, 0, -side)).intersectObject(window)[0];
      for (const [id, x, y] of [
        [1, -78, 284], [2, 0, 284], [3, 78, 284], [4, -39, 165], [5, 39, 165], [6, -68, 101], [7, 68, 101],
        [8, -98, 172], [9, 98, 172], [10, -25, 50], [11, 25, 50], [12, 0, 94], [13, 0, 21],
      ] as const) {
        const hit = cast(x, y);
        expect(hit?.point.z).toBeCloseTo(side * .0625, 6);
        expect(hit?.uv?.x).toBeCloseTo(id, 5);
      }
      expect(cast(39, 285)?.point.z).toBeCloseTo(side * .5, 6);
      expect(cast(-39, 285)?.point.z).toBeCloseTo(side * .5, 6);
      expect(cast(92, 30)).toBeUndefined();
      expect(cast(-92, 30)).toBeUndefined();
    }
  });

  it('draws a single repeatable solid within a thousand triangles at all distances', () => {
    const a = boltonWindow(), b = boltonWindow();
    if (!a.index || !b.index) throw new Error('Missing window triangles.');
    expect(a.index.count / 3).toBeLessThanOrEqual(1000);
    expect(a.index.array).toEqual(b.index.array);
    for (const key of ['position', 'normal', 'uv']) expect(a.getAttribute(key).array).toEqual(b.getAttribute(key).array);
  });
});
