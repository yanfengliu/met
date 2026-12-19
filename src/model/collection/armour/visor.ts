/**
 * The visor's upper plate of a close helmet whose sight is cut between two plates, as Kunz Lochner's (sfma29.151.2, 151931 and DT271714): over
 * the skull from the sight to its own upper edge, which rises from the pivots at the temples to a point at the comb's foot. A band along the
 * sight, one down the keel and one under the upper edge, plain between, and a round hole either side. Its columns are laid out by their
 * distance from the keel as the front photograph sees it, so that the keel's band keeps its width from the sight to the point and the upper
 * edge follows the photograph's heights.
 */
import { Vector3 } from './vec.js';

import { curve } from './curve.js';
import { plate, ringNormal, ringPoint } from './loft.js';
import type { Loft } from './loft.js';
import type { Sculpt } from './sculpt.js';

export interface UpperVisor {
  /** The upper edge's height at distances from the keel, `[x, y]`, from its point at the comb (x 0) round to the pivot. */
  readonly edge: readonly (readonly [number, number])[];
  /** The bands' widths: along the sight, across the keel (the whole band) and under the upper edge. */
  readonly bands: readonly [number, number, number];
  /** A round hole either side of the keel: its distance from the keel, its height and its radius. */
  readonly holes?: readonly [number, number, number];
}

/** How far the plate stands off the shell: as far as the lower plate's face, so that the two meet flush across the sight. */
const OFF = 0.0045;
/** The share of the columns, each side of the keel, that the keel's band takes. */
const K = 0.12;
/** The rows' shares at the lower band's top and the upper band's foot. */
const LOW = 0.14;
const HIGH = 0.86;

/**
 * Adds the upper plate on `shell` from `base` (the sight's top) to its upper edge, round to the azimuth `reach` either side; `band` is the
 * etched role or undefined.
 */
export function upperVisor(sc: Sculpt, shell: Loft, base: number, reach: number, up: UpperVisor, band: string | undefined): void {
  const edge = curve(up.edge);
  const [lowBand, keelBand, highBand] = up.bands;
  // The azimuth at height y where the plate's face stands x from the keel, as the front photograph sees it.
  const azimuth = (y: number, x: number): number => {
    const ring = shell.ring(y);
    let lo = 0;
    let hi = reach;
    for (let k = 0; k < 18; k++) {
      const mid = (lo + hi) / 2;
      if (ringPoint(ring, mid, OFF).x < x) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  const xOf = (m: number, y: number): number => {
    const half = keelBand / 2;
    if (m <= K) return (m / K) * half;
    return half + ((m - K) / (1 - K)) * (ringPoint(shell.ring(y), reach, OFF).x - half);
  };
  const height = (v: number, top: number): number => {
    if (v <= LOW) return base + (v / LOW) * lowBand;
    if (v >= HIGH) return top - highBand + ((v - HIGH) / (1 - HIGH)) * highBand;
    return base + lowBand + ((v - LOW) / (HIGH - LOW)) * (top - highBand - base - lowBand);
  };
  const at = (v: number, u: number): [number, number] => {
    const m = Math.min(1, Math.abs(u));
    // The column's distance from the keel depends a little on the height, and the height on that distance: twice round settles it.
    let x = xOf(m, base + 0.03);
    let y = height(v, edge(x));
    x = xOf(m, y);
    y = height(v, edge(x));
    return [y, Math.sign(u) * (m >= 1 ? reach : azimuth(y, x))];
  };
  plate(sc, {
    loft: shell,
    ts: [0, LOW / 2, LOW, 0.3, 0.5, 0.7, HIGH, (HIGH + 1) / 2, 1],
    as: [-1, -0.85, -0.7, -0.56, -0.43, -0.32, -0.22, -K, -K / 2, 0, K / 2, K, 0.22, 0.32, 0.43, 0.56, 0.7, 0.85, 1],
    warp: at,
    off: OFF,
    role: (v, u) => (band !== undefined && (v < LOW || v > HIGH || Math.abs(u) < K) ? band : undefined),
    edge: 0.005,
    edges: 'se',
    roll: 0.0012,
    farRows: 3,
    farColumns: 7,
  });
  const holes = up.holes;
  if (holes === undefined || sc.level === 'far') return;
  const [hx, hy, r] = holes;
  for (const side of [1, -1]) {
    const a = side * azimuth(hy, hx);
    const ring = shell.ring(hy);
    const c = ringPoint(ring, a, OFF + 0.0007);
    const n = ringNormal(ring, a);
    const across = new Vector3().crossVectors(n, new Vector3(0, 1, 0)).normalize();
    const upward = new Vector3().crossVectors(across, n);
    sc.as('void', () => {
      sc.polygon(Array.from({ length: 8 }, (_, k) => (k / 8) * 2 * Math.PI).map((t) => c.clone().addScaledVector(across, r * Math.cos(t)).addScaledVector(upward, r * Math.sin(t))));
    });
  }
}
