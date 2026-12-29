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
