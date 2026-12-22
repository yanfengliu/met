/** A length of drapery carried on two edges. The direction at each station
 * is the outside of the material, which can turn from the figure's front,
 * over the crest of a shoulder and down the back in the same strip. */
import { shell, TAU } from './carve.js';
import type { Out } from './out.js';
import { clamp, dot, lerp, mad, norm, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

// Two edges in mm, the direction of lift, the arch and the half thickness.
export type Drapery = readonly [number, number, number, number, number, number, number, number, number, number, number];

interface Folds {
  /** Distance across the cloth in [0,1] and distance along it in stations. */
  readonly fold: (u: number, s: number) => number;
  readonly shift?: (p: V3, u: number, s: number) => V3;
  readonly sides?: readonly [number, number];
  readonly density?: number;
  /** Columns on the exposed face of a distant strip with its back
   * pressed against the figure. The section remains closed. */
  readonly faceSteps?: number;
  /** Preserve the direction across tighter ridges in the distant mesh. */
  readonly ridgeNormals?: boolean;
  /** The end rises or dips across its width. Keep both lips at the same station. */
  readonly shapedHem?: boolean;
  /** Roll a hanging lip cut in the XY plane. The depth is relative to the cloth thickness. */
  readonly rolledLip?: number;
  /** Use when the leading edge lies to the viewer’s left on a descending fold. */
  readonly reverse?: boolean;
}

export function drape(o: Out, rows: readonly Drapery[], cut: Folds): void {
  const { sides = [28, 80], density = 3 } = cut;
  const end = rows.length - 1, steps = end * (o.far ? 1 : density);
  const frames = Array.from({ length: steps + 1 }, (_, j) => {
    const s = j * end / steps;
    // A uniform cubic B-spline here, allowing a little give even at a
    // turning point. A monotone cubic made a kink in broad hanging folds.
    const i = Math.floor(s), t = s - i, q = 1 - t;
    const v = (c: number): number => {
      const at = (k: number): number => rows[clamp(i + k, 0, end)]?.[c] ?? 0;
      return (at(-1) * q ** 3 + at(0) * (4 + (3 * t - 6) * t ** 2)
        + at(1) * (4 + (3 * q - 6) * q ** 2) + at(2) * t ** 3) / 6;
    };
    const a: V3 = [v(0), v(1), v(2)], b: V3 = [v(3), v(4), v(5)];
    return { s, a, b, axis: norm([v(6), v(7), v(8)]), high: v(9), radius: v(10) };
  });
  const sample = (angle: number, t: number): V3 => {
    const frame = frames[Math.round(t * steps)];
    if (!frame) throw new Error('Drape station missing');
    const { s, a, b, axis, high, radius } = frame;
    const u = .5 + (cut.reverse ? -.5 : .5) * Math.sin(angle), h = Math.cos(angle);
    const fade = smooth(0, 1, Math.min(s, end - s));
    const lift = high * 4 * u * (1 - u) + cut.fold(u, s);
    const p = mad(lerp(a, b, u), axis, radius * h + fade * lift);
    return cut.shift ? cut.shift(p, u, s) : p;
  };
  const count = o.far ? sides[0] : sides[1];
  if (cut.shapedHem) {
    if (count % 2) throw new Error('A shaped hem needs paired front and back samples');
    const first = o.grid(count, steps + 1, (i, j) => sample(i * TAU / count, j / steps), { wrap: true });
    hem(o, first, count, false);
    hem(o, first + steps * count, count, true, cut.rolledLip);
  } else if (o.far && cut.ridgeNormals) {
    const front = cut.faceSteps;
    const angle = (a: number): number => {
      if (!front) return a;
      const i = a * count / TAU;
      if (i > front) return Math.PI * (.5 + (i - front) / (count - front));
      const v = 2 * i / front - 1;
      // Spend more samples across the wide middle of the arch where the
      // folds split. A little clustering at each outer edge keeps it round.
      return .34 * v * Math.PI / 2 + .66 * Math.asin(clamp(v, -1, 1));
    };
    const first = o.vertexCount;
    shell(o, count, steps, (a, t) => sample(angle(a), t));
    // On a narrow pleat the average across both adjacent facets can be
    // almost flat. Project that normal away from the actual tangent at
    // each column, preserving the broad turn along the length of the cloth.
    const delta = TAU * .21 / count;
    for (let i = 0; i < count; i++) {
      const a = angle(i * TAU / count);
      const face = smooth(.1, .48, Math.cos(a));
      if (face === 0) continue;
      for (let j = 1; j < steps; j++) {
        const k = (first + j * count + i) * 3, t = j / steps;
        const n: V3 = [o.nor[k] ?? 0, o.nor[k + 1] ?? 0, o.nor[k + 2] ?? 0];
        const u = norm(sub(sample(a + delta, t), sample(a - delta, t)));
        const d = clamp(dot(n, u), -.82, .82);
        const q = norm(mad(n, u, -.91 * d * face));
        for (let l = 0; l < 3; l++) o.nor[k + l] = Math.fround(q[l] ?? 0);
      }
    }
  } else shell(o, count, steps, sample);
}

/** Close each strip across the thickness. A fan from the average of a
 * scalloped rim would cut the cloth and turn parts of it inside out. */
function hem(o: Out, first: number, count: number, end: boolean, turn?: number): void {
  const n = Math.floor(count / 4);
  const at = (i: number): V3 => {
    const p = (first + (i + count) % count) * 3;
    return [o.pos[p] ?? 0, o.pos[p + 1] ?? 0, o.pos[p + 2] ?? 0];
  };
  if (turn) {
    if (4 * n !== count) throw new Error('The front and back of a rolled hem must meet');
    // The rim turns in an ellipse toward its underside. Taper its
    // radius with the actual width so the last angular station at
    // either edge closes in one point without a pinched end.
    const steps = o.far ? 2 : 6;
    o.grid(2 * n + 1, steps + 1, (i, j) => {
      const f = at(i - n), b = at(3 * n - i);
      if (!j || i === 0 || i === 2 * n) return f;
      if (j === steps) return b;
      const a = j * Math.PI / steps;
      const p = lerp(f, b, .5 - .5 * Math.cos(a));
      return [p[0], p[1] - turn * Math.abs(f[2] - b[2]) * Math.sin(a), p[2]];
    });
    return;
  }
  for (let i = -n; i < n; i++) {
    const indices = [i, i + 1, count / 2 - i - 1, count / 2 - i].map(k => (k + count) % count);
    const panel = [...new Set(indices)].map(at);
    o.polygon(end ? panel : panel.reverse());
  }
}
