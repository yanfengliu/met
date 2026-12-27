/**
 * What the tests of the galleries' works read (./works-1.test.ts to ./works-4.test.ts, which share the works out and run side by side). Each work, built
 * from its record as the form worker builds it:
 * - fills the box its far shape is stretched to, within 2 mm: no change of size as one comes near;
 * - has the triangle count its row says, and at most MOST;
 * - is byte for byte the same when built again;
 * - has a far shape whose corners lie in the unit box and touch its six sides, with one tone or more a corner, none of it hidden in the dark.
 * Bound: it reads boxes, numbers and bytes, not whether a work looks like what it is, which the pictures of a round are looked at for.
 */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { FORMS } from '../../../build/form-kinds.js';
import { buildForm, digest, recordProblem } from '../../../build/forms.js';
import { TONE } from './far-material.js';
import { FAR_WORKS } from './far-works.js';
import { madeOf } from './made.js';
import './near.js';

/** Even a group of figures, a crowded frieze or a gilt case must fit this limit. */
export const MOST = 9_000;
export const IDS: readonly number[] = FAR_WORKS.split(/[;\n]+/).filter((row) => row !== '').map((row) => Number(row.slice(0, row.indexOf(' '))));

const LOT = 40;

export function testWorks(part: number, parts: number): void {
  const mine = IDS.filter((_, i) => i % parts === part);
  describe(`the galleries' works, part ${String(part + 1)} of ${String(parts)}`, () => {
    for (let from = 0; from < mine.length; from += LOT) it(`fills its box, keeps its limits and is built alike twice: works ${String(from + 1)} to ${String(Math.min(mine.length, from + LOT))}`, () => {
      const wrong: string[] = [];
      for (const id of mine.slice(from, from + LOT)) {
        const made = madeOf(id);
        if (!made) { wrong.push(`${String(id)} has no row`); continue; }
        const { size, detail, form } = made, problem = recordProblem(detail.record), near = buildForm(detail.record, FORMS), again = buildForm(detail.record, FORMS);
        if (problem !== null) wrong.push(`${String(id)} ${problem}`);
        const off = [near.max[0] - size.w / 2, near.min[0] + size.w / 2, near.max[1] - size.h, near.min[1], near.max[2] - size.d / 2, near.min[2] + size.d / 2];
        if (off.some((v) => Math.abs(v) > 0.002)) wrong.push(`${String(id)} is off its box by ${off.map((v) => v.toFixed(4)).join(', ')} m`);
        if (near.triangles !== detail.triangles || near.triangles > MOST) wrong.push(`${String(id)} has ${String(near.triangles)} triangles, its row says ${String(detail.triangles)}`);
        if (digest(near) !== digest(again)) wrong.push(`${String(id)} is not built alike twice`);
        form.computeBoundingBox();
        const low = form.boundingBox?.min ?? new Vector3(), high = form.boundingBox?.max ?? new Vector3();
        if (low.distanceTo(new Vector3(-0.5, 0, -0.5)) > 0.003 || high.distanceTo(new Vector3(0.5, 1, 0.5)) > 0.003) wrong.push(`${String(id)}'s far shape does not fill the unit box`);
        if (form.getAttribute(TONE).count !== form.getAttribute('position').count) wrong.push(`${String(id)}'s far shape has corners without tones`);
      }
      expect(wrong).toEqual([]);
    });
  });
}
