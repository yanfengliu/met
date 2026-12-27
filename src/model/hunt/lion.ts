/**
 * The lions' heads on the main cornice's gutter.
 * The oblique sun in the view from the steps (exterior-images.md #22) picks out the lower eyelids, the two curls beside each temple and the rim of the ear.
 * Evidence: Epicgenius 2023 (frame 31, at 0.8 mm to a pixel, on the planes it was solved for): 0.5 m wide and 0.65 m tall; a plain domed forehead over brows that slope
 * down outward, sad; eyes in deep sockets; a broad flat bridge that ends in the black of the nostrils; a heavy muzzle over an open mouth, black at its roof, with a pale
 * jaw under it and a thin lip hanging down each side of it; round the face a few large smooth locks, and small round ears at the upper corners. Haklai 2012, square on: the
 * eyes, the mouth, the jaw and the mane are dark, the forehead, the bridge and the two lips pale. How far each part stands out is a guess from the way it is seen from below.
 * Frame: origin at the middle of the head on the plane it hangs from, +Z out of the building, +Y up.
 */
import * as THREE from 'three';

import { LEAF, leafMark, LION } from '../finish-carving.js';
import { cached } from '../lib/cache.js';
import { WEATHERED } from './antefix.js';
import { CarvedBuilder } from './carve.js';
import { domeInto } from './foliage.js';
import { reliefInto } from './relief.js';

const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

type Point3 = readonly [x: number, y: number, z: number];
/** Half the face from the roof of the mouth up to the crown, each row from the middle to the edge. */
const MASK: readonly (readonly Point3[])[] = [
  [[0, -0.1, 0.1], [0.03, -0.1, 0.1], [0.065, -0.095, 0.1], [0.095, -0.07, 0.08], [0.105, -0.04, 0.05]],
  [[0, -0.142, 0.255], [0.035, -0.147, 0.255], [0.075, -0.135, 0.235], [0.108, -0.1, 0.19], [0.122, -0.05, 0.12]],
  [[0, -0.108, 0.275], [0.04, -0.108, 0.268], [0.082, -0.09, 0.245], [0.12, -0.06, 0.19], [0.145, -0.02, 0.1]],
  [[0, -0.083, 0.3], [0.045, -0.083, 0.294], [0.08, -0.04, 0.23], [0.128, -0.02, 0.175], [0.16, 0.02, 0.08]],
  [[0, 0.03, 0.245], [0.038, 0.03, 0.24], [0.068, 0.035, 0.185], [0.13, 0.05, 0.15], [0.172, 0.07, 0.065]],
  [[0, 0.09, 0.22], [0.037, 0.09, 0.215], [0.078, 0.08, 0.15], [0.135, 0.085, 0.135], [0.182, 0.1, 0.055]],
  [[0, 0.14, 0.21], [0.04, 0.14, 0.2], [0.088, 0.137, 0.135], [0.145, 0.12, 0.12], [0.186, 0.13, 0.05]],
  [[0, 0.165, 0.21], [0.05, 0.176, 0.215], [0.1, 0.17, 0.205], [0.155, 0.145, 0.155], [0.188, 0.155, 0.04]],
  [[0, 0.25, 0.17], [0.06, 0.25, 0.165], [0.115, 0.245, 0.145], [0.16, 0.225, 0.09], [0.18, 0.21, 0.03]],
  [[0, 0.318, 0.07], [0.055, 0.314, 0.065], [0.11, 0.3, 0.05], [0.142, 0.283, 0.03], [0.155, 0.27, 0.02]],
];
/** The jaw from under the chin up into the mouth: height, half-width, how far its middle and its edges stand out, soot. */
const JAW: readonly (readonly [y: number, half: number, middle: number, edge: number, soot: number])[] = [
  [-0.335, 0.055, 0.06, 0.04, 0.8], [-0.325, 0.075, 0.165, 0.11, 0.7], [-0.288, 0.095, 0.2, 0.15, 0.4], [-0.235, 0.095, 0.18, 0.165, 0.45], [-0.18, 0.085, 0.12, 0.13, 0.9], [-0.12, 0.075, 0.07, 0.07, 1],
];
/** What lies beside the face on one side. Where the ridge of each runs from the top down, half its width there, and the soot on it and along its edge. */
const LOCKS: readonly { readonly path: readonly Point3[]; readonly half: readonly number[]; readonly soot: number; readonly edge?: number }[] = [
  // The thin lip that hangs from the cheek past the corner of the mouth.
  { path: [[0.15, 0.03, 0.11], [0.142, -0.1, 0.175], [0.118, -0.17, 0.185], [0.112, -0.265, 0.16]], half: [0.012, 0.019, 0.019, 0.012], soot: 0.1, edge: 0.6 },
  // The mane: a broad smooth lock beside the cheek, a darker one under it behind the mouth, a curl on the temple.
  { path: [[0.196, 0.115, 0.06], [0.224, 0.02, 0.1], [0.224, -0.085, 0.09], [0.196, -0.185, 0.05]], half: [0.028, 0.05, 0.047, 0.012], soot: 0.24 },
  { path: [[0.19, -0.08, 0.04], [0.178, -0.18, 0.075], [0.148, -0.285, 0.05]], half: [0.03, 0.036, 0.014], soot: 0.5 },
  { path: [[0.142, 0.258, 0.05], [0.178, 0.218, 0.105], [0.215, 0.13, 0.08]], half: [0.014, 0.025, 0.024], soot: 0.2 },
  // The ear: only its thin rim shows, bent round the dark of its hollow.
  { path: [[0.12, 0.27, 0.05], [0.166, 0.296, 0.09], [0.22, 0.27, 0.095], [0.245, 0.185, 0.06]], half: [0.01, 0.016, 0.016, 0.011], soot: 0.02, edge: 0.35 },
];

/** One of them, its edge in the ground of the mane, at right angles to the way it runs. */
function lockInto(b: CarvedBuilder, s: 1 | -1, { path, half, soot, edge = 0.95 }: (typeof LOCKS)[number]): void {
  const n = path.length;
  // Counter-clockwise: up the outer side and down the inner one.
  const ring = Array.from({ length: 2 * n }, (_, i) => (i < n ? { k: n - 1 - i, side: 1 } : { k: i - n, side: -1 }));
  domeInto(b, 2 * n, 2, (i, j) => {
    const { k, side } = ring[i] ?? { k: 0, side: 1 };
    const [x, y, z] = path[k] ?? [0, 0, 0];
    if (j !== 1) return v3(s * x, y, z);
    const [x0, y0] = path[Math.max(0, k - 1)] ?? [0, 0];
    const [x1, y1] = path[Math.min(n - 1, k + 1)] ?? [0, 0];
    // Mirrored on the left, where the inner side is the one to go up.
    const by = (s * side * (half[k] ?? 0)) / Math.hypot(x1 - x0, y1 - y0);
    // Its two ends run on a little past the ridge's.
    const end = k === 0 ? -0.1 : k === n - 1 ? 0.1 : 0;
    return v3(s * (x + by * (y0 - y1) + end * (x1 - x0)), y + by * (x1 - x0) + end * (y1 - y0), 0.02);
  }, (_i, j) => (j === 1 ? edge : soot));
}

export function lionHead(): THREE.BufferGeometry {
  return cached('hunt-lion', {}, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [WEATHERED + 0.1, 0.4];
    // The round of the mane behind it all, in the dark.
    domeInto(b, 12, 3, (k, j) => {
      const a = (2 * Math.PI * (k + 0.5)) / 12;
      const t = [0, 0.93, 1][j] ?? 1;
      // Fuller at its upper corners than an ellipse: it is the dark of the ears.
      const full = (x: number): number => Math.sign(x) * Math.abs(x) ** (Math.sin(a) > 0 ? 0.5 : 1);
      return v3(0.27 * t * full(Math.cos(a)), 0.02 + 0.295 * t * full(Math.sin(a)), j === 2 ? -0.13 : 0.035);
    }, (_k, j) => (j === 2 ? 0.7 : 1));
    const mirrored = (row: readonly Point3[]): Point3[] => [...row.slice(1).reverse().map(([x, y, z]) => [-x, y, z] as const), ...row];
    const rows = MASK.map(mirrored);
    // The finish draws its features; the roof of the mouth lies in the black under them.
    reliefInto(b, rows.map((row) => row.map(([x, y, z]) => v3(x, y, z))), (i, j) => (j === 0 ? 0 : (LION.y + (rows[j]?.[i]?.[1] ?? 0)) / LEAF.along), 0, { mark: (i, j) => leafMark('lion', rows[j]?.[i]?.[0] ?? 0) });
    const across = [-1, -0.5, 0, 0.5, 1];
    reliefInto(b, JAW.map(([y, half, middle, edge]) => across.map((u) => v3(u * half, y + 0.03 * u * u, Math.abs(u) === 1 ? edge : middle))), (_i, j) => JAW[j]?.[4] ?? 0.5, 0);
    for (const s of [1, -1] as const) for (const lock of LOCKS) lockInto(b, s, lock);
    return b.build();
  });
}
