/** A broad plane on the far face reached through the lower inside corner of the sunglasses. */
import { Ray, Triangle, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { SHORT, facePoint } from '../body/face.js';
import { lipHeight, step } from '../body/features.js';
import { FACE_COLS, headFrame } from '../body/head.js';
import { FACES } from '../cast/faces.js';
import type { Portrait } from '../cast/faces.js';
import { CHEEK, mouthCode } from '../draw/lips.js';
import { figureOf } from './figures.js';
import { glassesPart } from './hats.js';

/** Same rows and diagonals as head.ts, in build millimetres relative to the eyes.
 * The skin and glasses share the head bone, including any skull scaling. */
function cheekPatch({ face, figure }: Portrait, every: number, smile: number): Triangle[] {
  const { eyes, scale } = headFrame(figureOf(figure).body);
  const code = mouthCode(eyes[1] + 0.001 * scale * lipHeight(face) * (1 - SHORT * face.young), face.mouthWide * scale);
  const line = (Math.floor(code / 256) / 32768 - eyes[1]) * 1000;
  // Only these terms of speaking() in draw/material.ts reach the lower rim.
  const p = new Float64Array(3);
  function at(row: number, col: number): Vector3 {
    facePoint(row, col / FACE_COLS, face, p, 'skin');
    const v = new Vector3().fromArray(p).multiplyScalar(scale);
    const x = Math.abs(v.x), y = v.y - line;
    if (smile === 0 || x >= 63) return v;
    const front = step(41, 68, v.z + 1000 * eyes[2]);
    const cheek = front * step(7, 25, x) * (1 - step(31, 58, x)) * (1 - step(7, 37, Math.abs(y - 4)));
    const support = 1 - (1 - CHEEK.rest) * 0.9 * step(28, 40, y);
    const lift = front * support * step(11, 29, x) * (1 - step(37, 56, x)) * step(5, 32, y) * (1 - step(34, 65, y));
    const h = Math.max(0, 1 - ((x - CHEEK.x) / CHEEK.radiusX) ** 2 - ((y - CHEEK.y) / CHEEK.radiusY) ** 2);
    const pad = front * CHEEK.depth * h * h;
    const side = Math.sign(v.x);
    v.y += (4.8 + 1.1 * side) * cheek + 2.6 * lift + 0.74 * pad;
    v.x += side * (1.8 * cheek + 0.5 * lift);
    v.z += 1.3 * lift - 0.8 * cheek + pad;
    return v;
  }
  const patch: Triangle[] = [], stride = every === 4 ? 6 : every;
  for (let row = 24; row < 36; row += every) {
    let a = at(row, -6), c = at(row + every, -6);
    for (let col = stride - 6; col <= 6; col += stride) {
      const b = at(row, col), d = at(row + every, col);
      patch.push(new Triangle(a, c, b), new Triangle(b, c, d));
      a = b;
      c = d;
    }
  }
  return patch;
}

it('keeps the lower sunglasses wire and lens ahead of both cheeks at all three distances', () => {
  const ray = new Ray(new Vector3(), new Vector3(0, 0, -1)), hit = new Vector3();
  for (const [name, portrait] of Object.entries(FACES)) {
    if (name === 'child') continue; // The cast fits sunglasses only to adults.
    const { eyes, scale } = headFrame(figureOf(portrait.figure).body);
    const frames = glassesPart('dark', portrait.face, eyes, scale), origin = new Vector3().fromArray(eyes);
    for (const [index, mesh] of frames.entries()) for (const smile of [0, 1]) {
      const every = 2 ** index, patch = cheekPatch(portrait, every, smile);
      let wire = Infinity, lens = Infinity;
      for (let i = 0; i < mesh.position.length / 3; i++) {
        ray.origin.fromArray(mesh.position, 3 * i).sub(origin).multiplyScalar(1000);
        if (Math.abs(ray.origin.x) > 25 || ray.origin.y > -10) continue;
        const z = ray.origin.z;
        ray.origin.z = 120;
        for (const { a, b, c } of patch) {
          if (!ray.intersectTriangle(a, b, c, false, hit)) continue;
          if (mesh.kind[4 * i + 3] === 3) lens = Math.min(lens, z - hit.z);
          else wire = Math.min(wire, z - hit.z);
        }
      }
      const where = `${name}, step ${String(every)}, smile ${String(smile)}`;
      for (const gap of [wire, lens]) {
        expect(gap, where).toBeLessThan(Infinity);
        expect(gap, where).toBeGreaterThan(0.15);
      }
    }
  }
});
