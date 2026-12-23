/**
 * The windows and skylights as sources, for the light bake. From afar a window is a small and very bright thing: of a probe's even rays one meets it or none does, and since
 * all probes send theirs the same ways, whole stretches of a wall would lie in its light and others beside them in the dark. So a probe also aims rays at every window that it
 * sees, through the glass at whatever lies behind, and each ray, even or aimed, counts by how likely it was to be sent there at all (Veach's power heuristic, as in
 * ./pane-light.ts). A ray that passes several windows belongs to the first of them that was aimed at. No imports at run time.
 */
import type { Random } from './random.js';
import type { Tracer, TriangleSet } from './tracer.js';

/** Rays aimed at a window, and the first few that must find it before the others are sent. */
const AIMED = 16;
const PILOTS = 4;
/** A window that as many even rays as this would meet is left to them. */
const PLENTY = 12;
/** A window that could bring less than this, in the units of the field, is left to chance as well; `DAY` is about how bright a window is. */
const FAINT = 2e-4;
const DAY = 2;
/** Panes are parts of one window where they face within ten degrees of each other, less than `STEP` before or behind, and no further apart than `GAP`. */
const TURN = 0.985;
const STEP = 0.35;
const GAP = 1;

interface Pane { readonly triangle: number; readonly area: number; readonly normal: readonly [number, number, number]; readonly min: readonly number[]; readonly max: readonly number[] }
interface Window { readonly centre: readonly [number, number, number]; readonly area: number; readonly panes: readonly Pane[]; /** The area of its panes up to and with each. */ readonly upTo: readonly number[] }

const dot = (a: readonly number[], b: readonly number[]): number => (a[0] ?? 0) * (b[0] ?? 0) + (a[1] ?? 0) * (b[1] ?? 0) + (a[2] ?? 0) * (b[2] ?? 0);

export class WindowLight {
  /** The window that the last ray belongs to, or -1, and how many aimed rays to a steradian go its way; `note` finds both. */
  owner = -1;
  density = 0;
  readonly windows: readonly Window[];
  private readonly tracer: Tracer;
  private readonly triangles: Float32Array;
  private readonly paneOf = new Map<number, readonly [window: number, pane: Pane]>();
  /** The windows the probe in hand aims at, and how many. */
  private readonly aimed: Uint8Array;
  private aims = 0;
  /** Even rays to a steradian. */
  private readonly even: number;
  private readonly at = new Float64Array(3);

  /** `kinds` marks the triangles of glazing. */
  constructor(tracer: Tracer, set: TriangleSet, kinds: ReadonlySet<number>, rays: number) {
    this.tracer = tracer;
    this.triangles = set.triangles;
    this.even = rays / (4 * Math.PI);
    const panes: Pane[] = [];
    set.words.forEach((word, i) => {
      if (!kinds.has(word >>> 24)) return;
      const [x, y, z, ax, ay, az, bx, by, bz] = Array.from(set.triangles.subarray(9 * i, 9 * i + 9)) as [number, number, number, number, number, number, number, number, number];
      const n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx] as const;
      const twice = Math.hypot(...n);
      if (twice < 2e-4) return;
      const corners = [[x, y, z], [x + ax, y + ay, z + az], [x + bx, y + by, z + bz]];
      const reach = (pick: (...v: number[]) => number): number[] => [0, 1, 2].map((k) => pick(...corners.map((c) => c[k] ?? 0)));
      panes.push({ triangle: i, area: twice / 2, normal: [n[0] / twice, n[1] / twice, n[2] / twice], min: reach(Math.min), max: reach(Math.max) });
    });
    const parent = panes.map((_, i) => i);
    const root = (i: number): number => {
      let r = i;
      while (parent[r] !== r) r = parent[r] ?? r;
      return r;
    };
    panes.forEach((p, i) => {
      for (let j = 0; j < i; j += 1) {
        const q = panes[j];
        if (q === undefined || Math.abs(dot(p.normal, q.normal)) < TURN || p.min.some((v, k) => v > (q.max[k] ?? 0) + GAP || (p.max[k] ?? 0) < (q.min[k] ?? 0) - GAP)) continue;
        const between = p.min.map((v, k) => (v + (p.max[k] ?? 0) - (q.min[k] ?? 0) - (q.max[k] ?? 0)) / 2);
        if (Math.abs(dot(p.normal, between)) < STEP) parent[root(i)] = root(j);
      }
    });
    const groups = new Map<number, Pane[]>();
    panes.forEach((p, i) => { groups.set(root(i), [...(groups.get(root(i)) ?? []), p]); });
    this.windows = [...groups.values()].map((own, n): Window => {
      const upTo: number[] = [];
      const centre: [number, number, number] = [0, 0, 0];
      let area = 0;
      for (const p of own) {
        this.paneOf.set(p.triangle, [n, p]);
        area += p.area;
        upTo.push(area);
        for (const k of [0, 1, 2] as const) centre[k] += (((p.min[k] ?? 0) + (p.max[k] ?? 0)) / 2) * p.area;
      }
      return { centre: [centre[0] / area, centre[1] / area, centre[2] / area], area, panes: own, upTo };
    });
    this.aimed = new Uint8Array(this.windows.length);
  }

  /** Aims at the windows that (x, y, z) sees: `shoot` sends each ray, and asks `note` and `share` what it counts for; null only finds the windows, the same for the same `random`. */
  aim(x: number, y: number, z: number, random: Random, shoot: ((window: number, dx: number, dy: number, dz: number) => void) | null): void {
    this.rest();
    const turn = [random.next(), random.next(), random.next()] as const;
    const way = (w: Window, k: number, go: (dx: number, dy: number, dz: number, d: number) => boolean): boolean => {
      this.place(w, (k + turn[0]) / AIMED, (turn[1] + (k + 1) * 0.7548776662466927) % 1, (turn[2] + (k + 1) * 0.5698402909980532) % 1);
      const [vx, vy, vz] = [(this.at[0] ?? 0) - x, (this.at[1] ?? 0) - y, (this.at[2] ?? 0) - z];
      const d = Math.max(1e-3, Math.hypot(vx, vy, vz));
      return go(vx / d, vy / d, vz / d, d);
    };
    this.windows.forEach((w, n) => {
      const away = Math.max(1e-6, (w.centre[0] - x) ** 2 + (w.centre[1] - y) ** 2 + (w.centre[2] - z) ** 2);
      if ((w.area / away) * this.even > PLENTY || (DAY * w.area) / (4 * Math.PI * away) < FAINT) return;
      for (let k = 0; k < PILOTS; k += 1) {
        if (!way(w, Math.floor(((k + 0.5) * AIMED) / PILOTS), (dx, dy, dz, d) => this.tracer.clear(x, y, z, dx, dy, dz, d - 5e-3))) continue;
        this.aimed[n] = 1;
        this.aims += 1;
        break;
      }
    });
    if (shoot === null) return;
    this.windows.forEach((w, n) => {
      if (this.aimed[n] !== 1) return;
      for (let k = 0; k < AIMED; k += 1) way(w, k, (dx, dy, dz) => { shoot(n, dx, dy, dz); return true; });
    });
  }

  /** Aims at none of them: every ray that passes one counts in full. */
  rest(): void {
    this.aimed.fill(0);
    this.aims = 0;
    this.owner = -1;
    this.density = 0;
  }

  /** Right after the tracer's `first` along (dx, dy, dz): which window the ray belongs to. */
  note(dx: number, dy: number, dz: number): void {
    this.owner = -1;
    this.density = 0;
    if (this.aims === 0) return;
    let first = Infinity;
    this.tracer.passed((i, t) => {
      const n = this.paneOf.get(i)?.[0] ?? -1;
      if (n === -1 || this.aimed[n] !== 1 || t >= first) return;
      first = t;
      this.owner = n;
    });
    if (this.owner === -1) return;
    const area = this.windows[this.owner]?.area ?? 1;
    // Every crossing of the window is a place on it that would have sent a ray this way.
    this.tracer.passed((i, t) => {
      const own = this.paneOf.get(i);
      if (own?.[0] === this.owner) this.density += (AIMED * t * t) / (Math.max(1e-3, Math.abs(dot(own[1].normal, [dx, dy, dz]))) * area);
    });
  }

  /** What part of the mean over all directions the ray last noted is: an `even` one, or one that `aim` sent at the window that owns it. */
  share(even: boolean): number {
    return (even ? this.even : this.density) / (4 * Math.PI * (this.even * this.even + this.density * this.density));
  }

  /** A place on the window, `s` of its area along its panes. */
  private place(w: Window, s: number, u0: number, v0: number): void {
    const want = s * w.area;
    let [low, high] = [0, w.panes.length - 1];
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((w.upTo[middle] ?? 0) < want) low = middle + 1;
      else high = middle;
    }
    const o = 9 * (w.panes[low]?.triangle ?? 0);
    const [u, v] = u0 + v0 > 1 ? [1 - u0, 1 - v0] : [u0, v0];
    for (let k = 0; k < 3; k += 1) this.at[k] = (this.triangles[o + k] ?? 0) + u * (this.triangles[o + 3 + k] ?? 0) + v * (this.triangles[o + 6 + k] ?? 0);
  }
}
