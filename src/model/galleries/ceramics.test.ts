/** Named vessel forms in the actual gallery data, their dimensions after adding handles, and their winding for walking and cutting. */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';

import { attributeProblems, boxOf, openAlong, segmentMeets, triangles, worldTriangles } from '../lib/check.js';
import { inwardAlong, partVolumes } from '../lib/facing.js';
import { ceramicOf } from './ceramics.js';
import { GALLERY_OBJECTS } from './objects.js';

function shape(id: number): BufferGeometry | undefined {
  const entry = GALLERY_OBJECTS.find((e) => e.id === id);
  if (entry === undefined) throw new Error(`Missing gallery record ${String(id)}`);
  return ceramicOf(entry);
}

describe('named gallery vessels', () => {
  it('distinguishes the recorded types, sharing shapes across galleries and leaving general vessels and fragments to the usual forms', () => {
    const examples = [248292, 247965, 256167, 254843, 464113, 544781, 548460, 258423].map(shape);
    expect(examples).not.toContain(undefined);
    expect(new Set(examples).size).toBe(examples.length);
    expect(shape(254872)).toBe(shape(248292)); // Type B amphora in 155 and neck-amphora in 151
    expect(shape(548347)).toBeUndefined(); // ordinary storage jar
    expect(shape(548462)).toBeUndefined(); // dish measured lying flat
    expect(shape(252888)).toBeUndefined(); // knob of an amphora lid
    expect(shape(466112)).toBeUndefined(); // bowl fragment
  });

  it('leaves an opening inside each amphora handle when seen from the front', () => {
    const form = shape(248292);
    if (form === undefined) throw new Error('No amphora');
    const faces = worldTriangles(form, new Matrix4());
    const ray = new Vector3(0, 0, -1);
    const hits = (x: number): boolean => faces.some((f) => segmentMeets(new Vector3(x, 0.8, 1), ray, 2, ...f));
    expect([-0.47, -0.3, 0, 0.3, 0.47].map(hits)).toEqual([true, false, true, false, true]);
  });

  it('fits every selected object including its handles in one closed, outward-facing unit form', () => {
    const forms = new Set<BufferGeometry>();
    for (const entry of GALLERY_OBJECTS) {
      const form = ceramicOf(entry);
      if (form === undefined) continue;
      // Two names of table ware are vessels whatever kind their records are given.
      if (!['goblet', 'sugar caster'].includes(entry.objectName.trim().toLowerCase())) expect(entry.kind).toBe('vessel');
      expect(ceramicOf(entry)).toBe(form);
      forms.add(form);
    }
    const berlin = shape(254896);
    expect(berlin).toBeDefined();
    expect(berlin).not.toBe(shape(248292));
    // The great Geometric kraters, which a visitor to the Great Hall sees across it, have a form of their own (./geometric.ts).
    const krater = shape(248904);
    expect(krater).toBeDefined();
    expect(shape(248905)).toBe(krater);
    expect(shape(253422)).toBe(krater);
    expect(forms.size).toBe(10);
    const up = new Vector3(0, 1, 0);
    for (const form of forms) {
      expect(attributeProblems(form)).toEqual([]);
      expect(boxOf(form)).toEqual({ min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] });
      expect(triangles(form)).toBeLessThanOrEqual(form === berlin ? 19000 : form === krater ? 2700 : 550);
      expect(openAlong(form, up)).toBeNull();
      expect(inwardAlong(form, up, 32).worst).toBe(0);
      const parts = partVolumes(form, up);
      expect(parts.length).toBeGreaterThan(0);
      for (const part of parts) expect(part.volume).toBeGreaterThan(part.noise);
    }
  });
});
