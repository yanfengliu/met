/**
 * The laylights as sources, for the light bake. A probe's even rays meet a pane that is small and far, as a dome's eye is over a hall's floor, once or not at all, and the
 * floor would show each probe's luck as a stain. So a probe also aims a few rays at every such pane, and each ray, even or aimed, counts by how likely it was to be
 * sent there at all (Veach's power heuristic, which leaves next to nothing to the lucky even ones), so that no light counts twice. No imports at run time.
 */
import type { Tracer, TriangleSet } from './tracer.js';

/** Rays aimed at a pane, and the first few of them that must find it before the others are sent. */
const AIMED = 16;
const PILOTS = 4;
/** A pane that as many even rays as this would meet is left to them. */
const PLENTY = 12;
/** A pane that could bring less than this, in the units of the field, is left to chance as well. */
const FAINT = 1e-4;

interface Pane {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly area: number;
  readonly glow: readonly [number, number, number];
  /** Places spread evenly over it: x, y, z and the way it faces there. */
  readonly places: Float32Array;
}

export class PaneLight {
  private readonly tracer: Tracer;
  private readonly panes: readonly Pane[];
  private readonly paneOf = new Map<number, number>();
  /** The panes the probe in hand has aimed at. */
  private readonly aimed: Uint8Array;
  /** Even rays to a steradian. */
  private readonly even: number;

  /** `kind` marks the laylights' triangles, and `glow` reads a channel of what one sends out from its word. */
  constructor(tracer: Tracer, set: TriangleSet, kind: number, glow: (word: number, shift: number) => number, rays: number) {
    this.tracer = tracer;
    this.even = rays / (4 * Math.PI);
    // Triangles that share a corner are one pane.
    const parent = new Map<number, number>();
    const root = (i: number): number => {
      let r = i;
      while (parent.get(r) !== r) r = parent.get(r) ?? r;
      return r;
    };
    const corners = new Map<string, number>();
    const at = (i: number, k: number): readonly [number, number, number] => {
      const o = 9 * i;
      const [x, y, z] = [set.triangles[o] ?? 0, set.triangles[o + 1] ?? 0, set.triangles[o + 2] ?? 0];
      return k === 0 ? [x, y, z] : [x + (set.triangles[o + 3 * k] ?? 0), y + (set.triangles[o + 3 * k + 1] ?? 0), z + (set.triangles[o + 3 * k + 2] ?? 0)];
    };
    set.words.forEach((word, i) => {
      if (word >>> 24 !== kind) return;
      parent.set(i, i);
      for (let k = 0; k < 3; k += 1) {
        const key = at(i, k).map((v) => Math.round(v * 1000)).join();
        const other = corners.get(key);
        if (other === undefined) corners.set(key, i);
        else parent.set(root(i), root(other));
      }
    });
    const pieces = new Map<number, number[]>();
    for (const i of parent.keys()) {
      const r = root(i);
      const list = pieces.get(r);
      if (list === undefined) pieces.set(r, [i]);
      else list.push(i);
    }
    this.panes = [...pieces.values()].map((triangles, n): Pane => {
      for (const i of triangles) this.paneOf.set(i, n);
      const normals = triangles.map((i): readonly [number, number, number] => {
        const [ax, ay, az, bx, by, bz] = Array.from({ length: 6 }, (_, k) => set.triangles[9 * i + 3 + k] ?? 0) as [number, number, number, number, number, number];
        return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
      });
      const areas = normals.map((v) => Math.hypot(...v) / 2);
      const area = areas.reduce((a, b) => a + b, 0);
      const places = new Float32Array(6 * AIMED);
      const centre = [0, 0, 0];
      let t = 0;
      let before = 0;
      for (let k = 0; k < AIMED; k += 1) {
        const want = ((k + 0.5) / AIMED) * area;
        while (t < triangles.length - 1 && before + (areas[t] ?? 0) < want) {
          before += areas[t] ?? 0;
          t += 1;
        }
        // An even sequence over the unit square, folded into the triangle.
        let u = (0.5 + (k + 1) * 0.7548776662466927) % 1;
        let v = (0.5 + (k + 1) * 0.5698402909980532) % 1;
        if (u + v > 1) [u, v] = [1 - u, 1 - v];
        const [p, q, r] = [at(triangles[t] ?? 0, 0), at(triangles[t] ?? 0, 1), at(triangles[t] ?? 0, 2)];
        for (let c = 0; c < 3; c += 1) {
          const w = (p[c] ?? 0) * (1 - u - v) + (q[c] ?? 0) * u + (r[c] ?? 0) * v;
          places[6 * k + c] = w;
          places[6 * k + 3 + c] = (normals[t]?.[c] ?? 0) / Math.max(1e-12, 2 * (areas[t] ?? 0));
          centre[c] = (centre[c] ?? 0) + w / AIMED;
        }
      }
      const word = set.words[triangles[0] ?? 0] ?? 0;
      return { x: centre[0] ?? 0, y: centre[1] ?? 0, z: centre[2] ?? 0, area, glow: [glow(word, 16), glow(word, 8), glow(word, 0)], places };
    });
    this.aimed = new Uint8Array(this.panes.length);
  }

  /** Aims at the panes from the probe at (x, y, z): `put` gets what each ray brings, the way it came from, and its part of the mean over all directions. */
  aim(x: number, y: number, z: number, put: (light: readonly [number, number, number], dx: number, dy: number, dz: number, share: number) => void): void {
    const { tracer, aimed, even } = this;
    this.panes.forEach((pane, n) => {
      aimed[n] = 0;
      const away = Math.max(1e-6, (pane.x - x) ** 2 + (pane.y - y) ** 2 + (pane.z - z) ** 2);
      if ((pane.area / away) * even > PLENTY || (pane.glow[1] * pane.area) / (4 * Math.PI * away) < FAINT) return;
      const { places } = pane;
      const ray = (k: number, use: boolean): boolean => {
        const o = 6 * k;
        const [vx, vy, vz] = [(places[o] ?? 0) - x, (places[o + 1] ?? 0) - y, (places[o + 2] ?? 0) - z];
        const d = Math.max(1e-3, Math.hypot(vx, vy, vz));
        const [dx, dy, dz] = [vx / d, vy / d, vz / d];
        const cosine = Math.abs(dx * (places[o + 3] ?? 0) + dy * (places[o + 4] ?? 0) + dz * (places[o + 5] ?? 0));
        if (cosine < 1e-3 || !tracer.clear(x, y, z, dx, dy, dz, d - 5e-3)) return false;
        const aim = (AIMED * d * d) / (cosine * pane.area);
        const share = aim / (4 * Math.PI * (even * even + aim * aim));
        const { tint } = tracer;
        if (use) put([pane.glow[0] * (tint[0] ?? 0), pane.glow[1] * (tint[1] ?? 0), pane.glow[2] * (tint[2] ?? 0)], dx, dy, dz, share);
        return true;
      };
      let found = false;
      for (let k = 0; k < PILOTS && !found; k += 1) found = ray(Math.floor(((k + 0.5) * AIMED) / PILOTS), false);
      if (!found) return;
      aimed[n] = 1;
      for (let k = 0; k < AIMED; k += 1) ray(k, true);
    });
  }

  /** Aims at none of them: every ray that meets one counts in full. */
  rest(): void {
    this.aimed.fill(0);
  }

  /** What an even ray counts for that met the laylight's triangle `hit` at the distance `d`, at `cosine` to its face. */
  counts(hit: number, d: number, cosine: number): number {
    const n = this.paneOf.get(hit) ?? -1;
    if (this.aimed[n] !== 1) return 1;
    const { even } = this;
    const aim = (AIMED * d * d) / (Math.max(1e-3, Math.abs(cosine)) * (this.panes[n]?.area ?? 1));
    return (even * even) / (even * even + aim * aim);
  }
}
