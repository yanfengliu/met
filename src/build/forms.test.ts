/**
 * Detailed forms as data (src/build/forms.ts; docs/design/spec.md, Page: Detail layer), on the tests' own kind, a turned vessel (./forms-testing.ts):
 * - one record builds the same bytes by the page's thread's path (`buildForm`) and the worker's own path (`formJob`, its job and its reply crossing
 *   a thread boundary as the browser carries them, by structured clone with the reply's buffers transferred), both under Node, whose digests are
 *   written here; these are Node's V8's bytes, and the model's own forms' bytes in Chrome, on the page's thread and in its worker, are held by
 *   tests/e2e/detail.spec.ts (src/model/collection/armour/digests-testing.ts);
 * - a record's key is its JSON with every object's keys in order, and records of other parameters build other forms;
 * - what is not a record, a kind the registry does not hold and a builder's bad output are refused, each naming what is wrong;
 * - the finish's third byte is the form's reach toward the sun, and the bounds are its positions';
 * - a builder that fails is the worker's answer, not a throw, and buffers a builder shares are copied apart, so each can be transferred.
 * Red proofs: docs/learning/gate-proofs.md, under this file's name.
 */
import { describe, expect, it } from 'vitest';

import { buildForm, digest, formBytes, formJob, formKey, recordProblem, SUNWARD_SPAN, transferables } from './forms.js';
import type { FormData, FormJob, FormRegistry, FormShape } from './forms.js';
import { BAND_RINGS, bandedVessel, TEST_FORMS, vessel, vesselRecord, vesselTriangles } from './forms-testing.js';
import type { FormRecord } from './types.js';

/** The digests of three vessels as Node builds them (see the header). */
const NODE_DIGESTS: Readonly<Record<string, string>> = {
  [formKey(vesselRecord(1))]: 'b377fbde',
  [formKey(vesselRecord(2))]: '823ea341',
  [formKey(vesselRecord(3, 1.2, 2.1, 48))]: '82493785',
};

/** `record` built by the worker's own path: the job and the reply each cross as the browser carries a message, the reply's buffers transferred. */
function viaWorker(record: FormRecord, registry: FormRegistry = TEST_FORMS): { form: FormData; sent: FormData } {
  const job: FormJob = structuredClone({ job: 7, record });
  const reply = formJob(job, registry);
  if (!('form' in reply)) throw new Error(`The worker's path failed: ${reply.error}`);
  const arrived = structuredClone(reply, { transfer: transferables(reply) });
  if (!('form' in arrived)) throw new Error('The reply lost its form on the way.');
  return { form: arrived.form, sent: reply.form };
}

describe('detailed forms as data', () => {
  it('builds the same bytes from one record by the page’s thread’s path and the worker’s, under Node, to Node’s digests', () => {
    const records = [vesselRecord(1), vesselRecord(2), vesselRecord(3, 1.2, 2.1, 48)];
    expect(Object.fromEntries(records.map((r) => [formKey(r), digest(buildForm(r, TEST_FORMS))])), 'Node’s bytes').toEqual(NODE_DIGESTS);
    for (const record of records) {
      const direct = buildForm(record, TEST_FORMS);
      const { form, sent } = viaWorker(record);
      expect(digest(form), formKey(record)).toBe(digest(direct));
      // Handed over, not copied: the worker's buffers are gone once the reply has crossed.
      expect([sent.position, sent.normal, sent.colour, sent.finish, sent.index].map((a) => a.byteLength)).toEqual([0, 0, 0, 0, 0]);
      expect(formBytes(form)).toBe(form.position.byteLength + form.normal.byteLength + form.colour.byteLength + form.finish.byteLength + form.index.byteLength);
    }
  });

  it('keys a record by its JSON with every object’s keys in order, and builds other forms from other parameters', () => {
    expect(formKey({ kind: 'vessel', w: 1, h: 2, part: { b: [1, { d: 2, c: 3 }], a: null } })).toBe('{"h":2,"kind":"vessel","part":{"a":null,"b":[1,{"c":3,"d":2}]},"w":1}');
    expect(formKey({ w: 0.4, kind: 'vessel', seed: 1, h: 0.6 })).toBe(formKey(vesselRecord(1)));
    const digests = [vesselRecord(1), vesselRecord(2), vesselRecord(1, 0.5), vesselRecord(1, 0.4, 0.6, 12)].map((r) => digest(buildForm(r, TEST_FORMS)));
    expect(new Set(digests).size).toBe(4);
  });

  it('gives the vessel the triangles it states, its bounds from its positions, and the sun’s byte from its box’s diagonal', () => {
    const form = buildForm(vesselRecord(3, 1.2, 2.1, 48), TEST_FORMS);
    expect(form.triangles).toBe(vesselTriangles(48));
    const shape = vessel(vesselRecord(3, 1.2, 2.1, 48));
    const along = (k: number, pick: (a: number, b: number) => number): number => Array.from({ length: shape.position.length / 3 }, (_, v) => shape.position[v * 3 + k] ?? NaN).reduce((a, b) => pick(a, b));
    expect(form.min).toEqual([0, 1, 2].map((k) => along(k, Math.min)));
    expect(form.max).toEqual([0, 1, 2].map((k) => along(k, Math.max)));
    const diagonal = Math.hypot(form.max[0] - form.min[0], form.max[1] - form.min[1], form.max[2] - form.min[2]);
    const sun = Math.round(Math.min(1, diagonal / SUNWARD_SPAN) * 255);
    expect(sun).toBeGreaterThan(0);
    for (let v = 0; v < form.position.length / 3; v += 1) {
      expect([form.finish[v * 3], form.finish[v * 3 + 1], form.finish[v * 3 + 2]], `vertex ${String(v)}`).toEqual([shape.finish[v * 2], shape.finish[v * 2 + 1], sun]);
    }
    // A form wider than the span reaches the full byte.
    expect(buildForm(vesselRecord(4, 9, 9), TEST_FORMS).finish[2]).toBe(255);
  });

  it('refuses what is not a record, naming what is wrong', () => {
    expect(recordProblem(vesselRecord(1))).toBeNull();
    expect(recordProblem(null)).toMatch(/has no record/);
    expect(recordProblem([1, 2])).toMatch(/has no record/);
    expect(recordProblem({ w: 1 })).toMatch(/has a record with no kind/);
    expect(recordProblem({ kind: '' })).toMatch(/has a record with no kind/);
    expect(recordProblem({ kind: 'vessel', w: Number.NaN })).toMatch(/the record\.w is NaN, not a finite number/);
    expect(recordProblem({ kind: 'vessel', at: [0, Infinity] })).toMatch(/the record\.at\[1\] is Infinity/);
    expect(recordProblem({ kind: 'vessel', when: new Date(0) })).toMatch(/the record\.when is an object that is not plain data/);
    expect(recordProblem({ kind: 'vessel', make: () => 1 })).toMatch(/the record\.make is of type function/);
    expect(recordProblem({ kind: 'vessel', deep: [[[[[[[[[1]]]]]]]]] })).toMatch(/nests deeper than 8/);
    expect(recordProblem({ kind: 'vessel', data: 'x'.repeat(5000) })).toMatch(/has a record of 5027 characters, over 4096/);
  });

  it('refuses a kind the registry does not hold and a builder’s bad output, naming the kind and what is wrong', () => {
    expect(() => buildForm({ kind: 'urn' }, TEST_FORMS)).toThrow(/No builder of detailed forms is registered for kind "urn"/);
    expect(() => buildForm({ kind: 'toString' }, TEST_FORMS)).toThrow(/kind "toString"/);
    const good = vessel(vesselRecord(1));
    const bad = (change: (shape: FormShape) => FormShape): (() => FormData) => () => buildForm({ kind: 'bad' }, { bad: () => change(good) });
    expect(bad((s) => ({ ...s, position: new Float32Array(0) }))).toThrow(/"bad" returned no positions/);
    expect(bad((s) => ({ ...s, normal: s.normal.subarray(3) }))).toThrow(/returned 1224 normal floats for 409 vertices/);
    expect(bad((s) => ({ ...s, colour: s.colour.subarray(1) }))).toThrow(/returned 1226 colour bytes/);
    expect(bad((s) => ({ ...s, finish: new Uint8Array(s.colour) }))).toThrow(/returned 1227 finish bytes for 409 vertices, two a vertex/);
    expect(bad((s) => ({ ...s, index: s.index.subarray(1) }))).toThrow(/returned no triangles/);
    expect(bad((s) => ({ ...s, index: new Uint16Array([0, 1, 409]) }))).toThrow(/indexed vertex 409 of 409/);
    const off = new Float32Array(good.normal);
    off[4] = 1.5;
    expect(bad((s) => ({ ...s, normal: off }))).toThrow(/gave vertex 1 a normal of length/);
    const lost = new Float32Array(good.position);
    lost[5] = Number.NaN;
    expect(bad((s) => ({ ...s, position: lost }))).toThrow(/gave vertex 1 a position that is not finite/);
  });

  it('answers a failed build with its message instead of throwing, and copies apart buffers a builder shares, so each can be handed over', () => {
    const failing: FormRegistry = { broken: () => { throw new Error('the profile does not close'); } };
    expect(formJob({ job: 3, record: { kind: 'broken' } }, failing)).toEqual({ job: 3, error: 'the profile does not close' });
    expect(formJob({ job: 4, record: { kind: 'urn' } }, TEST_FORMS)).toMatchObject({ job: 4, error: expect.stringMatching(/kind "urn"/) as unknown });
    const good = vessel(vesselRecord(1));
    const one = new ArrayBuffer(good.position.byteLength * 2);
    const shared: FormRegistry = {
      shared: () => {
        const position = new Float32Array(one, 0, good.position.length);
        const normal = new Float32Array(one, good.position.byteLength, good.normal.length);
        position.set(good.position);
        normal.set(good.normal);
        return { ...good, position, normal };
      },
    };
    const { form } = viaWorker({ kind: 'shared' }, shared);
    expect(digest(form)).toBe(digest(buildForm(vesselRecord(1), TEST_FORMS)));
  });
});

describe('patterned forms', () => {
  const banded = (seed: number): FormRecord => ({ ...vesselRecord(seed), kind: 'banded-vessel' });

  it('carries a patterned kind’s pattern through the worker’s path, in its digest and its bytes, handed over without a copy', () => {
    const form = buildForm(banded(1), TEST_FORMS);
    const plain = buildForm(vesselRecord(1), TEST_FORMS);
    const count = form.position.length / 3;
    expect(form.pattern?.length).toBe(count * 4);
    // Vertex 0 lies on the first ring, under the band; the first vertex of the band's lowest ring is etched at its foot.
    expect(Array.from(form.pattern?.subarray(0, 4) ?? [])).toEqual([0, 0, 0, 0]);
    expect(Array.from(form.pattern?.subarray(BAND_RINGS[0] * 24 * 4, BAND_RINGS[0] * 24 * 4 + 4) ?? [])).toEqual([0, 0, 1, 0]);
    expect(plain.pattern).toBeUndefined();
    expect(digest(form), 'the pattern is read into the digest').not.toBe(digest(plain));
    expect(formBytes(form) - formBytes(plain), 'the pattern counted in the form’s bytes').toBe(count * 16);
    const { form: arrived, sent } = viaWorker(banded(1));
    expect(digest(arrived)).toBe(digest(form));
    expect(Array.from(arrived.pattern ?? [])).toEqual(Array.from(form.pattern ?? []));
    expect(sent.pattern?.byteLength, 'the pattern’s buffer handed over, not copied').toBe(0);
  });

  it('refuses a pattern its builder does not declare, a declared one missing, and one of the wrong length or not finite', () => {
    const good = vessel(vesselRecord(1));
    const count = good.position.length / 3;
    const pattern = new Float32Array(count * 4);
    const plainWith = (p: Float32Array): FormRegistry => ({ odd: () => ({ ...good, pattern: p }) });
    const declared = (make: () => FormShape): FormRegistry => ({ odd: Object.assign(make, { patterned: true as const }) });
    expect(() => buildForm({ kind: 'odd' }, plainWith(pattern))).toThrow(/returned a pattern, but its builder is not declared patterned/);
    expect(() => buildForm({ kind: 'odd' }, declared(() => good))).toThrow(/is declared patterned but returned no pattern/);
    expect(() => buildForm({ kind: 'odd' }, declared(() => ({ ...good, pattern: pattern.subarray(4) })))).toThrow(/returned 1632 pattern floats for 409 vertices, four a vertex/);
    const lost = new Float32Array(pattern);
    lost[9] = Number.POSITIVE_INFINITY;
    expect(() => buildForm({ kind: 'odd' }, declared(() => ({ ...good, pattern: lost })))).toThrow(/gave vertex 2 a pattern value that is not finite/);
    expect(bandedVessel.patterned).toBe(true);
  });

  it('copies apart a pattern that does not own its whole buffer, so it can be handed over alone', () => {
    const good = vessel(vesselRecord(1));
    const count = good.position.length / 3;
    const wide = new Float32Array(count * 4 + 8);
    const form = buildForm({ kind: 'odd' }, { odd: Object.assign(() => ({ ...good, pattern: wide.subarray(4, 4 + count * 4) }), { patterned: true as const }) });
    expect(form.pattern?.buffer.byteLength).toBe(count * 16);
  });
});
