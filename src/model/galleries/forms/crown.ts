/**
 * A head by itself, as most sculpted heads in a museum are: broken at the neck and set on a pin or a block, or cut off as a herm. Its foot takes the work's
 * footprint. Worker-safe.
 */
import { tilt } from '../../collection/roman/frame.js';
import { I3, noise } from '../../collection/sculpture/vec.js';
import type { Cast } from './cast.js';
import type { HeadOf, Paints } from './figure.js';
import { beard, hair, wear } from './hair.js';
import { face, headPaints, surfaceOf } from './head.js';
import type { HeadSpec } from './head.js';

export interface CrownSpec {
  readonly head: HeadOf;
  readonly female?: boolean;
  readonly child?: boolean;
  /** What holds it: a pin on a block, the block alone, a square herm, or nothing. */
  readonly on: 'pin' | 'block' | 'herm' | 'none';
  /** The foot's share of the height. */
  readonly high?: number;
  readonly seed: number;
}

export function crown(cast: Cast, s: CrownSpec, paints: Paints, h: number): void {
  const { head: o } = s, fine = h > 0.13 && cast.fine > 0.8, spec: HeadSpec = { look: o.look, seed: s.seed, female: s.female === true, child: s.child === true, longEars: o.long === true, ...(o.eyes ? { eyes: o.eyes } : {}), ...(o.age === undefined ? {} : { age: o.age }), ...(o.broken === undefined ? {} : { worn: o.broken }) };
  cast.put([0, 0, 0], o.tilt ? tilt(o.tilt[0], o.tilt[1], o.tilt[2]) : I3, 1, () => {
    face(cast, spec, headPaints(paints), fine);
    // The break under the throat.
    const at = surfaceOf(spec), n = 20;
    cast.lattice(4, n, (i, j) => {
      const p = at(58.4, j / n), w = [1, 0.96, 0.5, 0][Math.floor(i)] ?? 0, next = [1, 0.96, 0.5, 0][Math.min(3, Math.floor(i) + 1)] ?? 0, k = w + (next - w) * (i % 1), a = (j / n) * 2 * Math.PI;
      return [p[0] * k, p[1] * k - 155 * (1 - k) - (i > 0 ? 5 + 9 * noise(3 * Math.sin(a) + s.seed, 3 * Math.cos(a), k * 3) : 0), p[2] * k - 22 * (1 - k)];
    }, { wrap: true, down: true, shade: () => 0.85 });
    hair(cast, spec, o.hair, paints.hair ?? paints.skin, fine);
    if (o.beard !== undefined) beard(cast, spec, paints.hair ?? paints.skin, o.beard, o.curl === true, fine);
    if (o.worn) wear(cast, o.worn, paints.gilt ?? paints.skin, fine);
  });
  const { min, max } = cast.bounds(), low = min[1], tall = max[1] - low, foot = (tall * (s.high ?? 0.2)) / (1 - (s.high ?? 0.2)), x = (min[0] + max[0]) / 2, z = (min[2] + max[2]) / 2, w = (max[0] - min[0]) / 2, d = (max[2] - min[2]) / 2;
  if (s.on === 'none') return;
  cast.as(paints.base ?? paints.skin, () => {
    if (s.on === 'pin') {
      cast.box([x - w * 0.55, low - foot, z - d * 0.5], [x + w * 0.55, low - foot * 0.35, z + d * 0.5]);
      cast.bar([[0, low - foot * 0.4, -22], [0, Math.max(low + 0.1 * tall, -138), -22]], [7, 7], 8);
    } else if (s.on === 'block') cast.box([x - w * 0.62, low - foot, z - d * 0.6], [x + w * 0.62, low + 6, z + d * 0.6]);
    else cast.box([-70, low - foot, -80], [70, low + 12, 50]);
  });
}
