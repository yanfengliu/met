/**
 * The armour for man and horse presumably made for Baron Pankraz von Freyberg, Met object 22874 (./mounted.ts, ./mounted-form.ts), as the armour
 * kit builds it for the detail layer, its horse's body by the sculpture kit (../sculpture/horse/horse.ts, read as a horse by its own test):
 * - its detailed form has the bytes ./digests-testing.ts pins, under Node from the kit's first build on, on the page's thread's path (`buildForm`)
 *   and through the worker's own path (`formJob`, the job and its reply crossing as the browser carries them), with its pattern; its far form, the
 *   timeline's cheap piece, has the bytes stated here on every build, and no pattern;
 * - it has every part an armour for man and horse has and no other: the horse's trunk, neck, head, tail and four legs with their hooves; the
 *   shaffron, crinet, peytral, crupper and saddle; the rider's armour, every part of a standing armour but its stand; the reins, girth and stirrups;
 * - its detailed form has the triangles ./far.ts declares for it, under 110,000, and its far form under 5,000.
 * The detailed form's digest is of the bytes Node's V8 builds, and Chrome's on the page's thread and in its worker, which tests/e2e/detail.spec.ts
 * holds to the same digest; the far form's SHA-256 is of Node's bytes alone, as ./kit.test.ts states 22973's.
 */
import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { FORMS } from '../../../build/form-kinds.js';
import { buildForm, digest, formJob, transferables } from '../../../build/forms.js';
import type { FormData, FormJob } from '../../../build/forms.js';
import { NEAR_DIGESTS } from './digests-testing.js';
import { PLACED_ARMOURS } from './far.js';
import { mountedArmourFar, mountedRecord } from './mounted-form.js';
import { MOUNTED, mountedArmour } from './mounted.js';

const ID = 22874;
/** The detailed form's digest, pinned for Node and Chrome, and the far form's SHA-256 as Node builds it (see the header). */
const NEAR_DIGEST = NEAR_DIGESTS[ID];
const FAR_SHA256 = 'de6bfaea23381de5a80abf196bf90e76c70de847a17b08860202a2230e15c644';

const SIDES = ['pauldron', 'upper cannon', 'couter', 'lower cannon', 'gauntlet', 'tasset', 'cuisse', 'poleyn', 'greave', 'sabaton'];
/** Every part an armour for man and horse has. */
const PARTS = [
  ...['trunk', 'neck', 'head', 'tail', ...['foreL', 'foreR', 'hindL', 'hindR'].flatMap((leg) => [leg, `hoof ${leg}`])].map((part) => `horse ${part}`),
  ...['shaffron', 'crinet', 'peytral', 'crupper', 'saddle'],
  ...['helmet', 'helmet rim', 'visor', 'bevor', 'gorget', 'breastplate', 'backplate', 'fauld', ...SIDES.flatMap((s) => [`left ${s}`, `right ${s}`])],
  ...['reins', 'girth', 'stirrups'],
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

  it('has every part an armour for man and horse has and no other, and the triangles far.ts declares', () => {
    const near = mountedArmour(piece);
    expect([...near.partNames].sort()).toEqual([...PARTS].sort());
    const triangles = near.mesh.index.length / 3;
    expect(triangles).toBe(PLACED_ARMOURS[ID]?.triangles);
    expect(triangles).toBeLessThan(110_000);
    expect(mountedArmourFar(ID).index.length / 3).toBeLessThan(5_000);
  });
});
