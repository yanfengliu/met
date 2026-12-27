/**
 * What stands round a room in the model as built, for ./met-rooms-run.ts: rays along the axes against every piece near them, and what they say of one side of
 * a room: masonry with its windows and doors, or nothing where the floor map has a wall.
 */
import { Box3, DoubleSide, FrontSide, Matrix4, Ray, Vector3 } from 'three';
import type { BufferGeometry, Material, Side as FaceSide } from 'three';

import type { Timeline } from '../src/build/timeline.js';
import { GeometryBvhs } from '../src/walk/bvh-cache.js';
import type { Axis } from './met-rooms-rules.js';

interface Solid {
  readonly box: Box3;
  readonly geometry: BufferGeometry;
  readonly matrix: Matrix4;
  readonly inverse: Matrix4;
  readonly side: FaceSide;
  readonly glass: boolean;
  readonly name: string;
}

export interface Met {
  readonly far: number;
  readonly glass: boolean;
  readonly name: string;
}

/** The plan is cut into squares of this side, so that a ray asks only what lies near it. */
const SQUARE = 4;
/** Things that stand in a room and are no walls of it: the iron stairs of 1880, grilles, cases, works, labels. */
const THINGS = /castIron|screenMetal|metalDark|^collection|^gallery-(?!room)|Label/;
const AXES = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) } as const;

export class Probe {
  private readonly cache = new GeometryBvhs();
  private readonly squares = new Map<string, Solid[]>();
  private readonly ray = new Ray();
  private readonly local = new Ray();
  private readonly point = new Vector3();
  casts = 0;

  constructor(timeline: Timeline) {
    for (const step of timeline.steps) {
      for (const mesh of step.meshes) {
        const material = mesh.material as Material;
        const { geometry } = mesh;
        if (THINGS.test(material.name)) continue;
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        for (let i = 0; i < mesh.count; i += 1) {
          // Doors stand open to a visitor, and works move with the hang.
          if (timeline.tagOf(mesh, i) !== null) continue;
          const matrix = new Matrix4();
          mesh.getMatrixAt(i, matrix);
          const box = (geometry.boundingBox ?? new Box3()).clone().applyMatrix4(matrix);
          const solid: Solid = { box, geometry, matrix, inverse: matrix.clone().invert(), side: material.side === DoubleSide ? DoubleSide : FrontSide, glass: material.transparent, name: material.name };
          for (let x = Math.floor(box.min.x / SQUARE); x <= Math.floor(box.max.x / SQUARE); x += 1) {
            for (let z = Math.floor(box.min.z / SQUARE); z <= Math.floor(box.max.z / SQUARE); z += 1) {
              const key = `${String(x)},${String(z)}`;
              const list = this.squares.get(key);
              if (list) list.push(solid);
              else this.squares.set(key, [solid]);
            }
          }
        }
      }
    }
  }

  /** The nearest surface from a place along an axis, no farther than `reach`. */
  cast(x: number, y: number, z: number, axis: 'x' | 'y' | 'z', sign: 1 | -1, reach: number): Met | null {
    this.casts += 1;
    const { ray, local, point } = this;
    ray.origin.set(x, y, z);
    ray.direction.copy(AXES[axis]).multiplyScalar(sign);
    const end = { x, y, z };
    end[axis] += sign * reach;
    const [x0, x1, y0, y1, z0, z1] = [Math.min(x, end.x), Math.max(x, end.x), Math.min(y, end.y), Math.max(y, end.y), Math.min(z, end.z), Math.max(z, end.z)];
    let best: Met | null = null;
    let most = reach;
    const seen = new Set<Solid>();
    for (let i = Math.floor(x0 / SQUARE); i <= Math.floor(x1 / SQUARE); i += 1) {
      for (let k = Math.floor(z0 / SQUARE); k <= Math.floor(z1 / SQUARE); k += 1) {
        for (const solid of this.squares.get(`${String(i)},${String(k)}`) ?? []) {
          const { min, max } = solid.box;
          if (min.x > x1 || max.x < x0 || min.y > y1 || max.y < y0 || min.z > z1 || max.z < z0 || seen.has(solid)) continue;
          seen.add(solid);
          local.copy(ray).applyMatrix4(solid.inverse);
          const hit = this.cache.get(solid.geometry).raycastFirst(local, solid.side);
          if (!hit) continue;
          const far = point.copy(hit.point).applyMatrix4(solid.matrix).sub(ray.origin).dot(ray.direction);
          if (far >= 0 && far < most) {
            most = far;
            best = { far, glass: solid.glass, name: solid.name };
          }
        }
      }
    }
    return best;
  }
}

/** An opening in masonry: where it begins and ends along the wall, its sill and head over the floor, and how deep its jambs are from the face. */
export interface Hole {
  from: number;
  to: number;
  sill: number;
  head: number;
  deep: number;
  glazed: boolean;
}

/** A run of a room's side: masonry whose face stands `behind` the map's line (less than 0: before it), or nothing. */
export interface Run {
  from: number;
  to: number;
  readonly behind: number | null;
  readonly holes: Hole[];
  /** Where there is no masonry: whether glass stands there instead. */
  readonly glass: boolean;
}

/** Rays look this far past the line. */
const PAST = 2.2;
/** Masonry out to here is the room's wall: farther out it is something else. */
const BEHIND = 0.8;
/** Between two columns of rays, and the least run or hole that counts. */
const PITCH = 0.2;
const LEAST = 0.45;
/** Masonry whose face steps by more than this over a length of `BROAD` is two walls; a narrower step is a pier, a niche or a doorway in one. */
const STEP = 0.34;
const BROAD = 1.1;

/** Cuts a run of masonry where its face steps: the columns from `a` to `b` stand about `depth` behind the line. */
function levelled(depths: readonly (number | null)[], broad: number): { a: number; b: number; depth: number }[] {
  const known = depths.flatMap((d) => (d === null ? [] : [d]));
  const near = (d: number): number => known.filter((e) => Math.abs(e - d) < STEP / 2).length;
  const main = known.reduce((best, d) => (near(d) > near(best) ? d : best), known[0] ?? 0);
  const middle = (list: readonly number[]): number => [...list].sort((p, q) => p - q)[Math.floor(list.length / 2)] ?? main;
  for (let i = 0; i < depths.length;) {
    const d = depths[i] ?? main;
    let k = i;
    while (k < depths.length && Math.abs((depths[k] ?? main) - d) < STEP / 2) k += 1;
    if (Math.abs(d - main) > STEP && k - i >= broad) {
      const rest = [...(i > 0 ? levelled(depths.slice(0, i), broad) : [])];
      const after = k < depths.length ? levelled(depths.slice(k), broad).map((p) => ({ ...p, a: p.a + k, b: p.b + k })) : [];
      return [...rest, { a: i, b: k, depth: middle(depths.slice(i, k).flatMap((e) => (e === null ? [] : [e]))) }, ...after];
    }
    i = Math.max(k, i + 1);
  }
  return [{ a: 0, b: depths.length, depth: middle(known.filter((d) => Math.abs(d - main) < STEP / 2)) }];
}

export interface Asked {
  readonly axis: Axis;
  readonly at: number;
  readonly from: number;
  readonly to: number;
  readonly side: 1 | -1;
  readonly floor: number;
  readonly top: number;
  /** How far inside the room the rays start. */
  readonly inside: number;
  /** Whether no room lies beyond the line: masonry up to 1.8 m past it, as the old west front stands, is still this room's wall. */
  readonly outer: boolean;
}

/** How deep the jambs of an opening go behind a face: rays along the wall from its middle at the height `y`, farther and farther in. Masonry of another kind is another wall's. */
export function jambs(probe: Probe, { axis, face, side, from, to, y }: { axis: Axis; face: number; side: 1 | -1; from: number; to: number; y: number }): number {
  const u = (from + to) / 2;
  const half = (to - from) / 2;
  let deep = 0;
  let kind = '';
  for (let d = 0.05; d < 2; d += 0.05) {
    const v = face - side * d;
    const met = ([1, -1] as const).map((s) => (axis === 'x' ? probe.cast(v, y, u, 'z', s, half + 0.3) : probe.cast(u, y, v, 'x', s, half + 0.3)));
    const jamb = met.find((m) => m !== null && !m.glass && m.far > half - 0.3);
    if (jamb && (kind === '' || jamb.name === kind)) [deep, kind] = [d, jamb.name];
    // A lining may stand a little before its masonry.
    else if (deep > 0 || d > 0.3) return deep;
  }
  // No wall is so thick: a passage goes on there, with walls of its own.
  return 0;
}

/** What stands behind one side of a room, along a line of the map. */
export function runsOf(probe: Probe, { axis, at, from, to, side, floor, top, inside, outer }: Asked): Run[] {
  const behind = (u: number, y: number): Met | null => {
    const from = at + side * inside;
    const met = axis === 'x' ? probe.cast(from, floor + y, u, 'x', -side as 1 | -1, inside + PAST) : probe.cast(u, floor + y, from, 'z', -side as 1 | -1, inside + PAST);
    return met === null ? null : { ...met, far: met.far - inside };
  };
  const heights: number[] = [];
  for (let y = 0.35; y < top - 0.12; y += y < 3.2 ? 0.42 : 0.6) heights.push(y);
  const n = Math.max(2, Math.round((to - from) / PITCH));
  const step = (to - from) / n;
  const isWall = (m: Met | null): m is Met => m !== null && !m.glass && m.far > 0.1 - inside && m.far < (outer ? 1.8 : BEHIND);
  const columns = Array.from({ length: n }, (_, i) => {
    const u = from + (i + 0.5) * step;
    const cells = heights.map((y) => behind(u, y));
    const depths = cells.filter(isWall).map((m) => m.far).sort((a, b) => a - b);
    return { u, cells, share: depths.length / cells.length, depth: depths[Math.floor(depths.length / 2)] ?? null };
  });
  // Masonry, or a hole in it: a column with some wall over or under the hole, or between two that are masonry.
  const kinds = columns.map((c) => (c.share > 0.8 ? 'wall' : c.share > 0.12 ? 'part' : 'none'));
  const runs: { a: number; b: number; masonry: boolean }[] = [];
  kinds.forEach((kind, i) => {
    const masonry = kind !== 'none';
    const last = runs.at(-1);
    if (last?.masonry === masonry) last.b = i + 1;
    else runs.push({ a: i, b: i + 1, masonry });
  });
  // A bar or a pipe is no wall: a run of masonry has a column that is wall from the floor up, or is wall for the most part.
  for (const run of runs) {
    const own = columns.slice(run.a, run.b);
    if (run.masonry && !own.some((c) => c.share > 0.8) && own.reduce((sum, c) => sum + c.share, 0) < 0.4 * own.length) run.masonry = false;
  }
  for (let i = runs.length - 1; i > 0; i -= 1) {
    const [before, after] = [runs[i - 1], runs[i]];
    if (before && after && before.masonry === after.masonry) {
      before.b = after.b;
      runs.splice(i, 1);
    }
  }
  // A sliver goes with its neighbours.
  for (let i = 0; i < runs.length; i += 1) {
    const run = runs[i];
    if (run === undefined || runs.length < 2 || (run.b - run.a) * step >= LEAST) continue;
    const [before, after] = [runs[i - 1], runs[i + 1]];
    if (before && after) {
      before.b = after.b;
      runs.splice(i, 2);
      i = -1;
    } else if (after) {
      after.a = run.a;
      runs.splice(i, 1);
      i = -1;
    } else if (before) {
      before.b = run.b;
      runs.splice(i, 1);
      i = -1;
    }
  }
  return runs.flatMap((run) => (run.masonry ? levelled(columns.slice(run.a, run.b).map((c) => c.depth), Math.round(BROAD / step)).map((part) => ({ ...run, a: run.a + part.a, b: run.a + part.b, depth: part.depth })) : [{ ...run, depth: 0 }])).map(({ a, b, masonry, depth }): Run => {
    const [u0, u1] = [from + a * step, from + b * step];
    const own = columns.slice(a, b);
    if (!masonry) {
      const cells = own.flatMap((c) => c.cells);
      return { from: u0, to: u1, behind: null, holes: [], glass: cells.filter((m) => m?.glass === true).length > 0.4 * cells.length };
    }
    // The lining goes before whatever of the masonry stands farthest into the room, but for a pier or the end of a cross wall.
    const least = own.flatMap((c) => c.cells.flatMap((m) => (isWall(m) && m.far > depth - STEP / 2 && m.far < depth + STEP ? [m.far] : []))).sort((p, q) => p - q);
    const face = least[Math.floor(least.length * 0.03)] ?? depth;
    const open = (m: Met | null): boolean => m === null || m.glass || m.far > face + STEP;
    const holes: Hole[] = [];
    for (let i = 0; i < own.length; i += 1) {
      const start = i;
      while (i < own.length && (own[i]?.cells ?? []).filter(open).length >= 2) i += 1;
      if (i === start) continue;
      const middle = own[Math.floor((start + i - 1) / 2)];
      if (middle === undefined) continue;
      const free = middle.cells.map(open);
      // The longest open stretch of the middle column.
      let [low, high, first] = [0, -1, 0];
      free.forEach((o, k) => {
        if (!o) first = k + 1;
        else if (k - first > high - low) [low, high] = [first, k];
      });
      const y = heights[Math.floor((low + high) / 2)] ?? 1.5;
      const edge = (inner: number, outer: number, test: (v: number) => boolean): number => {
        let [p, q] = [inner, outer];
        for (let k = 0; k < 9; k += 1) {
          const m = (p + q) / 2;
          if (test(m)) p = m;
          else q = m;
        }
        return p;
      };
      const atHeight = (u: number): boolean => open(behind(u, y));
      const [left, right] = [from + (a + start) * step, from + (a + i) * step];
      const hole: Hole = {
        from: start === 0 && a === 0 ? left : edge(left + step / 2, left - step / 2, atHeight),
        to: a + i === n ? right : edge(right - step / 2, right + step / 2, atHeight),
        sill: low === 0 ? 0 : edge(heights[low] ?? 0, heights[low - 1] ?? 0, (v) => open(behind(middle.u, v))),
        head: high === heights.length - 1 ? top : edge(heights[high] ?? top, heights[high + 1] ?? top, (v) => open(behind(middle.u, v))),
        deep: 0,
        glazed: middle.cells.slice(low, high + 1).filter((m) => m?.glass === true).length * 2 > high - low + 1,
      };
      if (hole.to - hole.from > LEAST && hole.head - hole.sill > 0.5) holes.push(hole);
    }
    for (const hole of holes) hole.deep = jambs(probe, { axis, face: at - side * face, side, from: hole.from, to: hole.to, y: floor + (hole.sill + hole.head) / 2 });
    return { from: u0, to: u1, behind: face, holes, glass: false };
  });
}
