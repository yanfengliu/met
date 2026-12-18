/**
 * The armour for man and horse presumably made for Baron Pankraz von Freyberg, Met object 22874 (./mounted.ts, ./mounted-form.ts), as the armour
 * kit builds it for the detail layer, its horse's body by the sculpture kit (../sculpture/horse/horse.ts, read as a horse by its own test):
 * - its detailed form has the bytes ./digests-testing.ts pins, under Node from the kit's first build on, on the page's thread's path (`buildForm`)
 *   and through the worker's own path (`formJob`, the job and its reply crossing as the browser carries them), with its pattern; its far form, the
 *   timeline's cheap piece, has the bytes stated here on every build, and no pattern;
 * - its mid form (./sculpt.ts `Level`) has the bytes ./digests-testing.ts pins, by both paths and as a fresh kit's first build, with its pattern,
 *   every part of the detailed form and the triangles ./far.ts declares;
 * - it has every part an armour for man and horse has and no other: the horse's trunk, neck, head, tail and four legs with their hooves; the
 *   shaffron, crinet, peytral, crupper and saddle; the rider's armour, every part of a standing armour but its stand; the reins, girth and stirrups;
 *   and the lance the court's photographs show in its rider's right fist;
 * - the lance's shaft clears every part but the fist round it by 5 mm or more: no vertex of another part within 5 mm of the shaft's surface, which
 *   is read as the shaft's axis (its vertices' main direction through their centroid) and, at each centimetre along it, its widest radius within
 *   2 cm; a vertex level with neither end of the shaft is not near it;
 * - its detailed form has the triangles ./far.ts declares for it, under 110,500 (109,942 before its lance),
 *   and its far form under 5,000.
 * The detailed form's digest is of the bytes Node's V8 builds, and Chrome's on the page's thread and in its worker, which tests/e2e/detail.spec.ts
 * holds to the same digest; the far form's SHA-256 is of Node's bytes alone, as ./kit.test.ts states 22973's.
 */
import { createHash } from 'node:crypto';

import { Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { FORMS } from '../../../build/form-kinds.js';
import { buildForm, digest, formJob, transferables } from '../../../build/forms.js';
import type { FormData, FormJob } from '../../../build/forms.js';
import { MID_DIGESTS, NEAR_DIGESTS } from './digests-testing.js';
import { PLACED_ARMOURS } from './far.js';
import { mountedArmourFar, mountedRecord } from './mounted-form.js';
import { MOUNTED, mountedArmour } from './mounted.js';

const ID = 22874;
/** The detailed and mid forms' digests, pinned for Node and Chrome, and the far form's SHA-256 as Node builds it (see the header). */
const NEAR_DIGEST = NEAR_DIGESTS[ID];
const MID_DIGEST = MID_DIGESTS[ID];
const FAR_SHA256 = 'e6058b38bee12df8017a3b32b238da63b26196aa7bd24f4f00d2ea39a7df4a2a';

const SIDES = ['pauldron', 'upper cannon', 'couter', 'lower cannon', 'gauntlet', 'tasset', 'cuisse', 'poleyn', 'greave', 'sabaton'];
/** Every part an armour for man and horse has. */
const PARTS = [
  ...['trunk', 'neck', 'head', 'tail', ...['foreL', 'foreR', 'hindL', 'hindR'].flatMap((leg) => [leg, `hoof ${leg}`])].map((part) => `horse ${part}`),
  ...['shaffron', 'crinet', 'peytral', 'crupper', 'saddle'],
  ...['helmet', 'helmet rim', 'visor', 'bevor', 'gorget', 'breastplate', 'backplate', 'fauld', ...SIDES.flatMap((s) => [`left ${s}`, `right ${s}`])],
  ...['reins', 'girth', 'stirrups', 'lance'],
];

/** The detailed form's digest from this file's first build, before the kit has built anything: a fresh worker's first build is one of these. */
const FIRST_DIGEST = digest(buildForm(mountedRecord(ID), FORMS));
const piece = MOUNTED.find((p) => p.id === ID);
if (piece === undefined) throw new Error(`The kit's table has no mounted armour ${String(ID)}.`);

const sha256 = (arrays: readonly ArrayBufferView[]): string => {
  const hash = createHash('sha256');
  for (const a of arrays) hash.update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
  return hash.digest('hex');
};

describe('the armour for man and horse 22874 as the kit builds it', () => {
  it('builds its pinned bytes by the page’s thread’s path and the worker’s, under Node from the kit’s first build, and its far form the same on every build', () => {
    expect(FIRST_DIGEST, 'the first build, the kit fresh').toBe(NEAR_DIGEST);
    const record = mountedRecord(ID);
    expect(digest(buildForm(record, FORMS)), 'Node’s bytes').toBe(NEAR_DIGEST);
    const job: FormJob = structuredClone({ job: 4, record });
    const reply = formJob(job, FORMS);
    if (!('form' in reply)) throw new Error(`The worker's path failed: ${reply.error}`);
    const arrived = structuredClone(reply, { transfer: transferables(reply) });
    if (!('form' in arrived)) throw new Error('The reply lost its form on the way.');
    const form: FormData = arrived.form;
    expect(digest(form), 'through the worker’s path').toBe(NEAR_DIGEST);
    expect(form.pattern?.length, 'a pattern, four floats a vertex').toBe((form.position.length / 3) * 4);
    const far = mountedArmourFar(ID);
    const bytes = (f: typeof far): string => sha256([f.position, f.normal, f.colour, f.finish, f.index]);
    expect([bytes(far), bytes(mountedArmourFar(ID))]).toEqual([FAR_SHA256, FAR_SHA256]);
    expect(far.pattern, 'the far form draws its bands in its colour').toBeUndefined();
  });

  it('builds its mid form’s pinned bytes by both paths, and first from a fresh kit, with its pattern, every part and the triangles far.ts declares', async () => {
    const record = mountedRecord(ID, 'mid');
    const direct = buildForm(record, FORMS);
    expect(digest(direct), 'Node’s bytes').toBe(MID_DIGEST);
    const job: FormJob = structuredClone({ job: 6, record });
    const reply = formJob(job, FORMS);
    if (!('form' in reply)) throw new Error(`The worker's path failed: ${reply.error}`);
    const arrived = structuredClone(reply, { transfer: transferables(reply) });
    if (!('form' in arrived)) throw new Error('The reply lost its form on the way.');
    expect(digest(arrived.form), 'through the worker’s path').toBe(MID_DIGEST);
    expect(direct.pattern?.length, 'a pattern, four floats a vertex').toBe((direct.position.length / 3) * 4);
    expect(direct.index.length / 3, 'the triangles far.ts declares').toBe(PLACED_ARMOURS[ID]?.mid);
    expect([...mountedArmour(piece, {}, 'mid').partNames].sort(), 'the detailed form’s parts').toEqual([...PARTS].sort());
    // A fresh worker's first build may be the mid form: the kit's modules loaded again build it first to the same bytes.
    vi.resetModules();
    const fresh = await import('../../../build/form-kinds.js');
    expect(digest(buildForm(record, fresh.FORMS)), 'the first build of a fresh kit').toBe(MID_DIGEST);
  });

  it('has every part an armour for man and horse has and no other, and the triangles far.ts declares', () => {
    const near = mountedArmour(piece);
    expect([...near.partNames].sort()).toEqual([...PARTS].sort());
    const triangles = near.mesh.index.length / 3;
    expect(triangles).toBe(PLACED_ARMOURS[ID]?.triangles);
    expect(triangles).toBeLessThan(110_500);
    expect(mountedArmourFar(ID).index.length / 3).toBeLessThan(5_000);
  });

  it('holds its lance clear of every part but the fist round it', () => {
    const near = mountedArmour(piece);
    const p = near.mesh.position;
    const lance = near.partNames.indexOf('lance');
    const fist = near.partNames.indexOf('right gauntlet');
    expect(Math.min(lance, fist), 'a lance and a right gauntlet').toBeGreaterThanOrEqual(0);
    const shaft = [...near.partOf.keys()].filter((v) => near.partOf[v] === lance);
    const c = new Vector3();
    for (const v of shaft) c.add(new Vector3().fromArray(p, v * 3));
    c.divideScalar(shaft.length);
    // The main direction of the shaft's vertices about their centroid, by power iteration on their spread.
    const d = new Vector3(0, 1, 0);
    for (let i = 0; i < 30; i++) {
      const next = new Vector3();
      for (const v of shaft) {
        const q = new Vector3().fromArray(p, v * 3).sub(c);
        next.addScaledVector(q, q.dot(d));
      }
      d.copy(next.normalize());
    }
    const along = (v: number): [number, number] => {
      const q = new Vector3().fromArray(p, v * 3).sub(c);
      const t = q.dot(d);
      return [t, q.addScaledVector(d, -t).length()];
    };
    const widest = new Map<number, number>();
    for (const v of shaft) {
      const [t, r] = along(v);
      const bin = Math.round(t * 100);
      widest.set(bin, Math.max(widest.get(bin) ?? 0, r));
    }
    const bins = [...widest.keys()];
    const [lo, hi] = [Math.min(...bins), Math.max(...bins)];
    let nearest = { clear: Infinity, part: '' };
    for (let v = 0; v < near.partOf.length; v++) {
      const part = near.partOf[v];
      if (part === lance || part === fist) continue;
      const [t, r] = along(v);
      const bin = Math.round(t * 100);
      if (bin < lo || bin > hi) continue;
      let radius = 0;
      for (let b = bin - 2; b <= bin + 2; b++) radius = Math.max(radius, widest.get(b) ?? 0);
      if (r - radius < nearest.clear) nearest = { clear: r - radius, part: near.partNames[part ?? -1] ?? '?' };
    }
    expect(nearest.clear, `the nearest part to the lance, the ${nearest.part}`).toBeGreaterThanOrEqual(0.005);
  });
});
