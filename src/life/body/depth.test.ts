/** A coarse triangle across a nostril or both lips made the profile much
 * flatter than its colour sheet. Check the actual close mesh against the
 * continuous skin used to bake that sheet. All offsets are in millimetres. */
import { expect, it } from 'vitest';
import { FACES } from '../cast/faces.js';
import { chart, columnAt, placeOf, SHEET_H, SHEET_W } from '../draw/atlas.js';
import { figureOf } from '../wear/figures.js';
import { FACE_ROWS, facePoint } from './face.js';
import { FACE_COLS, FACE_SPACING, head } from './head.js';

const rect = { x: 0, y: 0, w: SHEET_W, h: SHEET_H, turned: true };
const [u0, v0] = chart(rect, FACE_ROWS, FACE_COLS, 0, 0);
const [u1, v1] = chart(rect, FACE_ROWS, FACE_COLS, FACE_ROWS, FACE_COLS);
it('resolves the sides of a nostril without sliding the eyes when the mesh changes', () => {
  const at = (j: number) => placeOf(j, FACE_COLS, FACE_SPACING) * (v1 - v0) * SHEET_H;
  // The first six intervals on each side are about 6 mm wide at the eyes.
  // Require at least nine texels per interval there, and two at the nape.
  const coarse = [0, 6, 12, 16, 20, 24, 28, 32, 36, 42];
  for (const [i, a] of coarse.entries()) {
    const b = coarse[i + 1] ?? FACE_COLS;
    for (let j = a; j < b; j += 0.5) {
      const target = at(a) + (at(b) - at(a)) * ((j - a) / (b - a));
      expect(at(j)).toBeCloseTo(target, 7);
      const side = Math.min(j, FACE_COLS - 0.5 - j);
      expect(2 * (at(j + 0.5) - at(j))).toBeGreaterThan(side < 6 ? 9 : 2);
    }
  }
});

const samples = [[0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [1 / 3, 1 / 3, 1 / 3]] as const;

it('carries the nose, lids and lip rolls in the close mesh with no gap at the edge of the finer grid', () => {
  for (const name of ['elder', 'dame', 'child'] as const) {
    const { face, figure } = FACES[name];
    const { meshes, eyes, scale } = head(figureOf(figure).body, face, 0);
    const near = meshes[0];
    if (!near) throw Error('No close mesh');
    const { chart: uv, position, kind, index } = near, p = new Float64Array(3);
    // The two sides of the sheet and the fine and coarse grids may use
    // separate vertices. The positions and bone weights must still agree.
    const edges = new Map<string, number>();
    const point = (id: number) => {
      const row = FACE_ROWS * ((uv[2 * id] ?? NaN) / 65535 - u0) / (u1 - u0);
      const col = columnAt(((uv[2 * id + 1] ?? NaN) / 65535 - v0) / (v1 - v0), FACE_COLS, FACE_SPACING);
      const turn = col / FACE_COLS;
      const z = 1000 * ((position[3 * id + 2] ?? NaN) - eyes[2]) / scale;
      const key = [position.subarray(3 * id, 3 * id + 3), near.bone.subarray(4 * id, 4 * id + 4), near.weight.subarray(4 * id, 4 * id + 4)].map((v) => v.join(',')).join('/');
      const inner = row > 19 && row < 47 && FACE_COLS * Math.min(turn, 1 - turn) < 9.5;
      return { row, turn, z, key, inner };
    };
    const points = Array.from({ length: position.length / 3 }, (_, id) => point(id));
    let lids = 0, nose = 0, lips = 0;
    for (let i = 0; i < index.length; i += 3) {
      if (kind[(index[i] ?? -1) * 4 + 3] !== 1) continue;
      const a = points[index[i] ?? -1], b = points[index[i + 1] ?? -1], c = points[index[i + 2] ?? -1];
      if (!a || !b || !c) throw Error('Bad head index');
      if (!a.inner && !b.inner && !c.inner) continue;
      for (const [from, to] of [[a, b], [b, c], [c, a]] as const) {
        if (!from.inner || !to.inner) continue;
        const key = [from.key, to.key].sort().join(':');
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
      const centre = (a.row + b.row + c.row) / 3, across = (a.turn + b.turn + c.turn) / 3;
      if (centre < 22 || centre > 44 || FACE_COLS * Math.min(across, 1 - across) > (centre < 29 ? 8 : 4.5)) continue;
      for (const [s, t, u] of samples) {
        const row = s * a.row + t * b.row + u * c.row, turn = s * a.turn + t * b.turn + u * c.turn;
        facePoint(row, turn, face, p, 'skin');
        const error = Math.abs((p[2] ?? NaN) - (s * a.z + t * b.z + u * c.z));
        if (centre < 29) lids = Math.max(lids, error);
        else if (centre < 38) nose = Math.max(nose, error);
        else lips = Math.max(lips, error);
      }
    }
    expect(edges.size, name).toBeGreaterThan(1000);
    expect([...edges.values()].every((n) => n === 2), name).toBe(true);
    expect(lids, name).toBeLessThan(0.52);
    expect(nose, name).toBeLessThan(1.5);
    expect(lips, name).toBeLessThan(0.5);
  }
});
