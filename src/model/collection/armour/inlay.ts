/**
 * Bands and raised letters laid over a plate, following its surface (35739's peytral, DT271714): a band of scales across a plate however its grid
 * runs, standing a little off it between two cords, and a letter's strokes as flat-topped bars with bevelled sides.
 */
import { span } from './curve.js';
import { stepOn, surfaceAt } from './chart.js';
import type { Surface } from './chart.js';
import { SCALE_RUN } from './roles.js';
import type { Sculpt } from './sculpt.js';
import { Vector3 } from './vec.js';

/** Points along a path in the plate's (v, u), every `step` metres or so. */
function sample(surface: Surface, path: readonly (readonly [number, number])[], step: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const [v0, u0] = path[i] ?? [0, 0];
    const [v1, u1] = path[i + 1] ?? [0, 0];
    const n = Math.max(1, Math.ceil(surface(v0, u0).distanceTo(surface(v1, u1)) / step));
    for (const s of span(0, 1, n + 1).slice(i === 0 ? 0 : 1)) out.push([v0 + (v1 - v0) * s, u0 + (u1 - u0) * s]);
  }
  return out;
}

/**
 * A strip over the surface along `path` (the plate's (v, u)): its cross-section's points at `across` (metres from its middle line, in order) each
 * `lift(x)` off the surface; the rows run along the path. The patch faces `out`.
 */
function strip(sc: Sculpt, surface: Surface, out: (v: number, u: number) => Vector3, path: readonly (readonly [number, number])[], across: readonly number[], lift: (x: number) => number, step: number, role?: (i: number, j: number) => string | undefined, placeOf?: (s: number, j: number) => readonly [number, number]): void {
  const points = sample(surface, path, step);
  const rows: Vector3[][] = across.map(() => []);
  points.forEach(([v, u], k) => {
    const at = surfaceAt(surface, v, u, out(v, u));
    const [pv0, pu0] = points[Math.max(0, k - 1)] ?? [v, u];
    const [pv1, pu1] = points[Math.min(points.length - 1, k + 1)] ?? [v, u];
    const tangent = at.pv.clone().multiplyScalar(pv1 - pv0).addScaledVector(at.pu, pu1 - pu0).normalize();
    const side = new Vector3().crossVectors(at.n, tangent).normalize();
    across.forEach((x, j) => {
      const [dv, du] = stepOn(at.pv, at.pu, side.clone().multiplyScalar(x));
      const q = surfaceAt(surface, v + dv, u + du, out(v, u));
      rows[j]?.push(q.p.addScaledVector(q.n, lift(x)));
    });
  });
  // Facing out: the first cell's normal against the surface's.
  const [r0, r1] = [rows[0], rows[1]];
  const [v0, u0] = points[0] ?? [0, 0];
  const n0 = surfaceAt(surface, v0, u0, out(v0, u0)).n;
  const flip = r0 !== undefined && r1 !== undefined && r0.length > 1 && new Vector3().crossVectors((r0[1] ?? new Vector3()).clone().sub(r0[0] ?? new Vector3()), (r1[0] ?? new Vector3()).clone().sub(r0[0] ?? new Vector3())).dot(n0) < 0;
  // Along the strip, in metres from its start, on its middle line.
  const middle = rows[Math.floor(rows.length / 2)] ?? [];
  const dist = [0];
  for (let k = 1; k < middle.length; k++) dist.push((dist[k - 1] ?? 0) + (middle[k] ?? new Vector3()).distanceTo(middle[k - 1] ?? new Vector3()));
  sc.patch(rows, { flip, ...(role === undefined ? {} : { role }), ...(placeOf === undefined ? {} : { place: (i: number, j: number) => placeOf(dist[i] ?? 0, j) }) });
}

/** A band `width` metres wide along `path`, standing `lift` off the plate, etched as `role`, between two cords of radius `rope`. */
export function band(sc: Sculpt, surface: Surface, out: (v: number, u: number) => Vector3, path: readonly (readonly [number, number])[], width: number, lift: number, role: string, rope: number): void {
  const h = width / 2;
  // Its scales' tongues one every SCALE_RUN widths from its start, their round ends toward it.
  strip(sc, surface, out, path, [-h - 0.002, -h, -h / 2, 0, h / 2, h, h + 0.002], (x) => (Math.abs(x) > h + 1e-6 ? -0.001 : lift), 0.012, (_i, j) => (j === 0 || j === 5 ? undefined : role), (s, j) => [s / (SCALE_RUN * width), Math.min(1, Math.max(0, (j - 1) / 4))]);
  if (sc.far || rope <= 0) return;
  for (const x of [-h, h]) {
    const points = sample(surface, path, 0.012).map(([v, u]) => {
      const at = surfaceAt(surface, v, u, out(v, u));
      return { v, u, at };
    });
    const line = points.map(({ v, u, at }, k) => {
      const prev = points[Math.max(0, k - 1)] ?? { v, u };
      const next = points[Math.min(points.length - 1, k + 1)] ?? { v, u };
      const tangent = at.pv.clone().multiplyScalar(next.v - prev.v).addScaledVector(at.pu, next.u - prev.u).normalize();
      const side = new Vector3().crossVectors(at.n, tangent).normalize();
      const [dv, du] = stepOn(at.pv, at.pu, side.multiplyScalar(x));
      const q = surfaceAt(surface, v + dv, u + du, out(v, u));
      return q.p.addScaledVector(q.n, lift);
    });
    sc.tube(line, line.map(() => rope), 6);
  }
}

/** A raised bar along `path`: `width` across its foot, its flat top 0.8 of that, `lift` high, its ends closed. */
export function bar(sc: Sculpt, surface: Surface, out: (v: number, u: number) => Vector3, path: readonly (readonly [number, number])[], width: number, lift: number): void {
  const h = width / 2;
  const across = [-h, -0.8 * h, 0.8 * h, h];
  strip(sc, surface, out, path, across, (x) => (Math.abs(x) > 0.9 * h ? -0.0005 : lift), Math.max(0.003, width * 0.6));
  // The ends: each closed across its section.
  const points = sample(surface, path, Math.max(0.003, width * 0.6));
  for (const end of [0, points.length - 1]) {
    const [v, u] = points[end] ?? [0, 0];
    const [vn, un] = points[end === 0 ? 1 : end - 1] ?? [v, u];
    const at = surfaceAt(surface, v, u, out(v, u));
    const tangent = at.pv.clone().multiplyScalar(v - vn).addScaledVector(at.pu, u - un).normalize();
    const side = new Vector3().crossVectors(at.n, tangent).normalize();
    const section = across.map((x) => {
      const [dv, du] = stepOn(at.pv, at.pu, side.clone().multiplyScalar(x));
      const q = surfaceAt(surface, v + dv, u + du, out(v, u));
      return q.p.addScaledVector(q.n, Math.abs(x) > 0.9 * h ? -0.0005 : lift);
    });
    const [a, b, c, d] = section;
    if (a === undefined || b === undefined || c === undefined || d === undefined) continue;
    // Facing along the path's way out of it.
    const faces = new Vector3().crossVectors(b.clone().sub(a), d.clone().sub(a)).dot(tangent) > 0;
    sc.patch(
      [
        [a, b],
        [d, c],
      ],
      { flip: !faces },
    );
  }
}
