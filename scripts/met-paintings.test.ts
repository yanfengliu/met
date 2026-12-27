/**
 * The offline sampler keeps only public-domain frames whose cached bytes match the indexed source. Test the two paths together on
 * known colours and orientations, including non-zero atlas offsets, sub-block detail, black/white and the complete interpolated palette.
 */
import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { GALLERY_OBJECTS } from '../src/model/galleries/objects.js';
import { SAMPLE_SIDE, writeSamples } from '../src/model/galleries/samples-decode.js';
import { SIDE, packSamples, sampledColours, verifiedSource } from './met-paintings-codec.js';

describe('the paintings’ colour grids', () => {
  it('requires cached, matching public-domain image data', () => {
    const frame = GALLERY_OBJECTS.find((e) => e.grid !== undefined);
    if (!frame?.image) throw new Error('The catalogue has no sampled paintings.');
    const body = new Uint8Array([1, 2, 3]);
    const cached = { body, url: frame.image.url, status: 200, contentType: 'image/jpeg', fetched: '2026-12-10' };
    const source = { ...frame, image: { ...frame.image, sha256: createHash('sha256').update(body).digest('hex').slice(0, 16) } };
    expect(verifiedSource(source, cached)).toBe(cached);
    const rug = GALLERY_OBJECTS.find((e) => e.objectName === 'Rug' && e.image && e.publicDomain && e.kind === 'plinth');
    if (!rug) throw new Error('The catalogue has no sampled rug.');
    const textile = { ...rug, image: source.image };
    expect(verifiedSource(textile, cached)).toBe(cached);
    expect(() => verifiedSource({ ...textile, publicDomain: false }, cached)).toThrow(/public-domain/);
    expect(() => verifiedSource({ ...textile, objectName: 'Chair' }, cached)).toThrow(/public-domain/);
    expect(() => verifiedSource(rug, cached)).toThrow(/matching cached/);
    expect(() => verifiedSource({ ...source, publicDomain: false }, cached)).toThrow(/public-domain/);
    expect(() => verifiedSource({ ...source, kind: 'slab' }, cached)).toThrow(/public-domain/);
    expect(() => verifiedSource(frame, cached)).toThrow(/matching cached/);
    expect(() => verifiedSource(source, null)).toThrow(/matching cached/);
    expect(() => verifiedSource(source, { ...cached, url: 'different' })).toThrow(/matching cached/);
  });

  it('averages the sRGB values of each bin and rejects missing pixels', () => {
    const bins = { width: 512, height: 256, n: SIDE, sums: new Array<number>(SIDE * SIDE * 3).fill(1024), counts: new Array<number>(SIDE * SIDE).fill(8) };
    bins.sums[0] = 300;
    expect([...sampledColours(bins).slice(0, 4)]).toEqual([38, 128, 128, 128]);
    bins.counts[1] = 0;
    expect(() => sampledColours(bins)).toThrow(/empty colour/);
  });

  it.each([[128, 80], [31, 128], [3, 1]])('repeats only the short axes of a %i × %i source', (width, height) => {
    const sums = new Array<number>(SIDE * SIDE * 3).fill(0);
    const counts = new Array<number>(SIDE * SIDE).fill(0);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const bin = Math.floor(y * SIDE / height) * SIDE + Math.floor(x * SIDE / width);
      counts[bin] = 1;
      sums[3 * bin] = x;
      sums[3 * bin + 1] = y;
    }
    const bins = { width, height, n: SIDE, sums, counts };
    const grid = sampledColours(bins);
    const want = new Uint8Array(grid.length);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const right = Math.floor((x + 1) * SIDE / width);
      const bottom = Math.floor((y + 1) * SIDE / height);
      for (let j = Math.floor(y * SIDE / height); j < bottom; j++) {
        for (let i = Math.floor(x * SIDE / width); i < right; i++) want.set([x, y, 0], 3 * (j * SIDE + i));
      }
    }
    expect(Buffer.compare(grid, want)).toBe(0);
    counts[0] = 0;
    expect(() => sampledColours(bins)).toThrow(/empty colour/);
  });

  it('round-trips every cell into only its allotted slot, preserving row and column order', () => {
    expect(SAMPLE_SIDE).toBe(128);
    expect(SIDE).toBe(SAMPLE_SIDE);
    const rgb = new Uint8Array(SIDE * SIDE * 3);
    const width = SIDE * 3;
    const atlas = new Uint8Array(width * width * 4);
    const want = atlas.slice();
    for (let y = 0; y < SIDE; y++) {
      for (let x = 0; x < SIDE; x++) {
        const level = ((x + 2 * y) % 4) * 85;
        const cells = [x < SIDE / 2 ? level : 255 - level, y < SIDE / 2 ? 0 : level, y < SIDE / 2 ? 255 : 255 - level];
        rgb.set(cells, (y * SIDE + x) * 3);
        want.set([...cells, 255], ((y + SIDE) * width + x + SIDE) * 4);
      }
    }
    const grid = packSamples(rgb);
    writeSamples(grid, new DataView(atlas.buffer), width, 1, 1);
    expect(Buffer.compare(want, atlas)).toBe(0);
    expect(() => { writeSamples(grid.slice(4), new DataView(atlas.buffer), width, 1, 1); }).toThrow(/sample count/);
  });
});
