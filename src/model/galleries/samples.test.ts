/**
 * Reassemble the atlas of every sampled gallery painting, decode its instance slot as the material does and compare
 * its colours with the catalogue's independent 8 × 8 means. A flipped, swapped or empty tile must not pass.
 * The CPU checks the shader's source hook and the sampled data. The browser checks the actual rendering.
 */
import { LinearFilter, ShaderLib, SRGBColorSpace, UnsignedByteType } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';
import { describe, expect, it } from 'vitest';

import { noRenderer } from '../../build/testing.js';

import { ATLAS_SIDE, atlasSlots, canvasMaterial, paintingAtlas, paintingGrids, slotColour } from './material.js';
import { GALLERY_OBJECTS } from './objects.js';
import { SAMPLE_SIDE } from './samples-decode.js';
import { WALL_SAMPLES } from './samples-wall.js';
import { PAINTING_SAMPLES } from './samples.js';
import { sampledPanel, sampledWallWork, wallWork } from './wall-work.js';

const frames = GALLERY_OBJECTS.filter((entry) => entry.grid !== undefined);
const mounted = GALLERY_OBJECTS.filter(sampledWallWork);
const slots = atlasSlots(GALLERY_OBJECTS);
const atlas = paintingAtlas(paintingGrids(GALLERY_OBJECTS, slots));

describe('the numbered galleries’ painting atlas', () => {
  it('carries one high-resolution grid per sampled public-domain work and no other image data', () => {
    expect(frames.length).toBeGreaterThan(1000);
    expect(PAINTING_SAMPLES.map(([id, sha]) => [id, sha])).toEqual([...frames].sort((a, b) => a.id - b.id).map((e) => [e.id, e.image?.sha256]));
    expect(mounted.length).toBeGreaterThan(100);
    expect(WALL_SAMPLES.map(([id, sha]) => [id, sha])).toEqual([...mounted].sort((a, b) => a.id - b.id).map((e) => [e.id, e.image?.sha256]));
    expect([...slots.keys()].sort((a, b) => a - b)).toEqual([...frames, ...mounted].map((e) => e.id).sort((a, b) => a - b));
    expect(new Set([...slots.values()].map((s) => slotColour(s).join(','))).size).toBe(frames.length + mounted.length);
    expect(atlas.type).toBe(UnsignedByteType);
    expect(atlas.colorSpace).toBe(SRGBColorSpace);
    expect([atlas.minFilter, atlas.magFilter]).toEqual([LinearFilter, LinearFilter]);
    expect(atlas.generateMipmaps).toBe(false);
    expect(Math.max(atlas.image.width, atlas.image.height)).toBeLessThanOrEqual(8192);
    expect(SAMPLE_SIDE).toBe(128);
  });

  it('shows detail in each mounted work on paper, textile or relief with a verified source', () => {
    const { width, data } = atlas.image;
    if (!(data instanceof Uint8Array)) throw new Error('Expected sRGB bytes.');
    for (const entry of mounted) {
      const slot = slots.get(entry.id);
      if (!slot) throw new Error(`No colour grid for ${String(entry.id)}.`);
      const start = (slot[1] * width + slot[0]) * SAMPLE_SIDE * 4;
      let lo = Infinity, hi = -Infinity;
      for (let row = 0; row < SAMPLE_SIDE; row++) {
        for (let col = 0; col < SAMPLE_SIDE; col++) {
          const i = start + 4 * (row * width + col);
          const light = (data[i] ?? NaN) + (data[i + 1] ?? NaN) + (data[i + 2] ?? NaN);
          lo = Math.min(lo, light);
          hi = Math.max(hi, light);
        }
      }
      expect(hi - lo, String(entry.id)).toBeGreaterThan(0);
    }
  });

  it('keeps the aspect ratio of relief samples and excludes installations and undersized sources', () => {
    const panels = GALLERY_OBJECTS.filter(sampledPanel);
    expect(panels.length).toBeGreaterThan(100);
    for (const e of panels) {
      const slot = slots.get(e.id);
      if (!slot || !e.image) throw new Error('Missing relief or panel grid.');
      const blue = slotColour(slot, e)[2];
      expect(blue / (1 - blue) * (e.image.width / e.image.height)).toBeCloseTo(e.size.w / e.size.h, 7);
      expect(sampledPanel({ ...e, publicDomain: false })).toBe(false);
      expect(sampledPanel({ ...e, display: 'floor' })).toBe(false);
      expect(sampledPanel({ ...e, image: { ...e.image, height: SAMPLE_SIDE - 1 } })).toBe(false);
      expect(sampledPanel({ ...e, image: { ...e.image, width: SAMPLE_SIDE - 1 } })).toBe(false);
    }
    expect(slots.has(590874)).toBe(false); // The source shows the installed room.
    expect(slots.has(548338)).toBe(true); // A close view of the carving.
  });

  it('keeps deep objects on their stands and leaves unsourced works out of the atlas', () => {
    const sample = mounted.find((e) => e.objectName === 'Carpet');
    if (!sample) throw new Error('Expected a public-domain carpet.');
    const thick = { ...sample, size: { ...sample.size, d: 0.3 }, sizeFrom: { ...sample.sizeFrom, d: 'measurements' as const } };
    expect(wallWork(thick)).toBe(false);
    expect(wallWork({ ...thick, sizeFrom: { ...thick.sizeFrom, d: 'estimate' } })).toBe(true);
    expect(wallWork({ ...sample, objectName: 'Drawing table' })).toBe(false);
    expect(wallWork({ ...sample, objectName: 'Drawing' })).toBe(true);
    expect(atlasSlots([thick, { ...sample, publicDomain: false }]).size).toBe(0);
  });

  it('reproduces the coarse colours from each source, including row and column order', () => {
    const { width, data } = atlas.image;
    if (!(data instanceof Uint8Array)) throw new Error('Expected sRGB bytes.');
    let worst = 0;
    let total = 0;
    const span = (pixels: number, i: number): number => Math.ceil(pixels * (i + 1) / SAMPLE_SIDE) - Math.ceil(pixels * i / SAMPLE_SIDE);
    const side = SAMPLE_SIDE / 8;
    for (const entry of frames) {
      const slot = slots.get(entry.id);
      if (!slot || !entry.image || !entry.grid) throw new Error(`Missing painting ${String(entry.id)}.`);
      const [u, v] = slotColour(slot);
      const x0 = Math.round(u * ATLAS_SIDE) * SAMPLE_SIDE;
      const y0 = Math.round(v * ATLAS_SIDE) * SAMPLE_SIDE;
      const nx = Array.from({ length: SAMPLE_SIDE }, (_, i) => span(entry.image?.width ?? 0, i));
      const ny = Array.from({ length: SAMPLE_SIDE }, (_, i) => span(entry.image?.height ?? 0, i));
      for (const [cell, hex] of entry.grid.entries()) {
        const x = cell % 8 * side;
        const y = Math.floor(cell / 8) * side;
        const sum = [0, 0, 0];
        let weight = 0;
        for (let j = y; j < y + side; j++) {
          for (let i = x; i < x + side; i++) {
            const p = ((y0 + j) * width + x0 + i) * 4;
            const count = (nx[i] ?? 0) * (ny[j] ?? 0);
            weight += count;
            for (let c = 0; c < 3; c++) sum[c] = (sum[c] ?? 0) + (data[p + c] ?? NaN) * count;
          }
        }
        for (const [c, channel] of sum.entries()) {
          const error = Math.abs(channel / weight - parseInt(hex.slice(1 + c * 2, 3 + c * 2), 16));
          worst = Math.max(worst, error);
          total += error;
        }
      }
    }
    expect(worst).toBeLessThan(8);
    expect(total / (frames.length * 64 * 3)).toBeLessThan(1);
  });

  it('samples the atlas without relying on a vertex-only define in the fragment shader', () => {
    const shader = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
    canvasMaterial(atlas, 'test').onBeforeCompile(shader, noRenderer);
    expect(shader.uniforms['artAtlas']?.value).toBe(atlas);
    expect(shader.fragmentShader).toContain('texture(artAtlas');
    expect(shader.fragmentShader).not.toContain('USE_INSTANCING_COLOR');
    expect(shader.fragmentShader).not.toContain('#include <color_fragment>');
  });
});
