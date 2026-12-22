/** 25.78.56. The restorative Delian torso is subtly asymmetric. The right
 * flank is gathered, the opposite side stretched from the hip to the armpit.
 * Dimensions are in millimetres in the fitted DT11982 frame. */
import { figure } from './bacchante-body.js';
import { Cage } from './cage.js';
import { bell, loft, spot, TAU, turn } from './carve.js';
import type { Out } from './out.js';
import { add, noise, rot, smooth } from './vec.js';
import type { V3 } from './vec.js';
import { broken, folded } from './diadoumenos-arms.js';
import { planted, raised } from './diadoumenos-legs.js';
import { modelPlanes } from './diadoumenos-planes.js';

// Horizontal spine stations, half widths, depths, axial turn and tilt.
const trunk = [
  [-58, 964, 39, 186, 129, -7, -18],
  [-56, 997, 38, 191, 141, -7, -19],
  [-54, 1021, 38, 191, 139, -7, -20],
  [-50, 1042, 41, 185, 142, -7, -21],
  [-47, 1057, 43, 187, 141, -7, -19],
  [-44, 1074, 44, 197, 140, -6, -18],
  [-42, 1102, 45, 193, 139, -6, -18],
  [-38, 1132, 46, 180, 135, -4, -16],
  [-34, 1163, 45, 166, 136, -3, -14],
  [-30, 1199, 42, 167, 133, -2, -11],
  [-27, 1225, 40, 172, 125, -2, -8],
  [-23, 1255, 37, 187, 128, -1, -5],
  [-21, 1291, 34, 196, 125, 0, -1],
  [-18, 1321, 32, 198, 122, 1, 1],
  [-15, 1336, 31, 200, 125, 2, 3],
  [-12, 1359, 28, 209, 137, 3, 5],
  [-9, 1395, 24, 215, 138, 4, 7],
  [-7, 1428, 23, 221, 129, 4, 11],
  [-5, 1461, 21, 225, 123, 5, 16],
  [-3, 1502, 20, 225, 113, 5, 21],
  [-1, 1549, 21, 220, 107, 5, 22],
  [2, 1562, 23, 151, 89, 5, 15],
  [5, 1580, 26, 113, 82, 3, 9],
  [7, 1603, 34, 84, 76, -1, 4],
  [4, 1636, 47, 75, 75, -5, 1],
  [-2, 1663, 60, 75, 73, -13, 0],
  [-9, 1694, 71, 72, 68, -21, 0],
] as const;

function rings(cage: Cage): number[][] {
  return trunk.map(([cx, h, cz, w, d, yaw, rise]) => {
    const basis = turn(yaw);
    return cage.row(Array.from({ length: 24 }, (_, i): V3 => {
      const a = TAU * i / 24, s = Math.sin(a), c = Math.cos(a);
      const x = w * s, u = Math.abs(x);
      const y = h + rise * s + 20 * s ** 4 * bell((h - 1549) / 23) -
        18 * Math.max(0, c) ** 4 * bell((h - 1547) / 42);
      let z = d * c;
      if (c > 0) {
        const front = smooth(.025, .43, c);
        const rectus = spot((u - 46) / 49, (h - 1233) / 117);
        const inguinal = 964 + .00425 * x * x;
        const iliac = spot((u - 136) / 39, (h - 1086) / 51);
        const pectoral = 1341 + .000033 * (u - 70) ** 3;
        const axilla = 1334 + .009 * (u - 77) ** 2;
        const shoulder = spot((u - 152) / 48, (h - 1490) / 67);
        const clavicle = 1525 + .46 * u - .00175 * u * u;
        const neck = 15 + .38 * (h - 1536);
        z += front * (
          13 * spot(u / 78, (h - 1057) / 89) + 22 * iliac -
          19 * bell((h - inguinal) / 19) * smooth(48, 103, u) +
          11 * rectus - 12 * spot(u / 20, (h - 1305) / 151) +
          26 * spot((u - 99) / 79, (h - 1424) / 81) +
          20 * spot((u - 78) / 78, (h - pectoral - 25) / 41) -
          9 * spot((u - 91) / 79, (h - axilla + 19) / 22) +
          17 * shoulder + 14 * bell((h - clavicle) / 13) -
          13 * spot(u / 24, (h - 1540) / 23) +
          8 * spot((u - neck) / 19, (h - 1568) / 57));
      } else {
        const seat = spot((u - 76) / 66, (h - 1017) / 83);
        const blade = spot((u - 107) / 61, (h - 1454) / 97);
        z += (11 + 14 * bell((h - 1018) / 77)) * bell(u / 18) - 29 * seat - 17 * blade;
      }
      return add([cx, y, cz], rot(basis, [x, 0, z]));
    }));
  });
}

/** Worn plaster remainder below the abdomen. The upper edge is chipped
 * and crosses the athlete's axis obliquely. Model the relief as one mass. */
function cast(out: Out): void {
  loft(out, [
    [-66, 871, 145, 9, 11], [-65, 879, 145, 26, 24], [-67, 895, 144, 36, 39],
    [-69, 915, 141, 32, 39], [-69, 927, 140, 29, 40], [-68, 935, 142, 27, 45],
    [-66, 947, 141, 36, 49], [-67, 956, 136, 47, 54], [-67, 966, 128, 63, 56],
    [-65, 977, 120, 71, 41], [-62, 1006, 109, 76, 31],
  ], [11, 38], ([x, y, z], a) => {
    const q = x + 67;
    const flaked = smooth(917, 947, y) * smooth(983, 963, y) * smooth(137, 174, z);
    const grain = noise(x / 4.2, y / 5.7, z / 5.1);
    const groove = 8 * spot((q - .28 * (y - 901)) / 5, (y - 889) / 18);
    return [x + 1.93 * flaked * grain, y - .184 * q + 1.23 * flaked * grain,
      z + flaked * (3.64 * grain + 3.41 * Math.cos(11 * a)) - smooth(151, 173, z) * groove];
  }, (a, t) => .92 + .07 * Math.cos(a) - .12 * bell((t - .61) / .15), 2);
}

export function torso(out: Out): void {
  out.part('body', () => {
    const cage = new Cage();
    figure(cage, rings(cage), [[-63, 933, 126], [-55, 915, 40], [-50, 931, -53]],
      16, folded, broken, raised, planted);
    const first = out.vertexCount, from = out.idx.length;
    out.as('plaster', () => { cage.draw(out); });
    modelPlanes(out, first, from);
    out.as('plaster', () => { cast(out); });
  });
}
