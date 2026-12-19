/**
 * 35739's medallion (DT271714), laid on its plate through a chart (./chart.ts) so that it stays round on any plate: an etched rim, a ring of
 * fourteen raised lobes, and inside a roped ring a low boss with the cross raised on it, its arms widening to their ends, a rosette at the
 * crossing and the quadrants between the arms etched.
 */
import { span } from './curve.js';
import type { Chart } from './chart.js';
import { etched } from './roles.js';
import type { Sculpt } from './sculpt.js';
import { Vector3 } from './vec.js';

const LOBES = 14;
/** The boss's edge and the lobes' outer edge, as shares of the medallion's radius. */
const BOSS = 0.6;
const LOBED = 0.82;

/** How far the medallion stands off its plate at k (0 at its middle, 1 at its rim) and angle q: its edge sunk under the plate's face. */
function height(k: number, q: number, lobed: boolean): number {
  if (k > 1) return -0.0015;
  if (k >= LOBED) return 0.0015;
  if (k > BOSS) {
    const s = (k - BOSS) / (LOBED - BOSS);
    const lobe = lobed ? Math.max(0, 0.5 + 0.5 * Math.cos(LOBES * q)) ** 0.8 : 1;
    return 0.0015 + 0.0015 * (1 - s) + 0.006 * Math.sin(Math.PI * s) ** 0.6 * lobe;
  }
  return 0.003 + 0.006 * Math.sqrt(Math.max(0, 1 - (k / BOSS) ** 2));
}

/** Rows of a patch turned to face `out`: their first cell's normal against it. */
function facing(rows: readonly (readonly Vector3[])[], out: Vector3, at = 0): boolean {
  const [p0, p1, q0] = [rows[0]?.[at], rows[0]?.[at + 1], rows[1]?.[at]];
  if (p0 === undefined || p1 === undefined || q0 === undefined) return false;
  return new Vector3().subVectors(p1, p0).cross(new Vector3().subVectors(q0, p0)).dot(out) < 0;
}

/** The medallion of radius `r` round the chart's centre. */
export function medallion(sc: Sculpt, ch: Chart, r: number): void {
  const level = sc.level;
  const out = ch(0, 0, 1).sub(ch(0, 0, 0));
  // Six columns to a lobe near, four at mid, so that each gap between lobes falls on a column; none far.
  const sides = level === 'far' ? 16 : level === 'mid' ? 4 * LOBES : 6 * LOBES;
  const ks = level === 'far' ? [1.03, 1, BOSS, 0] : level === 'mid' ? [1.03, 1, LOBED, 0.76, 0.68, BOSS, 0.4, 0.2, 0] : [1.03, 1, 0.84, LOBED, 0.77, 0.71, 0.65, BOSS, 0.45, 0.28, 0.12, 0];
  const lobed = level !== 'far';
  const at = (k: number, q: number, lift = 0): Vector3 => ch(r * k * Math.cos(q), r * k * Math.sin(q), height(k, q, lobed) + lift);
  // Far, the columns turned half a column, so that four of the boss's sixteen wedges lie on the diagonals between the cross's arms.
  const rows = ks.map((k) => Array.from({ length: sides }, (_, i) => at(k, (2 * Math.PI * (level === 'far' ? i + 0.5 : i)) / sides)));
  // The boss blackened under the bright cross, a dark roundel as the photograph shows it from across the room. Far, the four wedges on the
  // diagonals alone, a quarter of the boss: the share the cross's widening arms leave dark, as the mid form draws it at 12 m, where the far form
  // takes over (a dark disc there read as a dark blot).
  const role = (i: number, j: number): string | undefined => {
    const k = ks[j] ?? 0;
    if (level === 'far') return k <= BOSS && i % 4 === 1 ? 'blackened' : undefined;
    return k === 1 ? etched('medallion rim', 'field') : k <= BOSS ? 'blackened' : undefined;
  };
  sc.patch(rows, { wrap: true, flip: facing(rows, out), role });
  if (level === 'far') return;
  // The cross: four arms on the boss from under the rosette to its roped ring, widening from 26 to 38 mm and standing 4 mm off it (DT271714).
  const [s0, s1] = [0.006, r * BOSS - 0.004];
  const across = [-1, -1, -0.55, 0, 0.55, 1, 1];
  for (let arm = 0; arm < 4; arm++) {
    const [dx, dy] = [Math.cos((arm * Math.PI) / 2 + Math.PI / 2), Math.sin((arm * Math.PI) / 2 + Math.PI / 2)];
    const point = (s: number, t: number, top: boolean): Vector3 => {
      const half = 0.013 + 0.006 * ((s - s0) / (s1 - s0)) ** 2;
      const [x, y] = [s * dx - t * half * dy, s * dy + t * half * dx];
      const k = Math.hypot(x, y) / r;
      const lift = top ? (Math.abs(t) === 1 ? 0.003 : 0.0035 + 0.0008 * (1 - t * t)) : -0.0005;
      return ch(x, y, height(k, Math.atan2(y, x), lobed) + lift);
    };
    const along = span(s0, s1, level === 'mid' ? 4 : 8);
    const bar = [...along.map((s) => across.map((t, c) => point(s, t, c > 0 && c < across.length - 1))), across.map((t) => point(s1, t, false))];
    sc.patch(bar, { flip: facing(bar, out, 2) });
  }
  // The rosette over the crossing, 24 mm across, in eight petals.
  const petals = Array.from({ length: 24 }, (_, i) => (2 * Math.PI * i) / 24);
  const rosette = [1, 0.95, 0.7, 0.45, 0.2, 0].map((k) =>
    petals.map((q) => {
      const lift = k >= 1 ? -0.0005 : 0.004 + 0.0035 * Math.sqrt(1 - k * k) * (0.85 + 0.15 * Math.cos(8 * q));
      return ch(0.012 * k * Math.cos(q), 0.012 * k * Math.sin(q), height(0, 0, lobed) + lift);
    }),
  );
  sc.patch(rosette, { wrap: true, flip: facing(rosette, out) });
  if (level === 'mid') return;
  // The roped ring round the boss's foot: a cord 7 mm thick, twisted every 8 mm.
  const ring = Array.from({ length: sides + 1 }, (_, i) => at(BOSS, (2 * Math.PI * i) / sides, 0.0025));
  sc.tube(ring, ring.map((_, i) => (i % 2 === 0 ? 0.0035 : 0.0028)), 6);
}
