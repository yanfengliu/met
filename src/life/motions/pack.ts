/** Turns in few bytes: four for each, the largest of its four numbers left out and the others kept to a thousandth. */

const SPAN = Math.SQRT1_2;

export function packTurn(q: readonly number[]): number {
  const l = Math.hypot(...q) || 1;
  let big = 0;
  for (let c = 1; c < 4; c++) if (Math.abs(q[c] ?? 0) > Math.abs(q[big] ?? 0)) big = c;
  const sign = (q[big] ?? 1) < 0 ? -1 : 1;
  let out = big;
  for (let c = 0; c < 4; c++) if (c !== big) out = out * 1024 + Math.round((((sign * (q[c] ?? 0)) / l / SPAN) * 0.5 + 0.5) * 1023);
  return out;
}

export function unpackTurn(v: number, out: Float32Array, at: number): void {
  const big = Math.floor(v / 1073741824);
  let rest = v % 1073741824, sum = 0;
  for (let c = 3; c >= 0; c--) {
    if (c === big) continue;
    const n = ((rest % 1024) / 1023 - 0.5) * 2 * SPAN;
    rest = Math.floor(rest / 1024);
    out[at + c] = n;
    sum += n * n;
  }
  out[at + big] = Math.sqrt(Math.max(0, 1 - sum));
}
