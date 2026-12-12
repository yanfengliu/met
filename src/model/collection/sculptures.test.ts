/** The sculpture courts keep the catalogue dimensions and the old plinth and label contracts, including through the cut. */
import { Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { attributeProblems, boxOf, openAlong, segmentMeets, triangles, worldTriangles } from '../lib/check.js';
import { inwardAlong, partVolumes } from '../lib/facing.js';
import { CATALOGUE } from './catalogue.js';
import { figureGroup, standingFigure } from './kinds.js';
import { entryOf, formOf } from './place.js';
import { courtFigure } from './sculptures.js';
import type { PlaceholderEntry } from './types.js';

const courts = ['greek-roman-court', 'petrie-court'];
const figures = CATALOGUE.filter((e): e is PlaceholderEntry => e.display !== 'fit-out' && e.kind === 'figure' && courts.includes(e.space));

/** Horizontal probe through a form's silhouette from the front. */
function solid(id: number, x: number, y: number): boolean {
  const eye = new Vector3(x, y, 0.61);
  const direction = new Vector3(0, 0, -1);
  return worldTriangles(formOf(entryOf(id)), new Matrix4()).some(([a, b, c]) => segmentMeets(eye, direction, 1.22, a, b, c));
}

describe('sculptures in the Petrie and Roman courts', () => {
  it('replaces just the hand-picked figures, sharing poses across records and builds', () => {
    expect(figures).toHaveLength(17);
    for (const e of CATALOGUE) {
      if (e.display === 'fit-out') continue;
      if (!figures.includes(e)) expect(courtFigure(e)).toBeUndefined();
      else {
        expect(formOf(e)).toBe(courtFigure(e));
        expect(courtFigure({ ...e, space: '162' })).toBeUndefined();
      }
    }
    expect(formOf(entryOf(254925))).toBe(formOf(entryOf(211505)));
    const poses = [254925, 254697, 255973, 192714, 204812, 204804, 204758].map((id) => formOf(entryOf(id)));
    expect(new Set(poses).size).toBe(7);
  });

  it('fills the original unit box with closed, outward-facing solids', () => {
    const up = new Vector3(0, 1, 0);
    for (const g of new Set(figures.map(formOf))) {
      expect(attributeProblems(g)).toEqual([]);
      expect(boxOf(g)).toEqual({ min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] });
      for (const axis of [up, new Vector3(1, 0, 0), new Vector3(0, 0, 1)]) expect(openAlong(g, axis)).toBeNull();
      for (const p of partVolumes(g, up)) expect(p.volume).toBeGreaterThan(p.noise);
      expect(inwardAlong(g, up, 64).lines).toBe(0);
    }
  });

  it('keeps a line to each figure at centre, with daylight between the legs and under the arm of Hermes', () => {
    for (const e of figures) expect(solid(e.id, 0, 0.5), e.title).toBe(true);
    expect(solid(254925, 0, 0.2)).toBe(false);
    expect(solid(254925, -0.2, 0.2)).toBe(true);
    expect(solid(254925, -0.33, 0.64)).toBe(false);
    expect(solid(254697, 0, 0.2)).toBe(true);
  });

  it('stays within five more meshes across both steps and 85,000 more triangles, counting every instance', () => {
    const old = (e: PlaceholderEntry) => e.size.w > 0.7 * e.size.h ? figureGroup() : standingFigure();
    const meshCount = (shape: typeof formOf) => courts.reduce((n, space) => n + new Set(figures.filter((e) => e.space === space).map(shape)).size, 0);
    expect(meshCount(formOf) - meshCount(old)).toBeLessThan(6);
    expect(figures.reduce((n, e) => n + triangles(formOf(e)) - triangles(old(e)), 0)).toBeLessThan(85_000);
    // The full 500,000-triangle wing check in mmw.test.ts also includes the other courts,
    // facade and structure. Count the Roman statues separately so detail added to Petrie
    // cannot conceal spending the Roman wing's remaining allowance on repeated poses.
    const roman = figures.filter((e) => e.space === 'greek-roman-court');
    expect(roman).toHaveLength(11);
    expect(roman.reduce((n, e) => n + triangles(formOf(e)), 0)).toBeLessThan(30_000);
  });
});
