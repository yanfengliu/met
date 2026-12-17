/**
 * The sight distance flag's setter and reader (src/build/sight.ts): `seenWithin` writes `userData.sight` and returns the material, leaving its other
 * flags alone; `sightOf` reads it, null for a material without one, whether the setter wrote it or a builder wrote `userData.sight` itself; and both
 * refuse a value that is not a finite number of metres above zero, naming the material and the value, the setter writing nothing.
 * Bound: the flag alone. What the page does with it, and which materials may carry it, is src/viewer/sight-view.test.ts's.
 */
import { MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';

import { materialName, seenWithin, sightOf } from './sight.js';

describe('a material’s sight distance', () => {
  it('is set by seenWithin, which returns the material and leaves its other flags, and read by sightOf', () => {
    const steel = new MeshStandardMaterial({ name: 'steel' });
    steel.userData['solid'] = false;
    steel.userData['castShadow'] = false;
    expect(sightOf(steel), 'before it is set').toBeNull();
    expect(seenWithin(steel, 60)).toBe(steel);
    expect(sightOf(steel)).toBe(60);
    expect(steel.userData).toEqual({ solid: false, castShadow: false, sight: 60 });
    expect(sightOf(seenWithin(steel, 0.5)), 'set again').toBe(0.5);
  });

  it('is read from userData.sight however it was written, and is none for a material without it', () => {
    const gilt = new MeshStandardMaterial({ name: 'gilt' });
    gilt.userData = { solid: false, castShadow: false, sight: 25 };
    expect(sightOf(gilt)).toBe(25);
    expect(sightOf(new MeshStandardMaterial({ name: 'stone' }))).toBeNull();
  });

  it('refuses a distance that is not a finite number of metres above zero, naming the material and the value', () => {
    const named = new MeshStandardMaterial({ name: 'steel' });
    for (const metres of [0, -5, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(() => seenWithin(named, metres), `seenWithin ${String(metres)}`).toThrow(`Material "steel": a sight distance (userData.sight) of ${String(metres)} is not a finite number of metres above zero`);
      expect(named.userData, `nothing written for ${String(metres)}`).toEqual({});
      named.userData['sight'] = metres;
      expect(() => sightOf(named), `sightOf ${String(metres)}`).toThrow(`Material "steel": a sight distance (userData.sight) of ${String(metres)} is not`);
      delete named.userData['sight'];
    }
    // What only a builder writing the flag itself can leave there: the reader takes none of them for "no sight distance".
    const written: readonly (readonly [unknown, string])[] = [['60', 'the text "60"'], [null, 'null'], [true, 'true'], [false, 'false'], [{ metres: 60 }, 'a value of type object']];
    for (const [value, shown] of written) {
      named.userData['sight'] = value;
      expect(() => sightOf(named), shown).toThrow(`Material "steel": a sight distance (userData.sight) of ${shown} is not a finite number of metres above zero`);
    }
  });

  it('names a material without a name by its type', () => {
    expect(materialName(new MeshStandardMaterial({ name: 'steel' }))).toBe('"steel"');
    expect(materialName(new MeshBasicMaterial())).toBe('an unnamed MeshBasicMaterial');
    expect(() => seenWithin(new MeshBasicMaterial(), 0)).toThrow('Material an unnamed MeshBasicMaterial: a sight distance');
  });
});
