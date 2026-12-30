/** A horizontal line of sky light appeared across the cheeks of people sitting on the steps. */
import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { FACES } from '../cast/faces.js';
import { facePoint } from './face.js';
import { FACE_COLS } from './head.js';

it.each(['guide', 'skin'] as const)('keeps the sides of the jaw from turning up into a ledge at mouth height on the %s', (surface) => {
  const p = new Float64Array(3);
  for (const [name, { face }] of Object.entries(FACES)) {
    const point = (row: number, col: number): Vector3 => {
      facePoint(row, col / FACE_COLS, face, p, surface);
      return new Vector3().fromArray(p);
    };
    // About one texel on either side, as in the sheet. Check between the cheekbone and ear.
    let ridge = 0;
    for (const side of [-1, 1]) for (let col = 10; col <= 14; col++) {
      const x = col * side;
      const tilt = (row: number): number => {
        const along = point(row + 0.125, x).sub(point(row - 0.125, x));
        const across = point(row, x + 0.2).sub(point(row, x - 0.2));
        return Math.asin(along.cross(across).normalize().y);
      };
      // The light should roll across the cheek. Allow two degrees above
      // the average inclination of the skin about 7 mm up and down.
      ridge = Math.max(ridge, tilt(41) - (tilt(39) + tilt(43)) / 2);
    }
    expect(ridge, name).toBeLessThan(Math.PI / 90);
  }
});
