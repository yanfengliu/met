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

/** The leaf's outline: reach from its middle by angle, 0 toward the face, a quarter turn up; millimetres. */
function reach(a: number): readonly [number, number] {
  const c = Math.cos(a), s = Math.sin(a), round = (v: number, e: number): number => Math.sign(v) * Math.abs(v) ** e;
  // Full and round above and behind, narrowing to the lobe.
  const wide = s > 0 ? 17.5 : 17.5 - 5 * s * s;
  return [round(c, s > 0 ? (c < 0 ? 0.86 : 1) : 0.74) * wide * (c < 0 ? 1.15 : 0.85), round(s, s > 0 ? 0.88 : 0.86) * (s > 0 ? 28 : 28)];
}

export function ear(out: MeshBuilder, eyes: V3, k: number, f: Face, layer: number, step: number): void {
  const hold = rigid(B.head), size = 1 + 0.08 * f.age;
  for (const side of [1, -1]) {
    // On the skull beside the jaw's hinge: turned to face out and a little ahead, its top leaning back.
    const root: V3 = [70.5 * f.wide, -19, -21];
    const point = (i: number, j: number): V3 => {
      const a = (j / COLS) * 2 * Math.PI, r = i / ROWS, [rx, ry] = reach(a);
      // Rim, the furrow inside it, the fold within and the bowl leading into the head.
      const lobe = Math.max(0, -Math.sin(a)) ** 3, rim = (4.6 - 2.4 * lobe) * bell((r - 0.9) / 0.14) * (0.5 + 0.5 * Math.sin(a * 0.5) ** 2) - 2.4 * (1 - lobe) * bell((r - 0.7) / 0.11);
      const fold = 3 * bell((r - 0.5) / 0.15) * (0.15 + 0.85 * smooth(0.5, 0, Math.cos(a))) * (1 - lobe);
      const bowl = -6.5 * bell(r / 0.36);
      const tragus = 3.4 * Math.exp(-(((r - 0.55) / 0.2) ** 2) - ((Math.atan2(Math.sin(a), Math.cos(a)) + 0.15) / 0.35) ** 2);
      const edge = r > 0.93 ? -2.4 : 0;
      const ahead = rx * r * size, up = ry * r * size, off = 7 + rim + fold + bowl + tragus + edge - 5 * Math.max(0, Math.cos(a)) * r;
      // Lean the leaf: its back edge stands off the skull, its top tips back.
      const lean = 0.42, tip = 0.2;
      // Keep the bowl clear of the temple and a child's fuller cheek. Leave the rim in place.
      const lift = (2.4 + 0.8 * f.young) * smooth(0.875, 0.5, r);
      const z = ahead * Math.cos(lean) + off * Math.sin(lean) * 0.6, x = off * Math.cos(lean) - ahead * Math.sin(lean) + lift;
      return [side * (root[0] + x) * k + eyes[0], (root[1] + up * Math.cos(tip) + ahead * Math.sin(tip)) * k + eyes[1], (root[2] + z - up * Math.sin(tip)) * k + eyes[2]];
    };
    const normal = (i: number, j: number): V3 => {
      const a = point(Math.max(0, i - 1), j), b = point(Math.min(ROWS, i + 1), j), c = point(i, j - 1), d = point(i, j + 1);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]] as const;
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const, l = Math.hypot(n[0], n[1], n[2]) * -side + 1e-12;
      return i === 0 ? [side, 0, 0] : [n[0] / l, n[1] / l, n[2] / l];
    };
    addGrid(out, {
      rows: ROWS + 1, cols: COLS, closed: true, flip: side > 0, slot: SLOT.skin, sheet: layer, position: point, normal, hold: () => hold, flush: (i) => [0.22 + 0.2 * (i / ROWS), 0],
      shade: (i, j) => {
        const r = i / ROWS, c = Math.cos((j / COLS) * 2 * Math.PI);
        return 1 - 0.62 * bell(r / 0.4) - 0.3 * bell((r - 0.7) / 0.1) * (c < 0.3 ? 1 : 0.3) - 0.12;
      },
    }, step === 4 ? 4 : step);
  }
}
