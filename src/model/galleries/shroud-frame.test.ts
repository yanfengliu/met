/** Gallery 138. The dimensions of 08.202.8a and its frame in the Met record, in metres. */
import { Box3, Matrix4, Vector3 } from 'three';
import { expect, it } from 'vitest';

import { cardContent } from '../../ui/art-card.js';
import { mouldingOf } from '../collection/frames.js';
import { isSheet } from '../lib/index.js';
import { isPainted, paintedRows } from './atlas.js';
import { displayOf, piecesOf } from './display.js';
import { GALLERY_OBJECTS } from './objects.js';
import { SIDE } from './painted/easel.js';
import { paint } from './painted/read.js';
import { PLACED } from './placed.js';

const id = 547287;
it('frames the shroud at the recorded size and rests it on the pedestal, even in the round', () => {
  const entry = GALLERY_OBJECTS.find((e) => e.id === id);
  const at = PLACED.find((p) => p.id === id);
  if (!at || !entry) throw new Error('Missing 08.202.8a');
  expect([entry.size.w, entry.size.h]).toEqual([.69, 1.006]);
  const display = displayOf(entry);
  expect(mouldingOf(display.entry)).toBe('cloth');
  expect(cardContent(display.entry).size).toBe('H 100.6 × W 69 cm, framed H 109.2 × W 81.3 × D 3.2 cm');
  const pieces = piecesOf(display, at);
  const local = new Matrix4().makeRotationY(-at.facing);
  const frame = new Box3(), pedestal = new Box3(), linen = new Box3();
  for (const { geometry, matrix, role } of pieces) {
    geometry.computeBoundingBox();
    if (!geometry.boundingBox) throw new Error('Missing support');
    const box = geometry.boundingBox.clone().applyMatrix4(local.clone().multiply(matrix));
    (role === 'plinth' ? pedestal : role === 'gilt' ? frame : linen).union(box);
  }
  expect(frame.getSize(new Vector3()).toArray().map((n) => Math.round(1000 * n))).toEqual([813, 1092, 32]);
  expect(linen.getSize(new Vector3()).toArray().map((n) => Math.round(1000 * n))).toEqual([771, 1050, 18]);
  for (const axis of ['x', 'y'] as const) {
    expect(linen.min[axis] - frame.min[axis]).toBeCloseTo(.021, 6);
    expect(frame.max[axis] - linen.max[axis]).toBeCloseTo(.021, 6);
  }
  expect(frame.min.y).toBeCloseTo(pedestal.max.y, 6);
  expect(pedestal.min.y).toBeCloseTo(at.floor, 6);
  expect(frame.max.z - linen.max.z).toBeCloseTo(.014, 6);
  expect(linen.min.z).toBeCloseTo(frame.min.z, 6);
  const back = pieces.filter((piece) => isSheet(piece.geometry));
  expect(back).toHaveLength(1);
  expect(back[0]?.colour?.[2]).toBe(.005);
  expect(back[0]?.geometry.getAttribute('normal').getZ(0)).toBe(-1);
});

it('retains the pigment and the torn edge of the linen around the portrait in the mounted drawing', () => {
  const found = paintedRows().flatMap((row) => row.briefs).filter((row) => row.id === id);
  expect(isPainted(id)).toBe(true);
  expect(found).toHaveLength(1);
  const [brief] = found;
  if (!brief) throw new Error('Missing portrait');
  const a = paint(brief);
  const samples = (x: number, y: number): number[] => a.seen(a.a / 2 + (x - .5) * .69 / brief.h, .5 + (y - .5) * 1.006 / brief.h).map((channel) => Math.round(255 * channel));
  expect(samples(.9, .87)).toEqual([120, 105, 83]);
  const [red = 0, , blue = 0] = samples(.13, .49);
  expect(blue).toBeGreaterThan(red);
  const pixels = (canvas: typeof a): Uint8Array => {
    const bytes = new Uint8Array(SIDE * SIDE * 4);
    canvas.into(bytes, SIDE, 0, 0);
    return bytes;
  };
  const bytes = pixels(a);
  expect(bytes.every((byte, i) => i % 4 !== 3 || byte === 255)).toBe(true);
  const copy = pixels(paint(brief));
  expect(bytes.every((byte, i) => byte === copy[i])).toBe(true);
});
