/**
 * The great capitals' scrolls, each one band with its stem, and the flowers over them. The finish draws what is cut in the knobs and the petals (../finish-carving.ts).
 * Evidence: Epicgenius 2023 (frame 31, square on, 236 px a metre): a corner's scroll is 0.29 m across, its middle 0.655 m out and 0.95 m over the leaves' feet; a thin rim
 * runs up the outer edge of its stem, round the scroll and back along the stem's inner edge, about a broad channel out of whose middle a knob stands with a
 * hollow wound into it; a scroll a third as large sits at its shoulder under the abacus's corner. The two small scrolls beside the middle leaf are 0.2 m across, on
 * upright stems. The flower on each side of the abacus is 0.43 m across, of eight ragged petals that touch, all dark, about a pale S-shaped pistil.
 */
import * as THREE from 'three';

import { LEAF } from '../finish-carving.js';
import type { CarvedBuilder } from './carve.js';
import { drawnAs, leafGridInto, stainedGridInto, type Vec2 } from './relief.js';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

export interface Scroll {
  /** Up its stem's outer edge from the foot, its middle at the origin and the stem to the left of it. */
  readonly outer: readonly Vec2[];
  /** Round it from there, clockwise: from and to which angle in degrees from +X, the radius at both, and the steps. */
  readonly round: { readonly angles: Vec2; readonly radii: Vec2; readonly steps: number };
  /** From the notch where its end meets the stem, down the stem's inner edge. */
  readonly inner: readonly Vec2[];
  /** The rim: how wide, and how far it stands over the channel, whose floor stands `depth` over the back. */
  readonly rim: number;
  readonly lift: number;
  readonly depth: number;
  /** Knobs that stand out of it: the middle, the radius, how far each stands over the channel, and its sides. */
  readonly knobs: readonly { readonly at: Vec2; readonly radius: number; readonly high: number; readonly sides: number }[];
  /** Its back shows between the two scrolls of a corner. */
  readonly backShows: boolean;
}
export const CORNER: Scroll = {
  outer: [[-0.355, -0.2], [-0.285, -0.06], [-0.2, 0.05]],
  round: { angles: [126, -168], radii: [0.158, 0.138], steps: 10 },
  inner: [[-0.2, -0.075], [-0.265, -0.14], [-0.32, -0.225]],
  rim: 0.027, lift: 0.022, depth: 0.07, backShows: true,
  knobs: [{ at: [-0.042, 0.002], radius: 0.066, high: 0.045, sides: 9 }, { at: [0.142, 0.108], radius: 0.05, high: 0.022, sides: 6 }],
};
export const INNER: Scroll = {
  outer: [[-0.1, -0.3], [-0.11, -0.14]],
  round: { angles: [176, -140], radii: [0.105, 0.082], steps: 10 },
  inner: [[-0.054, -0.14], [-0.05, -0.3]],
  rim: 0.018, lift: 0.016, depth: 0.05, backShows: false,
  knobs: [{ at: [0, 0], radius: 0.044, high: 0.03, sides: 7 }],
};
/** The radius that a knob's cuts are drawn for. */
const KNOB = 0.066;

/** A scroll seen from +Z, standing on z = 0. */
export function scrollInto(b: CarvedBuilder, { outer, round, inner, rim, lift, depth, knobs, backShows }: Scroll, matrix: THREE.Matrix4): void {
  const mark = b.vertexCount;
  const { angles: [from, to], radii: [first, last], steps } = round;
  const line: Vec2[] = [...outer, ...Array.from({ length: steps + 1 }, (_, k): Vec2 => {
    const [a, r] = [((from + ((to - from) * k) / steps) * Math.PI) / 180, first + ((last - first) * k) / steps];
    return [r * Math.cos(a), r * Math.sin(a)];
  }), ...inner];
  // The way into the band at each corner of its outline, which runs clockwise.
  const ways = line.slice(1).map(([x, y], k): Vec2 => {
    const [dx, dy] = [x - (line[k]?.[0] ?? 0), y - (line[k]?.[1] ?? 0)];
    return [dy / Math.hypot(dx, dy), -dx / Math.hypot(dx, dy)];
  });
  const inward = line.map((_, k): Vec2 => {
    const [a, c] = [ways[k - 1] ?? ways[k] ?? [1, 0], ways[k] ?? ways[k - 1] ?? [1, 0]];
    const [x, y] = [a[0] + c[0], a[1] + c[1]];
    // Two lines beside the outline's meet this far along the line between them, but a sharp notch would send them right across the band.
    const size = Math.max(1e-6, Math.hypot(x, y));
    const reach = Math.min(1.7, 2 / size) / size;
    return [x * reach, y * reach];
  });
  const row = (by: number, z: number): THREE.Vector3[] => line.map(([x, y], k) => v3(x + (inward[k]?.[0] ?? 0) * by, y + (inward[k]?.[1] ?? 0) * by, z));
  const [top, brim] = [row(0, depth + lift), row(0.8 * rim, depth + lift)];
  const groove = row(1.1 * rim, depth);
  stainedGridInto(b, [groove, brim, top], (_i, j) => [0.85, 0.1, 0.12][j] ?? 0);
  const foot = top.map((p) => p.clone().setZ(0));
  stainedGridInto(b, [top, foot], (_i, j) => (j === 0 ? 0.35 : 0.9));
  // The channel is dirty round the knob in its middle, which stands over it.
  const { at: [midX, midY], radius: size } = knobs[0] ?? { at: [0, 0] as const, radius: KNOB };
  const fromKnob = (x: number, y: number): Vec2 => [((x - midX) * KNOB) / size, ((y - midY) * KNOB) / size + LEAF.along / 2];
  drawnAs(b, 'coil', fromKnob, () => { b.planar(groove.map((p) => [p.x, p.y] as const), [], v3(0, 0, depth), X, Y); });
  b.soot = 0.8;
  const end = (row: readonly THREE.Vector3[], k: 0 | -1): THREE.Vector3 => row.at(k) ?? X;
  // Its end, a channel seen across: the floor, and a rim at each side.
  b.polygon([end(foot, 0), end(foot, -1), end(groove, -1), end(groove, 0)]);
  b.polygon([end(foot, -1), end(top, -1), end(brim, -1), end(groove, -1)]);
  b.polygon([end(groove, 0), end(brim, 0), end(top, 0), end(foot, 0)]);
  const back = (): void => { b.planar(foot.map((p) => [-p.x, p.y] as const), [], v3(0, 0, 0), v3(-1, 0, 0), Y); };
  if (backShows) back();
  else b.back(back);
  for (const { at: [x, y], radius, high, sides } of knobs) {
    const ring = (r: number, z: number): THREE.Vector3[] => Array.from({ length: sides }, (_, k) => v3(x + r * Math.cos((2 * Math.PI * k) / sides), y + r * Math.sin((2 * Math.PI * k) / sides), z));
    // The one at the shoulder stands clear of the channel, on the scroll's own back.
    const low = Math.hypot(x, y) > 0.1 ? 0 : depth - 0.004;
    const [base, face] = [ring(radius, low), ring(0.92 * radius, depth + high)];
    stainedGridInto(b, [base, face], (_i, j) => (j === 0 ? 0.95 : 0.12), { wrapU: true });
    drawnAs(b, 'coil', (px, py) => [((px - x) * KNOB) / radius, ((py - y) * KNOB) / radius + LEAF.along / 2], () => { b.polygon(face); });
    b.soot = 0.8;
    b.back(() => { b.polygon([...base].reverse()); });
  }
  b.transform(mark, matrix);
}

const PETALS = 8;
/** Along a petal's edge from the notch before it: how far round, in petals from its middle, the radius, and whether it is the notch. */
const PETAL = [[-0.5, 0.174, true], [-0.24, 0.212, false], [0.2, 0.217, false]] as const;
/** The pistil from its bulb to its tip: a place from the flower's middle, and its thickness there. */
const PISTIL = [[0, -0.07, 0.06, 0.012], [-0.004, -0.035, 0.1, 0.045], [-0.004, 0.005, 0.105, 0.04], [0.02, 0.05, 0.115, 0.018], [-0.012, 0.1, 0.105, 0.016], [0.004, 0.155, 0.09, 0.002]] as const;

/** The flower on the abacus, its middle at y on a face `z` out: broad ragged petals, each a little unlike the next, and on a `whole` one the pistil. */
export function flowerInto(b: CarvedBuilder, y: number, z: number, next: () => number, whole: boolean): void {
  const long = Array.from({ length: PETALS }, () => 0.94 + 0.12 * next());
  const at = (r: number, turn: number, out: number): THREE.Vector3 => v3(r * Math.sin((2 * Math.PI * turn) / PETALS), y + r * Math.cos((2 * Math.PI * turn) / PETALS), z + out);
  const round = Array.from({ length: PETALS }, (_, k) => PETAL.map(([t, r, notch]) => [k + (k % 2 === 0 ? t : t === -0.5 ? t : -t), notch ? r : r * (long[k] ?? 1), notch] as const).sort((p, q) => p[0] - q[0])).flat();
  const rim = round.map(([t, r, notch]) => at(r, t, notch ? 0.02 : 0.055));
  const heart = round.map(([t, , notch]) => at(0.1, t, notch ? 0.055 : 0.08));
  const place = (p: THREE.Vector3 | undefined): Vec2 => [p?.x ?? 0, (p?.y ?? 0) - y + LEAF.along / 2];
  leafGridInto(b, 'flower', [rim, heart], (i, j) => place((j === 0 ? rim : heart)[i]), { wrapU: true, flip: true });
  drawnAs(b, 'flower', (px, py) => [px, py - y + LEAF.along / 2], () => { b.polygon([...heart].reverse()); });
  const foot = rim.map((p) => p.clone().setZ(z - 0.12));
  b.soot = 0.8;
  b.grid([rim, foot], { wrapU: true, flat: true });
  b.back(() => { b.planar(foot.map((p) => [-p.x, p.y] as const), [], v3(0, 0, z - 0.12), v3(-1, 0, 0), Y); });
  if (!whole) return;
  const rings = PISTIL.map(([dx, dy, dz, size]) => [0, 1, 2, 3].map((k) => {
    const a = (Math.PI * (k + 0.5)) / 2;
    return v3(dx + size * Math.cos(a), y + dy, z + dz - size * Math.sin(a));
  }));
  stainedGridInto(b, rings, (_i, j) => (j === 0 ? 0.8 : 0.1), { wrapU: true });
  b.polygon([...(rings[0] ?? [])].reverse());
  b.polygon([...(rings.at(-1) ?? [])]);
}
