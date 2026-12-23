/**
 * Keeps a thinned shell from passing through itself. Where a part is thin, thinning can leave its two skins in each other's place, or a corner folded over its
 * neighbours: an upright line then finds a pocket whose inside is out, which the walk and the section cut cannot read (../../lib/facing.ts `inwardAlong`). Such
 * pockets are looked for on that check's own grid and through the middle of every triangle; the two faces that bound one are pushed apart along their own slopes,
 * by a millimetre or so, then drawn toward their neighbours, and in the last resort drawn together into one corner. Worker-safe.
 */
import type { Shell } from './nets.js';

/** Where in its cell each line of the grid stands, across z and across x: as in `inwardAlong`. */
const OFF = [0.5 + 1 / (4 * Math.PI), 0.5 - 1 / (2 * Math.E)] as const;
/** A closed crumb smaller than this many cubic metres is dropped: a bead 7 mm across. */
const CRUMB = 2e-7;
/** How far past each other two skins are pushed, in metres: further than the closure test looks behind an upright face. */
const CLEAR = 3e-4;
/** The tallest pocket that lies between two skins, metres. Over a taller one a steep face is folded, and the line goes on to whatever stands below. */
const TALL = 0.03;
/** A line that meets a triangle this near its edge, by weight, may or may not meet the triangle beside it too: it is read again this far aside, up to four times. */
const EDGE = 1e-9, ASIDE = [1e-6, 1e-6 / Math.PI] as const;
/** The try from which faces are drawn together at every other, and the last. */
const MERGE = 1, TRIES = 24;

/** The lists' first member, halving the way there for the next asking. */
function rootOf(parent: Int32Array, i: number): number {
  let r = i;
  while (parent[r] !== r) {
    const up = parent[parent[r] ?? r] ?? r;
    parent[r] = up;
    r = up;
  }
  return r;
}

function join(parent: Int32Array, a: number, b: number): void {
  const [r, s] = [rootOf(parent, a), rootOf(parent, b)];
  parent[Math.max(r, s)] = Math.min(r, s);
}

/** Six times the volume between a triangle and the origin. */
function wedge(p: Float32Array, a: number, b: number, c: number): number {
  const ax = p[3 * a] ?? 0, ay = p[3 * a + 1] ?? 0, az = p[3 * a + 2] ?? 0, bx = p[3 * b] ?? 0, by = p[3 * b + 1] ?? 0, bz = p[3 * b + 2] ?? 0;
  const cx = p[3 * c] ?? 0, cy = p[3 * c + 1] ?? 0, cz = p[3 * c + 2] ?? 0;
  return ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
}

/** Of the triangles round corner `a`, the one that runs from `a` to `b`: −1 for none, −2 for more. `from` and `round` list each corner's triangles, three numbers to each. */
function runs(index: Uint32Array, from: Int32Array, round: Int32Array, a: number, b: number): number {
  let found = -1;
  for (let q = from[a] ?? 0; q < (from[a + 1] ?? 0); q += 1) {
    const c = round[q] ?? 0, next = c % 3 === 2 ? c - 2 : c + 1;
    if (index[next] !== b) continue;
    if (found !== -1) return -2;
    found = (c - (c % 3)) / 3;
  }
  return found;
}

/** Whether there is nothing to sweep: every edge between two triangles, and no part a crumb. */
function clean({ position, index }: Shell): boolean {
  const n = position.length / 3, faces = index.length / 3;
  const from = new Int32Array(n + 1), round = new Int32Array(index.length);
  for (let c = 0; c < index.length; c += 1) from[(index[c] ?? 0) + 1] = (from[(index[c] ?? 0) + 1] ?? 0) + 1;
  for (let v = 0; v < n; v += 1) from[v + 1] = (from[v + 1] ?? 0) + (from[v] ?? 0);
  const at = from.slice();
  for (let c = 0; c < index.length; c += 1) {
    const v = index[c] ?? 0, q = at[v] ?? 0;
    round[q] = c;
    at[v] = q + 1;
  }
  const parent = Int32Array.from({ length: faces }, (_, i) => i);
  for (let c = 0; c < index.length; c += 1) {
    const a = index[c] ?? 0, b = index[c % 3 === 2 ? c - 2 : c + 1] ?? 0, t = (c - (c % 3)) / 3;
    if (a === b || runs(index, from, round, a, b) !== t) return false;
    const other = runs(index, from, round, b, a);
    if (other < 0) return false;
    if (other < t) join(parent, t, other);
  }
  const volume = new Float64Array(faces);
  for (let t = 0; t < faces; t += 1) {
    const r = rootOf(parent, t);
    volume[r] = (volume[r] ?? 0) + wedge(position, index[3 * t] ?? 0, index[3 * t + 1] ?? 0, index[3 * t + 2] ?? 0);
  }
  // The origin lies on the work's foot, near enough for a crumb's volume to be true to a part in ten.
  for (let t = 0; t < faces; t += 1) if (parent[t] === t && (volume[t] ?? 0) < 6.6 * CRUMB) return false;
  return true;
}

/** The shell of those of its triangles that `keep` marks, with only the corners they stand on. */
function only({ position, normal, index }: Shell, keep: Uint8Array): Shell {
  const slot = new Int32Array(position.length / 3).fill(-1), kept: number[] = [], corners: number[] = [];
  for (let c = 0; c < index.length; c += 1) {
    if (keep[(c - (c % 3)) / 3] !== 1) continue;
    const v = index[c] ?? 0;
    if ((slot[v] ?? -1) < 0) {
      slot[v] = corners.length;
      corners.push(v);
    }
    kept.push(slot[v] ?? 0);
  }
  if (kept.length === index.length) return { position, normal, index };
  const p = new Float32Array(3 * corners.length), m = new Float32Array(3 * corners.length);
  for (let c = 0; c < p.length; c += 1) {
    const from = 3 * (corners[(c - (c % 3)) / 3] ?? 0) + (c % 3);
    p[c] = position[from] ?? 0;
    m[c] = normal[from] ?? 0;
  }
  return { position: p, normal: m, index: Uint32Array.from(kept) };
}

/** The shell without the triangles that were drawn into a line. */
function unlined(shell: Shell): Shell {
  const { index } = shell, keep = new Uint8Array(index.length / 3);
  for (let t = 0; t < keep.length; t += 1) {
    const a = index[3 * t], b = index[3 * t + 1], c = index[3 * t + 2];
    if (a !== b && b !== c && c !== a) keep[t] = 1;
  }
  return only(shell, keep);
}

/** The shell without what thinning leaves behind: triangles drawn into a line, pairs lying back to back, and closed crumbs. It stays as closed as it was. */
function swept(thinned: Shell): Shell {
  const shell = unlined(thinned);
  if (clean(shell)) return shell;
  const { position, index } = shell, n = position.length / 3;
  // Back to back: two triangles on the same corners, wound against each other.
  const twin = new Map<number, number[]>();
  const live: number[] = [];
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] ?? 0, b = index[t + 1] ?? 0, c = index[t + 2] ?? 0;
    const least = Math.min(a, b, c), most = Math.max(a, b, c);
    const key = (least * n + (a + b + c - least - most)) * n + most;
    const turned = (least === a ? b < c : least === b ? c < a : a < b) ? 1 : -1;
    const others = twin.get(key);
    if (others === undefined) twin.set(key, [turned * (t + 1)]);
    else {
      const k = others.findIndex((o) => Math.sign(o) !== turned);
      if (k < 0) others.push(turned * (t + 1));
      else others.splice(k, 1);
    }
  }
  for (const left of twin.values()) for (const t of left) live.push(Math.abs(t) - 1);
  live.sort((a, b) => a - b);
  // Parts are what hangs together by edges that two triangles share.
  const parent = Int32Array.from({ length: live.length }, (_, i) => i);
  const edge = new Map<number, number>();
  const keyOf = (t: number, k: number): readonly [number, 1 | -1] => {
    const a = index[t + k] ?? 0, b = index[t + ((k + 1) % 3)] ?? 0;
    return a < b ? [a * n + b, 1] : [b * n + a, -1];
  };
  const borne = new Map<number, number>();
  for (const t of live) for (let k = 0; k < 3; k += 1) {
    const [key] = keyOf(t, k);
    borne.set(key, (borne.get(key) ?? 0) + 1);
  }
  for (const [i, t] of live.entries()) for (let k = 0; k < 3; k += 1) {
    const [key] = keyOf(t, k);
    if (borne.get(key) !== 2) continue;
    const other = edge.get(key);
    if (other === undefined) edge.set(key, i);
    else join(parent, i, other);
  }
  // A part may only go if it is closed by itself: at an edge that more than two triangles share, its own must match.
  const volume = new Float64Array(live.length), bound = new Uint8Array(live.length);
  const ends = new Map<number, Map<number, number>>();
  for (const [i, t] of live.entries()) {
    const r = rootOf(parent, i), o = 3 * (index[live[r] ?? 0] ?? 0);
    const at = (k: number, q: number): number => (position[3 * (index[t + k] ?? 0) + q] ?? 0) - (position[o + q] ?? 0);
    const v = at(0, 0) * (at(1, 1) * at(2, 2) - at(1, 2) * at(2, 1)) + at(0, 1) * (at(1, 2) * at(2, 0) - at(1, 0) * at(2, 2)) + at(0, 2) * (at(1, 0) * at(2, 1) - at(1, 1) * at(2, 0));
    volume[r] = (volume[r] ?? 0) + v / 6;
    for (let k = 0; k < 3; k += 1) {
      const [key, way] = keyOf(t, k);
      if (borne.get(key) === 2) continue;
      const own = ends.get(r) ?? new Map<number, number>();
      own.set(key, (own.get(key) ?? 0) + way);
      ends.set(r, own);
    }
  }
  for (const [r, own] of ends) for (const sum of own.values()) if (sum !== 0) bound[r] = 1;
  const keep = new Uint8Array(index.length / 3);
  for (const [i, t] of live.entries()) {
    const r = rootOf(parent, i);
    if ((volume[r] ?? 0) >= CRUMB || bound[r] !== 0) keep[t / 3] = 1;
  }
  return only(shell, keep);
}

/** Two faces with a pocket between them, the upper first, and how high it is where the line met it. */
type Pocket = readonly [over: number, under: number, stretch: number];

/**
 * How far behind and before an upright face the figure's inside is looked for, and where on a face: near its middle, its corners and the middles of its sides, as the
 * closure test does (../../closure.test.ts), which reads the far forms, up to a third larger than they are cut. A near form's small faces are read at the first of each.
 */
const BEHIND = 2e-4, DEPTHS = [BEHIND, 1e-4, 7e-5] as const;
const POINTS = [[0.31, 0.33, 0.36], [0.94, 0.027, 0.033], [0.029, 0.94, 0.031], [0.032, 0.028, 0.94], [0.485, 0.485, 0.03], [0.03, 0.485, 0.485], [0.485, 0.03, 0.485]] as const;

/** The box a shell fills in plan. */
type Plan = readonly [x0: number, x1: number, z0: number, z1: number];

function planOf({ position: p, index }: Shell): Plan {
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < index.length; i += 1) {
    const v = 3 * (index[i] ?? 0), x = p[v] ?? 0, z = p[v + 2] ?? 0;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  return [x0, x1, z0, z1];
}

/** The upright shafts of a grid of `cells` a side over a plan, and those a triangle reaches into: its first and last column and row. */
function shafts([x0, x1, z0, z1]: Plan, cells: number): { readonly column: (x: number) => number; readonly row: (z: number) => number; readonly dx: number; readonly dz: number; readonly under: (shell: Shell, t: number, out: Int32Array, at: number) => void } {
  const dx = (x1 - x0) / cells, dz = (z1 - z0) / cells;
  const column = (x: number): number => Math.min(cells - 1, Math.max(0, Math.floor((x - x0) / dx)));
  const row = (z: number): number => Math.min(cells - 1, Math.max(0, Math.floor((z1 - z) / dz)));
  const under = ({ position: p, index }: Shell, t: number, out: Int32Array, at: number): void => {
    const a = 3 * (index[3 * t] ?? 0), b = 3 * (index[3 * t + 1] ?? 0), c = 3 * (index[3 * t + 2] ?? 0);
    const ax = p[a] ?? 0, bx = p[b] ?? 0, cx = p[c] ?? 0, az = p[a + 2] ?? 0, bz = p[b + 2] ?? 0, cz = p[c + 2] ?? 0;
    out[at] = column(Math.min(ax, bx, cx));
    out[at + 1] = column(Math.max(ax, bx, cx));
    out[at + 2] = row(Math.max(az, bz, cz));
    out[at + 3] = row(Math.min(az, bz, cz));
  };
  return { column, row, dx, dz, under };
}

/**
 * The pockets that the upright lines of a grid of `cells` a side and those through the triangles' middles meet, and the upright faces with no inside behind them,
 * each with itself. With `stale`, only what stands in the shafts it marks.
 */
function pocketsOf(shell: Shell, plan: Plan, cells: number, stale: Uint8Array | null): Pocket[] {
  const { position: p, index } = shell, { column, row, dx, dz, under } = shafts(plan, cells);
  const [x0, , , z1] = plan, fine = cells > 100;
  // Which triangles reach into each shaft.
  const faces = index.length / 3;
  const heads = new Int32Array(cells * cells + 1), reach = new Int32Array(4 * faces);
  // Of each triangle, seen from above: a corner, and what gives a point's weights on the other two; then its heights there, and which way it faces.
  // `edge` marks the upright ones, thinner in plan than the inside is looked for behind them.
  const flat = new Float64Array(9 * faces), way = new Int8Array(faces), edge = new Uint8Array(faces);
  for (let t = 0; t < faces; t += 1) {
    under(shell, t, reach, 4 * t);
    const i0 = reach[4 * t] ?? 0, i1 = reach[4 * t + 1] ?? 0, j0 = reach[4 * t + 2] ?? 0, j1 = reach[4 * t + 3] ?? 0;
    for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) heads[j * cells + i + 1] = (heads[j * cells + i + 1] ?? 0) + 1;
    const a = 3 * (index[3 * t] ?? 0), b = 3 * (index[3 * t + 1] ?? 0), c = 3 * (index[3 * t + 2] ?? 0), f = 9 * t;
    const ax = p[a] ?? 0, ay = p[a + 1] ?? 0, az = p[a + 2] ?? 0, bx = (p[b] ?? 0) - ax, bz = (p[b + 2] ?? 0) - az, cx = (p[c] ?? 0) - ax, cz = (p[c + 2] ?? 0) - az;
    const d = bz * cx - bx * cz;
    if (Math.abs(d) <= BEHIND * Math.sqrt(Math.max(bx * bx + bz * bz, cx * cx + cz * cz, (bx - cx) ** 2 + (bz - cz) ** 2))) edge[t] = 1;
    if (Math.abs(d) < 1e-14) continue;
    way[t] = d > 0 ? 1 : -1;
    flat[f] = ax;
    flat[f + 1] = az;
    flat[f + 2] = cx / d;
    flat[f + 3] = cz / d;
    flat[f + 4] = bx / d;
    flat[f + 5] = bz / d;
    flat[f + 6] = ay;
    flat[f + 7] = (p[b + 1] ?? 0) - ay;
    flat[f + 8] = (p[c + 1] ?? 0) - ay;
  }
  for (let c = 0; c < cells * cells; c += 1) heads[c + 1] = (heads[c + 1] ?? 0) + (heads[c] ?? 0);
  const members = new Int32Array(heads[cells * cells] ?? 0), at = heads.slice();
  for (let t = 0; t < faces; t += 1) for (let j = reach[4 * t + 2] ?? 0; j <= (reach[4 * t + 3] ?? 0); j += 1) for (let i = reach[4 * t] ?? 0; i <= (reach[4 * t + 1] ?? 0); i += 1) {
    const cell = j * cells + i;
    members[at[cell] ?? 0] = t;
    at[cell] = (at[cell] ?? 0) + 1;
  }
  const height = new Float64Array(256), sign = new Int8Array(256), face = new Int32Array(256);
  const found: Pocket[] = [];
  /** Sorts the faces on the line from the top down, and tells how many; −1 where it meets an edge. */
  const meet = (x: number, z: number, strict: boolean): number => {
    const cell = row(z) * cells + column(x);
    let n = 0;
    for (let q = heads[cell] ?? 0; q < (heads[cell + 1] ?? 0) && n < 256; q += 1) {
      const t = members[q] ?? 0;
      if (way[t] === 0) continue;
      const f = 9 * t, u = x - (flat[f] ?? 0), v = z - (flat[f + 1] ?? 0);
      const r = v * (flat[f + 2] ?? 0) - u * (flat[f + 3] ?? 0);
      if (r < -1e-12) continue;
      const s = u * (flat[f + 5] ?? 0) - v * (flat[f + 4] ?? 0);
      const least = Math.min(r, s, 1 - r - s);
      if (least < -1e-12) continue;
      if (strict && least < EDGE) return -1;
      const h = (flat[f + 6] ?? 0) + r * (flat[f + 7] ?? 0) + s * (flat[f + 8] ?? 0);
      let k = n;
      for (; k > 0 && (height[k - 1] ?? 0) < h; k -= 1) {
        height[k] = height[k - 1] ?? 0;
        sign[k] = sign[k - 1] ?? 0;
        face[k] = face[k - 1] ?? 0;
      }
      height[k] = h;
      sign[k] = way[t] ?? 0;
      face[k] = t;
      n += 1;
    }
    return n;
  };
  const read = (x: number, z: number): void => {
    let n = -1;
    for (let aside = 0; aside < 4 && n < 0; aside += 1) n = meet(x + aside * ASIDE[1], z - aside * ASIDE[0], aside < 3);
    let winding = 0;
    for (let k = 0; k + 1 < n; k += 1) {
      winding += sign[k] ?? 0;
      if (winding < 0) found.push([face[k] ?? 0, face[k + 1] ?? 0, (height[k] ?? 0) - (height[k + 1] ?? 0)]);
    }
  };
  for (let i = 0; i < cells; i += 1) for (let j = 0; j < cells; j += 1) if (stale === null || stale[i * cells + j] === 1) read(x0 + (j + OFF[1]) * dx, z1 - (i + OFF[0]) * dz);
  for (let t = 0; t < faces; t += 1) {
    if (edge[t] === 1) continue;
    const a = 3 * (index[3 * t] ?? 0), b = 3 * (index[3 * t + 1] ?? 0), c = 3 * (index[3 * t + 2] ?? 0);
    for (let q = 0; q < (fine ? 1 : 4); q += 1) {
      const [i, j, k] = POINTS[q] ?? POINTS[0];
      const x = i * (p[a] ?? 0) + j * (p[b] ?? 0) + k * (p[c] ?? 0), z = i * (p[a + 2] ?? 0) + j * (p[b + 2] ?? 0) + k * (p[c + 2] ?? 0);
      if (stale === null || stale[row(z) * cells + column(x)] === 1) read(x, z);
    }
  }
  // No line crosses an upright face: the inside is looked for behind it.
  const above = (x: number, y: number, z: number): number => {
    let winding = 0;
    const n = meet(x, z, false);
    for (let k = 0; k < n && (height[k] ?? 0) > y; k += 1) winding += sign[k] ?? 0;
    return winding;
  };
  for (let t = 0; t < faces; t += 1) {
    if (edge[t] === 0) continue;
    const [a, b, c] = [3 * (index[3 * t] ?? 0), 3 * (index[3 * t + 1] ?? 0), 3 * (index[3 * t + 2] ?? 0)];
    const at = (i: number, k: number): number => p[i + k] ?? 0;
    const ux = at(b, 0) - at(a, 0), uy = at(b, 1) - at(a, 1), uz = at(b, 2) - at(a, 2), vx = at(c, 0) - at(a, 0), vy = at(c, 1) - at(a, 1), vz = at(c, 2) - at(a, 2);
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-12) continue;
    if (stale !== null && stale[(reach[4 * t + 2] ?? 0) * cells + (reach[4 * t] ?? 0)] !== 1 && stale[(reach[4 * t + 3] ?? 0) * cells + (reach[4 * t + 1] ?? 0)] !== 1) continue;
    for (const [i, j, k] of POINTS) {
      const [x, y, z] = [0, 1, 2].map((q) => i * at(a, q) + j * at(b, q) + k * at(c, q)) as [number, number, number];
      const sound = (by: number): boolean => {
        const [sx, sy, sz] = [(by * nx) / l, (by * ny) / l, (by * nz) / l];
        const front = above(x + sx, y + sy, z + sz), behind = above(x - sx, y - sy, z - sz);
        return behind > front || (behind === front && behind !== 0);
      };
      if (fine ? sound(BEHIND) : DEPTHS.every(sound)) continue;
      found.push([t, t, 0]);
      break;
    }
  }
  return found;
}

/** Moves the corners of each pocket's faces out along the face, past the other one. */
function part({ position: p, index }: Shell, pockets: readonly Pocket[]): void {
  const moves = new Map<number, readonly [by: number, x: number, y: number, z: number]>();
  for (const [over, under, stretch] of pockets) for (const t of [over, under]) {
    const a = 3 * (index[3 * t] ?? 0), b = 3 * (index[3 * t + 1] ?? 0), c = 3 * (index[3 * t + 2] ?? 0);
    const ux = (p[b] ?? 0) - (p[a] ?? 0), uy = (p[b + 1] ?? 0) - (p[a + 1] ?? 0), uz = (p[b + 2] ?? 0) - (p[a + 2] ?? 0);
    const vx = (p[c] ?? 0) - (p[a] ?? 0), vy = (p[c + 1] ?? 0) - (p[a + 1] ?? 0), vz = (p[c + 2] ?? 0) - (p[a + 2] ?? 0);
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    const by = (0.52 * stretch * Math.abs(ny)) / l + CLEAR;
    for (const v of [a, b, c]) if ((moves.get(v)?.[0] ?? 0) < by) moves.set(v, [by, (by * nx) / l, (by * ny) / l, (by * nz) / l]);
  }
  for (const [v, [, x, y, z]] of moves) {
    p[v] = (p[v] ?? 0) + x;
    p[v + 1] = (p[v + 1] ?? 0) + y;
    p[v + 2] = (p[v + 2] ?? 0) + z;
  }
}

/** Draws the corners of each pocket's faces toward the corners they are joined to. */
function smooth({ position: p, index }: Shell, pockets: readonly Pocket[]): void {
  const sums = new Map<number, [x: number, y: number, z: number, n: number]>(), wanted = new Uint8Array(p.length / 3);
  for (const [over, under] of pockets) for (const t of [over, under]) for (let k = 0; k < 3; k += 1) {
    sums.set(index[3 * t + k] ?? 0, [0, 0, 0, 0]);
    wanted[index[3 * t + k] ?? 0] = 1;
  }
  for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k += 1) {
    const sum = wanted[index[t + k] ?? 0] === 1 ? sums.get(index[t + k] ?? 0) : undefined;
    if (sum === undefined) continue;
    for (const j of [(k + 1) % 3, (k + 2) % 3]) {
      const u = 3 * (index[t + j] ?? 0);
      sum[0] += p[u] ?? 0;
      sum[1] += p[u + 1] ?? 0;
      sum[2] += p[u + 2] ?? 0;
      sum[3] += 1;
    }
  }
  for (const [v, [x, y, z, n]] of sums) for (const [k, s] of [x, y, z].entries()) p[3 * v + k] = 0.5 * (p[3 * v + k] ?? 0) + (0.5 * s) / n;
}

/** Draws the corners of each pocket's faces into one: what was a closed skin stays closed. */
function merged({ position, normal, index }: Shell, pockets: readonly Pocket[]): Shell {
  const parent = Int32Array.from({ length: position.length / 3 }, (_, i) => i);
  const corners = new Set<number>();
  for (const [over, under] of pockets) for (const t of [over, under]) for (let k = 0; k < 3; k += 1) {
    corners.add(index[3 * t + k] ?? 0);
    join(parent, index[3 * over] ?? 0, index[3 * t + k] ?? 0);
  }
  const p = position.slice(), m = normal.slice(), share = new Map<number, number>();
  for (const v of corners) {
    const r = rootOf(parent, v), n = (share.get(r) ?? 0) + 1;
    share.set(r, n);
    for (let k = 0; k < 3; k += 1) {
      const [q, s] = n === 1 ? [0, 0] : [p[3 * r + k] ?? 0, m[3 * r + k] ?? 0];
      p[3 * r + k] = q + ((position[3 * v + k] ?? 0) - q) / n;
      m[3 * r + k] = s + (normal[3 * v + k] ?? 0);
    }
  }
  for (const r of share.keys()) {
    const x = m[3 * r] ?? 0, y = m[3 * r + 1] ?? 0, z = m[3 * r + 2] ?? 0, l = Math.sqrt(x * x + y * y + z * z) || 1;
    for (let k = 0; k < 3; k += 1) m[3 * r + k] = (m[3 * r + k] ?? 0) / l;
  }
  return { position: p, normal: m, index: index.map((v) => rootOf(parent, v)) };
}

/** How steep a face is: 0 upright, 1 level. */
function levelOf({ position: p, index }: Shell, t: number): number {
  const a = 3 * (index[3 * t] ?? 0), b = 3 * (index[3 * t + 1] ?? 0), c = 3 * (index[3 * t + 2] ?? 0);
  const ux = (p[b] ?? 0) - (p[a] ?? 0), uy = (p[b + 1] ?? 0) - (p[a + 1] ?? 0), uz = (p[b + 2] ?? 0) - (p[a + 2] ?? 0);
  const vx = (p[c] ?? 0) - (p[a] ?? 0), vy = (p[c + 1] ?? 0) - (p[a + 1] ?? 0), vz = (p[c + 2] ?? 0) - (p[a + 2] ?? 0);
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  return Math.abs(ny) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
}

/** Marks the shafts that the triangles on any of the `moved` corners reach into, and those round them. */
function mark(shell: Shell, plan: Plan, cells: number, moved: ReadonlySet<number>, stale: Uint8Array): void {
  const { under } = shafts(plan, cells), { index } = shell, box = new Int32Array(4), is = new Uint8Array(shell.position.length / 3);
  for (const v of moved) is[v] = 1;
  for (let t = 0; 3 * t < index.length; t += 1) {
    if (is[index[3 * t] ?? 0] !== 1 && is[index[3 * t + 1] ?? 0] !== 1 && is[index[3 * t + 2] ?? 0] !== 1) continue;
    under(shell, t, box, 0);
    const [i0 = 0, i1 = 0, j0 = 0, j1 = 0] = box;
    for (let j = Math.max(0, j0 - 1); j <= Math.min(cells - 1, j1 + 1); j += 1) stale.fill(1, j * cells + Math.max(0, i0 - 1), j * cells + Math.min(cells, i1 + 2));
  }
}

/** The corners of the pockets' faces. */
const cornersOf = ({ index }: Shell, pockets: readonly Pocket[]): Set<number> => new Set(pockets.flatMap(([over, under]) => [over, under].flatMap((t) => [0, 1, 2].map((k) => index[3 * t + k] ?? 0))));

/** The corners of one shell that stand where the `among` of another do. */
function sameIn({ position: p }: Shell, other: Shell, among: ReadonlySet<number>): Set<number> {
  const spots = new Map<number, number[]>(), same = new Set<number>();
  for (const v of among) {
    const x = other.position[3 * v] ?? 0;
    spots.set(x, [...(spots.get(x) ?? []), 3 * v]);
  }
  for (let v = 0; v < p.length; v += 3) if (spots.get(p[v] ?? 0)?.some((q) => p[v + 1] === other.position[q + 1] && p[v + 2] === other.position[q + 2]) === true) same.add(v / 3);
  return same;
}

/** The shell with its skins on their own sides, as lines on a grid of `cells` a side and through every triangle read them. */
export function untangled(shell: Shell, cells: number): Shell {
  let skin = swept(shell), plan = planOf(skin), stale: Uint8Array | null = null;
  for (let attempt = 0; attempt < TRIES; attempt += 1) {
    const pockets = pocketsOf(skin, plan, cells, stale);
    if (pockets.length === 0) break;
    const low = pockets.filter(([over, under, stretch]) => over !== under && stretch < TALL);
    // An upright face with no inside behind it, and the steeper face of a tall pocket, are folds, with no other skin to be moved past.
    const folds = pockets.filter(([over, under, stretch]) => over === under || stretch >= TALL).map(([over, under]): Pocket => {
      const t = levelOf(skin, over) < levelOf(skin, under) ? over : under;
      return [t, t, 0];
    });
    // Only the shafts of what moves need another reading, unless the grid itself moves with it.
    let moved = cornersOf(skin, [...low, ...folds]);
    stale = new Uint8Array(cells * cells);
    mark(skin, plan, cells, moved, stale);
    if (attempt >= MERGE && (attempt - MERGE) % 2 === 0) {
      const one = merged(skin, [...low, ...folds]);
      skin = swept(one);
      moved = sameIn(skin, one, moved);
    } else {
      part(skin, low);
      smooth(skin, attempt < MERGE ? folds : [...low, ...folds]);
    }
    const now = planOf(skin);
    if (now.some((v, k) => v !== plan[k])) [plan, stale] = [now, null];
    else mark(skin, plan, cells, moved, stale);
  }
  return skin;
}
