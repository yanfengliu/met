/**
 * Lochner's close helmet's ornaments (23198, sfma29.151.2, the front photograph 151931 and the back one 157946): on a plain skull an etched
 * cartouche on each side in front, an oval medallion on the visor's left cheek, a cluster of breaths on its right, and the studs round the
 * nape. Each is laid on the shell through a chart (./chart.ts), so that it keeps its shape on the curved plate.
 */
import { chart, surfaceAt } from './chart.js';
import type { Chart } from './chart.js';
import { span } from './curve.js';
import { etched } from './roles.js';
import type { Sculpt } from './sculpt.js';
import { Vector3 } from './vec.js';

export interface HelmDeco {
  /**
   * Etched strips on the skull, each `[x0, y0, x1, y1, width]`: its ends as the front view shows them with the head square to it, x from the
   * keel, and its width over the plate.
   */
  readonly cartouches: readonly (readonly [number, number, number, number, number])[];
  /** The oval medallion on the visor: its middle at the visor plate's `[v, u]`, its width and height over the plate, its tilt (radians). */
  readonly medallion: readonly [number, number, number, number, number];
  /** The breaths through the visor: `[v, u, radius]` on the visor plate. */
  readonly breaths: readonly (readonly [number, number, number])[];
  /** Round-headed studs on the skull behind: `[x, y, radius]` as the back view shows them, x from the middle, positive to the figure's left. */
  readonly studs: readonly (readonly [number, number, number])[];
  /** The plume holder down the middle behind, from the comb's end: its foot and top and its width. */
  readonly plume: readonly [number, number, number];
}

/** A surface round the head: its point at height y and the azimuth u from the front (positive to the figure's left). */
export type Shell = (y: number, u: number) => Vector3;

/** The azimuth at height `y` where the shell stands `x` from the keel in the front view (from the middle behind, if `back`). */
export function azimuthAt(shell: Shell, y: number, x: number, back = false): number {
  let lo = back ? Math.PI / 2 : 0;
  let hi = back ? Math.PI : Math.PI / 2;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2;
    // In front x grows with the azimuth, behind it shrinks.
    if (shell(y, mid).x < Math.abs(x) !== back) lo = mid;
    else hi = mid;
  }
  return ((x < 0 ? -1 : 1) * (lo + hi)) / 2;
}

/** Away from the head's axis at the shell's point p. */
const outward = (p: Vector3): Vector3 => new Vector3(p.x, 0, p.z).normalize();

/** The chart of the shell round its point at (y, a), and the surface's normal there. */
function chartAt(shell: Shell, y: number, a: number): { ch: Chart; out: Vector3 } {
  const { n } = surfaceAt(shell, y, a, outward(shell(y, a)));
  return { ch: chart(shell, y, a, n), out: n };
}

/** Whether a patch's rows face against `out`, and so are to be flipped. */
function against(rows: readonly (readonly Vector3[])[], out: Vector3): boolean {
  const [p0, p1, q0] = [rows[0]?.[0], rows[0]?.[1], rows[1]?.[0]];
  if (p0 === undefined || p1 === undefined || q0 === undefined) return false;
  return new Vector3().subVectors(p1, p0).cross(new Vector3().subVectors(q0, p0)).dot(out) < 0;
}

/**
 * An etched strip on the skull between two points of the front view (of the back view, if `back`), standing a hair off it (and arched `arch`
 * high across), its edges and ends sunk under the plate.
 */
function strip(sc: Sculpt, shell: Shell, ends: readonly [number, number, number, number, number], name: string, back = false, arch = 0): void {
  const [x0, y0, x1, y1, width] = ends;
  const [ym, xm] = [(y0 + y1) / 2, (x0 + x1) / 2];
  const { ch, out } = chartAt(shell, ym, azimuthAt(shell, ym, xm, back));
  // Each end taken onto the chart's plane.
  const c = ch(0, 0);
  const e = 1e-3;
  const ax = ch(e, 0).sub(c).divideScalar(e);
  const ay = ch(0, e).sub(c).divideScalar(e);
  const local = (x: number, y: number): readonly [number, number] => {
    const p = shell(y, azimuthAt(shell, y, x, back)).sub(c);
    return [p.dot(ax) / ax.lengthSq(), p.dot(ay) / ay.lengthSq()];
  };
  const [sx, sy] = local(x0, y0);
  const [tx, ty] = local(x1, y1);
  const length = Math.hypot(tx - sx, ty - sy);
  const [dx, dy] = [(tx - sx) / length, (ty - sy) / length];
  const half = width / 2;
  const SINK = 0.0015;
  const along = [-SINK, ...span(0, length, Math.max(3, Math.ceil(length / 0.006) + 1)), length + SINK];
  const across = [-half - SINK, -half, -half / 2, 0, half / 2, half, half + SINK];
  const lift = (s: number, t: number): number => (s < 0 || s > length || Math.abs(t) > half + 1e-9 ? -SINK : 0.0007 + arch * (1 - (t / half) ** 2));
  const rows = along.map((s) => across.map((t) => ch(sx + s * dx - t * dy, sy + s * dy + t * dx, lift(s, t))));
  const inside = (i: number, j: number): boolean => i >= 1 && i < across.length - 2 && j >= 1 && j < along.length - 2;
  sc.patch(rows, { flip: against(rows, out), role: (i, j) => (inside(i, j) ? etched(name) : undefined) });
}

/** The skull's ornaments on the bowl's surface: the cartouches in front and the studs behind. */
export function skullDeco(sc: Sculpt, shell: Shell, deco: HelmDeco): void {
  if (sc.level === 'far') return;
  for (const ends of deco.cartouches) strip(sc, shell, ends, 'helmet cartouche');
  // The plume holder: a tube half sunk in the skull down the middle behind, its ground worked.
  const [foot, top, width] = deco.plume;
  strip(sc, shell, [0, top, 0, foot, width], 'plume holder', true, width * 0.3);
  for (const [x, y, r] of deco.studs) {
    const a = azimuthAt(shell, y, x, true);
    const { p, n } = surfaceAt(shell, y, a, outward(shell(y, a)));
    sc.stud(p, n, r, r * 0.55, 10);
  }
}

/** The oval medallion on the visor's face at (y, a): a narrow, low border round a field of fine etching, a uniform darker grey from 1 m (151931,
 * DT271714). */
function medallion(sc: Sculpt, shell: Shell, y: number, a: number, m: readonly [number, number, number, number, number]): void {
  const [, , w, h, tilt] = m;
  const { ch, out } = chartAt(shell, y, a);
  const [rx, ry] = [w / 2, h / 2];
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  const at = (gx: number, gy: number, lift: number): Vector3 => {
    const [ex, ey] = [rx * gx, ry * gy];
    return ch(ex * c - ey * s, ex * s + ey * c, lift);
  };
  // The border: a narrow plain ring standing 0.8 mm off the plate, sunk under it outside.
  const qs = span(0, 2 * Math.PI, sc.level === 'mid' ? 33 : 49).slice(0, -1);
  const ring = [
    [1.05, -0.0006],
    [1, 0.0006],
    [0.97, 0.0008],
    [0.94, 0.0008],
    [0.91, 0.0005],
  ] as const;
  const border = ring.map(([k, lift]) => qs.map((q) => at(k * Math.cos(q), k * Math.sin(q), lift)));
  sc.patch(border, { wrap: true, flip: against(border, out) });
  // The field: a grid over the oval, its cells kept within the border, etched; its ragged edge lies under the border.
  const [n, k] = sc.level === 'mid' ? [8, 10] : [14, 18];
  const grid = span(-1, 1, k + 1).map((gy) => span(-1, 1, n + 1).map((gx) => at(gx, gy, 0.0003)));
  sc.patch(grid, {
    flip: against(grid, out),
    // The field at a quarter of its scale on the plates: scrolls 2.4 cm across, so that the whole reads as one darker grey from a metre.
    period: 0.024,
    role: (i, j) => (Math.hypot(-1 + (2 * (i + 0.5)) / n, -1 + (2 * (j + 0.5)) / k) < 0.93 ? etched('visor medallion', 'field') : null),
  });
}

/**
 * The visor's ornaments on its face (`shell`): the medallion and the breaths, placed by the visor plate's (v, u) through `at`; `hole` cuts a
 * breath.
 */
export function visorDeco(sc: Sculpt, shell: Shell, deco: HelmDeco, at: (v: number, u: number) => [number, number], hole: (y: number, a: number, r: number) => void): void {
  if (sc.level === 'far') return;
  const [v, u] = deco.medallion;
  const [y, a] = at(v, u);
  medallion(sc, shell, y, a, deco.medallion);
  for (const [bv, bu, r] of deco.breaths) {
    const [by, ba] = at(bv, bu);
    hole(by, ba, r);
  }
}
