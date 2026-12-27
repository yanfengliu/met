/** The pictures' way to the graphics card. three.js looks a texture up by its settings, so one that changes them on the way gets an empty texture and loses what was sent before. */
import type { DataArrayTexture } from 'three';
import { describe, expect, it } from 'vitest';
import { SHEET_H, SHEET_W } from './atlas.js';
import { Cloths, People } from './people.js';

const SIZE = SHEET_W * SHEET_H * 4;

/** Every plain value a texture holds, but for the count of its changes and what it calls after one. */
const settings = (t: DataArrayTexture): Record<string, unknown> => Object.fromEntries(Object.entries(t).filter(([key, v]) => key !== 'version' && key !== 'onUpdate' && typeof v !== 'object'));

describe('the pictures on their way to the graphics card', () => {
  it('fits the same bodies and hair in upload order before the last sheet is sent', () => {
    const mesh = (x: number) => ({
      position: new Float32Array([x, 0, 0, x + 1, 0, 0, x, 1, 0]),
      normal: new Int16Array(12), bone: new Uint8Array(12), weight: new Uint8Array(12),
      chart: new Uint16Array(6), kind: new Uint8Array(12), index: new Uint32Array([0, 1, 2]),
    });
    const meshes = Array.from({ length: 60 }, (_, i) => mesh(i)), hair = meshes.map((_, i) => i % 3 === 1);
    const sheet = (i: number) => new Uint8Array(SIZE).fill(i);
    const pictures = [1, 2, 3, 4].map((i) => ({ facing: sheet(i), tint: sheet(10 + i) }));
    const now = new People(2, meshes, hair, pictures);
    const staged = new People(2, meshes, hair, pictures, new Cloths(), 8);
    expect(staged.fit()).toBe(false);
    const sent: number[] = [];
    const upload = (t: DataArrayTexture): void => {
      const { data } = t.image as { data: Uint8Array };
      for (const layer of t.layerUpdates) sent.push(data[layer * SIZE] ?? -1);
      t.clearLayerUpdates();
      t.onUpdate?.(t);
    };
    for (let k = 0; k < 7; k++) {
      staged.fit();
      expect(staged.send(1, upload)).toBe(false);
    }
    expect(staged.fit()).toBe(true);
    expect(staged.send(1, upload)).toBe(false);
    expect(staged.send(1, upload)).toBe(true);
    expect(sent).toEqual([1, 2, 3, 4, 11, 12, 13, 14]);
    for (const which of ['body', 'hair'] as const) {
      const a = now[which], b = staged[which];
      expect(b.instanceCount).toBe(a.instanceCount);
      expect(b.geometry.index?.array).toEqual(a.geometry.index?.array);
      for (const key of Object.keys(a.geometry.attributes)) expect(b.geometry.getAttribute(key).array).toEqual(a.geometry.getAttribute(key).array);
      for (let i = 0; i < a.instanceCount; i++) expect(b.getVisibleAt(i)).toBe(false);
    }
  });

  it('reach one texture each, whose settings never change, and every picture once', () => {
    const count = 10, cloths = new Cloths(), { tables } = cloths;
    const sheet = (v: number): Uint8Array<ArrayBuffer> => new Uint8Array(SIZE).fill(v);
    const people = new People(1, [], [], Array.from({ length: count }, (_, i) => ({ facing: sheet(1 + i), tint: sheet(101 + i) })), cloths);
    const versions = new Map<DataArrayTexture, number>(), first = new Map<string, Record<string, unknown>>(), got = new Map<string, number[][]>([['facing', []], ['tint', []]]);
    for (let frame = 0; !people.send(4) && frame < 100; frame++)
      for (const name of ['facing', 'tint'] as const) {
        const t = tables[name].value;
        if (t.image.depth !== count || versions.get(t) === t.version) continue;
        versions.set(t, t.version);
        const was = first.get(name);
        if (was === undefined) first.set(name, settings(t));
        else expect(settings(t)).toEqual(was);
        // As the renderer does it: the layers named, each from its place in the data, and then what the texture wants done.
        const { data } = t.image as { data: Uint8Array };
        for (const layer of t.layerUpdates) got.get(name)?.push([layer, data[layer * SIZE] ?? -1, data[(layer + 1) * SIZE - 1] ?? -1]);
        t.clearLayerUpdates();
        t.onUpdate?.(t);
      }
    expect(versions.size).toBe(2);
    expect(got.get('facing')).toEqual(Array.from({ length: count }, (_, i) => [i, 1 + i, 1 + i]));
    expect(got.get('tint')).toEqual(Array.from({ length: count }, (_, i) => [i, 101 + i, 101 + i]));
  });
});
