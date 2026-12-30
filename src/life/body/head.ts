/** The head and neck as a part: the face's surface (./face.ts) on its sheet, three meshes and the ears. */
import { B } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import { Weights } from '../rig/weights.js';
import { Sheet, chart } from '../draw/atlas.js';
import type { Rect } from '../draw/atlas.js';
import { MeshBuilder, SLOT, addGrid } from '../draw/mesh.js';
import type { Mesh } from '../draw/mesh.js';
import { valueNoise } from '../../model/lib/organic.js';
import type { Body } from './form.js';
import type { Hit } from './tube.js';
import { FACE_ROWS, SHORT, facePoint } from './face.js';
import type { Face } from './face.js';
import { step, tint } from './features.js';
import type { Tints } from './features.js';
import { ear } from './ear.js';

export const FACE_COLS = 48;
// The first six columns either side of the centre cover both eyes and
// the mouth. Keep roughly half of the texels there. Change pace only at
// columns shared by all three meshes, so the corners stay in one place.
export const FACE_SPACING = Float64Array.from({ length: FACE_COLS + 1 }, (_, j) => {
  const side = Math.min(j, FACE_COLS - j);
  const u = side <= 6 ? 0.247 * side / 6
    : side <= 12 ? 0.247 + 0.143 * (side - 6) / 6 : 0.39 + 0.11 * (side - 12) / 12;
  return j > FACE_COLS / 2 ? 1 - u : u;
});
const RECT: Rect = { x: 0, y: 0, w: 512, h: 256, turned: true };

export interface Head {
  readonly sheet: Sheet;
  readonly meshes: readonly Mesh[];
  /** Metres in the build pose of the point between the pupils, and the head's size against the face's millimetres. */
  readonly eyes: V3;
  readonly scale: number;
}

/** Where the face's millimetres lie in the build pose: the crown at the figure's height. */
export function headFrame(body: Body): { readonly eyes: V3; readonly scale: number } {
  const scale = body.figure.name === 'man' ? 1 : 0.945;
  const skull = body.joints.p[B.head] ?? [0, 0, 0];
  return { eyes: [0, body.figure.height - 0.1135 * scale, skull[2] + 0.021 * scale], scale };
}

/** The lowest that any top's neckline comes on the two figures (../wear/wardrobe.ts), in front by the way to the side, and behind. Skin farther down is never seen, and draws in, so that no neck that turns comes through a shirt. */
const OPEN = { man: { front: 1.402, climb: 1.1, back: 1.49 }, woman: { front: 1.27, climb: 1.65, back: 1.39 } } as const;

/** `roots` is how much hair colour the scalp shows, by row and by the turn from the middle of the face. */
export function head(body: Body, face: Face, layer: number, roots?: (row: number, turn: number) => number): Head {
  const { eyes, scale } = headFrame(body), k = scale / 1000;
  const sheet = new Sheet();
  const hit: Hit = { d: 0, nx: 0, ny: 0, nz: 0 }, raw = new Float64Array(3), tints: Tints = { hair: 0, blood: 0, eye: 0, shine: 0, shade: 1 };
  const at = (row: number, col: number, into: Float64Array): void => {
    facePoint(row, col / FACE_COLS, face, into, 'skin');
    into[0] = (into[0] ?? 0) * k + eyes[0];
    into[1] = (into[1] ?? 0) * k + eyes[1];
    into[2] = (into[2] ?? 0) * k + eyes[2];
    if (row <= 57) return;
    // Below the throat the skin is the chest's, just under where clothes begin. A child's neck, wide for its shoulders, goes under sooner.
    body.trunk.hit(into[0], into[1], into[2], hit);
    const side = Math.abs(into[0]), open = OPEN[body.figure.name], line = into[2] < -0.02 ? open.back : Math.min(open.back, open.front + open.climb * side), hidden = step(0.006, 0.03, line - into[1]);
    const out = (-0.0015 - Math.max(0.01 * hidden, (0.008 + 0.014 * face.young) * step(0.055 - 0.022 * face.young, 0.1 - 0.035 * face.young, side)) - hit.d) * step(57.5, 62, row);
    into[0] += hit.nx * out;
    into[1] += hit.ny * out;
    into[2] += hit.nz * out;
  };
  sheet.bake(RECT, {
    rows: FACE_ROWS, cols: FACE_COLS, lie: FACE_SPACING, closed: true, flip: false, at,
    paint: (row, col, p, into) => {
      const x = ((p[0] ?? 0) - eyes[0]) / k, seen = ((p[1] ?? 0) - eyes[1]) / k, z = ((p[2] ?? 0) - eyes[2]) / k;
      // A child's face was drawn together below the eyes; its colours are laid out before that.
      const y = seen < 0 ? seen / (1 - SHORT * face.young * (1 - step(51, 60, row))) : seen;
      // Hairs of the brow run outward and up.
      const grain = y > 0 ? valueNoise(x * 0.5 + y * 0.35, y * 1.5 - Math.abs(x) * 0.6, 0, 5) : valueNoise(x * 0.36, y * 0.42, z * 0.36, 6);
      tint(x, y, z, face, grain, tints);
      const turn = Math.min(col / FACE_COLS, 1 - col / FACE_COLS);
      // Single roots at the edge; farther in all is dark, for hair that lies close lets the scalp through here and there.
      const grown = roots?.(row, turn) ?? 0;
      into.tint[0] = Math.max(tints.hair, grown * Math.max(step(0.75, 1, grown), 0.72 + 0.28 * valueNoise(x * 0.7, y * 0.7, z * 0.7, 9)));
      into.tint[1] = tints.blood;
      into.tint[2] = tints.eye;
      into.tint[3] = tints.shine;
      into.shade = tints.shade;
      into.raise = y > 5 ? 0.0004 * tints.hair * grain : 0;
    },
  }, 0.6, [0.004, 0.011, 0.024, 0.042], 0.35);
  const weights = new Weights(body);
  const points = new Float64Array((FACE_ROWS + 1) * FACE_COLS * 3), normals = new Float64Array(points.length);
  for (let i = 0; i <= FACE_ROWS; i++)
    for (let j = 0; j < FACE_COLS; j++) {
      at(i, j, raw);
      points.set(raw, (i * FACE_COLS + j) * 3);
    }
  const read = (i: number, j: number): V3 => {
    const o = (Math.min(FACE_ROWS, Math.max(0, i)) * FACE_COLS + ((j + FACE_COLS) % FACE_COLS)) * 3;
    return [points[o] ?? 0, points[o + 1] ?? 0, points[o + 2] ?? 0];
  };
  for (let i = 0; i <= FACE_ROWS; i++)
    for (let j = 0; j < FACE_COLS; j++) {
      const a = read(i - 1, j), b = read(i + 1, j), c = read(i, j - 1), d = read(i, j + 1);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]] as const;
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const, l = Math.hypot(n[0], n[1], n[2]);
      // The crown is one point: it faces up.
      normals.set(l < 1e-9 ? [0, 1, 0] : [n[0] / l, n[1] / l, n[2] / l], (i * FACE_COLS + j) * 3);
    }
  const slice = (from: Float64Array, i: number, j: number): V3 => {
    const o = (i * FACE_COLS + j) * 3;
    return [from[o] ?? 0, from[o + 1] ?? 0, from[o + 2] ?? 0];
  };
  // The collar shades the lowest rows, the jaw the throat.
  const shade = (i: number, j: number): number => 1 - Math.max(0, i - 58) * 0.05 - 0.22 * Math.exp(-(((i - 55) / 3) ** 2)) * Math.max(0, Math.cos((j / FACE_COLS) * 2 * Math.PI));
  // A strip across both lids, tapering to the nose and lips. On an adult
  // these loops were as much as 7 mm apart, spanning a nostril in one step.
  const detail = (i: number, j: number): boolean => {
    const side = Math.min(j, FACE_COLS - 1 - j);
    return i >= 21 && i < 46 && side < (i < 29 ? 9 : 6);
  };
  function refine(out: MeshBuilder): void {
    // Split a face cell round its centre, splitting an edge only if the
    // neighbouring cell also uses its midpoint. Leave the chart seam open.
    const stride = FACE_COLS * 2 + 1;
    const ids = new Int32Array(stride * (2 * FACE_ROWS + 1)).fill(-1);
    const point = (i: number, j: number): number => {
      const id = 2 * i * stride + 2 * j;
      if (ids[id] !== -1) return ids[id] ?? 0;
      const col = j % FACE_COLS;
      at(i, col, raw);
      const p: V3 = [raw[0] ?? 0, raw[1] ?? 0, raw[2] ?? 0];
      // Use the same nearby normals as the surrounding mesh for geometry
      // passes. The colour pass reads the finer normals on the sheet.
      const r = Math.floor(i), c = Math.floor(col);
      const a = slice(normals, r, c), b = slice(normals, Math.ceil(i), Math.ceil(col) % FACE_COLS);
      const x = a[0] + b[0], y = a[1] + b[1], z = a[2] + b[2], len = Math.hypot(x, y, z);
      const n: V3 = [x / len, y / len, z / len];
      return (ids[id] = out.vertex(p, n, weights.head(p), SLOT.skin, layer, chart(RECT, FACE_ROWS, FACE_COLS, i, j, FACE_SPACING), 1, 1));
    };
    for (let i = 21; i < 46; i++) for (let j = 0; j < FACE_COLS; j++) {
      if (!detail(i, j)) continue;
      const mid = point(i + 0.5, j + 0.5);
      const a = point(i, j), b = point(i + 1, j), c = point(i + 1, j + 1), d = point(i, j + 1);
      const edge = (from: number, to: number, split: boolean, r: number, s: number): void => {
        if (split) {
          const half = point(r, s);
          out.triangle(from, half, mid);
          out.triangle(half, to, mid);
        } else out.triangle(from, to, mid);
      };
      edge(a, b, detail(i, (j + FACE_COLS - 1) % FACE_COLS), i + 0.5, j);
      edge(b, c, detail(i + 1, j), i + 1, j + 0.5);
      edge(c, d, detail(i, (j + 1) % FACE_COLS), i + 0.5, j + 1);
      edge(d, a, detail(i - 1, j), i, j + 0.5);
    }
  }
  const meshes = [1, 2, 4].map((every) => {
    const out = new MeshBuilder();
    if (every === 4) {
      // Preserve the rows that give the nose, lips and chin their profile.
      // Keep the same triangles beneath each ear as in ear.test.ts.
      const rows = [4, 10, 16, 20, 24, 28, 32, 36, 40, 48, 52, 56, 60, FACE_ROWS];
      const cols = [0, 6, 12, 16, 20, 24, 28, 32, 36, 42, FACE_COLS];
      const sample = (i: number, col: number) => {
        const j = col % FACE_COLS, p = slice(points, i, j);
        return out.vertex(p, slice(normals, i, j), weights.head(p), SLOT.skin, layer, chart(RECT, FACE_ROWS, FACE_COLS, i, col, FACE_SPACING), shade(i, j), 1);
      };
      // The distant cheek spanned six columns, standing in front of
      // the lower rim of the glasses. Split just the two flanks of the
      // bridge and tip. The fans at both ends leave no open edges.
      const nose = new Map<number, number>();
      for (const r of [24, 28, 32, 36]) for (const j of [2, 46]) nose.set(r * FACE_COLS + j, sample(r, j));
      // The crown is one point. Fan out from the seam and its
      // opposite, leaving the chart continuous on each half.
      const front = sample(0, 0), back = sample(0, 24), end = sample(0, 48);
      let above = 0;
      for (const i of rows) {
        for (const col of cols) {
          const d = sample(i, col);
          if (col === 0) continue;
          if (above === 0) {
            out.triangle(col <= 12 ? front : col <= 36 ? back : end, d - 1, d);
            continue;
          }
          const b = d - cols.length, a = b - 1, c = d - 1;
          const j = col === 6 ? 2 : col === FACE_COLS ? 46 : 0;
          const top = nose.get(above * FACE_COLS + j), low = nose.get(i * FACE_COLS + j);
          if (top !== undefined) out.triangle(a, c, top);
          if (low !== undefined) out.triangle(b, low, d);
          if (top === undefined && low === undefined) {
            out.triangle(a, c, b);
            out.triangle(b, c, d);
          } else {
            out.triangle(top ?? a, c, low ?? d);
            out.triangle(top ?? a, low ?? d, b);
          }
        }
        above = i;
      }
    } else {
      addGrid(out, {
        rows: FACE_ROWS + 1, cols: FACE_COLS, closed: true, flip: false, slot: SLOT.skin, sheet: layer, rect: RECT, lie: FACE_SPACING,
        position: (i, j) => slice(points, i, j), normal: (i, j) => slice(normals, i, j), hold: (i, j) => weights.head(slice(points, i, j)), shade,
        // Beside the neckline clothes cover the chest and lie close on it.
        skip: (i, j) => (every === 1 && detail(i, j)) || (i > 60 && Math.abs(slice(points, i, j)[0]) > 0.068 * scale && Math.abs(slice(points, i, (j + every) % FACE_COLS)[0]) > 0.068 * scale),
      }, every);
      if (every === 1) refine(out);
    }
    ear(out, eyes, k, face, layer, every);
    return out.done();
  });
  return { sheet, meshes, eyes, scale };
}
