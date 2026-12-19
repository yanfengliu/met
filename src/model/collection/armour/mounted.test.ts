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
 * - the lance's shaft clears every part but the fist round it by 5 mm or more in each of its forms, detailed, mid and far: no point of another
 *   part's triangles, vertex, edge or face, within 5 mm of the shaft's surface, read as its axis and its widest radius at each centimetre along it
 *   (./shaft-testing.ts, its reading held here on a plate across a shaft and a rail's edge 2 mm off it, their corners half a metre away);
 * - its detailed form has the triangles ./far.ts declares for it, under 110,500 (109,942 before its lance),
 *   and its far form under 5,000.
 * The detailed form's digest is of the bytes Node's V8 builds, and Chrome's on the page's thread and in its worker, which tests/e2e/detail.spec.ts
 * holds to the same digest; the far form's SHA-256 is of Node's bytes alone, as ./kit.test.ts states 22973's.
 */
import { createHash } from 'node:crypto';

import { describe, expect, it, vi } from 'vitest';

import { FORMS } from '../../../build/form-kinds.js';
import { buildForm, digest, formJob, transferables } from '../../../build/forms.js';
import type { FormData, FormJob } from '../../../build/forms.js';
import { FAR_SHAPES, MID_DIGESTS, MID_SHAPES, NEAR_DIGESTS, NEAR_SHAPES, shapeDigest } from './digests-testing.js';
import { PLACED_ARMOURS } from './far.js';
import { mountedArmourFar, mountedRecord } from './mounted-form.js';
import { MOUNTED, mountedArmour } from './mounted.js';
import { shaftClearance } from './shaft-testing.js';

const ID = 22874;
/** The detailed and mid forms' digests, pinned for Node and Chrome, and the far form's SHA-256 as Node builds it (see the header). */
const NEAR_DIGEST = NEAR_DIGESTS[ID];
const MID_DIGEST = MID_DIGESTS[ID];
const FAR_SHA256 = '548173050f3768c0d92291b07218dbfed4b2f45d109a1e71bbfab88fd1df7f1b';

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
    expect(shapeDigest(form), 'its shape, held apart from its colour').toBe(NEAR_SHAPES[ID]);
    expect(form.pattern?.length, 'a pattern, four floats a vertex').toBe((form.position.length / 3) * 4);
    const far = mountedArmourFar(ID);
    const bytes = (f: typeof far): string => sha256([f.position, f.normal, f.colour, f.finish, f.index]);
    expect([bytes(far), bytes(mountedArmourFar(ID))]).toEqual([FAR_SHA256, FAR_SHA256]);
    expect(shapeDigest(far), 'its far form’s shape').toBe(FAR_SHAPES[ID]);
    expect(far.pattern, 'the far form draws its bands in its colour').toBeUndefined();
  });

  it('builds its mid form’s pinned bytes by both paths, and first from a fresh kit, with its pattern, every part and the triangles far.ts declares', async () => {
    const record = mountedRecord(ID, 'mid');
    const direct = buildForm(record, FORMS);
    expect(digest(direct), 'Node’s bytes').toBe(MID_DIGEST);
    expect(shapeDigest(direct), 'its shape').toBe(MID_SHAPES[ID]);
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

  it('holds its lance clear of every part but the fist round it, in each of its forms, by every point of their triangles', () => {
    // The reading itself, on a shaft 1 m long and 1 cm round: a plate across it and a rail's edge 2 mm off it, each with its corners 0.5 m away.
    const ring = (y: number): number[] => Array.from({ length: 8 }, (_, k) => [0.01 * Math.cos((k * Math.PI) / 4), y, 0.01 * Math.sin((k * Math.PI) / 4)]).flat();
    const rod = Array.from({ length: 21 }, (_, i) => ring(i * 0.05)).flat();
    const fixture = (other: readonly number[]) => ({
      mesh: { position: new Float32Array([...rod, ...other]), normal: new Float32Array(rod.length + other.length), index: new Uint16Array([168, 169, 170]) },
      partOf: new Int32Array([...Array<number>(168).fill(0), 1, 1, 1]),
      partNames: ['lance', 'plate'],
    });
    const plate = shaftClearance(fixture([0.5, 0.5, -0.3, -0.5, 0.5, -0.3, 0, 0.5, 0.6]), 'lance', []);
    const rail = shaftClearance(fixture([-0.5, 0.4, 0.012, 0.5, 0.4, 0.012, 0, 0.4, 0.5]), 'lance', []);
    expect([plate.clear, rail.clear].map((c) => Number(c.toFixed(6)))).toEqual([-0.01, 0.002]);
    const levels = (['near', 'mid', 'far'] as const).map((level) => {
      const { clear, part } = shaftClearance(mountedArmour(piece, {}, level), 'lance', ['right gauntlet']);
      return `${level}: ${clear >= 0.005 ? 'clear' : `${(clear * 1000).toFixed(1)} mm from the ${part}`}`;
    });
    expect(levels).toEqual(['near: clear', 'mid: clear', 'far: clear']);
  });
});
