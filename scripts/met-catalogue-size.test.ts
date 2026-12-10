/**
 * The size rule for records that measure no height (scripts/met-catalogue-rules.ts `noHeightAxes`, work unit 34): a coffin or sarcophagus measured
 * length, width and depth lies along its length; a round object measured by its diameter stands on edge. Records modelled on the galleries' trial run of
 * 2026-12-09 (551144, the Sarcophagus of Djedhor; 24693, a shield). Bound: the rule runs only where the rules before it find no height, so no record that
 * had a size changes; the catalogue's own records are held by scripts/met-catalogue.test.ts.
 */
import { describe, expect, it } from 'vitest';

import { noHeightAxes, sizeOf } from './met-catalogue-rules.js';
import type { MetRecord } from './met-catalogue-rules.js';

const record = (over: Partial<MetRecord>): MetRecord => ({
  objectID: 1,
  accessionNumber: '1',
  title: 't',
  artistDisplayName: '',
  culture: '',
  objectDate: '',
  medium: '',
  objectName: '',
  classification: '',
  department: '',
  GalleryNumber: '133',
  creditLine: '',
  objectURL: '',
  isPublicDomain: false,
  primaryImageSmall: '',
  dimensions: '',
  measurements: null,
  metadataDate: '',
  ...over,
});

describe('a size without a height', () => {
  it('lays a sarcophagus measured length, width and depth along its length, from its measurements or its text', () => {
    const measured = record({ measurements: [{ elementName: 'Overall', elementDescription: null, elementMeasurements: { Length: 197.3, Width: 63, Depth: 57 } }] });
    expect(noHeightAxes(measured)?.axes).toEqual({ h: 0.57, w: 1.973, d: 0.63 });
    const text = record({ dimensions: 'L. 197.3 × W. 63 × D. 57 cm (77 11/16 × 24 13/16 × 22 7/16 in.)' });
    expect(noHeightAxes(text)?.axes).toEqual({ h: 0.57, w: 1.973, d: 0.63 });
    expect(sizeOf(text, 'plinth', { id: 1 }).size).toEqual({ h: 0.57, w: 1.973, d: 0.63 });
    expect(sizeOf(text, 'plinth', { id: 1 }).sizeFrom).toEqual({ h: 'dimensions', w: 'dimensions', d: 'dimensions' });
  });

  it('stands a shield measured by its diameter on edge, its depth the record’s', () => {
    const shield = record({ dimensions: 'Diam. 24 5/8 in. (62.53 cm), D. approx. 4 3/4 in. (12 cm)' });
    expect(noHeightAxes(shield)?.axes).toEqual({ h: 0.625, w: 0.625, d: 0.12 });
  });

  it('leaves alone a record that gives a height, and one it cannot read', () => {
    expect(noHeightAxes(record({ measurements: [{ elementName: 'Overall', elementDescription: null, elementMeasurements: { Height: 10, Length: 5, Width: 5, Depth: 5 } }] }))).toBeNull();
    expect(noHeightAxes(record({ dimensions: 'confirmed, irregular' }))).toBeNull();
    expect(() => sizeOf(record({ dimensions: 'confirmed, irregular' }), 'plinth', { id: 1 })).toThrow(/no height/);
  });
});
