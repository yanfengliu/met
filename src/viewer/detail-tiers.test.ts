/**
 * The detail layer's forms of an object (src/viewer/detail-layer.ts; docs/design/spec.md, Page: Detail layer) over the fixture's vessels with mid
 * forms (./detail-testing.ts), built by the real timeline, their forms by the page's pool over workers that carry jobs and replies as the browser does:
 * - each object is drawn in the form the near set gives it, its mid form within that form's reach and its detailed form within its own, each
 *   form's mesh in its piece's place, two forms entering a frame;
 * - wanted in its detailed form while that is not here, an object is drawn in its mid form meanwhile and takes its detailed form the frame it
 *   arrives, the fold's state marking it throughout, so its cheap form never shows between;
 * - wanted in its mid form while drawn in its detailed form, it takes its mid form the same frame, however many do at once, or leaves while that is
 *   not here, so the frame draws no more than the near set counted;
 * - the mid form of an object drawn in detail is built ahead, and the detailed form of one drawn in its mid form within lead of its reach; two
 *   objects of one record share their forms, each form built once;
 * - each kept form counts the objects drawn in it, whichever form they leave or step down from, so the cache drops a form once none is drawn in
 *   it and never one that is, though the forms drawn come to more than its bytes;
 * - settled once every wanted object is drawn in the form the near set gives it, or that form failed;
 * - a mid form's kind the registry does not hold is refused when the layer is made, and a mid form with more triangles than declared when it
 *   arrives, warned of once; an object whose detailed form failed is drawn in its mid form for good, warned of once and settled, the failed form
 *   never asked for again; under the cut an object leaves in whichever form it is drawn, unless the cut leaves its cheap form open, a sheet, and
 *   its bottom is under the cut.
 * Red proofs: docs/learning/gate-proofs.md, under this file's name.
 */
import { BufferGeometry, Mesh, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { buildForm, formBytes, formKey } from '../build/forms.js';
import type { FormRegistry } from '../build/forms.js';
import type { FormRecord } from '../build/types.js';
import { TEST_FORMS, vessel, vesselRecord, vesselTriangles } from '../build/forms-testing.js';
import { DetailLayer } from './detail-layer.js';
import { galleryTimeline, localPool, MID_SEGMENTS } from './detail-testing.js';
import type { Vase } from './detail-testing.js';

/** A vessel 0.4 m across at x along the floor, its detailed form reaching 3 m and its mid form 12 m, of seed `seed`; `midKind` its mid form's kind. */
const vase = (x: number, seed = 1, midKind?: string): Vase => ({ at: [x, 0, 0], seed, reach: 3, mid: 12, ...(midKind === undefined ? {} : { midKind }) });

/** A layer over `vases`, its pool's one worker, which takes the jobs in the order asked, and what it warned of; its cache `cacheBytes`, if given. */
function setUp(vases: readonly Vase[], registry: FormRegistry = TEST_FORMS, cacheBytes?: number) {
  const timeline = galleryTimeline(vases);
  const local = localPool(registry, 1);
  const warned: string[] = [];
  const layer = new DetailLayer(timeline.details, local.pool, { warn: (m) => warned.push(m), registry, ...(cacheBytes === undefined ? {} : { cacheBytes }) });
  return { timeline, layer, warned, ...local };
}

/** The eye 0.3 m up, within the vessels' height, so that its distance to a vessel at 0 is x − 0.2. */
const at = (x: number): Vector3 => new Vector3(x, 0.3, 0);
/** The forms drawn, as 'index' for a detailed form and 'index:mid' for a mid form, by the layer's meshes; the fold's state marks the same objects. */
function forms(layer: DetailLayer): string[] {
  const names = layer.root.children.map((m) => m.name.replace('detail:', '')).sort();
  const byState = Array.from(layer.state?.image.data as Uint8Array).flatMap((v, i) => (v === 0 ? [] : [i]));
  expect(byState, 'the fold’s state against the meshes drawn').toEqual(names.map((n) => Number(n.split(':')[0])).sort((a, b) => a - b));
  return names;
}
const NEAR_TRIANGLES = vesselTriangles();
const MID_TRIANGLES = vesselTriangles(MID_SEGMENTS);
const nearKey = (seed: number): string => formKey(vesselRecord(seed));
const midKey = (seed: number): string => formKey(vesselRecord(seed, 0.4, 0.6, MID_SEGMENTS));

describe('the detail layer’s forms of an object', () => {
  it('draws each object in the form the near set gives it, its mid form within that reach and its detailed form within its own', () => {
    const { layer, flush, workers } = setUp([vase(0, 1), vase(10, 2), vase(40, 1)]);
    // 2 m from the first, 7.6 m from the second, 37.6 m from the third.
    layer.frame(at(2.2), null, false);
    expect([forms(layer), layer.settled]).toEqual([[], false]);
    flush();
    // The wanted forms first, then those ahead: the first's mid form, to step down to.
    expect(workers.flatMap((w) => w.received)).toEqual([nearKey(1), midKey(2), midKey(1)]);
    expect(layer.frame(at(2.2), null, false)).toBe(true);
    expect(layer.frame(at(2.2), null, false)).toBe(false);
    expect([forms(layer), layer.settled]).toEqual([['0', '1:mid'], true]);
    expect(layer.facts).toMatchObject({ wanted: 2, drawn: 2, mid: 1, triangles: NEAR_TRIANGLES + MID_TRIANGLES, kept: 3 });
    const placed = layer.root.children.find((m) => m.name === 'detail:1:mid');
    expect(placed?.matrixWorld.elements[12]).toBe(10);
  });

  it('draws an object in its mid form while its detailed form is built, and swaps them the frame it arrives, never showing its cheap form', () => {
    const { layer, flush, workers } = setUp([vase(0)]);
    // 7 m off: in its mid form, past its detailed form's lead of 6 m, its reach and 1.5 s at a walk (src/viewer/detail-near.ts `leadOf`).
    layer.frame(at(7.2), null, false);
    flush();
    layer.frame(at(7.2), null, false);
    expect(forms(layer)).toEqual(['0:mid']);
    // 4 m off: within its detailed form's lead, so that form is built ahead; then 2 m off, wanted in it before it is here.
    layer.frame(at(4.2), null, false);
    expect(workers.flatMap((w) => w.received)).toEqual([midKey(1), nearKey(1)]);
    layer.frame(at(2.2), null, false);
    expect([forms(layer), layer.settled, layer.facts.mid]).toEqual([['0:mid'], false, 1]);
    flush();
    expect(layer.frame(at(2.2), null, false)).toBe(true);
    expect(layer.frame(at(2.2), null, false)).toBe(false);
    expect([forms(layer), layer.settled, layer.facts.mid, layer.facts.triangles]).toEqual([['0'], true, 0, NEAR_TRIANGLES]);
    expect(layer.root.children).toHaveLength(1);
    // An object entering within its detailed form's reach while only its mid form is here, as another object of its record left it: drawn in it.
    const two = setUp([vase(0), vase(20)]);
    two.layer.frame(at(7.2), null, false);
    two.flush();
    two.layer.frame(at(7.2), null, false);
    expect(forms(two.layer)).toEqual(['0:mid']);
    two.layer.frame(at(22.2), null, false);
    expect([forms(two.layer), two.layer.settled]).toEqual([['1:mid'], false]);
    two.flush();
    two.layer.frame(at(22.2), null, false);
    expect(forms(two.layer)).toEqual(['1']);
  });

  it('takes an object down to its mid form the frame it is wanted so, and out while that is not here', () => {
    const { layer, flush } = setUp([vase(0)]);
    layer.frame(at(2.2), null, false);
    flush();
    layer.frame(at(2.2), null, false);
    expect(forms(layer)).toEqual(['0']);
    // 3.4 m off, held in detail out to 1.15 × 3 m; 3.5 m off, past it: its mid form, built ahead, the same frame.
    layer.frame(at(3.6), null, false);
    expect(forms(layer)).toEqual(['0']);
    expect(layer.frame(at(3.7), null, false)).toBe(true);
    expect([forms(layer), layer.facts.triangles]).toEqual([['0:mid'], MID_TRIANGLES]);
    expect([layer.frame(at(3.7), null, false), layer.settled]).toEqual([false, true]);
    // Three at once, more than enter a frame: all three down in the frame they are wanted so.
    const three = setUp([vase(0, 1), vase(1.5, 2), vase(3, 3)]);
    three.layer.frame(at(1.5), null, false);
    three.flush();
    three.layer.frame(at(1.5), null, false);
    three.layer.frame(at(1.5), null, false);
    expect(forms(three.layer)).toEqual(['0', '1', '2']);
    // 3.8 m from the middle one and 4.0 m from the others.
    three.layer.frame(new Vector3(1.5, 0.3, 4), null, false);
    expect(forms(three.layer)).toEqual(['0:mid', '1:mid', '2:mid']);
    // Its mid form failed: wanted in it, the object leaves, its cheap form back, and the layer is settled.
    const broken: FormRegistry = { ...TEST_FORMS, broken: () => { throw new Error('the profile does not close'); } };
    const lone = setUp([vase(0, 1, 'broken')], broken);
    lone.layer.frame(at(2.2), null, false);
    lone.flush();
    lone.layer.frame(at(2.2), null, false);
    expect(forms(lone.layer)).toEqual(['0']);
    expect(lone.warned).toHaveLength(1);
    expect(lone.layer.frame(at(3.7), null, false)).toBe(true);
    expect([lone.layer.frame(at(3.7), null, false), forms(lone.layer), lone.layer.facts.triangles, lone.layer.settled]).toEqual([false, [], 0, true]);
  });

  it('keeps an object whose detailed form failed in its mid form, warned of once and settled, and never asks for that form again', () => {
    const broken: FormRegistry = { ...TEST_FORMS, broken: () => { throw new Error('the profile does not close'); } };
    const lost = setUp([{ ...vase(0, 1, 'vessel'), kind: 'broken' }], broken);
    const failedKey = formKey({ ...vesselRecord(1), kind: 'broken' });
    // 2 m off, wanted in detail: its detailed form fails and its mid form, built ahead, is drawn in its place.
    lost.layer.frame(at(2.2), null, false);
    lost.flush();
    expect(lost.layer.frame(at(2.2), null, false)).toBe(true);
    expect([lost.layer.frame(at(2.2), null, false), forms(lost.layer), lost.layer.settled]).toEqual([false, ['0:mid'], true]);
    expect(lost.layer.facts).toMatchObject({ wanted: 1, drawn: 1, mid: 1, triangles: MID_TRIANGLES, failed: 1 });
    expect(lost.warned).toEqual([`Detail layer: the form ${failedKey} is not drawn: the profile does not close. Its objects are drawn in their mid forms where it is their detailed form and those are built, and keep their cheap forms otherwise.`]);
    // Out to its mid form's reach and back: in its mid form throughout, the failed form asked for once.
    for (const x of [6.2, 2.2, 1.2]) {
      lost.layer.frame(at(x), null, false);
      lost.flush();
      lost.layer.frame(at(x), null, false);
      expect([forms(lost.layer), lost.layer.settled], `the eye at x ${String(x)}`).toEqual([['0:mid'], true]);
    }
    expect([lost.warned.length, lost.workers.flatMap((w) => w.received).filter((key) => key === failedKey).length]).toEqual([1, 1]);
  });

  it('shares the forms of two objects of one record, each form built once, and keeps the mid and detailed forms apart', () => {
    const { layer, flush, workers } = setUp([vase(0), vase(2)]);
    // 0.8 m from both: both in detail.
    layer.frame(at(1), null, false);
    flush();
    layer.frame(at(1), null, false);
    expect([forms(layer), layer.facts.kept]).toEqual([['0', '1'], 2]);
    expect(workers.flatMap((w) => w.received)).toEqual([nearKey(1), midKey(1)]);
    // 2.6 m from the first and 4.6 m from the second: one form of each, from what is kept, with no new job.
    layer.frame(at(-2.8), null, false);
    expect(forms(layer)).toEqual(['0', '1:mid']);
    expect(workers.reduce((n, w) => n + w.received.length, 0)).toBe(2);
  });

  it('counts the objects drawn in each kept form whichever form they leave, so the cache drops each form once none is drawn in it, and none before', () => {
    // Room for the first vessel's two forms and no more, so that each form idle at the end of a frame over it is dropped, the least recently wanted first.
    const size = (record: FormRecord): number => formBytes(buildForm(record, TEST_FORMS));
    const cap = size(vesselRecord(1)) + size(vesselRecord(1, 0.4, 0.6, MID_SEGMENTS));
    const roomy = setUp([vase(0, 1), vase(40, 2)], TEST_FORMS, cap);
    // A cache of a byte, smaller than the two detailed forms of two vessels drawn in them.
    const tight = setUp([vase(0, 1), vase(2, 2)], TEST_FORMS, 1);
    // Each geometry disposed, and whether a mesh of either layer draws it then; the event three.js's own dispose sends goes out as it would.
    const disposed: string[] = [];
    const spy = vi.spyOn(BufferGeometry.prototype, 'dispose').mockImplementation(function (this: BufferGeometry) {
      const drawing = [...roomy.layer.root.children, ...tight.layer.root.children].find((m) => m instanceof Mesh && m.geometry === this);
      disposed.push(drawing === undefined ? 'idle' : `${drawing.name}, drawn`);
      this.dispatchEvent({ type: 'dispose' });
    });
    const walk = ({ layer, flush }: ReturnType<typeof setUp>, xs: readonly number[], bytes: number): string[] =>
      xs.map((x) => {
        layer.frame(at(x), null, false);
        flush();
        layer.frame(at(x), null, false);
        layer.frame(at(x), null, false);
        return `${forms(layer).join(' ') || 'none'}: kept ${String(layer.facts.kept)}${layer.facts.bytes > bytes ? ', over the cache' : ''}`;
      });
    let trace: { readonly roomy: string[]; readonly tight: string[] };
    try {
      trace = { roomy: walk(roomy, [2.2, 6.2, 30, 2.2], cap), tight: walk(tight, [1, 30], 1) };
    } finally {
      spy.mockRestore();
    }
    // In detail, down to its mid form, out as the other vessel takes its mid form, which drops the first's detailed form, and in detail again, which
    // drops the other's mid form: each dropped once none is drawn in it, and the cache within its bytes after every frame. With too little room, the
    // two detailed forms drawn are kept over the cache's bytes, and dropped once their vessels leave.
    expect({ trace, drawn: disposed.filter((d) => d !== 'idle'), idle: disposed.length > 0 }).toEqual({
      trace: { roomy: ['0: kept 2', '0:mid: kept 2', '1:mid: kept 2', '0: kept 2'], tight: ['0 1: kept 2, over the cache', 'none: kept 0'] },
      drawn: [],
      idle: true,
    });
  });

  it('refuses a mid form of a kind the registry does not hold, and one with more triangles than declared, warned of once', () => {
    const timeline = galleryTimeline([vase(0, 1, 'nowhere')]);
    expect(() => new DetailLayer(timeline.details, localPool(TEST_FORMS).pool, { registry: TEST_FORMS })).toThrow(/names the kind "nowhere", which src\/build\/form-kinds\.ts does not register/);
    const liar: FormRegistry = { ...TEST_FORMS, liar: (record) => vessel({ ...record, segments: 24 }) };
    const { layer, flush, warned } = setUp([vase(0, 1, 'liar')], liar);
    layer.frame(at(6.2), null, false);
    flush();
    layer.frame(at(6.2), null, false);
    layer.frame(at(6.3), null, false);
    expect([forms(layer), layer.settled, layer.facts.failed]).toEqual([[], true, 1]);
    expect(warned).toHaveLength(1);
    expect(warned[0]).toContain(`it has ${String(NEAR_TRIANGLES)} triangles, more than the ${String(MID_TRIANGLES)} an object of it declares`);
  });

  it('lets an object leave under the cut in whichever form it is drawn, unless the cut leaves its cheap form open and its bottom is under the cut', () => {
    const { layer, flush } = setUp([vase(0), vase(10, 2)]);
    layer.frame(at(2.2), null, false);
    flush();
    layer.frame(at(2.2), null, false);
    expect(forms(layer)).toEqual(['0', '1:mid']);
    // The vessels stand 0.6 m tall: a cut at 0.3 m passes through both.
    expect(layer.frame(at(2.2), 0.3, false)).toBe(true);
    expect([layer.frame(at(2.2), 0.3, false), forms(layer), layer.settled]).toEqual([false, [], true]);
    layer.frame(at(2.2), null, false);
    expect(forms(layer)).toEqual(['0', '1:mid']);
    // Two whose cheap forms are sheets, which the cut leaves open, read off their mesh, beside one that caps: under the cut through all three the
    // sheets stay drawn, each in its form, and the other leaves; once the cut meets their bottoms, they leave too.
    const open = setUp([{ ...vase(0), sheet: true }, { ...vase(10, 2), sheet: true }, vase(1.5, 3)]);
    open.layer.frame(at(2.2), null, false);
    open.flush();
    open.layer.frame(at(2.2), null, true);
    expect(forms(open.layer)).toEqual(['0', '1:mid', '2']);
    expect(open.layer.frame(at(2.2), 0.3, false)).toBe(true);
    expect([open.layer.frame(at(2.2), 0.3, false), forms(open.layer), open.layer.settled]).toEqual([false, ['0', '1:mid'], true]);
    expect(open.layer.frame(at(2.2), 0, false)).toBe(true);
    expect([open.layer.frame(at(2.2), 0, false), forms(open.layer), open.layer.settled]).toEqual([false, [], true]);
  });
});
