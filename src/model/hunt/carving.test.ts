/**
 * The front's ornament. A triangle interpolates its stone's UV coordinates, so its three corners have to agree on which drawing they carry.
 * Read the actual float32 geometry. Five collinear points behind each bracket's curl once gave three empty triangles.
 * Closure of the whole order is checked separately in ../closure.test.ts.
 */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { LEAF_KINDS, leafMark } from '../finish-carving.js';
import { HUNT_COLUMN_DIAMETER_LOWER, HUNT_COLUMN_DIAMETER_UPPER, HUNT_COLUMN_HEIGHT } from '../frame.js';
import { ProfilePen } from '../lib/profile.js';
import { antefix } from './antefix.js';
import { coffer, modillion } from './brackets.js';
import { greatColumn } from './column-parts.js';
import { CarvedBuilder } from './carve.js';
import { crescent, flankCrestingInto } from './cresting.js';
import { BAY_X, PORTRAIT } from './dims.js';
import { shelter } from './hollow.js';
import { athenaKey } from './keystone.js';
import { lionHead } from './lion.js';
import { medallions } from './medallions.js';

describe('the carving on the main front', () => {
  it('keeps every drawing on its own triangles with area', () => {
    const marks = new Set<number>();
    const first = leafMark('lower', 0), space = leafMark('upper', 0) - first;
    const column = greatColumn(HUNT_COLUMN_DIAMETER_LOWER, HUNT_COLUMN_DIAMETER_UPPER, HUNT_COLUMN_HEIGHT);
    const faces = medallions(BAY_X.flatMap((x) => [-1, 1].map((s) => [x + s * PORTRAIT.off, PORTRAIT.y] as const)));
    const flank = new CarvedBuilder();
    flankCrestingInto(flank, 13, 2.52, 0.04);
    const side = flank.build();
    const at = side.getAttribute('position'), marksOnSide = side.getAttribute('uv');
    const spans = (kind: 'boss' | 'face' | 'shell'): number[] => {
      const mark = leafMark(kind, 0), slots = new Set<number>();
      for (let i = 0; i < marksOnSide.count; i++) {
        if (Math.abs(marksOnSide.getY(i) - mark) < space / 2) slots.add(Math.round(at.getX(i) / 1.26));
      }
      return [...slots].sort((a, b) => a - b);
    };
    const heads = Array.from({ length: 13 }, (_, i) => 2 * (i - 6));
    expect(spans('face')).toEqual(heads);
    expect(spans('shell')).toEqual(heads);
    expect(spans('boss')).toEqual(heads.slice(1).map((x) => x - 1));
    for (const part of [side, column, faces, athenaKey(), lionHead(), modillion(0), modillion(1), coffer(), crescent(0), crescent(1), antefix(0), antefix(1), antefix(2)]) {
      const points = part.getAttribute('position'), uv = part.getAttribute('uv'), index = part.getIndex();
      if (index === null || index.count === 0) throw new Error('No triangles on a carving.');
      const a = new Vector3(), b = new Vector3(), c = new Vector3();
      const kind = (i: number): number => Math.round((uv.getY(i) - first) / space);
      let least = Infinity;
      for (let i = 0; i < index.count; i += 3) {
        const from = index.getX(i), second = index.getX(i + 1), third = index.getX(i + 2);
        a.fromBufferAttribute(points, from);
        b.fromBufferAttribute(points, second).sub(a);
        c.fromBufferAttribute(points, third).sub(a);
        least = Math.min(least, b.cross(c).length());
        // The threshold where the stone finish calls leafCuts (../finish-weather.ts).
        if (Math.max(uv.getY(from), uv.getY(second), uv.getY(third)) <= 5) continue;
        if (kind(from) !== kind(second) || kind(from) !== kind(third)) throw new Error('Two drawings share one triangle.');
        marks.add(kind(from));
      }
      expect(least).toBeGreaterThan(1e-12);
    }
    const ids = Object.keys(LEAF_KINDS);
    expect(new Set([...marks].map((k) => ids[k]))).toEqual(new Set(ids));
  });

  it('leaves the two brackets differently worn at the tip', () => {
    const clean = modillion(0).getAttribute('position'), worn = modillion(1).getAttribute('position');
    expect(worn.count).toBe(clean.count);
    let offset = 0;
    for (let i = 0; i < clean.count; i++) offset = Math.max(offset, Math.abs(clean.getZ(i) - worn.getZ(i)));
    expect(offset).toBeGreaterThan(0.03);
  });

  it('keeps dirt in the re-entrant corner of a groove and leaves a projecting edge clean', () => {
    const profile = new ProfilePen(0, 0).to(1, 0).to(1, 1).to(0.5, 1).to(0.5, 1.5).to(0, 1.5).close();
    const dirt = shelter(profile);
    expect(dirt(2)).toBe(0);
    expect(dirt(2.5)).toBeGreaterThan(0.5);
    expect(dirt(3)).toBe(0);
  });
});
