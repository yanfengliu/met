/** What is sewn on after a garment has settled: ribbed neckbands and hems that turn in, so that cloth has a thickness where it ends. */
import type { V3 } from '../rig/skeleton.js';
import type { Hold } from '../rig/weights.js';
import type { Hit } from '../body/tube.js';
import { chart } from '../draw/atlas.js';
import type { Rect } from '../draw/atlas.js';
import { addGrid } from '../draw/mesh.js';
import type { MeshBuilder } from '../draw/mesh.js';
import type { Solid } from './cloth.js';
import { idAt } from './pattern.js';
import type { Strip } from './pattern.js';

const read = (from: Float64Array, id: number): V3 => [from[id * 3] ?? 0, from[id * 3 + 1] ?? 0, from[id * 3 + 2] ?? 0];
const add = (a: V3, b: V3, s: number): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) + 1e-12;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A band of points with facings worked out from its own shape. `side` turns the facing to the outside. */
export function ribbon(out: MeshBuilder, rows: readonly (readonly V3[])[], closed: boolean, flip: boolean, o: { slot: number; sheet: number; second?: boolean; print?: (row: number, col: number) => readonly [number, number]; hold: (row: number, col: number, p: V3) => Hold; shade: (row: number, col: number) => number }, step: number): void {
  const n = rows.length, cols = rows[0]?.length ?? 0;
  const at = (i: number, j: number): V3 => rows[Math.min(n - 1, Math.max(0, i))]?.[closed ? (j + cols) % cols : Math.min(cols - 1, Math.max(0, j))] ?? [0, 0, 0];
  addGrid(out, {
    rows: n, cols, closed, flip, slot: o.slot, sheet: o.sheet, second: o.second ?? false, ...(o.print === undefined ? {} : { print: o.print }), position: at,
    normal: (i, j) => {
      const f = unit(cross(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1))));
      return flip ? [-f[0], -f[1], -f[2]] : f;
    },
    hold: (i, j) => o.hold(i, j, at(i, j)), shade: o.shade,
  }, step);
}

export interface HemCut {
  /** Metres the turned cloth lies behind the outside. */
  readonly thick?: number;
  /** The strip's first row is turned in, and not its last. */
  readonly first?: boolean;
  /** The strip's rectangle, for cloth with a print. */
  readonly print?: Rect;
}

/** Turns the last row of a strip in and up behind the cloth. Every row goes with the bones of the cloth it lies behind, as `cut`, so that no bend brings it to the front. */
export function turnIn(out: MeshBuilder, s: Strip, x: Float64Array, n: Float64Array, cut: Float64Array, hold: (p: V3) => Hold, slot: number, sheet: number, { thick = 0.003, first = false, print }: HemCut = {}): void {
  const edge = first ? 0 : s.rows - 1, next = first ? 1 : s.rows - 2;
  const row = (deep: number, up: number): V3[] => Array.from({ length: s.cols }, (_, j) => {
    const p = read(x, idAt(s, edge, j)), q = read(x, idAt(s, next, j)), f = read(n, idAt(s, edge, j));
    const back = unit(sub(q, p));
    return add(add(p, f, -deep), back, up);
  });
  // The facing lies behind the cloth's own next row, so it goes with every fold.
  const under = Array.from({ length: s.cols }, (_, j) => add(read(x, idAt(s, next, j)), read(n, idAt(s, next, j)), -thick * 1.25));
  const rows = [row(0, 0), row(thick * 0.45, -thick * 0.35), row(thick, 0.0005), under];
  const holds = [edge, next].map((r) => Array.from({ length: s.cols }, (_, j) => hold(read(cut, idAt(s, r, j)))));
  const printed = print === undefined ? {} : { print: (_i: number, j: number) => chart(print, s.rows - 1, s.closed ? s.cols : s.cols - 1, edge, j, s.lie) };
  ribbon(out, rows, s.closed, s.flip !== first, { slot, sheet, ...printed, hold: (i, j) => holds[i < 3 ? 0 : 1]?.[(j + s.cols) % s.cols] ?? { bone: [0, 0, 0, 0], share: [1, 0, 0, 0] }, shade: (i) => [0.9, 0.75, 0.55, 0.42][i] ?? 0.5 }, 1);
}

/** A band knitted onto the neckline: `wide` metres up the neck, standing a little proud, its edge rolled in. */
export function neckband(out: MeshBuilder, yoke: Strip, x: Float64Array, n: Float64Array, cut: Float64Array, solids: readonly Solid[], hold: (p: V3) => Hold, o: { slot: number; sheet: number; wide: number; proud: number; gap: number; second?: boolean }, step: number): void {
  const hit: Hit = { d: 0, nx: 0, ny: 0, nz: 0 };
  const clear = (q: V3, gap: number): V3 => {
    let r = q;
    for (const s of solids) {
      s.hit(r[0], r[1], r[2], hit);
      if (hit.d < gap) r = [r[0] + hit.nx * (gap - hit.d), r[1] + hit.ny * (gap - hit.d), r[2] + hit.nz * (gap - hit.d)];
    }
    return r;
  };
  const cols = yoke.cols, rows: V3[][] = [];
  const base = Array.from({ length: cols }, (_, j) => {
    const p = read(x, idAt(yoke, 0, j)), q = read(x, idAt(yoke, 2, j)), f = read(n, idAt(yoke, 0, j));
    return { p, f, up: unit(sub(p, q)) };
  });
  for (const [t, off] of [[-0.12, 0.0006], [0, o.proud], [0.45, o.proud * 1.25], [0.9, o.proud], [1, o.proud * 0.4], [0.88, -0.0012]] as const)
    rows.push(base.map(({ p, f, up }) => {
      // The band leans in to the neck as it climbs.
      const lean = Math.max(0, t) * 0.35, dir = unit(add(up, f, -lean));
      return clear(add(add(p, dir, t * o.wide), f, off), t === 0.88 ? o.gap * 0.4 : o.gap);
    }));
  const holds = Array.from({ length: cols }, (_, j) => hold(read(cut, idAt(yoke, 0, j))));
  ribbon(out, rows, true, !yoke.flip, { slot: o.slot, sheet: o.sheet, second: o.second ?? false, hold: (_i, j) => holds[(j + cols) % cols] ?? holds[0] ?? { bone: [0, 0, 0, 0], share: [1, 0, 0, 0] }, shade: (i) => [0.8, 0.97, 1, 0.97, 0.9, 0.7][i] ?? 1 }, step);
}

/** Turns both front edges of an open garment in, from the neckline down to the hem. */
export function turnEdges(out: MeshBuilder, strips: readonly Strip[], x: Float64Array, n: Float64Array, cut: Float64Array, hold: (p: V3) => Hold, slot: number, sheet: number, thick = 0.0035): void {
  for (const end of [0, 1] as const) {
    const line: { p: V3; own: readonly V3[]; f: V3; back: V3; under: readonly V3[] }[] = [];
    strips.forEach((s, k) => {
      const col = (c: number): number => (end === 0 ? c : s.cols - 1 - c);
      for (let i = k === 0 ? 0 : 1; i < s.rows; i++) {
        const p = read(x, idAt(s, i, col(0)));
        // The facing lies behind the cloth's own next columns, so it goes with every fold.
        const under = [1, 2].map((c) => add(read(x, idAt(s, i, col(c))), read(n, idAt(s, i, col(c))), -thick * 1.25));
        line.push({ p, own: [0, 1, 2].map((c) => read(cut, idAt(s, i, col(c)))), f: read(n, idAt(s, i, col(0))), back: unit(sub(read(x, idAt(s, i, col(1))), p)), under });
      }
    });
    const rows = [...[[0, 0], [thick * 0.45, -thick * 0.35], [thick, 0.0005]].map(([deep = 0, inward = 0]) => line.map(({ p, f, back }) => add(add(p, f, -deep), back, inward))), ...[0, 1].map((c) => line.map(({ p, under }) => under[c] ?? p))];
    const holds = line.map(({ own }) => own.map(hold));
    ribbon(out, rows, false, end === 1, { slot, sheet, hold: (i, j) => holds[Math.min(holds.length - 1, Math.max(0, j))]?.[Math.max(0, i - 2)] ?? { bone: [0, 0, 0, 0], share: [1, 0, 0, 0] }, shade: (i) => [0.95, 0.8, 0.55, 0.42, 0.35][i] ?? 0.4 }, 1);
  }
}
