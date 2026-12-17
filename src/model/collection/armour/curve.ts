/**
 * Small numeric helpers of the armour kit: monotone cubic interpolation through keys (no overshoot, so a radius never dips between two keys),
 * sample lists and the usual clamps. Pure functions of their arguments.
 */

export const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x));
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const smooth = (u: number): number => {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
};
/** 0 below `a`, 1 above `b`, smooth between. */
export const step = (a: number, b: number, x: number): number => smooth((x - a) / (b - a));
/** A bump: 1 at `centre`, 0 beyond `half` either side, smooth. */
export const bump = (x: number, centre: number, half: number): number => smooth(1 - Math.abs(x - centre) / half);
export const DEG = Math.PI / 180;

/** `n` + 1 values from `a` to `b`, evenly. */
export function span(a: number, b: number, n: number): number[] {
  return Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
}

/** Sorted, with values nearer than `eps` merged. */
export function sortedUnique(values: readonly number[], eps = 1e-6): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const out: number[] = [];
  for (const v of sorted) if (out.length === 0 || v - (out.at(-1) ?? 0) > eps) out.push(v);
  return out;
}

/**
 * A function through `keys` ([x, y] pairs, x ascending): monotone cubic Hermite (Fritsch and Carlson), flat beyond its ends.
 * Between two keys it never leaves their range, and at a key between a rise and a fall its slope is zero.
 */
export function curve(keys: readonly (readonly [number, number])[]): (x: number) => number {
  const n = keys.length;
  const xs = keys.map((k) => k[0]);
  const ys = keys.map((k) => k[1]);
  if (n === 0) return () => 0;
  if (n === 1) return () => ys[0] ?? 0;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push(((ys[i + 1] ?? 0) - (ys[i] ?? 0)) / Math.max(1e-12, (xs[i + 1] ?? 0) - (xs[i] ?? 0)));
  const m: number[] = new Array<number>(n).fill(0);
  m[0] = d[0] ?? 0;
  m[n - 1] = d[n - 2] ?? 0;
  for (let i = 1; i < n - 1; i++) {
    const a = d[i - 1] ?? 0;
    const b = d[i] ?? 0;
    if (a * b <= 0) m[i] = 0;
    else {
      const h0 = (xs[i] ?? 0) - (xs[i - 1] ?? 0);
      const h1 = (xs[i + 1] ?? 0) - (xs[i] ?? 0);
      const w1 = 2 * h1 + h0;
      const w2 = h1 + 2 * h0;
      m[i] = (w1 + w2) / (w1 / a + w2 / b);
    }
  }
  return (x: number): number => {
    if (x <= (xs[0] ?? 0)) return ys[0] ?? 0;
    if (x >= (xs[n - 1] ?? 0)) return ys[n - 1] ?? 0;
    let i = 0;
    while (i < n - 2 && x > (xs[i + 1] ?? 0)) i++;
    const x0 = xs[i] ?? 0;
    const h = (xs[i + 1] ?? 0) - x0;
    const t = (x - x0) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * (ys[i] ?? 0) + (t3 - 2 * t2 + t) * h * (m[i] ?? 0) + (-2 * t3 + 3 * t2) * (ys[i + 1] ?? 0) + (t3 - t2) * h * (m[i + 1] ?? 0);
  };
}

/** One `curve` per column of a table whose first column is x: `rows[k] = [x, a, b, ...]` gives `(x) => [a(x), b(x), ...]`. */
export function curves(rows: readonly (readonly number[])[]): (x: number) => number[] {
  const width = Math.max(0, (rows[0]?.length ?? 1) - 1);
  const fs = Array.from({ length: width }, (_, c) => curve(rows.map((r) => [r[0] ?? 0, r[c + 1] ?? 0] as const)));
  return (x: number) => fs.map((f) => f(x));
}
