import { bell, curve, loft, place, spot, turn } from './carve.js';
import type { Out } from './out.js';
import { noise, mix, smooth } from './vec.js';
import { cloth, grit, point } from './eirene-cloth.js';

// Position in the elevation, break line at the top and bottom corner of the
// pleat, then the lip of the sleeve and the return under the shoulder.
const shoulder = [
  [123, 137, 154, 12, 7], [125, 122, 165, 18, 9], [127, 110, 225, 24, 6], [129, 99, 266, 27, 2],
  [132, 92, 264, 29, 0], [135, 86, 255, 30, 2], [136, 84, 257, 26, 1], [137, 82, 272, 22, 1],
  [139, 80, 276, 20, -5], [142, 76, 280, 15, -8], [145, 73, 277, 17, -9], [148, 71, 267, 22, -8],
  [150, 70, 270, 25, -7], [152, 69, 273, 28, -3], [153.7, 69, 295, 25, 0], [155, 68, 292, 26, 6],
  [157, 68, 289, 37, 8], [159, 69, 285, 40, 9], [161, 70, 274, 43, 8], [164, 72, 266, 42, 2],
  [167, 76, 267, 44, 2], [170, 80, 262, 46, 8], [174, 84, 266, 43, 9], [177, 90, 249, 38, 11],
] as const;
const shorter = [
  [268, 99, 139, 12, -8], [270, 101, 164, 27, 4], [273, 103, 187, 31, -3],
  [275, 106, 208, 26, 1], [277, 107, 224, 25, -4], [279, 108, 229, 34, 4],
  [281, 108, 231, 39, -1], [284, 111, 232, 35, -2], [287, 116, 236, 31, -7],
  [289, 122, 242, 42, -5], [291, 126, 253, 38, -2], [294, 130, 264, 32, 0],
  [296, 132, 266, 29, 2], [299, 136, 263, 32, 1], [302, 142, 267, 25, -1],
  [304, 151, 253, 19, -5], [306, 153, 242, 21, -1], [308, 157, 230, 15, 0], [310, 168, 212, 10, 2],
] as const;

function advanced(o: Out): void {
  const nx = (shoulder.length - 1) * (o.far ? 1 : 3);
  const knots = [[0], [.016], [.041], [.065], [.089], [.133], [.182], [.202], [.231], [.268], [.31], [.345], [.39], [.45], [.61], [.78], [.942], [1]];
  const ny = (knots.length - 1) * (o.far ? 1 : 5);
  const cols = Array.from({ length: nx + 1 }, (_, i) => {
    const at = (column: number): number => curve(shoulder, (shoulder.length - 1) * i / nx, column);
    return { s: at(0), top: at(1), hem: at(2), flank: at(3), inner: at(4) };
  });
  o.part('socket', () => {
    cloth(o, nx, ny, (i, j) => {
      const c = cols[i];
      if (!c) throw Error('No sleeve');
      const s = c.s, t = mix(j / ny, curve(knots, (knots.length - 1) * j / ny, 0), smooth(125, 141, s));
      const y = mix(c.top, c.hem, t) + .66 * grit(s, 17 * t) * smooth(121, 132, s) + 1.28 * grit(s, 34) * t * t;
      const x = s + .28 * grit(s * .6, 116);
      const bite = spot((s - 151) / 12.4, (y - 112) / 21.5);
      const mortise = smooth(1.18, .6, Math.max(Math.abs(s - 151.3) / 3.35, Math.abs(y - 113) / 6.6));
      // A rough, dished-out arm bed above the insistent V of the returned cloth.
      const bed = 27.15 - 9.04 * bite + (s - 151) * .37 + .45 * grit(s, y) - 8.7 * mortise;
      // The narrow ridges turn over the arm socket, losing their relief
      // where the broken attachment makes contact with the peplos.
      const arc = 79.1 + .031 * (s - 154) ** 2 + .071 * Math.max(135 - s, 0) ** 2;
      const band = y - arc;
      const rim = smooth(129, 139, s) * smooth(179, 164, s) * (6.22 * bell(band / 2.39)
        + 4.12 * bell((band + 7.74) / 2.55) - 2.18 * bell((band - 3.08) / 1.78))
        + 2.37 * spot((y - 85) / 8, (s - 169) / 10) + 5.5 * spot((y - 74) / 8, (s - 157) / 6.8)
        + 3.6 * spot((x - 148) / 16, (y - 80) / 11);
      const lip = 151 - 1.71 * Math.abs(s - 146.5);
      const tuck = 6.24 * spot((y - lip) / 4.5, (s - 146) / 7.1) + 4.1 * spot((y - lip - 9) / 4.12, (s - 145) / 9.1);
      const weight = smooth(125, 142, s) * smooth(168, 155, s) * smooth(172, 128, y);
      const folded = c.flank - smooth(117, 79, y) * smooth(158, 177, s) * 27
        - 7 * spot((s - 127) / 2, (y - 195) / 33) + 2.8 * bell((s - 131) / 1.42) + 4.7 * spot((s - 131) / 3.5, (y - 144) / 19)
        + 3.9 * spot((s - 139) / 1.42, (y - 193) / 76)
        + 4.8 * spot((s - 157 + 1.9 * t) / 2.2, (y - 185) / 70)
        - 5.74 * spot((s - 154) / 2.15, (y - 194) / 79)
        - 8.4 * spot((s - 149) / 3.5, (y - 209) / 62) - 7 * smooth(245, 278, y);
      const z = mix(folded, bed, weight) + tuck + rim + (.14 + .54 * smooth(125, 135, s)) * grit(s, y)
        + 7.5 * spot((s - 163 - 7 * smooth(151, 87, y)) / 1.84, (y - 156) / 66)
        - 4.55 * spot((s - 164.6 - 7 * smooth(151, 87, y)) / 1.77, (y - 181) / 63);
      return { x, y, front: z, back: Math.min(c.inner + 1.4 * grit(s, -y), z - 2.24),
        shade: .986 - .16 * bite - .46 * mortise - .097 * spot((s - 144) / 6, (y - 209) / 68) };
    }, 0, {
      steps: o.far ? 1 : 8,
      carve: (x, z, t) => Math.sin(Math.PI * t) * (2.62 + 2.3 * grit(x, z) + 1.53 * Math.sin(z * .38)),
    });
  });
  o.part('dowel', () => o.as('dark', () => {
    place(o, point(151, 113.2, 14.3), turn(-6, 0, -3), 1, () => {
      loft(o, [
        [0, -5.3, 0, 1.68, 3], [.2, -4.1, 0, 2.5, 4.4], [-.39, -1.38, 0, 2.74, 7],
        [.46, .27, -.37, 2.18, 5.48], [.39, 4.51, -.8, 1.68, 3.98], [.66, 5.75, -1.27, 1.35, 3.23],
      ], [6, 12], ([x, y, z]) => [x, y, z + .48 * noise(x, z, y)], undefined, 2);
    });
  }));
}

function loss(o: Out): void {
  const nx = (shorter.length - 1) * (o.far ? 1 : 3), ny = o.far ? 12 : 45;
  const cols = Array.from({ length: nx + 1 }, (_, i) => {
    const at = (column: number): number => curve(shorter, (shorter.length - 1) * i / nx, column);
    return { s: at(0), top: at(1), tip: at(2), outer: at(3), inner: at(4) };
  });
  o.part('broken sleeve', () => {
    cloth(o, nx, ny, (i, j) => {
      const c = cols[i];
      if (!c) throw Error('No edge');
      const v = j / ny, s = c.s;
      const y = mix(c.top, c.tip, v) + 1.48 * grit(s, v * 8) + smooth(.4, 0, v) * (5.7 + 4.3 * grit(s * 1.71, v * 11));
      const x = s + (12.8 * smooth(150, 268, y) - 4.91 * smooth(205, 108, y));
      const fracture = smooth(291, 309, s) * smooth(253, 154, y);
      const crack = spot((s - 306) / 7, (y - 192) / 15);
      const z = c.outer + 2.43 * noise(s * .2, y * .039)
        + 2 * grit(s, y) * fracture + 1.6 * grit(s, y / 3)
        - 17 * crack + 3.5 * Math.sin(.5 * s + y * .064) * smooth(169, 230, y)
        - 9.2 * smooth(174, 118, y) - 5 * smooth(240, 270, y);
      const inside = mix(c.inner, z - 4.6, Math.max(smooth(.22, 0, v), smooth(.88, 1, v)));
      return { x, y, front: z, back: Math.min(inside, z - 3),
        shade: .968 - .089 * fracture - .33 * crack + .068 * grit(s, y) };
    });
  });
}

export function shoulders(o: Out): void {
  advanced(o);
  loss(o);
}
