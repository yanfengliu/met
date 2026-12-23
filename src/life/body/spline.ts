/** Smooth curves through a table: monotone cubics, so a curve never swings past its own points. */
export interface Curl {
  readonly at: readonly number[];
  readonly value: readonly number[];
  readonly slope: readonly number[];
}

export function curl(at: readonly number[], value: readonly number[]): Curl {
  const n = at.length;
  const rise = (i: number): number => ((value[i + 1] ?? 0) - (value[i] ?? 0)) / ((at[i + 1] ?? 1) - (at[i] ?? 0));
  const slope = at.map((_, i) => {
    if (i === 0) return rise(0);
    if (i === n - 1) return rise(n - 2);
    const a = rise(i - 1), b = rise(i);
    if (a * b <= 0) return 0;
    const h0 = (at[i] ?? 0) - (at[i - 1] ?? 0), h1 = (at[i + 1] ?? 0) - (at[i] ?? 0);
    return (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b);
  });
  return { at, value, slope };
}

export function spline(c: Curl, s: number): number {
  const { at, value, slope } = c, n = at.length;
  let k = 0;
  while (k < n - 2 && (at[k + 1] ?? 0) < s) k++;
  const x0 = at[k] ?? 0, h = (at[k + 1] ?? 1) - x0, t = Math.min(1, Math.max(0, (s - x0) / h)), t2 = t * t, t3 = t2 * t;
  return (value[k] ?? 0) * (2 * t3 - 3 * t2 + 1) + (slope[k] ?? 0) * h * (t3 - 2 * t2 + t) + (value[k + 1] ?? 0) * (3 * t2 - 2 * t3) + (slope[k + 1] ?? 0) * h * (t3 - t2);
}
