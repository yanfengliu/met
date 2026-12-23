/**
 * The page's first model (./first-model.ts): the same timeline as the plain build with every distant carving and armour taken from helpers, from none, and from
 * helpers that never come or that fail; and no step outside `holdsCarving` asking for one. The helpers here answer as the page's worker does (./help.ts), each
 * question and answer crossing by structured clone with its buffers handed over, as the browser carries them.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { collectStep } from '../build/kit.js';
import type { CollectedStep } from '../build/kit.js';
import { SEQUENCE } from '../build/sequence.js';
import { firstDifference, snapshot } from '../build/testing.js';
import { Timeline } from '../build/timeline.js';
import * as armoury from '../model/collection/armour/far.js';
import { BOUNDS, FLOOR_ROOMS, installations } from '../model/collection/floor-casters.js';
import * as paving from '../model/collection/paving.js';
import * as far from '../model/collection/sculpture/far.js';
import { carvingDetail } from '../model/collection/sculpture/form.js';
import { pavingShade } from '../model/collection/sculpture/paving-shade.js';
import { firstModel, holdsCarving } from './first-model.js';
import { help } from './help.js';
import type { Question } from './help.js';
import { Helpers } from './helpers.js';
import { LocalHelper } from './helpers.testing.js';

afterEach(() => { vi.restoreAllMocks(); });

describe('the first model', () => {
  it('takes no carving and no armour in a step it collects ahead', () => {
    const asked = vi.spyOn(far, 'carvingGeometry'), armours = vi.spyOn(armoury, 'armourFarGeometry');
    for (const step of SEQUENCE) if (!holdsCarving(step)) collectStep(step);
    const carved = asked.mock.calls.map(([entry]) => entry).filter((entry) => carvingDetail(entry.id, entry.size) !== undefined);
    expect(asked.mock.calls.length, 'the galleries ask about every work they hang').toBeGreaterThan(1000);
    expect(carved).toEqual([]);
    expect(armours).not.toHaveBeenCalled();
  });

  it('is the plain build piece for piece, and shades the same floors, however the helpers fare', { timeout: 60_000 }, async () => {
    const plain = snapshot(new Timeline(SEQUENCE));
    const shades = FLOOR_ROOMS.map((room) => pavingShade(BOUNDS[room], installations(room)));
    const laid = vi.spyOn(paving, 'shadeFloor');
    let heard = 0;
    const hear = ({ pieces }: CollectedStep): void => { heard += pieces.length; };
    for (const mode of ['works', 'absent', 'fails', 'none'] as const) {
      const byPage: string[] = [];
      const started: LocalHelper[] = [];
      const start = (): LocalHelper => {
        if (mode === 'none') throw new Error('a page whose policy forbids workers');
        const helper = new LocalHelper(mode);
        started.push(helper);
        return helper;
      };
      const helpers = new Helpers(3, start, (question: Question) => { byPage.push(question.ask); return help(question); });
      const model = await firstModel(SEQUENCE, helpers, hear);
      expect(firstDifference(plain, snapshot(model)), mode).toBeNull();
      expect(heard, `${mode}: every piece is heard of once`).toBe(model.steps.reduce((n, s) => n + s.pieceCount, 0));
      heard = 0;
      await helpers.finish();
      expect(laid.mock.calls.length, `${mode}: each floor's shade is there`).toBe(FLOOR_ROOMS.length);
      for (const [room, shade] of laid.mock.calls) expect(Buffer.compare(shade, shades[FLOOR_ROOMS.indexOf(room)] ?? new Uint8Array()), `${mode} ${room}`).toBe(0);
      laid.mockClear();
      helpers.dismiss();
      expect(started.every((h) => h.ended), `${mode}: every helper is let go`).toBe(true);
      // What the helpers leave, the page does.
      const carvedHere = byPage.filter((ask) => ask === 'carve').length;
      if (mode === 'absent' || mode === 'none') expect(carvedHere, mode).toBe(20);
      if (mode === 'fails') expect(carvedHere, mode).toBeGreaterThan(20 - 2 * started.length - 1);
    }
  });
});
