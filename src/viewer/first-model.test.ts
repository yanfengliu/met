/**
 * The page's first model (./first-model.ts): the same timeline as the plain build with every distant carving and armour taken from helpers, from none, and from
 * helpers that never come or that fail; and no step outside `needsHelp` asking for one. The helpers here answer as the page's worker does (./help.ts), each
 * question and answer crossing by structured clone with its buffers handed over, as the browser carries them.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { collectStep } from '../build/kit.js';
import type { CollectedStep } from '../build/kit.js';
import type { StepDef } from '../build/types.js';
import { SEQUENCE } from '../build/sequence.js';
import { firstDifference, snapshot } from '../build/testing.js';
import { Timeline } from '../build/timeline.js';
import * as armoury from '../model/collection/armour/far.js';
import { BOUNDS, FLOOR_ROOMS, installations } from '../model/collection/floor-casters.js';
import { cutMouldings } from '../model/collection/frames-relief.js';
import * as paving from '../model/collection/paving.js';
import { shadowOf } from '../model/collection/sculpture/contact.js';
import { eleusisTile } from '../model/collection/sculpture/eleusis-texture.js';
import { terrazzoTexels } from '../model/terrazzo.js';
import * as far from '../model/collection/sculpture/far.js';
import { carvingDetail } from '../model/collection/sculpture/form.js';
import { pavingShade } from '../model/collection/sculpture/paving-shade.js';
import { standShadows } from '../model/collection/sculpture/stand.js';
import { galleryCasters } from '../model/core/gallery-hang.js';
import { shadeMaps } from '../model/core/gallery-shade-maps.js';
import { SHADE } from '../model/core/gallery-shade.js';
import { gild } from '../model/galleries/picture-window.js';
import { paintedRows, paintings } from '../model/galleries/atlas.js';
import { paintedRow } from '../model/galleries/material.js';
import { linenStudy } from '../model/galleries/painted/linen.js';
import { procession } from '../model/galleries/painted/procession.js';
import { STUDY_SIDE } from '../model/galleries/study-atlas.js';
import { paintRow } from '../model/galleries/painted/read.js';
import { drawAtlas } from '../model/galleries/samples-decode.js';
import { drawMedieval } from '../model/medieval/drawn.js';
import { medievalDrawings } from '../model/medieval/index.js';
import * as prepared from '../model/prepared.js';
import { dendurWork, doDendurWork } from '../model/roche-north/dendur-work.js';
import { firstModel, needsHelp } from './first-model.js';
import { help } from './help.js';
import type { Question } from './help.js';
import { Helpers } from './helpers.js';
import { LocalHelper } from './helpers.testing.js';
import { opensStep } from './opening.js';

afterEach(() => { vi.restoreAllMocks(); });

/** The carved works whose far forms the page asks for: `CARVINGS` (../model/collection/sculpture/form.ts). */
const CARVED = 43;

describe('the first model', () => {
  it('takes no carving and no armour in a step it collects ahead', () => {
    const asked = vi.spyOn(far, 'carvingGeometry'), armours = vi.spyOn(armoury, 'armourFarGeometry');
    for (const step of SEQUENCE) if (!needsHelp(step)) collectStep(step);
    const carved = asked.mock.calls.map(([entry]) => entry).filter((entry) => carvingDetail(entry.id, entry.size) !== undefined);
    expect(asked.mock.calls.length, 'the galleries ask about every work they hang').toBeGreaterThan(1000);
    expect(carved).toEqual([]);
    expect(armours).not.toHaveBeenCalled();
  });

  function reference() {
    const plain = snapshot(new Timeline(SEQUENCE));
    const shades = FLOOR_ROOMS.map((room) => pavingShade(BOUNDS[room], installations(room)));
    const grids = paintings();
    const pictures = new Map([['paintings', gild(drawAtlas(grids), grids.width, grids.shaped ?? [])], ...paintedRows().map((row, k): [string, Uint8Array] => [paintedRow(k), paintRow(row)]), ['eleusis', eleusisTile()], ['mouldings', cutMouldings()], ['terrazzo', terrazzoTexels()], [SHADE, shadeMaps(galleryCasters())],
      ['procession', procession(STUDY_SIDE)],
      ['linen', linenStudy(STUDY_SIDE)],
      ...dendurWork().map((work): [string, Uint8Array] => [work, doDendurWork(work)]),
      ...medievalDrawings().map((drawing): [string, Uint8Array] => [drawing.mesh, drawMedieval(drawing)]),
      ...[...standShadows()].map(([name, footing]): [string, Uint8Array] => [name, shadowOf(footing)])]);
    return { plain, shades, pictures };
  }

  let expected: ReturnType<typeof reference>;
  beforeAll(() => { expected = reference(); });

  // Build a complete timeline per worker mode. A mismatch names that path and each run gets its own time measurement.
  for (const [mode, first] of [['works', opensStep], ['absent', null], ['fails', opensStep], ['none', null]] as const) {
    it(`matches the plain build, floor shades and pictures with helper mode ${mode}`, { timeout: 80_000 }, async () => {
      const { plain, shades, pictures } = expected;
      expect(pictures.size, 'the stands of twenty carvings but those on the walls').toBeGreaterThan(19);
      const laid = vi.spyOn(paving, 'shadeFloor'), hung = vi.spyOn(prepared, 'prepare');
      let heard = 0;
      const order: StepDef[] = [];
      const hear = ({ pieces }: CollectedStep, step: StepDef): void => {
        heard += pieces.length;
        order.push(step);
      };
      const byPage: string[] = [];
      const started: LocalHelper[] = [];
      const start = (): LocalHelper => {
        if (mode === 'none') throw new Error('a page whose policy forbids workers');
        const helper = new LocalHelper(mode);
        started.push(helper);
        return helper;
      };
      const helpers = new Helpers(3, start, (question: Question) => { byPage.push(question.ask); return help(question); });
      try {
        const model = await firstModel(SEQUENCE, helpers, hear, first === null ? undefined : ({ id }) => first(id));
        expect(firstDifference(plain, snapshot(model)), mode).toBeNull();
        expect(heard, `${mode}: every piece is heard of once`).toBe(model.steps.reduce((n, s) => n + s.pieceCount, 0));
        const opening = SEQUENCE.filter((step) => first?.(step.id) === true && !needsHelp(step));
        expect(order.slice(0, opening.length).map(({ id }) => id), `${mode}: the opening view's steps come first`).toEqual(opening.map(({ id }) => id));
        expect(new Set(order).size, `${mode}: each step once`).toBe(SEQUENCE.length);
        await helpers.finish();
        expect(laid.mock.calls.length, `${mode}: each floor's shade is there`).toBe(FLOOR_ROOMS.length);
        for (const [room, shade] of laid.mock.calls) expect(Buffer.compare(shade, shades[FLOOR_ROOMS.indexOf(room)] ?? new Uint8Array()), `${mode} ${room}`).toBe(0);
        expect(hung.mock.calls.map(([name]) => name).sort(), `${mode}: each picture is there`).toEqual([...pictures.keys()].sort());
        for (const [name, texels] of hung.mock.calls) expect(Buffer.compare(texels, pictures.get(name) ?? new Uint8Array()), `${mode} ${name}`).toBe(0);
      } finally {
        helpers.dismiss();
      }
      expect(started.every((h) => h.ended), `${mode}: every helper is let go`).toBe(true);
      // What the helpers leave, the page does.
      const carvedHere = byPage.filter((ask) => ask === 'carve').length;
      if (mode === 'absent' || mode === 'none') expect(carvedHere, mode).toBe(CARVED);
      if (mode === 'fails') expect(carvedHere, mode).toBeGreaterThan(CARVED - 2 * started.length - 1);
    });
  }
});
