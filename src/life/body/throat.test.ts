/** A pale diagonal crease under the jaw was a jump of nearly 1 mm at row 54. The face sheet resolved the jump even where no mesh edge was visible. */
import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { FACES } from '../cast/faces.js';
import { FACE_ROWS, facePoint } from './face.js';
import { FACE_COLS } from './head.js';

it('rolls the underside of the jaw into the throat without a seam or an abrupt change of normal', () => {
  // The head uses the whole turned sheet, with four texels of margin on each edge.
  const dr = FACE_ROWS / (512 - 9), dc = FACE_COLS / (256 - 9);
  const raw = new Float64Array(3);
  for (const [name, { face }] of Object.entries(FACES)) {
    const point = (row: number, col: number): Vector3 => {
      facePoint(row, col / FACE_COLS, face, raw, 'skin');
      return new Vector3().fromArray(raw);
    };
    const normal = (row: number, col: number): Vector3 => {
      const down = point(row + dr, col).sub(point(row - dr, col));
      const across = point(row, col + dc).sub(point(row, col - dc));
      return down.cross(across).normalize();
    };
    let turn = 0, jump = 0;
    for (const side of [-1, 1]) for (const texel of [0, 30, 42, 51, 58, 66, 76, 82]) {
      const col = side * texel * dc;
      jump = Math.max(jump, point(54 - 0.0001, col).distanceTo(point(54 + 0.0001, col)));
      // The loops from 53 to 56 go from the underside to the front of the neck. Check each texel, including those between the mesh vertices.
      let last = normal(414 * dr, col);
      for (let i = 415; i <= 445; i++) {
        const n = normal(i * dr, col);
        turn = Math.max(turn, n.angleTo(last));
        last = n;
      }
    }
    expect(jump, name).toBeLessThan(0.01);
    expect(turn, name).toBeLessThan((7 * Math.PI) / 180);
    // The neck draws in just below the jaw and widens again towards the collar. Leave the softer outlines of a child alone.
    if (name === 'child') continue;
    const side = (row: number): number => point(row, 16).x;
    const inset = (side(51) + side(57)) / 2 - side(54);
    expect(inset, name).toBeGreaterThan(3);
    expect(inset, name).toBeLessThan(8);
  }
});
