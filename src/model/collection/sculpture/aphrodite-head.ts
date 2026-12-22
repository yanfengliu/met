/** The antique head is from a second statue of the same type. The restored
 * section of neck runs obliquely from low on the throat to just under the knot. */
import { bell, oval, place, spot, turn } from './carve.js';
import { coiffure } from './aphrodite-crown.js';
import type { Out } from './out.js';
import { visage } from './portrait.js';
import { smooth } from './vec.js';
import type { V3 } from './vec.js';

function planes([x, y, z]: V3): V3 {
  const q = Math.abs(x), front = smooth(10, 64, z);
  const eye = spot((q - 31) / 17, (y + .3) / 16);
  const nose = spot(x / 11, (y + 3) / 28);
  const chin = spot(x / 26, (y + 87) / 13);
  const lips = spot(x / 23, (y + 55) / 12);
  const cheek = spot((q - 42) / 26, (y + 42) / 37);
  const tip = spot(x / 7, (y + 34) / 7);
  const philtrum = 1.46 * spot(x / 2.9, (y + 45) / 5)
    - 1.3 * spot((q - 4.6) / 2.6, (y + 45) / 6);
  const opening = 1.44 * Math.tanh(y * .31) * spot((q - 30) / 15, y / 12);
  const u = (q - 30) / 16, span = Math.sqrt(Math.max(0, 1 - u * u));
  const lower = -.66 * spot((q - 30) / 14, (y + 1 + 4.5 * span) / 1.37)
    + .83 * spot((q - 30) / 13, (y + 7.5) / 1.55);
  const brow = 1.4 * spot((q - 27) / 26, (y - 10) / 9)
    - 1.1 * spot((q - 31) / 21, (y - 15) / 8);
  return [x * (1 - .069 * bell((y + 91) / 17) - .019 * eye - .092 * front * lips + .14 * front * tip),
    y + front * (-3.3 * lips + .24 * eye + opening - 4.4 * tip) + 1.6 * bell((y + 97) / 13),
    z + front * (3.7 * cheek + 2.4 * eye + 1.6 * nose + 1.1 * tip + .6 * lips + 1.26 * chin + philtrum + brow - lower)];
}

export function aphroditeHead(o: Out): void {
  o.part('portrait', () => {
    place(o, [5, 1710, 116], turn(35.6, 10.5, -7.4), 1.155, () => {
      visage(o, {
        sampling: .964, distant: .95, polished: true, trace: true,
        width: 1.023, jaw: .048, bridge: 1.01, brow: .57, parted: .54, smile: .08, planes,
      });
      if (!o.far) {
        for (const s of [-1, 1]) {
          const k = o.vertexCount;
          // Recessed dark mark at the mouth of each earring hole.
          place(o, [71.61 * s, -17, -11], turn(66 * s, -9, -9 * s), 1, () => {
            oval(o, [-1.1 * s, -15, 4.83], [2.48, 2.22, .64], turn(3 * s, 6), [5, 10]);
          });
          o.shade.fill(.214, k);
        }
      }
      const hair = o.vertexCount;
      coiffure(o);
      for (let i = hair; i < o.vertexCount; i++) o.shade[i] = (o.shade[i] ?? 1) * .872;
    });
  });
}
