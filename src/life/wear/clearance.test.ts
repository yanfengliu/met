/** The bottom of a dark frame went through the cheek of a smiling visitor, farther out than the nose. */
import { Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { SHORT } from '../body/face.js';
import { lipHeight, step } from '../body/features.js';
import { head } from '../body/head.js';
import type { Head } from '../body/head.js';
import { FACES } from '../cast/faces.js';
import type { Portrait } from '../cast/faces.js';
import { CHEEK, mouthCode } from '../draw/lips.js';
import type { Mesh } from '../draw/mesh.js';
import { figureOf } from './figures.js';
import { glassesPart } from './hats.js';
import { GLASSES } from './rims.js';

function points(mesh: Mesh, origin: Vector3): Vector3[] {
  return Array.from({ length: mesh.position.length / 3 }, (_, i) => new Vector3().fromArray(mesh.position, 3 * i).sub(origin).multiplyScalar(1000));
}

/** Use the actual indexed skin. The close face splits its cells again around
 * the eyes, while the far face spans the whole cheek in a few triangles. */
function cheekPatch({ face }: Portrait, { eyes, scale }: Head, mesh: Mesh, smile: number) {
  const code = mouthCode(eyes[1] + 0.001 * scale * lipHeight(face) * (1 - SHORT * face.young), face.mouthWide * scale);
  const line = (Math.floor(code / 256) / 32768 - eyes[1]) * 1000;
  // Test the lower rim with a raised cheek and the upper one with the brow at full lift.
  function raised(v: Vector3): Vector3 {
    const x = Math.abs(v.x), y = v.y - line;
    if (smile === 0 || x >= 63) return v;
    const front = step(41, 68, v.z + 1000 * eyes[2]);
    const hBrow = v.y / scale, wBrow = x / scale;
    const high = step(7, 17, hBrow) * (1 - step(24, 62, hBrow));
    v.y += 4 * scale * front * high * (1 - step(31, 55, wBrow)) * (0.49 + 0.51 * step(0, 19, wBrow));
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
  const vertices = points(mesh, new Vector3().fromArray(eyes)).map(raised);
  // Only inspect triangles in the horizontal band the ray meets.
  type Triangle = { a: Vector3; b: Vector3; c: Vector3; x0: number; x1: number; y0: number; y1: number };
  const bands = Array.from({ length: 16 }, (): Triangle[] => []);
  const band = (y: number) => Math.max(0, Math.min(15, Math.floor((y + 32) / 4)));
  for (let i = 0; i < mesh.index.length; i += 3) {
    const a = vertices[mesh.index[i] ?? -1], b = vertices[mesh.index[i + 1] ?? -1], c = vertices[mesh.index[i + 2] ?? -1];
    if (!a || !b || !c) throw Error('Missing face vertex');
    const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), y0 = Math.min(a.y, b.y, c.y), y1 = Math.max(a.y, b.y, c.y);
    if (Math.max(a.z, b.z, c.z) <= 15 || x0 > 60 || x1 < -60 || y1 < -30 || y0 > 27) continue;
    const q = { a, b, c, x0, x1, y0, y1 };
    for (let j = band(y0); j <= band(y1); j++) bands[j]?.push(q);
  }
  return (y: number): readonly Triangle[] => bands[band(y)] ?? [];
}

it('keeps every frame and both dark lenses off the brows and cheeks at all three distances', () => {
  const ray = new Ray(new Vector3(), new Vector3(0, 0, -1)), hit = new Vector3();
  for (const [name, portrait] of Object.entries(FACES)) {
    if (name === 'child') continue; // The cast fits sunglasses only to adults.
    const skull = head(figureOf(portrait.figure).body, portrait.face, 0);
    const frames = GLASSES.map((style) => ({ style, meshes: glassesPart(style, portrait.face, skull.eyes, skull.scale) }));
    for (const [index, skin] of skull.meshes.entries()) for (const smile of [0, 1]) {
      const patch = cheekPatch(portrait, skull, skin, smile);
      for (const { style, meshes } of frames) {
        const mesh = meshes[index];
        if (!mesh) throw Error('Missing glasses');
        const frame = points(mesh, new Vector3().fromArray(skull.eyes));
        let wire = Infinity, lens = Infinity;
        // Include the middle of each chord, where a straight edge can cut into a curved cheek.
        for (let i = 0; i < mesh.index.length; i++) {
          const from = mesh.index[i] ?? -1, to = mesh.index[i % 3 === 2 ? i - 2 : i + 1] ?? -1;
          const u = frame[from], v = frame[to];
          if (!u || !v) throw Error('Missing frame vertex');
          if (u.y > -10 && u.y < 8 && v.y > -10 && v.y < 8) continue;
          for (let s = 0; s < 8; s++) {
            const { x, y, z } = ray.origin.lerpVectors(u, v, s / 8);
            if (Math.abs(x) > 60 || (y > -10 && y < 8)) continue;
            ray.origin.z = 120;
            for (const { a, b, c, x0, x1, y0, y1 } of patch(y)) {
              if (x < x0 || x > x1 || y < y0 || y > y1 || !ray.intersectTriangle(a, b, c, false, hit)) continue;
              if (mesh.kind[4 * from + 3] === 3) lens = Math.min(lens, z - hit.z);
              else wire = Math.min(wire, z - hit.z);
            }
          }
        }
        const where = `${name} ${style}, step ${String(2 ** index)}, smile ${String(smile)}`;
        for (const gap of style === 'dark' ? [wire, lens] : [wire]) {
          expect(gap, where).toBeLessThan(Infinity);
          expect(gap, where).toBeGreaterThan(0.15);
        }
      }
    }
  }
});
