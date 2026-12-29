/** Long hair against the body under it: kept off the neck and shoulders and off what is worn, and handed from the head to the back on its way down. */
import type { Mesh } from '../draw/mesh.js';
import type { Body } from '../body/form.js';
import { headFrame } from '../body/head.js';
import type { Hit } from '../body/tube.js';
import { B } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import { held } from '../rig/weights.js';
import type { Hold, Weights } from '../rig/weights.js';
import type { Solid } from '../wear/cloth.js';
import { shoulder } from '../wear/cut.js';
import { Over } from '../wear/strap.js';
import { step } from './locks.js';

/** Millimetres between the outside of the hair and what it lies on. */
const BED = 8;

/** The outside of a finished garment, collar and all, as something that hair lies on. */
function outside({ position: p, normal: n }: Mesh): Solid {
  const x = Float64Array.from(p), f = new Float64Array(x.length), points: number[] = [];
  for (let i = 0; i * 3 < x.length; i++) {
    for (let c = 0; c < 3; c++) f[i * 3 + c] = (n[i * 4 + c] ?? 0) / 32767;
    // What faces the wearer is the inside of a collar or a hem.
    const away = (f[i * 3] ?? 0) * (x[i * 3] ?? 0) + (f[i * 3 + 2] ?? 0) * ((x[i * 3 + 2] ?? 0) + 0.02);
    if (away > 0 || (f[i * 3 + 1] ?? 0) > 0.7) points.push(i);
  }
  return new Over(x, f, points);
}

export interface Drape {
  readonly clear: (p: V3, gap: number) => V3;
  readonly drape: (place: V3) => Hold;
  /** Pushes a place off what is worn. */
  readonly worn?: (p: V3) => V3;
}

export function drape(body: Body, weights: Weights, garment?: Mesh): Drape {
  const { eyes, scale } = headFrame(body), k = scale / 1000, hit: Hit = { d: 0, nx: 0, ny: 0, nz: 0 };
  const solids = [body.trunk, body.neck, ...body.upperArm.map(shoulder)], skull = body.joints.p[B.head] ?? [0, 0, 0], root = body.joints.p[B.neck] ?? [0, 0, 0];
  const push = (p: V3, gap: number, from: readonly Solid[], rounds: number): V3 => {
    const q: [number, number, number] = [p[0] * k + eyes[0], p[1] * k + eyes[1], p[2] * k + eyes[2]], off = gap * k;
    for (let round = 0; round < rounds; round++)
      for (const s of from) {
        s.hit(q[0], q[1], q[2], hit);
        if (hit.d >= off) continue;
        q[0] += hit.nx * (off - hit.d);
        q[1] += hit.ny * (off - hit.d);
        q[2] += hit.nz * (off - hit.d);
      }
    return [(q[0] - eyes[0]) / k, (q[1] - eyes[1]) / k, (q[2] - eyes[2]) / k];
  };
  const over = garment === undefined ? undefined : [outside(garment)];
  // A turned head pulls the hair across the folded edge of a high collar.
  // Allow another seven millimetres at the nape, tapering out above the shoulder.
  const bed = (p: V3): number => BED + 7 * step(-66, -99, p[2]) * step(-62, -106, p[1]) * step(-185, -135, p[1]);
  return {
    clear: (p, gap) => push(p, gap, solids, 3),
    ...(over === undefined ? {} : { worn: (p) => push(p, bed(p), over, 1) }),
    drape: (p) => {
      const m = new Map<number, number>(), head = step(root[1] - 0.02, skull[1] + 0.01, p[1]);
      m.set(B.head, head);
      const neck = (1 - head) * step(root[1] - 0.12, root[1] + 0.02, p[1]) * 0.6;
      m.set(B.neck, neck);
      weights.trunk(p[1], m, 1 - head - neck, B.spine2);
      return held(m);
    },
  };
}
