/** An ear: a small dished leaf with a rolled rim, set on the side of the head and leaning out behind. */
import { B } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import { rigid } from '../rig/weights.js';
import { addGrid } from '../draw/mesh.js';
import type { MeshBuilder } from '../draw/mesh.js';
import { SLOT } from '../draw/mesh.js';
import type { Face } from './face.js';

const ROWS = 8, COLS = 20;
const bell = (t: number): number => Math.exp(-t * t);
const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Measure the cartilage once on the fine grid. The smaller meshes keep its normals and the shading under each fold.
 * Angle zero points towards the face. u runs forward and v up, each in fractions of the leaf's radius. */
function relief(i: number, j: number) {
  const a = (j / COLS) * 2 * Math.PI, r = i / ROWS, c = Math.cos(a), s = Math.sin(a);
  const u = r * c, v = r * s;
  const round = (n: number, e: number): number => Math.sign(n) * Math.abs(n) ** e;
  const wide = 17.5 - 3.6 * Math.min(0, s) ** 2;
  const ahead = r * round(c, s > 0 ? (c < 0 ? 0.86 : 1) : 0.65) * wide * (c < 0 ? 1.15 : 0.85);
  const up = r * round(s, s > 0 ? 0.88 : 1.08) * 28;

  // The outer roll curls towards the temple in front. It runs out above the soft, round lobe.
  const lobe = smooth(-0.48, -0.93, v);
  const roll = bell((r - 0.88) / 0.13) * (0.74 - 0.26 * c) * (1 - lobe);
  const groove = bell((r - 0.72) / 0.1) * smooth(0.94, 0.54, c) * (1 - lobe);
  // Just inside it the antihelix forks above the bowl. A narrow hollow lies between its two branches.
  const stem = bell((r - 0.49) / 0.14) * smooth(0, -0.32, u) * smooth(-0.56, -0.26, v);
  const upper = bell((u + 0.22 - 0.32 * (v - 0.35)) / 0.14) * smooth(0.2, 0.4, v) * smooth(0.75, 0.56, v);
  const lower = bell((v - 0.33 + 0.18 * u) / 0.09) * smooth(-0.48, -0.24, u) * smooth(0.44, 0.1, u);
  const fork = Math.max(stem, upper, 0.84 * lower);
  const hollow = bell((u - 0.04) / 0.25) * bell((v - 0.52) / 0.12);
  // The tragus guards the opening. A smaller bump faces it across the notch above the lobe.
  const tragus = bell((u - 0.54) / 0.18) * bell((v + 0.1) / 0.17);
  const opposite = bell((u + 0.16) / 0.22) * bell((v + 0.39) / 0.12);
  const notch = bell((u - 0.21) / 0.16) * bell((v + 0.38) / 0.12);
  const bowl = bell(r / 0.36);
  const off = 7 - 5 * Math.max(0, u) - 6.5 * bowl + 4.6 * roll - 2.1 * groove + 3.3 * fork + 3.6 * tragus + 2.6 * opposite
    + lobe * (2.1 - 3.1 * u) - (i === ROWS ? 2.4 : 0);
  // Shade the recesses in the mesh, keeping the warm thin rim and the lobe open to light.
  const shade = 0.89 + 0.09 * roll + 0.055 * fork - 0.65 * bell(r / 0.39) - 0.42 * groove - 0.25 * hollow - 0.28 * notch;
  const flush = 0.23 + 0.31 * roll + 0.18 * lobe + 0.11 * groove;
  return { ahead, up, off, shade, flush, lift: smooth(0.875, 0.5, r) };
}

const leaf = Array.from({ length: (ROWS + 1) * COLS }, (_, n) => relief(Math.floor(n / COLS), n % COLS));
function read(i: number, j: number): ReturnType<typeof relief> {
  const p = leaf[i * COLS + ((j + COLS) % COLS)];
  if (!p) throw new Error('Missing ear point');
  return p;
}

export function ear(out: MeshBuilder, eyes: V3, k: number, f: Face, layer: number, step: number): void {
  const hold = rigid(B.head), size = 1 + 0.08 * f.age;
  for (const side of [1, -1]) {
    // On the skull beside the jaw's hinge: turned to face out and a little ahead, its top leaning back.
    const root: V3 = [70.5 * f.wide, -19, -21];
    const point = (i: number, j: number): V3 => {
      const p = read(i, j), ahead = p.ahead * size, up = p.up * size, off = p.off;
      // Lean the leaf: its back edge stands off the skull, its top tips back.
      const lean = 0.42, tip = 0.2;
      // Keep the bowl clear of the temple and a child's fuller cheek. Leave the rim in place.
      const lift = (2.4 + 0.8 * f.young) * p.lift;
      const z = ahead * Math.cos(lean) + off * Math.sin(lean) * 0.6, x = off * Math.cos(lean) - ahead * Math.sin(lean) + lift;
      return [side * (root[0] + x) * k + eyes[0], (root[1] + up * Math.cos(tip) + ahead * Math.sin(tip)) * k + eyes[1], (root[2] + z - up * Math.sin(tip)) * k + eyes[2]];
    };
    const normal = (i: number, j: number): V3 => {
      const a = point(Math.max(0, i - 1), j), b = point(Math.min(ROWS, i + 1), j), c = point(i, j - 1), d = point(i, j + 1);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]] as const;
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const, l = Math.hypot(n[0], n[1], n[2]) * -side + 1e-12;
      return i === 0 ? [side, 0, 0] : [n[0] / l, n[1] / l, n[2] / l];
    };
    // Start at the rim so the grid closes the bowl with a single point.
    // Reverse the turn too, keeping the diagonals under the cartilage.
    addGrid(out, {
      rows: ROWS + 1, cols: COLS, closed: true, flip: side > 0, tip: true, slot: SLOT.skin, sheet: layer, hold: () => hold,
      position: (i, j) => point(ROWS - i, COLS - j), normal: (i, j) => normal(ROWS - i, COLS - j),
      flush: (i, j) => [read(ROWS - i, COLS - j).flush, 0], shade: (i, j) => read(ROWS - i, COLS - j).shade,
    }, step);
  }
}
