/**
 * The marbles and bronzes of the Roman and the Petrie Court (./index.ts): each a carving of its own at the size its pose takes, its two forms closed, wound outward and
 * free of pockets, and the Petrie Court's pedestals. The page's bytes and the near forms' boxes are held in ../sculpture/form.test.ts. Bounds: the far forms are read at
 * the size they are cut, on the closure test's own grid of 64 lines a side; a pocket between two lines passes here, and ../../closure.test.ts reads some faces' own lines.
 * Engines: a far form is cut once as it is and once with every sine and its kin a last place off, as Chrome's differ from Node's; the near forms are left to
 * tests/e2e/detail.spec.ts, which cuts them in Chrome.
 * Red proof: with `untangled` (./untangle.ts) taken out of `cut` (./work.ts) the far forms of 17 of the 21 works fail on their pockets; with each mass held to its own
 * fillet's width in `sift` (../sculpture/field.ts) the goddess's skin is 21 mm off where her ribs should still join her belly; with the last digit choosing a stretch
 * at a bend in `guide` (./cloth.ts) 15 far forms come out otherwise elsewhere, by up to 5 mm of skin.
 */
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { attributeProblems, boxOf, openAlong } from '../../lib/check.js';
import { inwardAlong, partVolumes } from '../../lib/facing.js';
import { entryOf } from '../place.js';
import { pedestal } from '../pedestal.js';
import { greekCourtSpace } from '../spaces-a.js';
import { petrieSpace } from '../spaces-b.js';
import { carvingGeometry } from '../sculpture/far.js';
import { Field } from '../sculpture/field.js';
import { CARVINGS } from '../sculpture/form.js';
import type { Built } from '../sculpture/out.js';
import { basisFrom } from '../sculpture/vec.js';
import { ROMAN_CARVINGS, romanSize } from './index.js';
import { cut } from './work.js';
import { aphrodite } from './works-gods.js';

const UP = new Vector3(0, 1, 0);
const ids = Object.keys(ROMAN_CARVINGS).map(Number);

function farForm(id: number): Built {
  const built = ROMAN_CARVINGS[id]?.build(false);
  if (!built) throw new Error(`No carving ${String(id)}`);
  return built;
}

const FAR = new Map(ids.map((id) => [id, farForm(id)]));

const KIN = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'exp', 'log', 'pow', 'hypot'] as const;

/** Runs `make` on an engine that rounds sines and their kin otherwise in the last place, which the language leaves open. */
function elsewhere<T>(make: () => T): T {
  const own = Object.fromEntries(KIN.map((name): [string, (...a: number[]) => number] => [name, Reflect.get(Math, name)]));
  let dice = 1;
  const otherwise = Object.entries(own).map(([name, f]) => [name, (...a: number[]): number => {
    dice = (Math.imul(dice, 1_103_515_245) + 12_345) | 0;
    return f(...a) * (dice > 1e9 ? 1 + 2 ** -52 : dice < -1e9 ? 1 - 2 ** -53 : 1);
  }] as const);
  Object.assign(Math, Object.fromEntries(otherwise));
  try {
    return make();
  } finally {
    Object.assign(Math, own);
  }
}

function geometryOf(id: number): BufferGeometry {
  const built = FAR.get(id) ?? farForm(id);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(built.mesh.position, 3));
  geometry.setAttribute('normal', new BufferAttribute(built.mesh.normal, 3));
  geometry.setIndex(new BufferAttribute(built.mesh.index, 1));
  return geometry;
}

describe('the works of the two sculpture courts', () => {
  it('carves every figure, bust and vase placed in them, and nothing else', () => {
    const placed = [...greekCourtSpace.placements, ...petrieSpace.placements].map(({ id }) => id).filter((id) => entryOf(id).kind !== 'slab');
    expect([...placed].sort((a, b) => a - b)).toEqual(ids);
    for (const id of ids) {
      expect(CARVINGS[id]).toBe(ROMAN_CARVINGS[id]);
      const { size } = entryOf(id);
      expect(romanSize(id, size)?.h).toBe(size.h);
    }
  });

  it('gives the two vases of Autumn one far form, and every other work its own', () => {
    const forms = ids.map((id) => carvingGeometry(entryOf(id)));
    expect(forms).not.toContain(undefined);
    expect(carvingGeometry(entryOf(204620))).toBe(carvingGeometry(entryOf(204619)));
    expect(new Set(forms).size).toBe(ids.length - 1);
  });

  for (const id of ids) {
    it(`cuts ${String(id)} for across the room as closed parts, wound outward, with no pocket`, () => {
      const geometry = geometryOf(id);
      expect(attributeProblems(geometry)).toEqual([]);
      expect(openAlong(geometry, UP)).toBeNull();
      expect(inwardAlong(geometry, UP, 64)).toEqual({ lines: 0, worst: 0, at: null });
      expect(partVolumes(geometry, UP).filter((p) => p.volume <= p.noise)).toEqual([]);
      geometry.dispose();
    });
  }

  it('cuts the same bytes for across the room where an engine rounds sines otherwise', () => {
    const apart = ids.filter((id) => {
      const here = FAR.get(id), there = elsewhere(() => farForm(id));
      const bytes = (f?: Built): Buffer => Buffer.concat(f ? [f.mesh.position, f.mesh.normal, f.mesh.index, f.colour, f.finish].map((a) => Buffer.from(a.buffer)) : []);
      return !bytes(here).equals(bytes(there));
    });
    expect(apart).toEqual([]);
  });

  it('reads a cell from its own few masses without moving the skin', () => {
    const work = aphrodite(), { field } = work, all = field.all(), few = new Int32Array(field.count), at = cut(work, 'far', 2800).position, r = 0.035;
    let worst = 0, most = 0;
    for (let v = 0; v < at.length; v += 3) {
      const x = at[v] ?? 0, y = at[v + 1] ?? 0, z = at[v + 2] ?? 0;
      for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) {
        const mx = x + a * r, my = y + b * r, mz = z + c * r;
        const n = field.sift(few, field.cull(mx, my, mz, r + 0.06, few), mx, my, mz, r, few);
        worst = Math.max(worst, Math.abs(field.evalList(few, n, x, y, z) - field.evalList(all, all.length, x, y, z)));
        most = Math.max(most, n);
      }
    }
    expect(worst).toBeLessThan(0.0005);
    expect(most).toBeLessThan(all.length / 2);
  });

  it('keeps the same masses when the cull reuses the centre distances, including separated groups', () => {
    const { field } = aphrodite();
    const list = new Int32Array(field.count), saved = new Float64Array(field.count);
    const fresh = new Int32Array(field.count), cached = new Int32Array(field.count);
    let retained = 0;
    for (let i = 0; i < 100; i++) {
      const x = ((i % 7) - 3) * 0.037, y = 0.02 * i, z = ((i % 11) - 5) * 0.023;
      const n = field.cull(x, y, z, 0.12, list);
      field.evalList(list, n, x, y, z, saved);
      const a = field.sift(list, n, x, y, z, 0.035, fresh);
      const b = field.sift(list, n, x, y, z, 0.035, cached, saved);
      expect(cached.slice(0, b)).toEqual(fresh.slice(0, a));
      retained += a;
    }
    expect(retained).toBeGreaterThan(0);
  });

  it('joins two thighs to their body and not to each other', () => {
    const down = basisFrom([0, -1, 0], [0, 0, 1]);
    const figure = (...sides: number[]): Field => {
      const f = new Field();
      f.ellipsoid([0, 1, 0], [0.16, 0.1, 0.1]);
      f.apart(...sides.map((s) => () => { f.cone([s * 0.06, 0.95, 0], [s * 0.055, 0.5, 0], [0.07, 0.07], [0.06, 0.06], down, { k: 0.045 }); }));
      return f;
    };
    const read = (f: Field, x: number, y: number, z: number): number => f.evalList(f.all(), f.count, x, y, z);
    const both = figure(-1, 1), right = figure(-1), left = figure(1);
    for (let i = 0; i < 60; i += 1) {
      const x = 0.02 * ((i % 5) - 2), y = 0.55 + 0.05 * (i % 12), z = 0.09 - 0.006 * i;
      expect(read(both, x, y, z)).toBe(Math.min(read(right, x, y, z), read(left, x, y, z)));
    }
  });

  it('stands the Petrie Court’s works on a closed moulded pedestal that fills its unit box', () => {
    const form = pedestal();
    expect(boxOf(form)).toEqual({ min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] });
    expect(attributeProblems(form)).toEqual([]);
    expect(openAlong(form, UP)).toBeNull();
    expect(inwardAlong(form, UP, 64).lines).toBe(0);
  });
});
