/** An ear: a folded shell with a soft lobe, set on the side of the head and leaning out behind. */
import { B } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import { rigid } from '../rig/weights.js';
import { addGrid } from '../draw/mesh.js';
import type { MeshBuilder } from '../draw/mesh.js';
import { SLOT } from '../draw/mesh.js';
import type { Face } from './face.js';

const RIM = 12, ROWS = RIM + 4, COLS = 32;
const bell = (t: number): number => Math.exp(-t * t);
const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Ahead and up in millimetres, starting beside the tragus. The upper edge
// stands clear of the temple. The lobe leans forward and meets the cheek.
const outline: readonly (readonly [number, number])[] = [
  [15, 0], [14.8, 10.4], [12.7, 21.1], [6.5, 27.6],
  [-1.7, 30], [-10.3, 28.3], [-17.5, 22.3], [-20.3, 11.6],
  [-20, 0], [-16.9, -10.4], [-12.9, -19.1], [-9.2, -25.3],
  [-4.3, -28.75], [3.7, -29.98], [9.1, -24.9], [11.2, -11],
];

function contour(j: number, axis: 0 | 1): number {
  const n = j * outline.length / COLS, i = Math.floor(n), t = n - i;
  const at = (offset: number): number => outline[(i + offset + outline.length) % outline.length]?.[axis] ?? 0;
  const a = at(0), b = at(1), m = 0.5 * (b - at(-1)), k = 0.5 * (at(2) - a);
  return a + t * (m + t * (3 * (b - a) - 2 * m - k + t * (2 * (a - b) + m + k)));
}

/** Work from the ear canal to the edge and around the back. Use the same
 * point, normal and colour for each sample kept at a lower resolution. */
function relief(i: number, j: number) {
  const r = Math.min(i, RIM) / RIM, turn = Math.max(0, i - RIM);
  const u = r * contour(j, 0) / 18, v = r * contour(j, 1) / 29;
  const lobe = smooth(-0.47, -0.81, v);
  // The helix turns forward under the upper edge and fades above the lobe.
  const crown = 1 - smooth(0.08, 0.79, u);
  const curl = crown * (1 - lobe);
  const roll = bell((r - 0.89) / 0.113) * curl;
  const groove = bell((r - 0.724) / 0.096) * curl;
  const fold = bell((v - 0.136 - 0.16 * u) / 0.067) * smooth(-0.24, 0.54, u);
  // The antihelix is a Y with a hollow between its two arms.
  const stem = bell((u + 0.53 - 0.82 * (v + 0.04) ** 2) / 0.142) * smooth(-0.57, -0.32, v) * smooth(0.52, 0.19, v);
  const upper = bell((u + 0.45 - 0.69 * (v - 0.26)) / 0.146) * smooth(0.04, 0.28, v) * smooth(0.75, 0.59, v);
  const lower = bell((v - 0.34 + 0.08 * u) / 0.081) * smooth(-0.5, -0.24, u) * smooth(0.4, 0.11, u);
  const fork = Math.max(stem, upper, 0.78 * lower);
  const hollow = bell((u + 0.015) / 0.18) * bell((v - 0.47) / 0.139);
  // The tragus and the smaller antitragus stand clear of the ear canal.
  const guard = bell((u - 0.437 - 0.37 * v) / 0.17) * bell((v + 0.125) / 0.154);
  const peak = bell((u + 0.157) / 0.23) * bell((v + 0.414) / 0.127);
  const notch = bell((u - 0.186) / 0.126) * bell((v + 0.38) / 0.129);
  const bowl = bell((u - 0.044) / 0.385) * bell((v + 0.036) / 0.36);
  const canal = bell((u - 0.17) / 0.18) * bell((v + 0.09) / 0.166);
  const pad = lobe * (1 - smooth(0.65, 1.15, r));
  let off = 7 - 4.6 * smooth(0.22, 0.82, u) - 5.71 * bowl - 0.79 * canal;
  off += 4.7 * roll - 2.23 * groove + 2.6 * fold + 3.44 * fork - 1.2 * hollow;
  off += 4.74 * guard + 3.47 * peak - 1.17 * notch + 3.7 * pad - 1.37 * lobe * u;
  // The back rolls under the free edge before joining the skull. A sheet
  // ending at the rim left the pinna paper thin when the head turned.
  const tuck = [1, 0.992, 0.915, 0.67, 0.49][turn] ?? 1;
  off -= (turn === 0 ? 0 : turn === 1 ? 2.5 : turn === 2 ? 4.67 : turn === 3 ? 8.65 : 17.3);
  const shade = 0.928 + 0.067 * roll + 0.05 * fork - 0.446 * bowl - 0.254 * canal
    - 0.38 * groove - 0.41 * hollow - 0.32 * notch - 0.05 * turn;
  const flush = 0.19 + 0.24 * bowl + 0.33 * roll + 0.13 * pad + 0.17 * groove + 0.22 * hollow;
  return { ahead: 18 * u * tuck, up: 29 * v * tuck, off, shade, flush, lift: smooth(0.91, 0.53, r) };
}

const leaf = Array.from({ length: (ROWS + 1) * COLS }, (_, n) => relief(Math.floor(n / COLS), n % COLS));
function read(i: number, j: number): ReturnType<typeof relief> {
  const p = leaf[i * COLS + ((j + COLS) % COLS)];
  if (!p) throw new Error('Missing ear point');
  return p;
}

export function ear(out: MeshBuilder, eyes: V3, k: number, f: Face, layer: number, step: number): void {
  const hold = rigid(B.head), size = 1 + 0.064 * f.age - 0.035 * f.fine - 0.066 * f.young;
  for (const side of [1, -1]) {
    // On the skull beside the jaw's hinge: turned to face out and a little ahead, its top leaning back.
    const root: V3 = [70.5 * f.wide, -19, -21];
    const point = (i: number, j: number): V3 => {
      const p = read(i, j), ahead = p.ahead * size, up = p.up * size, off = p.off;
      // Lean the leaf: its back edge stands off the skull, its top tips back.
      const lean = 0.394 - 0.05 * f.fine, tip = 0.187;
      // Keep the bowl clear of the temple and a child's fuller cheek. Leave the rim in place.
      const lift = (2.76 + 0.85 * f.young) * p.lift;
      const z = ahead * Math.cos(lean) + off * Math.sin(lean) * 0.6, x = off * Math.cos(lean) - ahead * Math.sin(lean) + lift;
      return [side * (root[0] + x) * k + eyes[0], (root[1] + up * Math.cos(tip) + ahead * Math.sin(tip)) * k + eyes[1], (root[2] + z - up * Math.sin(tip)) * k + eyes[2]];
    };
    const normal = (i: number, j: number): V3 => {
      const a = point(Math.max(0, i - 1), j), b = point(Math.min(ROWS, i + 1), j), c = point(i, j - 1), d = point(i, j + 1);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]] as const;
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const, l = Math.hypot(n[0], n[1], n[2]) * -side + 1e-12;
      return i === 0 ? [side, 0, 0] : [n[0] / l, n[1] / l, n[2] / l];
    };
    // Start at the back so the grid closes the bowl with one vertex.
    // Beyond eleven metres only the outline and the inner fold remain.
    const far = step === 4;
    const row = (i: number): number => far ? RIM - i * (RIM / 2) : ROWS - i;
    const col = (j: number): number => COLS - (far ? Math.round(j * COLS / 5) : j);
    addGrid(out, {
      rows: far ? 3 : ROWS + 1, cols: far ? 5 : COLS, closed: true, flip: side > 0, tip: true, slot: SLOT.skin, sheet: layer, hold: () => hold,
      position: (i, j) => point(row(i), col(j)), normal: (i, j) => normal(row(i), col(j)),
      flush: (i, j) => [read(row(i), col(j)).flush, 0], shade: (i, j) => read(row(i), col(j)).shade,
    }, far ? 1 : step);
  }
}
