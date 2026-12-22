/**
 * The placeholder forms (src/model/collection/kinds.ts): each fills the unit box exactly, X and Z −0.5..0.5 and Y 0..1, so a piece's matrix gives an
 * object its real width, height and depth, and its translation, the key of its colour in the shared material (material.ts), is its plan centre.
 * The two shared standing forms must remain economical, closed and outward facing.
 */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { attributeProblems, invertedFraction, openAlong, triangles } from '../lib/check.js';
import { partVolumes } from '../lib/facing.js';

import * as kinds from './kinds.js';

describe('placeholder forms', () => {
  it('keeps the shared standing silhouettes closed through the elbows, chin and hem', () => {
    for (const [name, form, limit] of [
      ['single', kinds.standingFigure, 450], ['pair', kinds.figureGroup, 850],
    ] as const) {
      const geometry = form();
      expect(attributeProblems(geometry, name)).toEqual([]);
      expect(triangles(geometry)).toBeLessThanOrEqual(limit);
      expect(invertedFraction(geometry)).toBe(0);
      const up = new Vector3(0, 1, 0);
      expect(openAlong(geometry, up)).toBeNull();
      expect(partVolumes(geometry, up).filter(p => p.volume <= p.noise)).toEqual([]);
    }
  });

  it('fill the unit box exactly', () => {
    const forms = Object.entries(kinds);
    expect(forms.length).toBeGreaterThanOrEqual(10);
    for (const [name, make] of forms) {
      const geometry = make();
      geometry.computeBoundingBox();
      const box = geometry.boundingBox;
      expect([box?.min.toArray(), box?.max.toArray()].flat().map((v) => Math.round((v ?? Number.NaN) * 1e6) / 1e6), name).toEqual([-0.5, 0, -0.5, 0.5, 1, 0.5]);
    }
  });
});
