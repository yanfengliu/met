/** Near hands. A rolled finger used to turn its nail onto the gripping surface at 90 degrees. */
import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { MeshBuilder } from '../draw/mesh.js';
import { figureOf } from '../wear/figures.js';
import { GRIPS, hand, handFrame } from './hand.js';

it.each([['round', 'man', 1], ['tap', 'woman', 0], ['phone', 'woman', 1]] as const)('keeps the %s nails outside the grip', (grip, name, side) => {
  const { body, weights } = figureOf(name), out = new MeshBuilder();
  hand(out, body, weights, side, GRIPS[grip], 0, 1);
  const { chart, normal, position } = out.done(), frame = handFrame(body, side);
  const wrist = new Vector3(...frame.wrist), along = new Vector3(...frame.along), across = new Vector3(...frame.thumb);
  const screen = new Vector3(...frame.back).negate(), mm = name === 'man' ? 0.001 : 0.0009;
  const seen = new Set<number>();
  let worst = 1;
  for (let i = 0; i < position.length / 3; i++) {
    // Sample inside each plate, away from its softly shaded shoulders.
    if ((chart[2 * i + 1] ?? 0) < 0.72 * 65535) continue;
    const p = new Vector3().fromArray(position, 3 * i).sub(wrist).divideScalar(mm), t = p.dot(across);
    const n = new Vector3().fromArray(normal, 4 * i).normalize();
    if (grip === 'phone') {
      // Only the opposed thumb ends this close to the wrist. Its nail faces the reader.
      if (p.dot(along) > 120) continue;
      seen.add(4);
      worst = Math.min(worst, n.dot(screen));
    } else {
      // The thumb lies beyond the index. The four curled nails face away from the wrist.
      if (t > 31) continue;
      seen.add(t < -13 ? 0 : t < 0 ? 1 : t < 11 ? 2 : 3);
      worst = Math.min(worst, n.dot(along));
    }
  }
  expect(seen.size).toBe(grip === 'phone' ? 1 : 4);
  expect(worst).toBeGreaterThan(0.55);
});

it('closes each fingertip without empty triangles', () => {
  // Looking back at visitor 86, five dark points let the background through.
  // Weld the seam by position. The open edges should be the cuffs and the
  // buried roots of the fingers only, one ring each.
  const { body, weights } = figureOf('man');
  for (const stride of [1, 2, 4]) {
    for (const grip of [GRIPS.relaxed, GRIPS.canvas, GRIPS.phone]) {
      const out = new MeshBuilder();
      hand(out, body, weights, 1, grip, 0, stride);
      const { position, index } = out.done();
      const ids = new Map<string, number>(), edges = new Map<number, number>();
      const at = (i: number): number => {
        const p = 3 * (index[i] ?? -1), key = position.subarray(p, p + 3).join('/');
        if (!ids.has(key)) ids.set(key, ids.size);
        return ids.get(key) ?? -1;
      };
      let least = Infinity;
      const count = position.length / 3;
      for (let i = 0; i < index.length; i += 3) {
        const a = new Vector3().fromArray(position, 3 * (index[i] ?? -1));
        const b = new Vector3().fromArray(position, 3 * (index[i + 1] ?? -1));
        const c = new Vector3().fromArray(position, 3 * (index[i + 2] ?? -1));
        least = Math.min(least, b.sub(a).cross(c.sub(a)).length());
        for (let j = 0; j < 3; j++) {
          const u = at(i + j), v = at(i + (j + 1) % 3), key = count * Math.min(u, v) + Math.max(u, v);
          edges.set(key, (edges.get(key) ?? 0) + 1);
        }
      }
      expect(least).toBeGreaterThan(1e-12);
      expect([...edges.values()].filter((n) => n !== 2)).toHaveLength(stride === 1 ? 20 + 5 * 8 : stride === 2 ? 10 + 5 * 6 : 6 + 6 + 4);
    }
  }
});
