/**
 * The detail layer's first object in the browser (docs/design/spec.md, Page: Detail layer): the standing Italian armour for field and tilt, 22973,
 * in the Arms and Armor Court (src/model/collection/armour/far.ts), its detailed form built in the page's worker and drawn with the patterned
 * material, opened under `shot=1`, whose first ready frame shows every wanted detail.
 * - Walking 2 m before it, on the parade's platform (`walk=1&spawn=x,y,z,tx,ty,tz`): the layer holds one object, wants it and draws it, its 54,366
 *   triangles in one call, none failed and none building; its card is the one shown, the far form answering the look target as the cheap form
 *   does; and the page logs no error, so the worker's module loaded and the patterned program compiled.
 * - From the court's preset, on its axis 21 m off: the layer wants nothing and draws nothing.
 * Its drawn cost over the finished model's places is src/model/sight.test.ts's `DETAIL_PLACES`.
 */
import { expect, test } from '@playwright/test';

import { open, watchErrors } from './helpers.js';

const ID = '22973';
/** The feet on the parade's platform 2.2 m before the armour's front, looking at its breastplate. */
const BEFORE = [79.4, 4.45, -80.4, 79.4, 5.1, -82.6] as const;

test.describe('the detail layer, with the standing armour 22973', () => {
  test('draws it in detail from 2 m before it, built in the worker, with its card', async ({ page }) => {
    const errors = watchErrors(page);
    const f = await open(page, `shot=1&walk=1&spawn=${BEFORE.join(',')}`);
    expect(f.warnings).toEqual([]);
    expect([f.walk.mode, f.walk.onGround]).toEqual(['walk', true]);
    expect(f.detail).toEqual({ objects: 1, wanted: 1, drawn: 1, triangles: 54_366, calls: 1, building: 0, kept: 1, failed: 0, bytes: f.detail.bytes });
    expect(f.detail.bytes).toBeGreaterThan(0);
    expect(f.label?.id).toBe(ID);
    errors.expectClean();
  });

  test('draws nothing in detail from the court’s preset, 21 m off', async ({ page }) => {
    const errors = watchErrors(page);
    const f = await open(page, 'shot=1&view=int-arms-armor-court');
    expect(f.view).toBe('int-arms-armor-court');
    expect([f.detail.objects, f.detail.wanted, f.detail.drawn, f.detail.triangles, f.detail.calls, f.detail.failed]).toEqual([1, 0, 0, 0, 0, 0]);
    errors.expectClean();
  });
});
