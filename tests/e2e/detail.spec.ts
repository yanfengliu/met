/**
 * The detail layer's objects in the browser (docs/design/spec.md, Page: Detail layer): the standing Italian armour for field and tilt, 22973, and
 * the armour for man and horse 22874, the parade's first rider, in the Arms and Armor Court (src/model/collection/armour/far.ts), each detailed form
 * and mid form built in the page's worker and drawn with the patterned material.
 * - Walking up to 22874 with W held, from west of the court on its axis, 14.3 m from it, past its mid form's reach of 12 m and within its lead:
 *   the first frame that draws a patterned form uploads its buffers in the middle of a walk (work unit 35, review 1's coverage gap), and so does the
 *   frame that swaps its mid form for its detailed form within 3 m. The test holds that the page draws nothing at the walk's start, that the mid
 *   form is first drawn in the walk and the detailed form later in it, that 22874 is drawn in one form or the other in every frame from the first,
 *   so its cheap form never shows between, and that the page links no WebGL program in any frame of the walk, counted by a wrapper of `linkProgram`
 *   the test puts in before the page loads: the layer's programs are linked when its first form arrives (src/viewer/detail-layer.ts, Programs),
 *   and the walk starts once the mid form, built ahead, is here. Linked in a frame of the walk, as before the layer linked its programs ahead, the
 *   program stalled it 167 to 183 ms. The test prints every frame's interval around each first draw and the worst of the walk, a reading, not
 *   asserted, since the GPU driver's own cache of compiled shaders can outlive the browser and make a timing warmer than a visitor's first. It runs
 *   first in this file: the e2e workers share one browser, one test at a time in the file's order (playwright.config.ts), and a program linked
 *   once is cached in its GPU process.
 * - Then, each opened under `shot=1`, whose first ready frame shows every wanted form: walking 2 m before 22973, on the parade's platform
 *   (`walk=1&spawn=x,y,z,tx,ty,tz`), the layer holds two objects, draws 22973 in detail, its 55,358 triangles, and 22874, 8.9 m off, in its mid form,
 *   its 29,786, in two calls, none failed, and 22973's mid form, to step down to, is built ahead, kept or still building; walking 2.2 m from
 *   22874, on the court's paving beside the platform, where its card's view stands (src/model/collection/fit-out-testing.ts), the layer draws 22874
 *   alone, in detail, its 110,106 triangles in one call, kept, none failed, and builds ahead its mid form and 22973's, 12.05 m off, just past that
 *   form's reach. Each card is the one shown, the far form answering the look target as the cheap form does, and the page logs no error, so the
 *   worker's module loaded and the patterned program compiled.
 * - From the court's preset at the west end: the layer draws 22874, 10.4 m off, in its mid form, and nothing of 22973, 21 m off.
 * - Each armour the model places has its detailed and mid forms built in Chrome from the records the model declares, on the page's thread and in
 *   the page's own module worker (src/viewer/detail-worker.ts, sent its jobs as the page's pool sends them), from the dev server's modules on a page
 *   of its origin that draws nothing, and both have the digests pinned for Node (src/model/collection/armour/digests-testing.ts): Chrome's V8 rounds
 *   `Math.sin` and its kin otherwise than Node's in the last place, which no test under Node can see (review 2 of work unit 35, F0). Every kind the
 *   registry holds is among them (src/build/form-kinds.ts).
 * Their drawn cost over the finished model's places is src/model/sight.test.ts's `DETAIL_PLACES`.
 */
import { expect, test } from '@playwright/test';

import { FORMS } from '../../src/build/form-kinds.js';
import type * as Forms from '../../src/build/forms.js';
import type { FormRegistry, FormReply } from '../../src/build/forms.js';
import type { FormRecord } from '../../src/build/types.js';
import { MID_DIGESTS, NEAR_DIGESTS } from '../../src/model/collection/armour/digests-testing.js';
import { armourDetail, PLACED_ARMOURS } from '../../src/model/collection/armour/far.js';
import { FIT_OUT } from '../../src/model/collection/fit-out.js';
import { FIT_OUT_VIEWS, spawnText } from '../../src/model/collection/fit-out-testing.js';
import { open, watchErrors } from './helpers.js';

/** The feet on the parade's platform 2.2 m before 22973's front, looking at its breastplate. */
const BEFORE = [79.4, 4.45, -80.4, 79.4, 5.1, -82.6] as const;
const FREYBERG_VIEW = FIT_OUT_VIEWS.find((view) => view.id === FIT_OUT.freybergArmour);
/** The feet west of the court's west opening, on its axis, 14.3 m from 22874, looking east along it to the parade (src/model/mmw/armor-court.ts). */
const WEST_OF_COURT = [54, 4.12, -79.4, 70, 5.72, -79.4] as const;

/** A frame of the walk: its time, the triangles the layer draws after the page's own frame, which runs first in each frame (src/main.ts), and the programs linked by then. */
interface Frame {
  readonly t: number;
  readonly triangles: number;
  readonly x: number;
  readonly links: number;
}

test.describe('the detail layer, with the armours 22973 and 22874', () => {
  test('draws 22874 in its mid form, then in detail, in the middle of a walk up to it, never neither, linking no program in the walk', async ({ page }) => {
    const errors = watchErrors(page);
    await page.addInitScript(() => {
      const links: number[] = [];
      (window as unknown as { __links: number[] }).__links = links;
      const proto = WebGL2RenderingContext.prototype;
      const link = Object.getOwnPropertyDescriptor(proto, 'linkProgram')?.value as (program: WebGLProgram) => void;
      proto.linkProgram = function linkProgram(this: WebGL2RenderingContext, program: WebGLProgram): void {
        links.push(performance.now());
        link.call(this, program);
      };
    });
    const f = await open(page, `walk=1&spawn=${WEST_OF_COURT.join(',')}`);
    expect([f.walk.mode, f.walk.onGround, f.detail.wanted, f.detail.drawn]).toEqual(['walk', true, 0, 0]);
    // 22874's mid form, built ahead, here, and a frame drawn since, in which the layer had its programs linked.
    await page.waitForFunction(() => (window.__met?.detail.kept ?? 0) >= 1);
    await page.evaluate(() => new Promise((resolve) => { requestAnimationFrame(() => { requestAnimationFrame(resolve); }); }));
    // Every frame for 7 s with W held.
    await page.keyboard.down('KeyW');
    const frames = await page.evaluate((ms) => new Promise<Frame[]>((resolve) => {
      const out: Frame[] = [];
      const links = (window as unknown as { __links: number[] }).__links;
      const tick = (now: number): void => {
        const detail = window.__met?.detail;
        out.push({ t: now, triangles: detail?.triangles ?? Number.NaN, x: window.__met?.walk.eye?.[0] ?? Number.NaN, links: links.length });
        if (now - (out[0]?.t ?? now) < ms) requestAnimationFrame(tick);
        else resolve(out);
      };
      requestAnimationFrame(tick);
    }), 7000);
    await page.keyboard.up('KeyW');
    // 22874's forms by their triangles, alone or with 22973's mid form, which the walk's end may come within the reach of.
    const [rider, standing] = [PLACED_ARMOURS[22874], PLACED_ARMOURS[22973]];
    if (rider === undefined || standing === undefined) throw new Error('The model places no armour 22874 or 22973 (src/model/collection/armour/far.ts).');
    const his = (triangles: number): 'mid' | 'near' | null => {
      const own = triangles === standing.mid ? 0 : triangles > standing.mid && [rider.mid, rider.triangles].includes(triangles - standing.mid) ? triangles - standing.mid : triangles;
      return own === rider.mid ? 'mid' : own === rider.triangles ? 'near' : null;
    };
    const first = frames.findIndex((frame) => his(frame.triangles) !== null);
    const near = frames.findIndex((frame) => his(frame.triangles) === 'near');
    const linked = frames.flatMap((frame, i) => (i > 0 && frame.links > (frames[i - 1]?.links ?? frame.links) ? [i] : []));
    const intervals = frames.slice(1).map((frame, i) => frame.t - (frames[i]?.t ?? frame.t));
    const around = (k: number): string => intervals.slice(Math.max(0, k - 4), k + 4).map((ms) => ms.toFixed(1)).join(', ');
    const sorted = [...intervals].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)] ?? Number.NaN;
    const worst = Math.max(...intervals);
    const at = (k: number): string => `frame ${String(k)} at x ${(frames[k]?.x ?? Number.NaN).toFixed(2)}, the intervals from frame ${String(Math.max(0, k - 4))} ${around(k)} ms`;
    console.log(`walking up to 22874: ${String(frames.length)} frames over 7 s to x ${(frames.at(-1)?.x ?? Number.NaN).toFixed(2)}, median interval ${median.toFixed(2)} ms; its mid form first drawn in ${at(first)}; in detail in ${at(near)}; the worst ${worst.toFixed(1)} ms, after frame ${String(intervals.indexOf(worst))}; ${String(frames[0]?.links ?? 0)} programs linked before the walk, ${String(linked.length)} in it`);
    expect(first, 'a frame of the walk draws 22874').toBeGreaterThan(0);
    expect(his(frames[first]?.triangles ?? 0), 'in its mid form').toBe('mid');
    expect(near, 'a later frame of the walk draws it in detail').toBeGreaterThan(first);
    const neither = frames.flatMap((frame, i) => (i >= first && his(frame.triangles) === null ? [`frame ${String(i)}: ${String(frame.triangles)} triangles`] : []));
    expect(neither, 'the frames from the first that draw 22874 in neither form').toEqual([]);
    expect(linked, 'the frames of the walk that link a program').toEqual([]);
    expect(Number.isFinite(worst)).toBe(true);
    errors.expectClean();
  });

  test('draws 22973 in detail from 2 m before it and 22874 in its mid form, built in the worker, with 22973’s card', async ({ page }) => {
    const errors = watchErrors(page);
    const f = await open(page, `shot=1&walk=1&spawn=${BEFORE.join(',')}`);
    expect(f.warnings).toEqual([]);
    expect([f.walk.mode, f.walk.onGround]).toEqual(['walk', true]);
    expect({ ...f.detail, building: 0, kept: 0, bytes: 0 }).toEqual({ objects: 2, wanted: 2, drawn: 2, mid: 1, triangles: 55_358 + 29_786, calls: 2, building: 0, kept: 0, failed: 0, bytes: 0 });
    // The two forms drawn kept, and 22973's mid form, built ahead, kept or building.
    expect([f.detail.kept >= 2, f.detail.kept + f.detail.building]).toEqual([true, 3]);
    expect(f.detail.bytes).toBeGreaterThan(0);
    expect(f.label?.id).toBe('22973');
    errors.expectClean();
  });

  test('draws 22874 in detail from 2.2 m off on the court’s paving, built in the worker, with its card', async ({ page }) => {
    const errors = watchErrors(page);
    if (FREYBERG_VIEW === undefined) throw new Error('No view of the armour 22874 in src/model/collection/fit-out-testing.ts.');
    const f = await open(page, `shot=1&walk=1&spawn=${spawnText(FREYBERG_VIEW)}`);
    expect(f.warnings).toEqual([]);
    expect([f.walk.mode, f.walk.onGround]).toEqual(['walk', true]);
    expect({ ...f.detail, building: 0, kept: 0 }).toEqual({ objects: 2, wanted: 1, drawn: 1, mid: 0, triangles: 110_106, calls: 1, building: 0, kept: 0, failed: 0, bytes: f.detail.bytes });
    // Its form kept, and its mid form and 22973's, built ahead, kept or building.
    expect([f.detail.kept >= 1, f.detail.kept + f.detail.building]).toEqual([true, 3]);
    expect(f.detail.bytes).toBeGreaterThan(0);
    expect(f.label?.id).toBe(String(FIT_OUT.freybergArmour));
    errors.expectClean();
  });

  test('draws 22874 in its mid form from the court’s preset, and nothing of 22973', async ({ page }) => {
    const errors = watchErrors(page);
    const f = await open(page, 'shot=1&view=int-arms-armor-court');
    expect(f.view).toBe('int-arms-armor-court');
    expect([f.detail.objects, f.detail.wanted, f.detail.drawn, f.detail.mid, f.detail.triangles, f.detail.calls, f.detail.failed]).toEqual([2, 1, 1, 1, 29_786, 1, 0]);
    errors.expectClean();
  });

  test('builds each placed armour’s detailed and mid forms in Chrome, on the page’s thread and in its worker, to the bytes pinned for Node', async ({ page }) => {
    const errors = watchErrors(page);
    const ids = Object.keys(PLACED_ARMOURS).map(Number);
    const records = ids.flatMap((id) => {
      const detail = armourDetail(id);
      if (detail.mid === undefined) throw new Error(`The armour ${String(id)} declares no mid form.`);
      return [detail.record, detail.mid.record];
    });
    expect([...new Set(records.map((record) => record.kind))].sort(), 'every kind the registry holds').toEqual(Object.keys(FORMS).sort());
    const pinned = ids.flatMap((id) => [NEAR_DIGESTS[id], MID_DIGESTS[id]]);
    expect([Object.keys(NEAR_DIGESTS), Object.keys(MID_DIGESTS)], 'digests pinned for each armour placed').toEqual([ids.map(String), ids.map(String)]);
    // A page of the dev server's own origin that draws nothing: the modules and the worker are the dev server's, as the model's page loads them.
    await page.route('**/detail-forms', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Detailed forms</title>' }));
    await page.goto('/detail-forms');
    const urls = { forms: '/src/build/forms.ts', kinds: '/src/build/form-kinds.ts', worker: '/src/viewer/detail-worker.ts?worker_file&type=module' };
    // The records cross as JSON, which they are (src/build/forms.ts `recordProblem`).
    const built = await page.evaluate(async ({ json, urls }) => {
      const records = JSON.parse(json) as FormRecord[];
      const forms = (await import(urls.forms)) as typeof Forms;
      const { FORMS: registry } = (await import(urls.kinds)) as { readonly FORMS: FormRegistry };
      const start = performance.now();
      const thread = records.map((record) => forms.buildForm(record, registry));
      const threadMs = performance.now() - start;
      const worker = new Worker(urls.worker, { type: 'module' });
      const replies = await new Promise<FormReply[]>((resolve, reject) => {
        const got: FormReply[] = [];
        let count = 0;
        worker.onmessage = (event: MessageEvent<FormReply>) => {
          got[event.data.job] = event.data;
          count += 1;
          if (count === records.length) resolve(got);
        };
        worker.onerror = (event) => { reject(new Error(`The worker failed: ${event.message}`)); };
        records.forEach((record, job) => { worker.postMessage({ job, record }); });
      });
      worker.terminate();
      return {
        thread: thread.map((form) => forms.digest(form)),
        worker: replies.map((reply) => ('form' in reply ? forms.digest(reply.form) : `failed: ${reply.error}`)),
        triangles: thread.map((form) => form.triangles),
        threadMs,
        workerMs: replies.map((reply) => ('ms' in reply ? reply.ms : Number.NaN)),
      };
    }, { json: JSON.stringify(records), urls });
    console.log(`the armours ${ids.join(', ')}, each detailed and mid, built in Chrome: on the page's thread ${built.thread.join(', ')} (${built.triangles.join(', ')} triangles, ${built.threadMs.toFixed(0)} ms for all four), in its worker ${built.worker.join(', ')} (${built.workerMs.map((ms) => ms.toFixed(0)).join(', ')} ms); pinned ${pinned.join(', ')}`);
    expect(built.thread, 'built on the page’s thread').toEqual(pinned);
    expect(built.worker, 'built in the page’s worker').toEqual(pinned);
    errors.expectClean();
  });
});
