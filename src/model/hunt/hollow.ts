/**
 * Where carved stone holds its dirt. The front's photographs (docs/research/exterior-images.md #1, #4 and #22) draw every edge with a dark line under it and
 * turn every gap in the carving black, because rain rinses what stands out and never reaches what lies between. So a point's soot follows from how much of
 * the open air the stone round it shuts out: along a moulding that is read from its section, on a carved piece from its own relief.
 * Units metres. Everything here is a plain function of the shape: the same shape gets the same dirt every time.
 */
import type * as THREE from 'three';

import { SOOT_MARK } from '../finishes.js';
import type { V2, V3 } from '../lib/builder.js';
import { cleanPoints, type Profile } from '../lib/profile.js';
import { sweepInto, type SweepOptions } from '../lib/sweep.js';
import type { CarvedBuilder } from './carve.js';

/** Directions looked along from a point of a section, over the half circle before its face. */
const LOOKS = 14;
const ANGLES = Array.from({ length: LOOKS }, (_, k) => ((k + 0.5) / LOOKS - 0.5) * Math.PI);
const COS = ANGLES.map(Math.cos);
const SIN = ANGLES.map(Math.sin);
const WEIGHT = COS.reduce((sum, c) => sum + c, 0);

export interface Shelter {
  /** Stone nearer than this shuts out the air. */
  readonly reach?: number;
  /** The share of the air shut out that rain still rinses clean, and how fast the soot grows past it. */
  readonly spare?: number;
  readonly gain?: number;
  /** The most soot it gives: a deep channel is in shade besides, and full soot there would read as paint. */
  readonly most?: number;
  /** The plane of the wall that the moulding stands on, as a d of its section, or as a y of it for one that is swept round an opening; none where nothing stands behind it. */
  readonly wall?: number | undefined;
  readonly floor?: number | undefined;
}

/** How much of the open air before the face with normal (nx, ny) at (px, py) the segments shut out, 0 to 1.
 * Visit a nearby segment once for the whole fan. All the long stretches beyond its reach can then be skipped in one go. */
function shut(px: number, py: number, nx: number, ny: number, stone: readonly (readonly [number, number, number, number])[], reach: number, rays: Float64Array): number {
  for (let k = 0; k < LOOKS; k++) {
    const c = COS[k] ?? 0, s = SIN[k] ?? 0;
    rays[k] = nx * c - ny * s;
    rays[k + LOOKS] = nx * s + ny * c;
    rays[k + 2 * LOOKS] = reach;
  }
  for (const segment of stone) {
    const wx = segment[0] - px, wy = segment[1] - py, ex = segment[2], ey = segment[3];
    if (Math.min(wx, wx + ex) > reach || Math.max(wx, wx + ex) < -reach || Math.min(wy, wy + ey) > reach || Math.max(wy, wy + ey) < -reach) continue;
    const distance = wx * ey - wy * ex;
    for (let k = 0; k < LOOKS; k++) {
      const dx = rays[k] ?? 0, dy = rays[k + LOOKS] ?? 0;
      const across = dx * ey - dy * ex;
      if (Math.abs(across) < 1e-12) continue;
      const t = distance / across;
      if (t <= 1e-6 || t >= (rays[k + 2 * LOOKS] ?? 0)) continue;
      const u = (wx * dy - wy * dx) / across;
      if (u >= 0 && u <= 1) rays[k + 2 * LOOKS] = t;
    }
  }
  let lost = 0;
  for (let k = 0; k < LOOKS; k++) lost += (COS[k] ?? 0) * (1 - (rays[k + 2 * LOOKS] ?? reach) / reach);
  return lost / WEIGHT;
}

/**
 * The soot of a moulding along its section, by the length of the line round it (the second coordinate that a sweep or a lathe hands its builder). At an inner
 * corner the darker of its two sides counts, at an edge that stands out the cleaner.
 */
export function shelter(profile: Profile, options: Shelter = {}): (s: number) => number {
  const { reach = 0.3, spare = 0.1, gain = 2.3, most = 0.85, wall, floor } = options;
  const points = cleanPoints(profile.points, profile.closed);
  const n = points.length;
  const at = (i: number): V2 => points[((i % n) + n) % n] ?? [0, 0];
  const stone: [number, number, number, number][] = [];
  for (let i = 0; i < (profile.closed ? n : n - 1); i++) stone.push([at(i)[0], at(i)[1], at(i + 1)[0] - at(i)[0], at(i + 1)[1] - at(i)[1]]);
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  if (wall !== undefined) stone.push([wall, Math.max(...ys), 0, 2], [wall, Math.min(...ys), 0, -2]);
  if (floor !== undefined) stone.push([Math.max(...xs), floor, 2, 0], [Math.min(...xs), floor, -2, 0]);
  const lengths: number[] = [];
  const rays = new Float64Array(3 * LOOKS);
  let s = 0;
  const soot = points.map(([x, y], i) => {
    if (i > 0) s += Math.hypot(x - at(i - 1)[0], y - at(i - 1)[1]);
    lengths.push(s);
    // A little way along each of its two sides, or right at the corner every direction would count as shut.
    const side = (j: number, way: 1 | -1): number => {
      const [ex, ey] = [at(j)[0] - x, at(j)[1] - y];
      const long = Math.hypot(ex, ey) || 1;
      const step = Math.min(0.003, long / 4) / long;
      return shut(x + ex * step + ((way * ey) / long) * 1e-4, y + ey * step - ((way * ex) / long) * 1e-4, (way * ey) / long, (-way * ex) / long, stone, reach, rays);
    };
    if (!profile.closed && (i === 0 || i === n - 1)) return i === 0 ? side(1, 1) : side(n - 2, -1);
    const [on, back] = [side(i + 1, 1), side(i - 1, -1)];
    const [p, q] = [at(i - 1), at(i + 1)];
    const inner = (x - p[0]) * (q[1] - y) - (y - p[1]) * (q[0] - x) < 0;
    return inner ? Math.max(on, back) : Math.min(on, back);
  }).map((lost) => Math.min(most, Math.max(0, (lost - spare) * gain)));
  return (length) => {
    let i = 0, end = n;
    while (i + 1 < end) {
      const mid = (i + end) >>> 1;
      if ((lengths[mid] ?? 0) < length - 1e-7) i = mid;
      else end = mid;
    }
    const [a, c] = [lengths[i] ?? 0, lengths[i + 1] ?? 0];
    const t = c > a ? Math.min(1, Math.max(0, (length - a) / (c - a))) : 0;
    return (soot[i] ?? 0) * (1 - t) + (soot[Math.min(i + 1, n - 1)] ?? 0) * t;
  };
}

/** How near its end a flat side of a section gets a point of its own where it runs on into a curve, and how flat a bend counts as one. */
const GUARD = 0.006;
const CURVE = { least: 0.02, most: Math.sin((32 * Math.PI) / 180) } as const;

/**
 * A section with the points that keep its edges crisp. On each side of an inner corner stands one more, `width` from it, so that the dirt there stays a thin
 * line however broad the faces are; and where a flat side runs on into a curve one stands close to its end, or the curve's shading would spread over all of it
 * and the face would look puffed. The sides in `omit` are left alone; it gives their numbers in the new section.
 */
export function lined(profile: Profile, width = 0.03, omit: readonly number[] = []): Profile & { readonly omit: readonly number[] } {
  const points = cleanPoints(profile.points, profile.closed);
  const n = points.length;
  const at = (i: number): V2 => points[((i % n) + n) % n] ?? [0, 0];
  /** The sine of the turn at a point: below 0 at an inner corner. */
  const turn = (i: number): number => {
    if (!profile.closed && (i <= 0 || i >= n - 1)) return 1;
    const [p, c, q] = [at(i - 1), at(i), at(i + 1)];
    const [ax, ay, bx, by] = [c[0] - p[0], c[1] - p[1], q[0] - c[0], q[1] - c[1]];
    return ax * bx + ay * by < 0 ? -1 : (ax * by - ay * bx) / Math.max(1e-12, Math.hypot(ax, ay) * Math.hypot(bx, by));
  };
  const spare = (i: number): number | undefined => {
    const bend = turn(i);
    if (bend < -0.45) return width;
    return Math.abs(bend) > CURVE.least && Math.abs(bend) < CURVE.most ? GUARD : undefined;
  };
  const sides = profile.closed ? n : n - 1;
  const out: V2[] = [];
  const left: number[] = [];
  for (let i = 0; i < n; i++) {
    out.push(at(i));
    if (omit.includes(i) || omit.includes(i - sides)) left.push(out.length - 1);
    if (i >= sides || left.at(-1) === out.length - 1) continue;
    const [a, c] = [at(i), at(i + 1)];
    const long = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const along = (t: number): V2 => [a[0] + ((c[0] - a[0]) * t) / long, a[1] + ((c[1] - a[1]) * t) / long];
    const [near, far] = [spare(i), spare(i + 1)];
    if (long < 2.2 * width) continue;
    if (near !== undefined) out.push(along(near));
    if (far !== undefined) out.push(along(long - far));
  }
  return { points: out, closed: profile.closed, omit: left };
}

export interface DirtySweep extends SweepOptions, Shelter {
  /** How far the dark lines reach from the section's inner corners (`lined`); 0 leaves its points as they are. */
  readonly line?: number;
}

/** Sweeps a moulding with its own dirt, over what soot the builder holds for all of it. Identical runs share the same shelter along the section. */
export function sweepSooted(b: CarvedBuilder, profile: Profile, path: readonly V3[], options: DirtySweep = {}, ...more: readonly (readonly V3[])[]): void {
  const { line = 0.03, reach = 0.3, spare = 0.1, gain = 2.3, most = 0.85, wall, floor, ...sweep } = options;
  const fine = line > 0 ? lined(profile, line, sweep.omit) : { ...profile, omit: sweep.omit };
  b.section = shelter(fine, { reach, spare, gain, most, wall, floor });
  const settings = { ...sweep, ...(fine.omit === undefined ? {} : { omit: fine.omit }) };
  sweepInto(b, fine, path, settings);
  for (const next of more) sweepInto(b, fine, next, settings);
  b.section = undefined;
}

/**
 * Blackens the hollows of a relief facing +Z, in place, before any copies are made. At each vertex the highest stone in eight directions gives a line to
 * the sky. The steeper the lines the less rain reaches it. Stone directly over it shuts out nearly all the sky.
 */
export function blackened(piece: THREE.BufferGeometry, { cell, reach, gain }: { cell: number; reach: number; gain: number }): THREE.BufferGeometry {
  const [position, uv, index] = [piece.getAttribute('position'), piece.getAttribute('uv'), piece.getIndex()];
  if (index === null) return piece;
  const n = position.count;
  let [u0, u1, v0, v1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < n; i++) {
    const u = position.getX(i), v = position.getY(i);
    u0 = Math.min(u0, u);
    u1 = Math.max(u1, u);
    v0 = Math.min(v0, v);
    v1 = Math.max(v1, v);
  }
  // Leave a border of open air as wide as the longest line to keep the walk at the edge the same as any other.
  const margin = Math.ceil((reach * 1.01) / cell);
  const across = Math.ceil((u1 - u0) / cell) + 1 + 2 * margin;
  const along = Math.ceil((v1 - v0) / cell) + 1 + 2 * margin;
  const ground = new Float64Array(across * along).fill(-Infinity);
  const at = (u: number, v: number): number => (margin + Math.round((v - v0) / cell)) * across + margin + Math.round((u - u0) / cell);
  // The highest stone in each cell: every triangle is sampled no farther apart than a cell.
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
    const au = position.getX(a), bu = position.getX(b), cu = position.getX(c);
    const av = position.getY(a), bv = position.getY(b), cv = position.getY(c);
    const ah = position.getZ(a), bh = position.getZ(b), ch = position.getZ(c);
    const long = Math.max(Math.abs(bu - au), Math.abs(cu - au), Math.abs(cu - bu), Math.abs(bv - av), Math.abs(cv - av), Math.abs(cv - bv));
    const parts = Math.min(24, Math.max(1, Math.ceil(long / cell)));
    for (let i = 0; i <= parts; i++) {
      for (let j = 0; j <= parts - i; j++) {
        const p = i / parts, q = j / parts;
        const r = 1 - p - q;
        const k = at(au * r + bu * p + cu * q, av * r + bv * p + cv * q);
        const h = ah * r + bh * p + ch * q;
        if (h > (ground[k] ?? 0)) ground[k] = h;
      }
    }
  }
  const ways = WAYS.map(([dc, dr]) => {
    const pace = Math.hypot(dc * cell, dr * cell);
    return { stride: dr * across + dc, pace, steps: Math.floor((reach * 1.01) / pace) };
  });
  for (let i = 0; i < n; i++) {
    const h = position.getZ(i), start = at(position.getX(i), position.getY(i));
    let lost = 0;
    for (const { stride, pace, steps } of ways) {
      let slope = 0;
      for (let k = 1; k <= steps; k++) {
        const up = (ground[start + stride * k] ?? -Infinity) - h;
        if (up > 0) slope = Math.max(slope, up / (k * pace));
      }
      lost += slope / Math.sqrt(1 + slope * slope) / WAYS.length;
    }
    // Stone that stands out right over it shuts out the rest.
    const roof = (ground[start] ?? h) - h;
    if (roof > 0.6 * cell) lost += (1 - lost) * 0.7 * Math.min(1, (roof - 0.6 * cell) / cell);
    const level = Math.min(1, Math.max(0, (lost - 0.16) * gain));
    const held = SOOT_MARK - uv.getX(i);
    uv.setX(i, SOOT_MARK - Math.min(1, 1 - (1 - Math.min(1, Math.max(0, held))) * (1 - level)));
  }
  return piece;
}

const WAYS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const;
