/** What a replayed visit must show, worked out from its samples alone (no page, no pictures). No imports: Node reads this file as it is. */

/** The state after one step of the page's clock. */
export interface Sample {
  readonly eye: readonly number[];
  readonly look: readonly number[];
  /** The door as the walk's collision has it and as the last frame drew it, in degrees. */
  readonly angle: number;
  readonly drawn: number;
  readonly grounded: boolean;
  /** The eye's exposure and the one it is settling to, in stops. */
  readonly stops: number;
  readonly target: number;
  /** What the eye multiplies red, green and blue by, to see the light round it as white. */
  readonly white: readonly number[];
  /** The crowd's state in one word, and its size; null when the page has none. */
  readonly crowd: string | null;
  readonly people: number;
}

export interface Check {
  readonly name: string;
  readonly value: number | string | null;
  readonly wants: string;
  readonly pass: boolean;
}

export const within = (name: string, value: number | null, least: number, most: number, unit = ''): Check =>
  ({ name, value: value === null ? null : Number(value.toPrecision(5)), wants: `${String(least)} to ${String(most)}${unit}`, pass: value !== null && value >= least && value <= most });

/** Seconds at which the eye passes `z` going in, between the two samples it lies between; sample i is taken at (i + 1) / hz. */
export function crossed(samples: readonly Sample[], hz: number, z: number): number | null {
  for (let i = 1; i < samples.length; i += 1) {
    const a = samples[i - 1]?.eye[2] ?? 0;
    const b = samples[i]?.eye[2] ?? 0;
    if (a > z && b <= z) return (i + (a - z) / (a - b)) / hz;
  }
  return null;
}

/** The farthest two runs of one walk stand apart at the same moment, in metres; `b` runs at `every` times the steps of `a`. */
export function apart(a: readonly Sample[], b: readonly Sample[], every = 1): number {
  let most = 0;
  a.forEach((s, i) => {
    const other = b[every * (i + 1) - 1];
    if (other) most = Math.max(most, Math.hypot(...s.eye.map((v, k) => v - (other.eye[k] ?? Number.NaN))));
  });
  return most;
}

/** The largest difference of exposure between two runs of one walk, in stops. */
export function stopsApart(a: readonly Sample[], b: readonly Sample[], every = 1): number {
  let most = 0;
  a.forEach((s, i) => {
    const other = b[every * (i + 1) - 1];
    if (other) most = Math.max(most, Math.abs(s.stops - other.stops));
  });
  return most;
}

/** How many of the samples two runs share show the crowd in the same state. */
export function crowdAgrees(a: readonly Sample[], b: readonly Sample[], every = 1): number {
  let same = 0;
  let all = 0;
  a.forEach((s, i) => {
    const other = b[every * (i + 1) - 1];
    if (!other) return;
    all += 1;
    if (s.crowd === other.crowd) same += 1;
  });
  return all === 0 ? 0 : same / all;
}

export function median(values: readonly number[]): number | null {
  const sorted = [...values].sort((a, b) => a - b);
  const at = Math.floor(sorted.length / 2);
  return sorted.length === 0 ? null : sorted.length % 2 ? (sorted[at] ?? 0) : ((sorted[at - 1] ?? 0) + (sorted[at] ?? 0)) / 2;
}

/** The value `share` of the way up the sorted list (nearest rank). */
export function percentile(values: readonly number[], share: number): number | null {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(share * sorted.length) - 1)] ?? null;
}

/**
 * How bright a picture shows its room beside the same picture seen by a settled eye: the middle one of the blocks' ratios, over the blocks the settled picture shows
 * neither near black nor near white.
 */
export function shownShare(now: readonly number[], settled: readonly number[]): number | null {
  return median(settled.flatMap((s, i) => (s > 0.03 && s < 0.6 ? [(now[i] ?? 0) / s] : [])));
}

type Shares = readonly { readonly after: number; readonly share: number }[];

/** The first moment the share is `wanted`, between the two it lies between; null when it never is. */
export function reaches(shares: Shares, wanted: number): number | null {
  for (const [i, { after, share }] of shares.entries()) {
    if (share < wanted) continue;
    const before = shares[i - 1];
    return before ? before.after + ((wanted - before.share) / (share - before.share)) * (after - before.after) : after;
  }
  return null;
}

/** How far the exposure falls back from the highest it has had, at most, in stops, over `samples`: what a visitor would see as the room dimming again. */
export function fallsBack(samples: readonly { readonly stops: number }[]): number {
  let highest = -Infinity, most = 0;
  for (const { stops } of samples) {
    highest = Math.max(highest, stops);
    most = Math.max(most, highest - stops);
  }
  return most;
}

/** The least share from the first that is `wanted` on; null when none is. */
export function leastAfter(shares: Shares, wanted: number): number | null {
  const from = shares.findIndex((s) => s.share >= wanted);
  return from < 0 ? null : Math.min(...shares.slice(from).map((s) => s.share));
}
