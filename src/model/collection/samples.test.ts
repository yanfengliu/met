/** Check the material bound to each hand-picked work. The old 8 × 8 catalogue means provide an independent
 * reference for colour, orientation and identity without reading the source images or fetching anything. */
import { Box3, DataTexture, LinearFilter, ShaderLib, SRGBColorSpace, UnsignedByteType, Vector3 } from 'three';
import type { BufferGeometry, WebGLProgramParametersWithUniforms } from 'three';
import { describe, expect, it } from 'vitest';

import { noRenderer } from '../../build/testing.js';

import { SAMPLE_SIDE } from '../galleries/samples-decode.js';
import { reflectsOf } from '../reflects.js';
import { CATALOGUE } from './catalogue.js';
import { artMaterial, artTable, artTableOf } from './material.js';
import { stepArtworks } from './place.js';
import { COLLECTION_SAMPLES } from './samples.js';
import { shapedCanvas } from './shaped-canvas.js';
import { SPACES_A } from './spaces-a.js';
import { europeanPaintingsSpace, SPACES_B } from './spaces-b.js';
import type { PlaceholderEntry } from './types.js';

const works = CATALOGUE.filter((e): e is PlaceholderEntry => e.display === 'wall' && e.publicDomain && e.image !== undefined && e.id !== 248899);

/** The shader's +Z face, excluding a relief's recessed border and both forms' sides. For a canvas of its own outline (./shaped-canvas.ts), cut out of the unit
 * square its picture is laid over, that square. */
function faceOf(form: BufferGeometry, shaped = false): Vector3 {
  const position = form.getAttribute('position');
  const normal = form.getAttribute('normal');
  const bounds = new Box3();
  for (let i = 0; i < position.count; i++) {
    if (position.getZ(i) > 0.499 && normal.getZ(i) > 0.5) bounds.expandByPoint(new Vector3().fromBufferAttribute(position, i));
  }
  if (shaped) {
    const square = new Box3(new Vector3(-0.5, 0, 0.5), new Vector3(0.5, 1, 0.5));
    expect(square.containsBox(bounds)).toBe(true);
    expect(bounds.getSize(new Vector3()).distanceTo(new Vector3(1, 1, 0))).toBeLessThan(0.03);
    return new Vector3(1, 1, 0);
  }
  expect(bounds.getCenter(new Vector3()).distanceTo(new Vector3(0, 0.5, 0.5))).toBeLessThan(1e-7);
  return bounds.getSize(new Vector3());
}

/** The source's pixel count in one bin. Edge bins can have a different weight when a size is not a multiple of 128. */
function span(n: number, i: number): number {
  return Math.ceil(n * (i + 1) / SAMPLE_SIDE) - Math.ceil(n * i / SAMPLE_SIDE);
}

function checkColours(entry: PlaceholderEntry, data: Uint8Array, width: number, slot: number): void {
  const { image, grid } = entry;
  if (!image) throw new Error('Expected a public-domain image.');
  const weight = new Float64Array(64);
  const rgb = new Float64Array(64 * 3);
  let lo = Infinity, hi = -Infinity;
  for (let y = 0; y < SAMPLE_SIDE; y++) {
    for (let x = 0; x < SAMPLE_SIDE; x++) {
      const p = 4 * (y * width + slot * SAMPLE_SIDE + x);
      const i = Math.floor(y / 16) * 8 + Math.floor(x / 16);
      const n = span(image.width, x) * span(image.height, y);
      weight[i] = (weight[i] ?? 0) + n;
      const light = (data[p] ?? NaN) + (data[p + 1] ?? NaN) + (data[p + 2] ?? NaN);
      lo = Math.min(lo, light);
      hi = Math.max(hi, light);
      for (let c = 0; c < 3; c++) rgb[3 * i + c] = (rgb[3 * i + c] ?? 0) + n * (data[p + c] ?? NaN);
    }
  }
  expect(hi - lo, entry.title).toBeGreaterThan(200);
  if (entry.kind !== 'frame') return;
  if (grid?.length !== 64) throw new Error('Missing catalogue grid.');
  const error = rgb.map((sum, i) => {
    const cell = Math.floor(i / 3);
    const offset = 1 + 2 * (i % 3);
    const expected = parseInt(grid[cell]?.slice(offset, offset + 2) ?? '', 16);
    return Math.abs(sum / (weight[cell] ?? 0) - expected);
  });
  expect(Math.max(...error), entry.title).toBeLessThan(8);
  expect(error.reduce((a, b) => a + b, 0) / error.length, entry.title).toBeLessThan(1);
}

describe('the hand-picked collection’s sampled works', () => {
  it('returns the nearest work’s own linear colour to the light bake, spreading less from metal', () => {
    const entry = works[0];
    if (!entry) throw new Error('Missing a work');
    const reflect = reflectsOf(artMaterial('test', [
      { x: 4, z: 2, entry: { ...entry, colour: '#808000' }, roughness: 0.7, metalness: 0 },
      { x: 4, z: 3, entry: { ...entry, colour: '#00ffff' }, roughness: 0.3, metalness: 0.8 },
    ]));
    if (typeof reflect !== 'function') throw new Error('All works reflect the same colour');
    const stone = reflect([1, 1, 1], 4, 2.1);
    expect(stone[0]).toBeCloseTo(0.21586, 5);
    expect(stone[1]).toBe(stone[0]);
    expect(stone[2]).toBe(0);
    expect(reflect([0, 0, 0], 4, 2.95)).toEqual([0, 0.6, 0.6]);
  });

  it('binds each source to its own slot, preserving its colours and proportions on the existing mesh', () => {
    expect(SAMPLE_SIDE).toBe(128);
    expect(works.filter((e) => e.kind === 'frame')).toHaveLength(18);
    expect(works.filter((e) => e.kind === 'slab').map(e => e.id)).toEqual([231004]);
    expect(COLLECTION_SAMPLES.some(([id]) => id === 248899)).toBe(false);
    expect(COLLECTION_SAMPLES.map(([id, digest]) => [id, digest])).toEqual([...works].sort((a, b) => a.id - b.id).map((e) => [e.id, e.image?.sha256]));
    const slots = new Set<number>();
    let shared: DataTexture | undefined;
    for (const def of [...SPACES_A, ...SPACES_B]) {
      const { pieces, surfaces } = stepArtworks(def);
      const material = artMaterial(def.space, surfaces);
      const shader = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
      material.onBeforeCompile(shader, noRenderer);
      const atlas: unknown = shader.uniforms['artAtlas']?.value;
      const table = artTableOf(material);
      if (!(atlas instanceof DataTexture) || !table) throw new Error('Missing artwork colour data.');
      shared ??= atlas;
      expect(atlas).toBe(shared);
      expect(shader.uniforms['artTable']?.value).toBe(table);
      expect(shader.vertexShader).toContain('normal.z > 0.5 && position.z > 0.499');
      expect(shader.vertexShader).toContain('0.5 - position.y');
      expect(shader.fragmentShader).toContain('texture(artAtlas');
      expect(shader.fragmentShader).toContain('artSide - 0.5');
      expect(atlas.type).toBe(UnsignedByteType);
      expect(atlas.colorSpace).toBe(SRGBColorSpace);
      expect([atlas.minFilter, atlas.magFilter]).toEqual([LinearFilter, LinearFilter]);
      expect(atlas.generateMipmaps).toBe(false);
      const { data, width, height } = atlas.image;
      expect([width, height]).toEqual([SAMPLE_SIDE * works.length, SAMPLE_SIDE]);
      const values = table.image.data;
      if (!(values instanceof Float32Array) || !(data instanceof Uint8Array)) throw new Error('Wrong artwork table or atlas format.');
      for (const [i, placement] of def.placements.entries()) {
        const slot = values[4 * (2 * table.image.width + i) + 2] ?? NaN;
        const work = works.find((e) => e.id === placement.id);
        if (!work?.image) {
          expect(slot, String(placement.id)).toBe(-1);
          continue;
        }
        expect(COLLECTION_SAMPLES[slot]?.[0]).toBe(placement.id);
        slots.add(slot);
        checkColours(work, data, width, slot);
        const form = pieces[i]?.find((piece) => piece.role === 'object');
        if (!form) throw new Error('Missing sampled object.');
        const face = faceOf(form.geometry, shapedCanvas(work.id) !== undefined);
        const sx = (values[4 * i + 2] ?? NaN) * face.x;
        const sy = (values[4 * i + 3] ?? NaN) * face.y;
        const scale = new Vector3().setFromMatrixScale(form.matrix);
        expect(sx * work.image.width / (sy * work.image.height), work.title).toBeCloseTo(face.x * scale.x / (face.y * scale.y), 6);
        if (work.id === 231004) {
          // DP250556 includes the supporting wall. The marble itself occupies x=73..530 and y=52..415.
          expect((1 - sx) * work.image.width / 2).toBeGreaterThanOrEqual(73);
          expect((1 - sy) * work.image.height / 2).toBeGreaterThanOrEqual(55);
          expect(Math.min(sx, sy)).toBeGreaterThan(0.73);
        } else {
          expect(Math.min(sx, sy), work.title).toBeCloseTo(1, 6);
        }
      }
    }
    expect(slots.size).toBe(works.length);
  });

  it('refuses stale samples and private sources even if the object ID still matches', () => {
    const [surface] = stepArtworks(europeanPaintingsSpace).surfaces;
    if (!surface?.entry.image) throw new Error('Expected a sampled painting.');
    const entry = surface.entry;
    const image = { ...surface.entry.image, sha256: '0000000000000000' };
    expect(() => artTable([{ ...surface, entry: { ...entry, image } }])).toThrow(/met-paintings -- --collection/);
    expect(() => artTable([{ ...surface, entry: { ...entry, publicDomain: false } }])).toThrow(/met-paintings -- --collection/);
  });
});
