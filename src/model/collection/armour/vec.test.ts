/**
 * The armour kit's vector arithmetic (./vec.ts) against three.js's own, on seeded random inputs: every method the kit uses gives three.js's numbers
 * exactly, bit for bit, since the kit was judged beside its photographs as three.js built it and now builds in a worker that loads no three.js.
 */
import { Box3, Color, Matrix3, Matrix4 as ThreeMatrix4, Vector3 as ThreeVector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { Box, linearOfHex, Matrix4, Vector3 } from './vec.js';

/** A seeded generator (mulberry32), so a failure names inputs that come back. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CASES = 300;
const xyz = (v: { x: number; y: number; z: number }): number[] => [v.x, v.y, v.z];

/** One random matrix built the same way on both sides: a chain of the kit's makers, each multiplied on or premultiplied. */
function matrices(next: () => number): [Matrix4, ThreeMatrix4] {
  const mine = new Matrix4();
  const theirs = new ThreeMatrix4();
  const steps = 1 + Math.floor(next() * 5);
  for (let s = 0; s < steps; s += 1) {
    const [a, b, c] = [next() * 4 - 2, next() * 4 - 2, next() * 4 - 2];
    const kind = Math.floor(next() * 7);
    const m = new Matrix4();
    const t = new ThreeMatrix4();
    if (kind === 0) {
      m.makeTranslation(a, b, c);
      t.makeTranslation(a, b, c);
    } else if (kind === 1) {
      m.makeScale(a, b, c);
      t.makeScale(a, b, c);
    } else if (kind === 2) {
      m.makeRotationX(a);
      t.makeRotationX(a);
    } else if (kind === 3) {
      m.makeRotationY(a);
      t.makeRotationY(a);
    } else if (kind === 4) {
      m.makeRotationZ(a);
      t.makeRotationZ(a);
    } else if (kind === 5) {
      m.makeBasis(new Vector3(a, b, c), new Vector3(c, a, b), new Vector3(b, c, a));
      t.makeBasis(new ThreeVector3(a, b, c), new ThreeVector3(c, a, b), new ThreeVector3(b, c, a));
    } else {
      m.makeTranslation(new Vector3(a, b, c)).setPosition(c, b, a);
      t.makeTranslation(new ThreeVector3(a, b, c)).setPosition(c, b, a);
    }
    if (next() < 0.5) {
      mine.multiply(m);
      theirs.multiply(t);
    } else {
      mine.premultiply(m);
      theirs.premultiply(t);
    }
  }
  return [mine, theirs];
}

describe('the kit’s vectors and matrices', () => {
  it('give three.js’s numbers exactly for every method the kit uses', () => {
    const next = random(35);
    for (let k = 0; k < CASES; k += 1) {
      const p = [next() * 6 - 3, next() * 6 - 3, next() * 6 - 3] as const;
      const q = [next() * 6 - 3, next() * 6 - 3, next() * 6 - 3] as const;
      const s = next() * 4 - 2;
      const a = new Vector3(...p);
      const b = new Vector3(...q);
      const ta = new ThreeVector3(...p);
      const tb = new ThreeVector3(...q);
      const pairs: [string, number[], number[]][] = [
        ['add', xyz(a.clone().add(b)), xyz(ta.clone().add(tb))],
        ['sub', xyz(a.clone().sub(b)), xyz(ta.clone().sub(tb))],
        ['subVectors', xyz(new Vector3().subVectors(a, b)), xyz(new ThreeVector3().subVectors(ta, tb))],
        ['addScaledVector', xyz(a.clone().addScaledVector(b, s)), xyz(ta.clone().addScaledVector(tb, s))],
        ['multiplyScalar', xyz(a.clone().multiplyScalar(s)), xyz(ta.clone().multiplyScalar(s))],
        ['negate', xyz(a.clone().negate()), xyz(ta.clone().negate())],
        ['cross', xyz(a.clone().cross(b)), xyz(ta.clone().cross(tb))],
        ['crossVectors', xyz(new Vector3().crossVectors(a, b)), xyz(new ThreeVector3().crossVectors(ta, tb))],
        ['normalize', xyz(a.clone().normalize()), xyz(ta.clone().normalize())],
        ['lerp', xyz(a.clone().lerp(b, s)), xyz(ta.clone().lerp(tb, s))],
        ['copy and set', xyz(new Vector3().copy(a).set(q[0], p[1], s)), xyz(new ThreeVector3().copy(ta).set(q[0], p[1], s))],
        ['scalars', [a.dot(b), a.length(), a.lengthSq(), a.distanceTo(b), a.distanceToSquared(b)], [ta.dot(tb), ta.length(), ta.lengthSq(), ta.distanceTo(tb), ta.distanceToSquared(tb)]],
        ['applyAxisAngle', xyz(a.clone().applyAxisAngle(b.clone().normalize(), s * 2)), xyz(ta.clone().applyAxisAngle(tb.clone().normalize(), s * 2))],
      ];
      const [m, t] = matrices(next);
      pairs.push(['matrix', [...m.elements], [...t.elements]]);
      pairs.push(['applyMatrix4', xyz(a.clone().applyMatrix4(m)), xyz(ta.clone().applyMatrix4(t))]);
      pairs.push(['determinant', [m.determinant()], [t.determinant()]]);
      const normal = new Matrix3().getNormalMatrix(t);
      pairs.push(['normal matrix', m.normalMatrix(), [...normal.elements]]);
      pairs.push(['applyMatrix3', xyz(a.clone().applyMatrix3(m.normalMatrix())), xyz(ta.clone().applyMatrix3(normal))]);
      for (const [name, mine, theirs] of pairs) expect(mine, `case ${String(k)}: ${name}`).toEqual(theirs);
    }
  });

  it('grow a box as three.js’s Box3 does, and read a colour as three.js’s Color does', () => {
    const next = random(36);
    const box = new Box();
    const three = new Box3();
    expect([box.isEmpty(), three.isEmpty()]).toEqual([true, true]);
    for (let k = 0; k < CASES; k += 1) {
      const p = [next() * 6 - 3, next() * 6 - 3, next() * 6 - 3] as const;
      box.expandByPoint(new Vector3(...p));
      three.expandByPoint(new ThreeVector3(...p));
      expect([...xyz(box.min), ...xyz(box.max), Number(box.isEmpty())], `point ${String(k)}`).toEqual([...xyz(three.min), ...xyz(three.max), Number(three.isEmpty())]);
      const hex = `#${Math.floor(next() * 0x1000000).toString(16).padStart(6, '0')}`;
      const colour = new Color(hex);
      expect(linearOfHex(hex), hex).toEqual([colour.r, colour.g, colour.b]);
    }
    box.makeEmpty();
    three.makeEmpty();
    expect([box.isEmpty(), three.isEmpty()]).toEqual([true, true]);
  });
});
