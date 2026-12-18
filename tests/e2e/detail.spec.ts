/**
 * The detail layer's objects in the browser (docs/design/spec.md, Page: Detail layer): the standing Italian armour for field and tilt, 22973, and
 * the armour for man and horse 22874, the parade's first rider, in the Arms and Armor Court (src/model/collection/armour/far.ts), each detailed form
 * built in the page's worker and drawn with the patterned material.
 * - Walking up to 22874 with W held, from the court's west end on its axis: the first frame that draws a patterned form uploads its buffers in the
 *   middle of a walk (work unit 35, review 1's coverage gap). The test holds that the first draw falls in the walk, from a page that had drawn none,
 *   and that the page links no WebGL program in that frame, counted by a wrapper of `linkProgram` the test puts in before the page loads: the layer's
 *   programs are linked when its first form arrives (src/viewer/detail-layer.ts, Programs). Linked in that frame, as before, the program stalled it 167 to
 *   183 ms. The test prints every frame's interval around it and the worst of the walk, a reading, not asserted, since the GPU driver's own cache of
 *   compiled shaders can outlive the browser and make a timing warmer than a visitor's first. It runs first in this file: the e2e workers share one
 *   browser, one test at a time in the file's order (playwright.config.ts), and a program linked once is cached in its GPU process.
 * - Then, each opened under `shot=1`, whose first ready frame shows every wanted detail: walking 2 m before 22973, on the parade's platform
 *   (`walk=1&spawn=x,y,z,tx,ty,tz`), the layer holds two objects, wants 22973 and draws it, its 55,358 triangles in one call, none failed, and 22874,
 *   8.9 m off and inside its lead of 11.2 m, has its form built ahead, kept or still building; walking 2.2 m from 22874, on the court's paving beside
 *   the platform, where its card's view stands (src/model/collection/fit-out-testing.ts), the layer wants 22874 alone and draws it, its 110,106
 *   triangles in one call, kept, none building or failed, 22973 out of its lead. Each card is the one shown, the far form answering the look target
 *   as the cheap form does, and the page logs no error, so the worker's module loaded and the patterned program compiled.
 * - From the court's preset at the west end: the layer wants nothing and draws nothing, 22874 10.4 m off and 22973 21 m.
 * - Each armour the model places has its detailed form built in Chrome from the record the model declares, on the page's thread and in the page's
 *   own module worker (src/viewer/detail-worker.ts, sent its jobs as the page's pool sends them), from the dev server's modules on a page of its
 *   origin that draws nothing, and both have the digest pinned for Node (src/model/collection/armour/digests-testing.ts): Chrome's V8 rounds
 *   `Math.sin` and its kin otherwise than Node's in the last place, which no test under Node can see (review 2 of work unit 35, F0). Every kind the
 *   registry holds is among them (src/build/form-kinds.ts).
 * Their drawn cost over the finished model's places is src/model/sight.test.ts's `DETAIL_PLACES`.
 */
import { expect, test } from '@playwright/test';

import { FORMS } from '../../src/build/form-kinds.js';
import type * as Forms from '../../src/build/forms.js';
import type { FormRegistry, FormReply } from '../../src/build/forms.js';
import type { FormRecord } from '../../src/build/types.js';
import { NEAR_DIGESTS } from '../../src/model/collection/armour/digests-testing.js';
import { armourDetail, PLACED_ARMOURS } from '../../src/model/collection/armour/far.js';
import { FIT_OUT } from '../../src/model/collection/fit-out.js';
import { FIT_OUT_VIEWS, spawnText } from '../../src/model/collection/fit-out-testing.js';
import { open, watchErrors } from './helpers.js';

/** The feet on the parade's platform 2.2 m before 22973's front, looking at its breastplate. */
const BEFORE = [79.4, 4.45, -80.4, 79.4, 5.1, -82.6] as const;
const FREYBERG_VIEW = FIT_OUT_VIEWS.find((view) => view.id === FIT_OUT.freybergArmour);
/** The feet on the court's paving at its west end, on its axis, looking east along it to the parade (src/model/mmw/armor-court.ts). */
const WEST_END = [57.6, 4.12, -79.4, 70, 5.72, -79.4] as const;

/** A frame of the walk: its time, what the layer draws after the page's own frame, which runs first in each frame (src/main.ts), and the programs linked by then. */
interface Frame {
  readonly t: number;
  readonly drawn: number;
  readonly x: number;
  readonly links: number;
}

test.describe('the detail layer, with the armours 22973 and 22874', () => {
  test('draws 22874 for the first time in the middle of a walk up to it, linking no program in that frame, and reports the frames around it', async ({ page }) => {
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
    const f = await open(page, `walk=1&spawn=${WEST_END.join(',')}`);
    expect([f.walk.mode, f.walk.onGround, f.detail.wanted, f.detail.drawn]).toEqual(['walk', true, 0, 0]);
    // Every frame for 4 s with W held.
    await page.keyboard.down('KeyW');
    const frames = await page.evaluate((ms) => new Promise<Frame[]>((resolve) => {
      const out: Frame[] = [];
      const links = (window as unknown as { __links: number[] }).__links;
      const tick = (now: number): void => {
        out.push({ t: now, drawn: window.__met?.detail.drawn ?? Number.NaN, x: window.__met?.walk.eye?.[0] ?? Number.NaN, links: links.length });
        if (now - (out[0]?.t ?? now) < ms) requestAnimationFrame(tick);
        else resolve(out);
      };
      requestAnimationFrame(tick);
    }), 4000);
    await page.keyboard.up('KeyW');
    const first = frames.findIndex((frame) => frame.drawn >= 1);
    expect(first, 'a frame of the walk draws 22874').toBeGreaterThan(0);
    const linked = frames.flatMap((frame, i) => (i > 0 && frame.links > (frames[i - 1]?.links ?? frame.links) ? [i] : []));
    expect(linked, `the frames of the walk that link a program: not frame ${String(first)}, the first to draw 22874`).not.toContain(first);
    const intervals = frames.slice(1).map((frame, i) => frame.t - (frames[i]?.t ?? frame.t));
    const around = intervals.slice(Math.max(0, first - 4), first + 4).map((ms) => ms.toFixed(1));
    const sorted = [...intervals].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)] ?? Number.NaN;
    const worst = Math.max(...intervals);
    console.log(`walking up to 22874: ${String(frames.length)} frames over 4 s, median interval ${median.toFixed(2)} ms; first drawn in frame ${String(first)} at x ${(frames[first]?.x ?? Number.NaN).toFixed(2)}, programs linked in frames ${linked.join(', ')} (${String((frames.at(-1)?.links ?? 0) - (frames[0]?.links ?? 0))} in all); the intervals from frame ${String(Math.max(0, first - 4))} ${around.join(', ')} ms, frame ${String(first)}'s to the next ${(intervals[first] ?? Number.NaN).toFixed(1)} ms; the worst ${worst.toFixed(1)} ms, after frame ${String(intervals.indexOf(worst))}`);
    expect(Number.isFinite(worst)).toBe(true);
    errors.expectClean();
  });

  test('draws 22973 in detail from 2 m before it, built in the worker, with its card', async ({ page }) => {
    const errors = watchErrors(page);
    const f = await open(page, `shot=1&walk=1&spawn=${BEFORE.join(',')}`);
    expect(f.warnings).toEqual([]);
    expect([f.walk.mode, f.walk.onGround]).toEqual(['walk', true]);
    expect({ ...f.detail, building: 0, kept: 0, bytes: 0 }).toEqual({ objects: 2, wanted: 1, drawn: 1, mid: 0, triangles: 55_358, calls: 1, building: 0, kept: 0, failed: 0, bytes: 0 });
    // 22973's form kept, and 22874's, built ahead, kept or building.
    expect([f.detail.kept >= 1, f.detail.kept + f.detail.building]).toEqual([true, 2]);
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
    expect(f.detail).toEqual({ objects: 2, wanted: 1, drawn: 1, mid: 0, triangles: 110_106, calls: 1, building: 0, kept: 1, failed: 0, bytes: f.detail.bytes });
    expect(f.detail.bytes).toBeGreaterThan(0);
    expect(f.label?.id).toBe(String(FIT_OUT.freybergArmour));
    errors.expectClean();
  });

  test('draws nothing in detail from the court’s preset', async ({ page }) => {
    const errors = watchErrors(page);
    const f = await open(page, 'shot=1&view=int-arms-armor-court');
    expect(f.view).toBe('int-arms-armor-court');
    expect([f.detail.objects, f.detail.wanted, f.detail.drawn, f.detail.triangles, f.detail.calls, f.detail.failed]).toEqual([2, 0, 0, 0, 0, 0]);
    errors.expectClean();
  });

  test('builds each placed armour’s detailed form in Chrome, on the page’s thread and in its worker, to the bytes pinned for Node', async ({ page }) => {
    const errors = watchErrors(page);
    const ids = Object.keys(PLACED_ARMOURS).map(Number);
    const records = ids.map((id) => armourDetail(id).record);
    expect([...new Set(records.map((record) => record.kind))].sort(), 'every kind the registry holds').toEqual(Object.keys(FORMS).sort());
    const pinned = ids.map((id) => NEAR_DIGESTS[id]);
    expect(Object.keys(NEAR_DIGESTS), 'a digest pinned for each armour placed').toEqual(ids.map(String));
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
    console.log(`the armours ${ids.join(', ')} built in Chrome: on the page's thread ${built.thread.join(', ')} (${built.triangles.join(', ')} triangles, ${built.threadMs.toFixed(0)} ms for both), in its worker ${built.worker.join(', ')} (${built.workerMs.map((ms) => ms.toFixed(0)).join(', ')} ms); pinned ${pinned.join(', ')}`);
    expect(built.thread, 'built on the page’s thread').toEqual(pinned);
    expect(built.worker, 'built in the page’s worker').toEqual(pinned);
    errors.expectClean();
  });
});
