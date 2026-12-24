/** The two fields must leave the relief's edges and neighbouring works alone.
 * Free the finer field on eviction and keep any newer upload in place. */
import { BufferAttribute, BufferGeometry, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';

import { buildForm, digest, formBytes, formJob, transferables } from '../../../build/forms.js';
import { vessel, vesselRecord } from '../../../build/forms-testing.js';
import { mountField, reliefAddress, reliefTile } from './slab-light.js';

describe('detail on a relief', () => {
  it('counts and transfers every byte of the fine relief once and rejects malformed fields', () => {
    const record = vesselRecord(1), bare = buildForm(record, { vessel });
    const rgba = new Uint8Array(60);
    const relief = { width: 3, height: 5, rgba };
    const result = formJob({ record, job: 19 }, { vessel: () => ({ ...vessel(record), relief }) });
    if (!('form' in result)) throw new Error(result.error);
    const received = structuredClone(result.form, { transfer: transferables(result) });
    expect(result.form.relief?.rgba.byteLength).toBe(0);
    expect(received.relief?.rgba.byteLength).toBe(60);
    expect(formBytes(received)).toBe(formBytes(bare) + 60);
    expect(digest(received)).not.toBe(digest(bare));
    for (const width of [0, 3.1, 4]) {
      const invalid = { vessel: () => ({ ...vessel(record), relief: { ...relief, width, rgba: new Uint8Array(60) } }) };
      expect(() => buildForm(record, invalid)).toThrow(/invalid relief field/u);
    }
  });

  it('reserves front addresses for the slab and separate codes for the two metal finishes and the king’s stone at either scale', () => {
    const g = new BufferGeometry();
    const record = { kind: 'sculpture', id: 248899, w: 2, h: 3 };
    expect(reliefAddress(g, { ...record, id: 10909 })).toBe(0);
    expect(g.hasAttribute('uv')).toBe(false);
    for (const unit of [false, true]) {
      const w = unit ? .5 : 1, h = unit ? 1 : 3;
      const verts = [-w, 0, .4, w, h, .4, w, h, .4, .2, 0, -.4, 0, h / 2, .3];
      g.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3));
      g.setAttribute('normal', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, -1, 0, 0, 1]), 3));
      expect(reliefAddress(g, record, unit)).toBe(20);
      const uv = g.getAttribute('uv');
      expect(uv.normalized).toBe(true);
      expect(uv.getX(0)).toBeCloseTo(.25, 4);
      expect(uv.getY(0)).toBe(0);
      expect(uv.getX(1)).toBe(1);
      expect(uv.getY(1)).toBe(1);
      expect(uv.getX(2)).toBe(0);
      expect(uv.getX(3)).toBe(0);
      expect(uv.getX(4)).toBeCloseTo(.625, 4);
      expect(uv.getY(4)).toBeCloseTo(.5, 4);
      expect(reliefAddress(g, { ...record, id: 247967 }, unit)).toBe(10);
      const bronze = g.getAttribute('uv');
      expect(reliefAddress(g, { ...record, id: 11998 }, unit)).toBe(10);
      const gilding = g.getAttribute('uv');
      expect(reliefAddress(g, { ...record, id: 1_000_003 }, unit)).toBe(10);
      const granite = g.getAttribute('uv');
      for (let j = 0; j < bronze.count; j++) {
        expect(bronze.getX(j)).toBeCloseTo(32 / 255, 5);
        expect(bronze.getY(j)).toBe(0);
        expect(gilding.getX(j)).toBeCloseTo(12 / 255, 5);
        expect(gilding.getY(j)).toBe(0);
        expect(granite.getX(j)).toBeCloseTo(46 / 255, 5);
        expect(granite.getY(j)).toBe(0);
      }
    }
  });

  it('restores the original field on eviction without freeing its replacement', () => {
    const material = new MeshStandardMaterial();
    const slot = reliefTile(material), base = slot.value;
    const one = new BufferGeometry(), two = new BufferGeometry();
    const field = { width: 3, height: 5, rgba: new Uint8Array(60) };
    let freed = 0;
    mountField(material, one, field);
    const initial = slot.value;
    expect(initial).not.toBe(base);
    initial.addEventListener('dispose', () => { freed++; });
    mountField(material, two, field);
    const next = slot.value;
    expect(next).not.toBe(initial);
    next.addEventListener('dispose', () => { freed++; });
    one.dispose();
    expect(slot.value).toBe(next);
    expect(reliefTile().value).toBe(base);
    expect(freed).toBe(1);
    two.dispose();
    expect(freed).toBe(2);
    expect(slot.value).toBe(base);
    expect(reliefTile(material).value).toBe(base);
    material.dispose();
  });
});
