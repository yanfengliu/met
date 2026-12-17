/**
 * The standing armour of field and tilt, Met object 22973 (./standing.ts, ./form.ts), as the armour kit builds it for the detail layer:
 * - its detailed form has the bytes stated here, the same on the page's thread (`buildForm`), through the worker's own path (`formJob`, the job and
 *   its reply crossing as the browser carries them) and under Node, and its far form, the timeline's cheap piece, the same bytes on every build;
 * - it has every part a standing armour has and no other, and stood evenly (its right side's joints the mirror of its left's, where its stance
 *   sets the left foot forward and out), each left part is the mirror of its right one within 2 cm;
 * - cut level, its width is the photograph's within 2 cm at 20 heights and its helmet's within 8 mm at 10, and every limb's plate cut level is a
 *   ring of 12 or more segments;
 * - its plates are smooth: between neighbouring triangles of one plate's surface the turn is at most 25°, but for the creases each part declares
 *   here by their count, which may only fall. The plates' rims, the fittings and the glove's fingers, drawn with eight sides on purpose, are no plate
 *   surface (./loft.ts `plate`, ./sculpt.ts `smoothFrom`).
 * The photograph is The Met's front view of 22973, DP-13125-002 (CC0), its silhouette read row by row against the backdrop with the figure's sole
 * at its row 0.897 of the height and the top of its comb at 0.087, 1.765 m apart, as the comparison sheets of work unit 35 set them.
 */
import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { FORMS } from '../../../build/form-kinds.js';
import { buildForm, digest, formJob, transferables } from '../../../build/forms.js';
import type { FormData, FormJob } from '../../../build/forms.js';
import { standingArmourFar, standingRecord } from './form.js';
import { man } from './figure.js';
import { mirrored, standing } from './rig.js';
import { palette } from './roles.js';
import type { Built } from './sculpt.js';
import { STANDING, standingArmour } from './standing.js';

const ID = 22973;
/** The detailed form's digest and the far form's SHA-256 as Node builds them (see the header). */
const NEAR_DIGEST = '3775938e';
const FAR_SHA256 = '56c2663daf823c04453fe590759bfb590745379560598c556563288be13dbd58';

/** Every part a standing armour has. */
const SIDES = ['pauldron', 'upper cannon', 'couter', 'lower cannon', 'gauntlet', 'tasset', 'cuisse', 'poleyn', 'greave', 'sabaton'];
const PARTS = ['base', 'helmet', 'helmet rim', 'visor', 'bevor', 'gorget', 'breastplate', 'backplate', 'fauld', ...SIDES.flatMap((s) => [`left ${s}`, `right ${s}`])];
const LIMBS = ['upper cannon', 'lower cannon', 'cuisse', 'greave'].flatMap((s) => [`left ${s}`, `right ${s}`]);

/** The photograph's half-widths: [height over the sole in metres, half the silhouette's width in metres]. The sole stands 0.035 m over the stand's foot. */
const SOLE = 0.035;
const FIGURE: readonly (readonly [number, number])[] = [
  [1.7, 0.0763], [1.62, 0.113], [1.54, 0.0983], [1.46, 0.082], [1.38, 0.2547], [1.3, 0.2857], [1.22, 0.3111], [1.14, 0.3307], [1.06, 0.3617], [0.98, 0.341],
  [0.9, 0.3399], [0.82, 0.3102], [0.74, 0.3097], [0.66, 0.1918], [0.58, 0.1841], [0.5, 0.1869], [0.42, 0.1885], [0.34, 0.1931], [0.26, 0.1871], [0.18, 0.1871],
];
const HELMET: readonly (readonly [number, number])[] = [
  [1.74, 0.0147], [1.71, 0.0635], [1.68, 0.0937], [1.65, 0.1125], [1.62, 0.113], [1.59, 0.1106], [1.56, 0.1043], [1.53, 0.0948], [1.5, 0.0844], [1.47, 0.0855],
];

/** The creases each part declares: how many neighbouring triangles of its plates' surfaces turn more than 25°, at most. */
const CREASES: Readonly<Record<string, number>> = {
  other: 55, helmet: 45, 'helmet rim': 108, visor: 10, bevor: 12, breastplate: 201, backplate: 124,
  ...Object.fromEntries(['upper cannon', 112, 'couter', 24, 'lower cannon', 32, 'gauntlet', 7, 'tasset', 5, 'cuisse', 43, 'poleyn', 42, 'greave', 12, 'sabaton', 47].flatMap((v, k, all) => (k % 2 === 0 ? [[`left ${String(v)}`, all[k + 1]], [`right ${String(v)}`, all[k + 1]]] : [])) as [string, number][]),
};

const piece = STANDING.find((p) => p.id === ID);
if (piece === undefined) throw new Error(`The kit's table has no armour ${String(ID)}.`);
const near: Built = standingArmour(piece);
const at = (array: ArrayLike<number>, k: number): number => array[k] ?? Number.NaN;

/** The near form cut level at height `y`: its least and greatest x where triangles cross it, and how many cross, of those `keep` passes. */
function section(built: Built, y: number, keep: (t: number) => boolean = () => true): { lo: number; hi: number; crossing: number } {
  const p = built.mesh.position;
  const index = built.mesh.index;
  let [lo, hi, crossing] = [Infinity, -Infinity, 0];
  for (let t = 0; t < index.length; t += 3) {
    if (!keep(t)) continue;
    let crossed = false;
    for (let e = 0; e < 3; e += 1) {
      const [a, b] = [at(index, t + e), at(index, t + ((e + 1) % 3))];
      const [ya, yb] = [at(p, a * 3 + 1), at(p, b * 3 + 1)];
      if ((ya - y) * (yb - y) > 0 || ya === yb) continue;
      const x = at(p, a * 3) + (at(p, b * 3) - at(p, a * 3)) * ((y - ya) / (yb - ya));
      [lo, hi, crossed] = [Math.min(lo, x), Math.max(hi, x), true];
    }
    if (crossed) crossing += 1;
  }
  return { lo, hi, crossing };
}

const sha256 = (arrays: readonly ArrayBufferView[]): string => {
  const hash = createHash('sha256');
  for (const a of arrays) hash.update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
  return hash.digest('hex');
};

describe('the standing armour 22973 as the kit builds it', () => {
  it('builds the same bytes on the page’s thread, through the worker’s path and under Node, and its far form the same on every build', () => {
    const record = standingRecord(ID);
    const direct = buildForm(record, FORMS);
    expect(digest(direct), 'Node’s bytes').toBe(NEAR_DIGEST);
    const job: FormJob = structuredClone({ job: 3, record });
    const reply = formJob(job, FORMS);
    if (!('form' in reply)) throw new Error(`The worker's path failed: ${reply.error}`);
    const arrived = structuredClone(reply, { transfer: transferables(reply) });
    if (!('form' in arrived)) throw new Error('The reply lost its form on the way.');
    const form: FormData = arrived.form;
    expect(digest(form), 'through the worker’s path').toBe(NEAR_DIGEST);
    expect(form.pattern?.length, 'a pattern, four floats a vertex').toBe((form.position.length / 3) * 4);
    const far = standingArmourFar(ID);
    const bytes = (f: typeof far): string => sha256([f.position, f.normal, f.colour, f.finish, f.index]);
    expect([bytes(far), bytes(standingArmourFar(ID))]).toEqual([FAR_SHA256, FAR_SHA256]);
    expect(far.pattern, 'the far form draws its bands in its colour').toBeUndefined();
  });

  it('has every part a standing armour has and no other, each left part, stood evenly, the mirror of its right within 2 cm', () => {
    expect([...near.partNames].sort()).toEqual([...PARTS].sort());
    const pose = standing(piece.stance);
    const even = man(piece.suit, { ...pose, right: mirrored(pose.left) }).finish(palette(piece.colours));
    for (const side of SIDES) {
      const left = even.parts[`left ${side}`];
      const right = even.parts[`right ${side}`];
      if (left === undefined || right === undefined) throw new Error(`No bounds for the ${side}s.`);
      const mirrored = [left.min[0] + right.max[0], left.max[0] + right.min[0], left.min[1] - right.min[1], left.max[1] - right.max[1], left.min[2] - right.min[2], left.max[2] - right.max[2]];
      expect(Math.max(...mirrored.map(Math.abs)), `the ${side}s: ${mirrored.map((v) => v.toFixed(3)).join(', ')}`).toBeLessThanOrEqual(0.02);
    }
  });

  it('is as wide as its photograph within 2 cm at 20 heights, its helmet within 8 mm at 10, and its limbs’ plates are cut in rings of 12 or more', () => {
    const misses = (rows: readonly (readonly [number, number])[], tolerance: number): string[] =>
      rows.flatMap(([height, half]) => {
        const { lo, hi } = section(near, SOLE + height);
        const width = (hi - lo) / 2;
        return Math.abs(width - half) <= tolerance ? [] : [`${height.toFixed(2)} m: ${width.toFixed(4)} against ${half.toFixed(4)}`];
      });
    expect(misses(FIGURE, 0.02), 'the figure').toEqual([]);
    expect(misses(HELMET, 0.008), 'the helmet').toEqual([]);
    const index = near.mesh.index;
    for (const limb of LIMBS) {
      const part = near.partNames.indexOf(limb);
      const bounds = near.parts[limb];
      if (part < 0 || bounds === undefined) throw new Error(`No ${limb}.`);
      const surface = (t: number): boolean => [0, 1, 2].every((e) => near.partOf[at(index, t + e)] === part && near.smooth[at(index, t + e)] === 1);
      const { crossing } = section(near, (bounds.min[1] + bounds.max[1]) / 2, surface);
      expect(crossing, limb).toBeGreaterThanOrEqual(12);
    }
  });

  it('turns at most 25° between neighbouring triangles of a plate’s surface, but at the creases each part declares', () => {
    const p = near.mesh.position;
    const index = near.mesh.index;
    const count = index.length / 3;
    const normals = new Float64Array(count * 3);
    for (let t = 0; t < count; t += 1) {
      const [a, b, c] = [at(index, t * 3) * 3, at(index, t * 3 + 1) * 3, at(index, t * 3 + 2) * 3];
      const u = [at(p, b) - at(p, a), at(p, b + 1) - at(p, a + 1), at(p, b + 2) - at(p, a + 2)] as const;
      const v = [at(p, c) - at(p, a), at(p, c + 1) - at(p, a + 1), at(p, c + 2) - at(p, a + 2)] as const;
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const length = Math.hypot(...n) || 1;
      normals.set(n.map((x) => x / length), t * 3);
    }
    const surface = (t: number): boolean => [0, 1, 2].every((e) => near.smooth[at(index, t * 3 + e)] === 1);
    const seen = new Map<number, number>();
    const turns = new Map<string, number>();
    let held = 0;
    for (let t = 0; t < count; t += 1) {
      if (!surface(t)) continue;
      for (let e = 0; e < 3; e += 1) {
        const [a, b] = [at(index, t * 3 + e), at(index, t * 3 + ((e + 1) % 3))];
        const key = Math.min(a, b) * 0x100000 + Math.max(a, b);
        const other = seen.get(key);
        if (other === undefined) {
          seen.set(key, t);
          continue;
        }
        held += 1;
        const dot = at(normals, t * 3) * at(normals, other * 3) + at(normals, t * 3 + 1) * at(normals, other * 3 + 1) + at(normals, t * 3 + 2) * at(normals, other * 3 + 2);
        if (Math.acos(Math.min(1, Math.max(-1, dot))) <= (25 * Math.PI) / 180) continue;
        const name = near.partNames[at(near.partOf, a)] ?? 'other';
        turns.set(name, (turns.get(name) ?? 0) + 1);
      }
    }
    // Most of the form is plate surface: the check holds the plates, not a handful of them.
    expect(held, 'neighbouring triangles of plate surfaces').toBeGreaterThan(index.length / 3 / 2);
    const over = [...turns].filter(([name, n]) => n > (CREASES[name] ?? 0)).map(([name, n]) => `${name}: ${String(n)} over 25°, ${String(CREASES[name] ?? 0)} declared`);
    expect(over, JSON.stringify(Object.fromEntries(turns))).toEqual([]);
  });
});
