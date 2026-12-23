/**
 * Where a painting ends in its photograph: the rule on made-up photographs, the committed tables against the committed samples, the table's way through an
 * instance colour to the shader, and the gilt in the corners round an oval. A table left behind by new samples, or a mark that moved a picture to another slot,
 * must not pass.
 */
import { describe, expect, it } from 'vitest';

import { PICTURE_EDGES, SHAPED_PICTURES } from '../src/model/galleries/picture-edges.js';
import { shareOutside } from '../src/model/galleries/picture-outline.js';
import { gild, shapedIn } from '../src/model/galleries/picture-window.js';
import { pictureMarks } from '../src/model/collection/brushwork.js';
import { ATLAS_SIDE, atlasSlots, slotColour } from '../src/model/galleries/material.js';
import { GALLERY_OBJECTS } from '../src/model/galleries/objects.js';
import { SAMPLE_SIDE, writeSamples } from '../src/model/galleries/samples-decode.js';
import { PAINTING_SAMPLES } from '../src/model/galleries/samples.js';
import { SIDE, edgeRows, edgesIn, shapedPictures } from './met-picture-edges-rules.js';

type Cell = (x: number, y: number) => readonly [number, number, number];

function photograph(cell: Cell): Uint8Array {
  const grid = new Uint8Array(SIDE * SIDE * 4);
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) grid.set([...cell(x, y), 255], (y * SIDE + x) * 4);
  return grid;
}
const paint: Cell = (x, y) => [90 + ((x * 7 + y * 3) % 40), 70 + ((x * 5 + y * 11) % 30), 50];
const within = ([left, top, right, bottom]: readonly number[], backdrop: readonly [number, number, number], picture: Cell): Cell =>
  (x, y) => (x < (left ?? 0) || y < (top ?? 0) || x >= SIDE - (right ?? 0) || y >= SIDE - (bottom ?? 0) ? backdrop : picture(x, y));

describe('where a painting ends in its photograph', () => {
  it('finds a black, a dark grey and a grey backdrop on each side by itself, and takes the cells that the canvas half fills with it', () => {
    expect(edgesIn(photograph(within([15, 3, 11, 5], [0, 0, 0], paint)))).toEqual([15, 3, 11, 5]);
    expect(edgesIn(photograph(within([4, 0, 0, 8], [16, 12, 12], paint)))).toEqual([4, 0, 0, 8]);
    expect(edgesIn(photograph(within([0, 4, 0, 0], [99, 97, 99], (x, y) => (y < 60 ? [30, 60, 120] : paint(x, y)))))).toEqual([0, 4, 0, 0]);
    const half: Cell = (x, y) => (x === 4 ? [20, 16, 12] : paint(x, y));
    expect(edgesIn(photograph(within([4, 0, 0, 0], [0, 0, 0], half)))).toEqual([5, 0, 0, 0]);
  });

  it('leaves a picture that fills its photograph, one with a dark ground, and the tip of a gabled panel', () => {
    expect(edgesIn(photograph(paint))).toEqual([0, 0, 0, 0]);
    // The black of a night piece: 8 of 255, with a light figure in the middle.
    expect(edgesIn(photograph((x, y) => (Math.hypot(x - 64, y - 70) < 30 ? [150, 120, 90] : [8, 8, 8])))).toEqual([0, 0, 0, 0]);
    const gable: Cell = (x, y) => (Math.abs(x - 63.5) < 2 * y - 6 ? paint(x, y) : [0, 0, 0]);
    expect(edgesIn(photograph(gable))[1]).toBeLessThanOrEqual(5);
  });

  it('keeps the whole photograph of a work whose recorded shape speaks against its edges', () => {
    const grid = photograph(within([20, 0, 20, 0], [0, 0, 0], paint));
    const image = { width: 600, height: 600 };
    expect(edgeRows([{ id: 7, size: { w: 88, h: 128 }, image }], () => grid)).toEqual(['7:k0k0']);
    expect(edgeRows([{ id: 7, size: { w: 128, h: 128 }, image }], () => grid)).toEqual([]);
  });

  const samples = new Map(PAINTING_SAMPLES.map(([id, , packed]) => [id, packed]));
  const works = GALLERY_OBJECTS.filter((e) => samples.has(e.id));

  it('is what the committed samples show: after npm run met-paintings, run node scripts/met-picture-edges.ts', () => {
    const grid = new Uint8Array(SAMPLE_SIDE * SAMPLE_SIDE * 4);
    const gridOf = (id: number): Uint8Array => {
      writeSamples(samples.get(id) ?? '', new DataView(grid.buffer), SAMPLE_SIDE, 0, 0);
      return grid;
    };
    const rows = edgeRows(works, gridOf);
    expect(rows.length).toBeGreaterThan(700);
    expect(PICTURE_EDGES.trim().split(/\s+/)).toEqual(rows);
    const shaped = shapedPictures(works, gridOf, (texels, edges) => shareOutside({ texels, first: 0, stride: SAMPLE_SIDE, side: SAMPLE_SIDE }, edges));
    expect(shaped.length).toBeGreaterThan(30);
    expect([...SHAPED_PICTURES]).toEqual(shaped);
  });

  it('gilds the corners round an oval and nothing else', () => {
    // Vigée Le Brun's Madame Grand (437898), an oval that fills its photograph, in the second slot of the second row of a small atlas.
    const id = 437898;
    const side = 2 * SAMPLE_SIDE;
    const plain = new Uint8Array(side * side * 4);
    writeSamples(samples.get(id) ?? '', new DataView(plain.buffer), side, 1, 1);
    const texels = Uint8Array.from(plain);
    gild(texels, side, shapedIn(new Map([[id, [1, 1]]])));
    let astray = 0;
    let gilt = 0;
    for (let y = 0; y < side; y += 1) {
      for (let x = 0; x < side; x += 1) {
        const at = (y * side + x) * 4;
        const changed = [0, 1, 2].some((c) => texels[at + c] !== plain[at + c]);
        if (!changed) continue;
        gilt += 1;
        const out = Math.hypot((x + 0.5 - SAMPLE_SIDE) / SAMPLE_SIDE - 0.5, (y + 0.5 - SAMPLE_SIDE) / SAMPLE_SIDE - 0.5) * 2;
        if (x < SAMPLE_SIDE || y < SAMPLE_SIDE || out < 0.95) astray += 1;
      }
    }
    expect(astray).toBe(0);
    // A square leaves 1 − π/4 of itself outside the oval in it.
    expect(gilt / SAMPLE_SIDE ** 2).toBeGreaterThan(0.2);
    expect(gilt / SAMPLE_SIDE ** 2).toBeLessThan(0.26);
  });

  it('reaches the shader beside the slot, which reads as before', () => {
    const table = new Map(PICTURE_EDGES.trim().split(/\s+/).map((row) => row.split(':') as [string, string]));
    const slots = atlasSlots(GALLERY_OBJECTS);
    let painted = 0;
    for (const work of works) {
      const slot = slots.get(work.id);
      if (slot === undefined) throw new Error(`No slot for ${String(work.id)}.`);
      const plain = slotColour(slot, work);
      const marked = pictureMarks(plain, work);
      // A close study (galleries/study-atlas.ts) has samples of its own, and its colour is a layer's number.
      if (plain[2] !== 0) {
        expect(marked).toBe(plain);
        continue;
      }
      // As an instance's 32-bit floats carry it, and as brushwork.ts reads it.
      const [r, g] = new Float32Array(marked);
      const at = [r ?? NaN, g ?? NaN].map((v) => v * ATLAS_SIDE);
      const read = at.map(Math.round);
      expect(read, String(work.id)).toEqual([...slot]);
      const [across = NaN, down = NaN] = at.map((v, i) => Math.round((v - (read[i] ?? NaN)) * 4096));
      if (down >= 1024) painted += 1;
      const sides = [across % 32, down % 32, Math.floor(across / 32), Math.floor((down % 1024) / 32)];
      expect(sides.map((n) => n.toString(36)).join(''), String(work.id)).toBe(table.get(String(work.id)) ?? '0000');
    }
    expect(painted).toBeGreaterThan(700);
  });
});
