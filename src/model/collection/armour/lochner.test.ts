/**
 * The armour for man and horse 35739, its man Kunz Lochner's of 1548 (object 23198) on the horse armour 23358 (./mounted.ts, ./mounted-form.ts),
 * as the armour kit builds it for the detail layer, its horse's body by the sculpture kit (../sculpture/horse/horse.ts):
 * - its detailed form has the bytes ./digests-testing.ts pins, under Node from the kit's first build on, on the page's thread's path (`buildForm`)
 *   and through the worker's own path (`formJob`, the job and its reply crossing as the browser carries them), with its pattern; its far form, the
 *   timeline's cheap piece, has the bytes stated here on every build, and no pattern;
 * - its mid form (./sculpt.ts `Level`) has the bytes ./digests-testing.ts pins, by both paths and as a fresh kit's first build, with its pattern,
 *   every part of the detailed form and the triangles ./far.ts declares;
 * - it has every part an armour for man and horse has and no other, as 22874 has (./mounted.test.ts): the horse's trunk, neck, head, tail and four
 *   legs with their hooves; the shaffron, crinet, peytral, crupper and saddle; the rider's armour, every part of a standing armour but its stand;
 *   the reins, girth and stirrups; and the lance in its rider's right fist (interior-images.md #101);
 * - the lance's shaft clears every part but the fist round it by 5 mm or more in each of its forms, detailed, mid and far (./shaft-testing.ts);
 * - its far form draws no band as a stripe of its own, where 22874's draws its as stripes: its bands are drawn as their mean tone (./grid.ts
 *   `meanBands`) on every part its mid form etches, but the helmet, gauntlets and sabatons, whose far shapes take no band in any armour
 *   (./skull.ts, ./gauntlet.ts, ./leg.ts); read from its vertices whose roughness is no role's own, blended toward their bands' (./sculpt.ts
 *   `finish`), so a far form with its bands dropped fails, as one did whose plates ran downward (review 5 of work unit 35, M1);
 * - its detailed form has the triangles ./far.ts declares for it, under 145,000, and its far form under 5,000, as 22874's, its bands drawn there
 *   as their mean tone (./mounted.ts `meanFarBands`).
 * The digests are of the bytes Node's V8 builds, and Chrome's, which tests/e2e/detail.spec.ts holds to the same digests; the far form's SHA-256 is
 * of Node's bytes alone, as ./kit.test.ts states 22973's.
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
import { palette } from './roles.js';
import { shaftClearance } from './shaft-testing.js';

const ID = 35739;
/** The detailed and mid forms' digests, pinned for Node and Chrome, and the far form's SHA-256 as Node builds it (see the header). */
const NEAR_DIGEST = NEAR_DIGESTS[ID];
const MID_DIGEST = MID_DIGESTS[ID];
const FAR_SHA256 = 'db83ebe026453b45b084b2d8b048ced3cc4bd5182361e6c34dc1e767e3e803de';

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

describe('the armour for man and horse 35739 as the kit builds it', () => {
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
    expect(triangles).toBeLessThan(145_000);
    expect(mountedArmourFar(ID).index.length / 3).toBeLessThan(5_000);
  });

  it('draws its far form’s bands as their mean tone on every part its mid form etches, no band a stripe of its own, where 22874’s draws stripes', () => {
    const striped = (built: { readonly triangles: Readonly<Record<string, number>> }): string[] => Object.keys(built.triangles).filter((role) => role.includes('~'));
    const freyberg = MOUNTED.find((p) => p.id === 22874);
    if (freyberg === undefined) throw new Error('The kit\'s table has no mounted armour 22874.');
    const far = mountedArmour(piece, {}, 'far');
    expect(striped(far), '35739').toEqual([]);
    expect(striped(mountedArmour(freyberg, {}, 'far')).length, '22874').toBeGreaterThan(0);
    // Each part's vertices carrying their bands' tone: a roughness no role of its palette has, blended toward its band's.
    const own = Object.values(palette({ ...piece.colours })).map((finish) => finish.roughness);
    const toned = new Map<string, number>();
    for (let k = 0; k < far.finish.length / 2; k += 1) {
      const roughness = far.finish[2 * k] ?? Number.NaN;
      if (own.some((r) => Math.abs(r - roughness) < 1e-6)) continue;
      const part = far.partNames[far.partOf[k] ?? -1] ?? 'other';
      toned.set(part, (toned.get(part) ?? 0) + 1);
    }
    const plainFar = /^(helmet|(left|right) (gauntlet|sabaton))$/;
    const etched = Object.keys(mountedArmour(piece, {}, 'mid').bandWidths.parts);
    expect(etched.filter((part) => plainFar.test(part)).sort(), 'the parts whose far shapes take no band').toEqual(['helmet', 'left gauntlet', 'left sabaton', 'right gauntlet', 'right sabaton']);
    expect(etched.filter((part) => !plainFar.test(part) && (toned.get(part) ?? 0) === 0), 'the parts its mid form etches that its far form draws without their bands’ tone').toEqual([]);
  });

  it('holds its lance clear of every part but the fist round it, in each of its forms, by every point of their triangles', () => {
    const levels = (['near', 'mid', 'far'] as const).map((level) => {
      const { clear, part } = shaftClearance(mountedArmour(piece, {}, level), 'lance', ['right gauntlet']);
      return `${level}: ${clear >= 0.005 ? 'clear' : `${(clear * 1000).toFixed(1)} mm from the ${part}`}`;
    });
    expect(levels).toEqual(['near: clear', 'mid: clear', 'far: clear']);
  });
});
