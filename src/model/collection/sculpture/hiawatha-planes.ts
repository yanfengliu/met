/** The small ridges under the skin. Each entry locates an oblique oval
 * on one side of the carving, with a depth in millimetres. */
import type { Out } from './out.js';

type Cut = readonly [x: number, y: number, z: number, w: number, h: number,
  d: number, rise: number, slope?: number];

const torso: readonly Cut[] = [
  // A long shallow line at the abdomen, compressed towards the right arm.
  [139, 852, -123, 51, 6.6, 45, -2.9, -.06], [111, 862, -127, 36, 8.1, 39, 2.3, .04],
  [183, 849, -124, 42, 5, 46, -2.8, -.22], [186, 839, -127, 47, 8, 38, 2.9, -.23],
  [187, 792, -112, 6, 8, 21, -4.1, -.3], [243, 851, -144, 38, 8, 40, -3, .53],
  // The two pectorals, lower rims, short sternum and the upper collar.
  [138, 931, -131, 48, 7.5, 44, -6.2, -.12], [143, 945, -125, 47, 17, 42, 6, -.08],
  [116, 959, -122, 10, 8, 31, 3.7], [111, 951, -120, 11, 5, 34, -1.4, -.2],
  [216, 988, -115, 14, 48, 31, -9.8], [199, 948, -121, 14, 24, 29, -4.1, .5],
  [265, 949, -144, 44, 9, 41, -4.1, .25], [271, 969, -144, 45, 19, 36, 4.9, .28],
  [227, 1091, -154, 22, 13, 26, -4.2], [153, 1094, -152, 53, 9, 28, 4, -.15],
  [95, 1015, -145, 12, 34, 54, -4.3, -.4], [337, 1109, -213, 45, 13, 49, 3.8, .32],
  // The shoulder blades and the centring groove on the back.
  [170, 1029, -353, 20, 95, 39, 8.1, .5], [139, 913, -343, 12, 49, 29, 8.2, 1.9],
  [79, 987, -321, 42, 29, 51, -6.7, -.45], [248, 1061, -353, 55, 49, 34, -6.2, .61],
];

const fist: readonly Cut[] = [
  // Four metacarpals turn down under the chin. The upper plane is the
  // extended first joint, emerging in front of the folded middle finger.
  [211, 1103, -55, 11, 9, 18, 3.6], [217, 1082, -60, 12, 8, 19, 4.3],
  [221, 1061, -64, 13, 8, 21, 4.1], [228, 1048, -70, 11, 7, 21, 3.3],
  [228, 1093, -60, 23, 4.7, 16, -2.2, -.09], [245, 1070, -56, 29, 4.5, 15, -1.9],
  [248, 1055, -57, 21, 4.7, 18, -1.6, .06], [269, 1088, -49, 29, 6, 19, 2.3, -.15],
  [295, 1065, -45, 20, 6, 16, 2.1, .31], [344, 1044, -38, 36, 9, 22, 2.4, -.58],
  [432, 965, -43, 44, 17, 36, 5.3, -.6], [466, 943, -65, 27, 15, 31, 3.9, -.5],
];

const lower: readonly Cut[] = [
  [58, 690, 252, 10, 13, 19, 2.8, -.4], [79, 687, 266, 9.4, 11, 15, 4, -.62],
  [98, 696, 273, 10, 12, 15, 4.3, -.56], [119, 703, 277, 9, 10, 19, 4.2, -.68],
  [78, 716, 269, 5, 25, 13, 2.6, -1.1], [90, 724, 269, 5, 21, 12, 2.4, -.8],
  [107, 712, 274, 6, 22, 14, 1.7, -.8], [98, 741, 267, 18, 12, 18, -2.1, -.44],
  [72, 769, 255, 16, 7, 18, 2.3, .46], [69, 778, 251, 17, 6, 17, -2.2, .46],
];

const shin: readonly Cut[] = [
  [-106, 552, 294, 20, 21, 36, 7.8], [-109, 521, 301, 23, 12, 31, -3.8, -.06],
  [-80, 522, 285, 12, 28, 25, 3.9, 1.1], [-124, 396, 339, 12, 72, 34, 6.1, 3.1],
  [-170, 177, 320, 16, 27, 23, 3.9], [-141, 151, 283, 11, 12, 25, 4.8],
  [40, 643, 266, 23, 27, 32, 7.3], [34, 603, 271, 28, 14, 34, -2.7, .21],
  [8, 565, 269, 12, 35, 29, 3.8, .6], [9, 527, 262, 10, 38, 29, 3.4, 1.7],
];

/** Shift in Z, keeping the transformed tangent plane perpendicular to
 * the normal. Gradients are analytic even where two cuts overlap. */
export function planes(out: Out, first: number, legs = false): void {
  for (let i = first * 3; i < out.pos.length; i += 3) {
    const x = out.pos[i] ?? 0, y = out.pos[i + 1] ?? 0, z = out.pos[i + 2] ?? 0;
    const marks = legs ? shin : z < -94 ? torso : z > 125 ? lower : fist;
    if (legs ? z < 157 : y < 624) continue;
    let k = 0, gx = 0, gy = 0, gz = 0;
    for (const m of marks) {
      const u = (x - m[0]) / m[3];
      if (Math.abs(u) > 3) continue;
      const slope = m[7] ?? 0;
      const v = (y - m[1] - slope * (x - m[0])) / m[4], w = (z - m[2]) / m[5];
      const distance = u * u + v * v + w * w;
      if (distance >= 9) continue;
      const dz = (out.far ? .44 : 1) * m[6] * Math.exp(-distance);
      k += dz;
      gx -= 2 * dz * (u / m[3] - slope * v / m[4]);
      gy -= 2 * dz * v / m[4];
      gz -= 2 * dz * w / m[5];
    }
    if (k === 0) continue;
    const c = out.nor[i + 2] ?? 0;
    const a = (out.nor[i] ?? 0) * (1 + gz) - c * gx;
    const b = (out.nor[i + 1] ?? 0) * (1 + gz) - c * gy;
    const d = Math.hypot(a, b, c);
    out.pos[i + 2] = z + k;
    out.nor[i] = a / d;
    out.nor[i + 1] = b / d;
    out.nor[i + 2] = c / d;
    if (k * c < -1) out.shade[i / 3] = 1 + .039 * k * c;
  }
}
