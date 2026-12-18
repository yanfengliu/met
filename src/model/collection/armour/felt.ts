/** The mannequin's felt body where the plates leave it bare: its hips and seat, and its chest and back under the armholes. */
import { Vector3 } from './vec.js';

import { smooth, span } from './curve.js';
import { plate, ringPoint, upright } from './loft.js';
import type { Sculpt } from './sculpt.js';
import type { Trunk } from './torso.js';

/** The mannequin's felt hips and seat, from the fork to the waist, closed below. */
export function hips(sc: Sculpt, k: Trunk): void {
  const loft = upright(k.hips);
  // Close columns at the front, where the felt shows between the tassets.
  const front = [0.06, 0.13, 0.22, 0.35, 0.52];
  const as = [0, ...front, ...span(0.75, 2 * Math.PI - 0.75, 14), ...[...front].reverse().map((a) => 2 * Math.PI - a)];
  const fork = k.fork;
  // The mannequin's felt, as the photographs show it under the fauld: the fronts of the thighs rounded either side of the seam down the middle,
  // which deepens to the fork, shaded into it and toward the fork.
  const wrapped = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
  const seam = (t: number, a: number): number => Math.exp(-((wrapped(a) / 0.1) ** 2)) * (1 - smooth((t - fork) / 0.15));
  const thigh = (t: number, a: number): number => Math.exp(-(((Math.abs(wrapped(a)) - 0.36) / 0.24) ** 2)) * (1 - smooth((t - fork) / 0.22));
  // Turned under at the fork round a quarter of a 3 cm circle, from upright 3 cm over the fork to level at it, 3 cm in: rows every 18° of it.
  const TUCK = 0.03;
  const tuck = (t: number): number => (t >= fork + TUCK ? 0 : Math.sqrt(Math.max(0, TUCK ** 2 - (fork + TUCK - t) ** 2)) - TUCK);
  const rows = [0, 18, 36, 54, 72].map((deg) => fork + TUCK * (1 - Math.cos((deg * Math.PI) / 180)));
  const offAt = (t: number, a: number): number => -0.014 + tuck(t) - 0.016 * seam(t, a) + 0.008 * thigh(t, a);
  plate(sc, {
    loft,
    ts: [...rows, fork + TUCK, fork + 0.045, fork + 0.07, fork + 0.1, fork + 0.13, fork + 0.2, k.waist - 0.03, k.waist + 0.01],
    as,
    wrap: true,
    off: (t, a) => offAt(t, a),
    shade: (t, a) => (0.88 + 0.12 * smooth((t - fork) / 0.12)) * (1 - 0.3 * seam(t, a)) * (0.92 + 0.08 * thigh(t, a)),
    farColumns: 8,
    farRows: 4,
  });
  const under = loft.ring(fork);
  // Closed under the fork by a low cone from the plate's lowest ring, where it has turned under.
  sc.cap(new Vector3(0, fork - 0.012, 0), as.map((a) => ringPoint(under, a, offAt(fork, a))).reverse());
}

/** The felt chest and back under the armholes, where the pauldrons leave them bare. */
export function chest(sc: Sculpt, k: Trunk): void {
  const armpit = k.armhole[0]?.[0] ?? 1.2;
  const ys = [k.waist, armpit - 0.06, armpit + 0.05, armpit + 0.12, k.top];
  plate(sc, { loft: upright(k.breast), ts: ys, as: span(-Math.PI / 2, Math.PI / 2, 8), off: -0.012 });
  plate(sc, { loft: upright(k.back), ts: ys, as: span(Math.PI / 2, (3 * Math.PI) / 2, 8), off: -0.012 });
}
