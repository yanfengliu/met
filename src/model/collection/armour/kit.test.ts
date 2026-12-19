/**
 * The standing armour of field and tilt, Met object 22973 (./standing.ts, ./form.ts), as the armour kit builds it for the detail layer:
 * - its detailed form has the bytes ./digests-testing.ts pins, under Node from the kit's first build on, on the page's thread's path (`buildForm`)
 *   and through the worker's own path (`formJob`, the job and its reply crossing as the browser carries them), which tests/e2e/detail.spec.ts holds
 *   Chrome's V8 to as well, and its far form, the timeline's cheap piece, the bytes stated here, Node's, on every build;
 * - its mid form (./sculpt.ts `Level`) has the bytes ./digests-testing.ts pins, by both paths and as a fresh kit's first build, with its pattern,
 *   every part of the detailed form and the triangles ./far.ts declares;
 * - it has every part a standing armour has and no other, and stood evenly (its right side's joints the mirror of its left's, where its stance
 *   sets the left foot forward and out), each left part is the mirror of its right one within 2 cm;
 * - cut level, its width is the photograph's within 2 cm at 20 heights and its helmet's within 8 mm at 10, and every limb's plates cut square
 *   to the limb through their middle are round, a ring of 12 or more segments: no joint of the outline turns more than 30° but at a ridge it declares;
 * - its plates are smooth: between neighbouring triangles of one plate's surface the turn is at most 25°, but for the creases each part declares
 *   here by their count, which may only fall. The plates' rims, the fittings and the glove's fingers, drawn with eight sides on purpose, are no plate
 *   surface (./loft.ts `plate`, ./sculpt.ts `smoothFrom`).
 * The photograph is The Met's front view of 22973, DP-13125-002 (CC0; interior-images.md #91), its silhouette read row by row against the backdrop with the figure's sole
 * at its row 0.897 of the height and the top of its comb at 0.087, 1.765 m apart, as the comparison sheets of work unit 35 set them.
 */
import { createHash } from 'node:crypto';

import { describe, expect, it, vi } from 'vitest';

import { FORMS } from '../../../build/form-kinds.js';
import { buildForm, digest, formJob, transferables } from '../../../build/forms.js';
import type { FormData, FormJob } from '../../../build/forms.js';
import { FAR_SHAPES, MID_DIGESTS, MID_SHAPES, NEAR_DIGESTS, NEAR_SHAPES, shapeDigest } from './digests-testing.js';
import { PLACED_ARMOURS } from './far.js';
import { standingArmourFar, standingRecord } from './form.js';
import { man } from './figure.js';
import { mirrored, standing } from './rig.js';
import { palette } from './roles.js';
import type { Built } from './sculpt.js';
import { STANDING, standingArmour } from './standing.js';

const ID = 22973;
/** The detailed and mid forms' digests, pinned for Node and Chrome, and the far form's SHA-256 as Node builds it (see the header). */
const NEAR_DIGEST = NEAR_DIGESTS[ID];
const MID_DIGEST = MID_DIGESTS[ID];
const FAR_SHA256 = 'ab225f7b27d8e66b5138419a580b1cb71e3f872437f68d0824bd59f3a34f6a0f';

/** Every part a standing armour has. */
const SIDES = ['pauldron', 'upper cannon', 'couter', 'lower cannon', 'gauntlet', 'tasset', 'cuisse', 'poleyn', 'greave', 'sabaton'];
const PARTS = ['base', 'helmet', 'helmet rim', 'visor', 'bevor', 'gorget', 'breastplate', 'backplate', 'fauld', ...SIDES.flatMap((s) => [`left ${s}`, `right ${s}`])];
const LIMBS = ['upper cannon', 'lower cannon', 'cuisse', 'greave'].flatMap((s) => [`left ${s}`, `right ${s}`]);
/** The ridges a limb's cut may cross: a greave's medial ridge down the shin (./leg.ts `greave`, its loft's `ridge`), sharper than 30° where it stands out most. */
const RIDGES: Readonly<Record<string, number>> = { 'left greave': 1, 'right greave': 1 };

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
  other: 25, helmet: 45, 'helmet rim': 108, visor: 10, bevor: 12, breastplate: 201, backplate: 124,
  ...Object.fromEntries(['upper cannon', 112, 'couter', 24, 'lower cannon', 32, 'gauntlet', 7, 'tasset', 3, 'cuisse', 43, 'poleyn', 42, 'greave', 12, 'sabaton', 47].flatMap((v, k, all) => (k % 2 === 0 ? [[`left ${String(v)}`, all[k + 1]], [`right ${String(v)}`, all[k + 1]]] : [])) as [string, number][]),
};

const piece = STANDING.find((p) => p.id === ID);
if (piece === undefined) throw new Error(`The kit's table has no armour ${String(ID)}.`);
/** The detailed form's digest from this file's first build, before the kit has built anything: a fresh worker's first build is one of these. */
const FIRST_DIGEST = digest(buildForm(standingRecord(ID), FORMS));
const near: Built = standingArmour(piece);
const at = (array: ArrayLike<number>, k: number): number => array[k] ?? Number.NaN;

type Point = readonly [number, number, number];
/** A plane: a point on it and its unit normal. */
interface Plane {
  readonly at: Point;
  readonly normal: Point;
}
const dot = (u: Point, v: Point): number => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const vertexOf = (built: Built, k: number): Point => [at(built.mesh.position, k * 3), at(built.mesh.position, k * 3 + 1), at(built.mesh.position, k * 3 + 2)];
const level = (y: number): Plane => ({ at: [0, y, 0], normal: [0, 1, 0] });

/** Where edge a–b of the near form crosses `plane`, worked from its lower-numbered end so both its triangles find the same point. */
function crossingOf(built: Built, a: number, b: number, plane: Plane): Point | null {
  const [p, q] = a < b ? [vertexOf(built, a), vertexOf(built, b)] : [vertexOf(built, b), vertexOf(built, a)];
  const side = (v: Point): number => dot([v[0] - plane.at[0], v[1] - plane.at[1], v[2] - plane.at[2]], plane.normal);
  const [dp, dq] = [side(p), side(q)];
  if (dp * dq >= 0) return null;
  const f = dp / (dp - dq);
  return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f];
}

/** The near form cut level at height `y`: its least and greatest x. */
function section(built: Built, y: number): { lo: number; hi: number } {
  const index = built.mesh.index;
  let [lo, hi] = [Infinity, -Infinity];
  for (let t = 0; t < index.length; t += 3) {
    for (let e = 0; e < 3; e += 1) {
      const point = crossingOf(built, at(index, t + e), at(index, t + ((e + 1) % 3)), level(y));
      if (point !== null) [lo, hi] = [Math.min(lo, point[0]), Math.max(hi, point[0])];
    }
  }
  return { lo, hi };
}

/** The plane square to the long axis of the vertices `keep` passes, through their middle: the axis their spread is greatest along. */
function crossCut(built: Built, keep: (k: number) => boolean): Plane {
  const points: Point[] = [];
  for (let k = 0; k < built.mesh.position.length / 3; k += 1) if (keep(k)) points.push(vertexOf(built, k));
  const mean: Point = [0, 1, 2].map((i) => points.reduce((sum, p) => sum + at(p, i), 0) / points.length) as unknown as Point;
  const spread = [0, 1, 2].map((i) => [0, 1, 2].map((j) => points.reduce((sum, p) => sum + (at(p, i) - at(mean, i)) * (at(p, j) - at(mean, j)), 0)));
  let axis: Point = [0.3, 1, 0.2];
  for (let n = 0; n < 60; n += 1) {
    const next = [0, 1, 2].map((i) => [0, 1, 2].reduce((sum, j) => sum + at(spread[i] ?? [], j) * at(axis, j), 0));
    const length = Math.hypot(...next) || 1;
    axis = next.map((v) => v / length) as unknown as Point;
  }
  return { at: mean, normal: axis };
}

const SLIVER = 0.003;

/**
 * The cut through the triangles `keep` passes, as the turns of its outline: at each place two of its segments meet (an edge both their triangles
 * share), the angle in degrees between them. A ring of n even segments turns 360°/n at each.
 */
function outlineTurns(built: Built, plane: Plane, keep: (t: number) => boolean): number[] {
  const index = built.mesh.index;
  const ends = new Map<number, Point[]>();
  const joints = new Map<number, Point>();
  for (let t = 0; t < index.length; t += 3) {
    if (!keep(t)) continue;
    const found: [number, Point][] = [];
    for (let e = 0; e < 3; e += 1) {
      const [a, b] = [at(index, t + e), at(index, t + ((e + 1) % 3))];
      const point = crossingOf(built, a, b, plane);
      if (point !== null) found.push([Math.min(a, b) * 0x100000 + Math.max(a, b), point]);
    }
    const [first, second] = found;
    if (found.length !== 2 || first === undefined || second === undefined) continue;
    // At each end, the segment's other end: the joint's two segments then give the turn there.
    for (const [[key, point], other] of [[first, second[1]], [second, first[1]]] as const) {
      ends.set(key, [...(ends.get(key) ?? []), other]);
      joints.set(key, point);
    }
  }
  const turns: number[] = [];
  for (const [key, others] of ends) {
    const [p, q] = others;
    const joint = joints.get(key);
    if (others.length !== 2 || p === undefined || q === undefined || joint === undefined) continue;
    const u: Point = [joint[0] - p[0], joint[1] - p[1], joint[2] - p[2]];
    const v: Point = [q[0] - joint[0], q[1] - joint[1], q[2] - joint[2]];
    // A sliver where the cut grazes a triangle's corner says nothing of the ring's roundness: a joint beside one under 3 mm is passed over.
    if (Math.hypot(...u) < SLIVER || Math.hypot(...v) < SLIVER) continue;
    const cos = dot(u, v) / (Math.hypot(...u) * Math.hypot(...v));
    turns.push((Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI);
  }
  return turns;
}

const sha256 = (arrays: readonly ArrayBufferView[]): string => {
  const hash = createHash('sha256');
  for (const a of arrays) hash.update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
  return hash.digest('hex');
};

describe('the standing armour 22973 as the kit builds it', () => {
  it('builds its pinned bytes by the page’s thread’s path and the worker’s, under Node from the kit’s first build, and its far form the same on every build', () => {
    expect(FIRST_DIGEST, 'the first build, the kit fresh').toBe(NEAR_DIGEST);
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
    expect(shapeDigest(form), 'its shape, held apart from its colour').toBe(NEAR_SHAPES[ID]);
    expect(form.pattern?.length, 'a pattern, four floats a vertex').toBe((form.position.length / 3) * 4);
    const far = standingArmourFar(ID);
    const bytes = (f: typeof far): string => sha256([f.position, f.normal, f.colour, f.finish, f.index]);
    expect([bytes(far), bytes(standingArmourFar(ID))]).toEqual([FAR_SHA256, FAR_SHA256]);
    expect(shapeDigest(far), 'its far form’s shape').toBe(FAR_SHAPES[ID]);
    expect(far.pattern, 'the far form draws its bands in its colour').toBeUndefined();
  });

  it('builds its mid form’s pinned bytes by both paths, and first from a fresh kit, with its pattern, every part and the triangles far.ts declares', async () => {
    const record = standingRecord(ID, 'mid');
    const direct = buildForm(record, FORMS);
    expect(digest(direct), 'Node’s bytes').toBe(MID_DIGEST);
    expect(shapeDigest(direct), 'its shape').toBe(MID_SHAPES[ID]);
    const job: FormJob = structuredClone({ job: 5, record });
    const reply = formJob(job, FORMS);
    if (!('form' in reply)) throw new Error(`The worker's path failed: ${reply.error}`);
    const arrived = structuredClone(reply, { transfer: transferables(reply) });
    if (!('form' in arrived)) throw new Error('The reply lost its form on the way.');
    expect(digest(arrived.form), 'through the worker’s path').toBe(MID_DIGEST);
    expect(direct.pattern?.length, 'a pattern, four floats a vertex').toBe((direct.position.length / 3) * 4);
    expect(direct.index.length / 3, 'the triangles far.ts declares').toBe(PLACED_ARMOURS[ID]?.mid);
    expect([...standingArmour(piece, {}, 'mid').partNames].sort(), 'the detailed form’s parts').toEqual([...PARTS].sort());
    // A fresh worker's first build may be the mid form: the kit's modules loaded again build it first to the same bytes.
    vi.resetModules();
    const fresh = await import('../../../build/form-kinds.js');
    expect(digest(buildForm(record, fresh.FORMS)), 'the first build of a fresh kit').toBe(MID_DIGEST);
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

  it('is as wide as its photograph within 2 cm at 20 heights, its helmet within 8 mm at 10, and its limbs’ plates are cut in rings turning at most 30° a segment', () => {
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
      if (part < 0) throw new Error(`No ${limb}.`);
      // Cut square to the whole part's long axis through the middle of the limb's steel: its plates' smooth surfaces, not the cloth sleeve under
      // them nor the leather straps that close them.
      const mine = (k: number): boolean => near.partOf[k] === part && near.smooth[k] === 1 && at(near.finish, k * 2 + 1) > 0.5;
      const plane = { at: crossCut(near, mine).at, normal: crossCut(near, (k) => near.partOf[k] === part).normal };
      const turns = outlineTurns(near, plane, (t) => [0, 1, 2].every((e) => mine(at(index, t + e))));
      // Twelve segments or more to a round limb: no joint of its cut turns more than 30°.
      // Twelve segments or more to a round limb: no joint of its cut turns more than 30°, but at the ridges it declares.
      const sharp = turns.filter((turn) => turn > 30);
      expect([turns.length >= 12, sharp.length <= (RIDGES[limb] ?? 0)], `${limb}: ${String(turns.length)} joints, ${sharp.map((turn) => `${turn.toFixed(1)}°`).join(', ') || 'none'} over 30°`).toEqual([true, true]);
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
