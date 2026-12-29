/** The path of the two canvas handles through the right hand, in the frame of the upper back. */
import { B, RIGHT_ARM, bound } from './skeleton.js';
import type { Figure, V3 } from './skeleton.js';
import type { Build } from './skin.js';

// Across the strap, into the palm and along the strap toward the thumb.
export const ACROSS: V3 = [0.68791, 0.43866, 0.57824], INWARD: V3 = [0.63861, 0.01278, -0.76942], HANDLE: V3 = [-0.34491, 0.89856, -0.27134];

/** Offset in metres from the spine to the bunch of cloth between the finger pads and the thumb. */
function offset(f: Figure): V3 {
  const k = f.height / 1.64;
  return [-0.129 * k, -0.017 * k, 0.221 * k];
}

export function handles(f: Figure): V3 {
  const [x, y, z] = bound(f).p[B.spine2] ?? [0, 0, 0], d = offset(f);
  return [x + d[0], y + d[1], z + d[2]];
}

/** Fit the cloth to the chest as in skin.ts. The hand itself keeps its dimensions.
 * Return the wrist position for the unscaled shoulder and arm in stance.ts. */
export function toteWrist(f: Figure, build: Build): V3 {
  const [x, y, z] = bound(f).p[B.spine2] ?? [0, 0, 0], d = offset(f);
  const shoulder = f.offsets[B.arm + RIGHT_ARM] ?? [0, 0, 0], scale = f.name === 'man' ? 1 : 0.9;
  // Let the little finger close on the lower edge of the tape. A deeper
  // chest stretches the canvas across the hand but leaves the fingers the same length.
  const across = 0.092 - 0.012 * (build.deep - 1);
  const reach = (n: 0 | 1 | 2): number => (build.shoulders - 1) * shoulder[n] + (across * ACROSS[n] + 0.0245 * INWARD[n]) * scale;
  return [x + (build.wide + build.shoulders) * 0.5 * d[0] - reach(0), y + d[1] - reach(1), z + build.deep * d[2] - reach(2)];
}
